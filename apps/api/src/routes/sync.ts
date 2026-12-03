import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import * as Y from 'yjs';
import { db } from '@accessbridge/db';
import { deltas, fieldRecords, idempotencyKeys } from '@accessbridge/db/schema';
import { eq, and, gt } from 'drizzle-orm';
import { HLC } from '@accessbridge/sync-engine/hlc';
import { env } from '@accessbridge/config';
import { authenticate } from '../middleware/auth';

// Zod Schema for strict validation of incoming CRDT updates
const pushPayloadSchema = z.object({
  lastPulledHlc: z.string().optional(),
  records: z.array(z.object({
    id: z.string().uuid(), // Outbox ID (Idempotency)
    recordId: z.string().uuid(), // The actual DB Record ID
    operation: z.literal('CRDT_UPDATE'),
    payload: z.string(), // Base64 Yjs update
  })).max(500),
});

// Helper: Base64 to Uint8Array
function base64ToUint8Array(base64: string): Uint8Array {
  return new Uint8Array(Buffer.from(base64, 'base64'));
}

// Helper: Uint8Array to Base64
function uint8ArrayToBase64(array: Uint8Array): string {
  return Buffer.from(array).toString('base64');
}

export async function syncRoutes(fastify: FastifyInstance) {
  fastify.addHook('preHandler', authenticate);

  // PUSH: Receive offline CRDT updates from client
  fastify.post('/push', async (request, reply) => {
    const orgId = (request as any).orgId;
    const parseResult = pushPayloadSchema.safeParse(request.body);

    if (!parseResult.success) {
      return reply.status(400).send({ error: 'Invalid payload', details: parseResult.error.format() });
    }

    const { records } = parseResult.data;
    const syncedResults = [];
    const hlcGenerator = new HLC(env.SYNC_NODE_ID);

    for (const record of records) {
      // 1. Idempotency Check
      const existingKey = await db.select().from(idempotencyKeys).where(eq(idempotencyKeys.key, record.id)).limit(1);
      if (existingKey.length > 0) {
        syncedResults.push(existingKey[0].response); 
        continue;
      }

      // 2. Fetch existing record from DB to merge the CRDT
      const existingRecord = await db.select().from(fieldRecords).where(eq(fieldRecords.id, record.recordId)).limit(1);
      
      const serverDoc = new Y.Doc();
      
      // If the record exists, load its previous Yjs state into the server's document
      if (existingRecord.length > 0) {
        const previousState = base64ToUint8Array(existingRecord[0].data);
        Y.applyUpdate(serverDoc, previousState);
      }

      // 3. Apply the incoming update from the client
      const clientUpdate = base64ToUint8Array(record.payload);
      Y.applyUpdate(serverDoc, clientUpdate);

      // 4. Encode the newly merged full state to save in the DB
      const mergedState = Y.encodeStateAsUpdate(serverDoc);
      const mergedStateBase64 = uint8ArrayToBase64(mergedState);
      
      const serverHlc = hlcGenerator.now();

      // 5. Upsert into the Main Table
      await db.insert(fieldRecords).values({
        id: record.recordId,
        orgId: orgId,
        data: mergedStateBase64,
        hlc: serverHlc,
      }).onConflictDoUpdate({
        target: fieldRecords.id,
        set: { data: mergedStateBase64, hlc: serverHlc, updatedAt: new Date() }
      });

      // 6. Append to Delta Log (for other clients pulling)
      await db.insert(deltas).values({
        recordId: record.recordId,
        orgId: orgId,
        operation: 'UPDATE', 
        payload: { update: record.payload }, // Store the client's specific diff
        hlc: serverHlc,
      });

      const responsePayload = { id: record.id, serverHlc };
      syncedResults.push(responsePayload);

      // 7. Save Idempotency Key
      await db.insert(idempotencyKeys).values({
        key: record.id,
        response: responsePayload,
      });
    }

    return reply.send({ success: true, synced: syncedResults });
  });

  // PULL: Client asks for data it missed while offline
  fastify.get('/pull', async (request, reply) => {
    const orgId = (request as any).orgId;
    const lastPulledHlc = (request.query as any).lastPulledHlc || '0';

    const newDeltas = await db.select()
      .from(deltas)
      .where(and(eq(deltas.orgId, orgId), gt(deltas.hlc, lastPulledHlc)))
      .orderBy(deltas.hlc)
      .limit(1000);

    return reply.send({ success: true, deltas: newDeltas });
  });
}
