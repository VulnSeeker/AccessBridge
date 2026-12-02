import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { db } from '@accessbridge/db';
import { deltas, fieldRecords, idempotencyKeys } from '@accessbridge/db/schema';
import { eq, and, gt } from 'drizzle-orm';
import { HLC } from '@accessbridge/sync-engine/hlc';
import { env } from '@accessbridge/config';
import { authenticate } from '../middleware/auth';

// Zod Schema for strict validation of incoming offline data
const pushPayloadSchema = z.object({
  lastPulledHlc: z.string().optional(),
  records: z.array(z.object({
    id: z.string().uuid(),
    recordId: z.string().uuid(),
    operation: z.enum(['INSERT', 'UPDATE', 'DELETE']),
    payload: z.record(z.unknown()),
    hlc: z.string(),
  })).max(500), // Limit batch size to prevent memory exhaustion
});

export async function syncRoutes(fastify: FastifyInstance) {
  fastify.addHook('preHandler', authenticate);

  // PUSH: Receive offline data from client
  fastify.post('/push', async (request, reply) => {
    const orgId = (request as any).orgId;
    const parseResult = pushPayloadSchema.safeParse(request.body);

    if (!parseResult.success) {
      return reply.status(400).send({ error: 'Invalid payload', details: parseResult.error.format() });
    }

    const { records } = parseResult.data;
    const syncedResults = [];
    const conflicts = [];
    const hlcGenerator = new HLC(env.SYNC_NODE_ID);

    for (const record of records) {
      // 1. Idempotency Check
      const existingKey = await db.select().from(idempotencyKeys).where(eq(idempotencyKeys.key, record.id)).limit(1);
      if (existingKey.length > 0) {
        syncedResults.push(existingKey[0].response); 
        continue;
      }

      // 2. Conflict Detection (Compare Client HLC vs Server DB HLC)
      const existingRecord = await db.select().from(fieldRecords).where(eq(fieldRecords.id, record.recordId)).limit(1);
      
      let serverHlc = hlcGenerator.now();
      
      if (existingRecord.length > 0) {
        // If the server's data is newer than the client's offline edit, flag a conflict
        if (existingRecord[0].hlc > record.hlc) {
          conflicts.push({
            recordId: record.recordId,
            clientHlc: record.hlc,
            serverHlc: existingRecord[0].hlc,
            serverData: existingRecord[0].data,
            clientData: record.payload
          });
          continue; // Skip saving, wait for manual resolution
        }
      }

      // 3. Save to Main Table
      await db.insert(fieldRecords).values({
        id: record.recordId,
        orgId: orgId,
        data: record.payload,
        hlc: serverHlc,
      }).onConflictDoUpdate({
        target: fieldRecords.id,
        set: { data: record.payload, hlc: serverHlc, updatedAt: new Date(), isDeleted: record.operation === 'DELETE' }
      });

      // 4. Append to Delta Log (for other users pulling)
      await db.insert(deltas).values({
        recordId: record.recordId,
        orgId: orgId,
        operation: record.operation,
        payload: record.payload,
        hlc: serverHlc,
      });

      const responsePayload = { id: record.id, serverHlc };
      syncedResults.push(responsePayload);

      // 5. Save Idempotency Key (expires logically, handled by cron job)
      await db.insert(idempotencyKeys).values({
        key: record.id,
        response: responsePayload,
      });
    }

    return reply.send({ success: true, synced: syncedResults, conflicts });
  });

  // PULL: Client asks for data it missed while offline
  fastify.get('/pull', async (request, reply) => {
    const orgId = (request as any).orgId;
    const lastPulledHlc = (request.query as any).lastPulledHlc || '0';

    // Get all deltas that occurred after the client's last sync
    const newDeltas = await db.select()
      .from(deltas)
      .where(and(eq(deltas.orgId, orgId), gt(deltas.hlc, lastPulledHlc)))
      .orderBy(deltas.hlc)
      .limit(1000); // Pagination

    return reply.send({ success: true, deltas: newDeltas });
  });
}
