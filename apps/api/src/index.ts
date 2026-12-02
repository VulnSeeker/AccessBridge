import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import { env } from '@accessbridge/config';
import { syncRoutes } from './routes/sync';
import { healthRoutes } from './routes/health';

const fastify = Fastify({
  logger: {
    level: env.NODE_ENV === 'development' ? 'debug' : 'info',
    transport: env.NODE_ENV === 'development' ? { target: 'pino-pretty' } : undefined,
  },
  trustProxy: true,
});

async function bootstrap() {
  // Security
  await fastify.register(helmet);
  await fastify.register(cors, { origin: true }); // Configure this for production domains
  
  // Rate Limiting to prevent DDoS on sync endpoints
  await fastify.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
  });

  // Routes
  await fastify.register(healthRoutes, { prefix: '/api/health' });
  await fastify.register(syncRoutes, { prefix: '/api/sync' });

  // Global Error Handler
  fastify.setErrorHandler((error, request, reply) => {
    fastify.log.error(error);
    reply.status(error.statusCode || 500).send({
      success: false,
      message: error.message || 'Internal Server Error',
    });
  });

  try {
    await fastify.listen({ port: env.PORT, host: '0.0.0.0' });
    console.log(`🚀 API running on http://localhost:${env.PORT}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

bootstrap();
