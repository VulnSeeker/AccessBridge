import { openDB, IDBPDatabase } from 'idb';
import { OutboxRecord } from './types';

const DB_NAME = 'accessbridge-sync-db';
const DB_VERSION = 1;
const OUTBOX_STORE = 'outbox';

export class SyncDatabase {
  private dbPromise: Promise<IDBPDatabase>;

  constructor() {
    this.dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(OUTBOX_STORE)) {
          const store = db.createObjectStore(OUTBOX_STORE, { keyPath: 'id' });
          // Create an index so we can quickly find items by their sync status
          store.createIndex('by-status', 'status');
        }
      },
    });
  }

  async addToQueue(record: OutboxRecord): Promise<void> {
    const db = await this.dbPromise;
    await db.add(OUTBOX_STORE, record);
  }

  async getPending(): Promise<OutboxRecord[]> {
    const db = await this.dbPromise;
    return db.getAllFromIndex(OUTBOX_STORE, 'by-status', 'PENDING');
  }

  async updateStatus(id: string, status: OutboxRecord['status'], error?: string): Promise<void> {
    const db = await this.dbPromise;
    const tx = db.transaction(OUTBOX_STORE, 'readwrite');
    const record = await tx.store.get(id);
    
    if (record) {
      record.status = status;
      record.retryCount += 1;
      record.lastAttempt = Date.now();
      if (error) record.error = error;
      await tx.store.put(record);
    }
    await tx.done;
  }

  async removeFromQueue(id: string): Promise<void> {
    const db = await this.dbPromise;
    await db.delete(OUTBOX_STORE, id);
  }
}
