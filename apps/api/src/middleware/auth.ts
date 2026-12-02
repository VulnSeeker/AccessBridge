import { FastifyRequest, FastifyReply } from 'fastify';

// In a real app, this verifies a JWT and extracts the user's Org ID
export async function authenticate(request: FastifyRequest, reply: FastifyReply) {
  const orgId = request.headers['x-org-id'] as string;
  const userId = request.headers['x-user-id'] as string;

  if (!orgId || !userId) {
    return reply.status(401).send({ error: 'Unauthorized: Missing Org or User ID' });
  }

  // Attach to request object for routes to use
  (request as any).orgId = orgId;
  (request as any).userId = userId;
}
