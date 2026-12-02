import { 
  pgTable, 
  uuid, 
  varchar, 
  timestamp, 
  jsonb, 
  pgEnum, 
  index, 
  boolean 
} from 'drizzle-orm/pg-core';

// Enums ensure DB-level type safety
export const operationEnum = pgEnum('operation', ['INSERT', 'UPDATE', 'DELETE']);

// 1. Main Table
export const fieldRecords = pgTable('field_records', {
  id: uuid('id').primaryKey(),
  orgId: uuid('org_id').notNull(), // Multi-tenancy support
  data: jsonb('data').notNull(),
  hlc: varchar('hlc', { length: 64 }).notNull(),
  isDeleted: boolean('is_deleted').default(false).notNull(), // Soft delete for sync
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  // Indexes for fast sync lookups
  orgIdx: index('org_idx').on(table.orgId),
  updatedAtIdx: index('updated_at_idx').on(table.updatedAt),
}));

// 2. Delta Table (Append-only Sync Log)
export const deltas = pgTable('deltas', {
  id: uuid('id').primaryKey().defaultRandom(),
  recordId: uuid('record_id').notNull(),
  orgId: uuid('org_id').notNull(),
  operation: operationEnum('operation').notNull(),
  payload: jsonb('payload').notNull(),
  hlc: varchar('hlc', { length: 64 }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  // Critical for sync: Look up deltas by org and time
  orgCreatedAtIdx: index('org_created_at_idx').on(table.orgId, table.createdAt),
  recordIdIdx: index('record_id_idx').on(table.recordId),
}));

// 3. Idempotency Table
export const idempotencyKeys = pgTable('idempotency_keys', {
  key: varchar('key', { length: 255 }).primaryKey(),
  response: jsonb('response').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  // Auto-cleanup index for old keys (e.g., older than 24h)
  createdAtIdx: index('created_at_idx').on(table.createdAt),
}));
