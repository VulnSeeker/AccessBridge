import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { env } from '@accessbridge/config';
import * as schema from './schema';

// Enterprise connection pooling configuration
const client = postgres(env.DATABASE_URL, {
  max: 10, // Max connections in pool
  idle_timeout: 20, // Close idle connections after 20s
  connect_timeout: 10,
});

export const db = drizzle(client, { schema });

// Graceful shutdown to prevent Postgres connection leaks
export async function closeDbConnection() {
  console.log('Closing database connection...');
  await client.end();
  console.log('Database connection closed.');
}

process.on('SIGINT', async () => {
  await closeDbConnection();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await closeDbConnection();
  process.exit(0);
});
