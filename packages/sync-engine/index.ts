import { SyncDatabase } from './db';
import { OutboxRecord, SyncResponse } from './types';
import { CRDTManager } from './crdt';

export class SyncEngine {
  private db: SyncDatabase;
  private crdt: CRDTManager;
  private isSyncing: boolean = false;
  private syncUrl: string;
  private nodeId: string;

  constructor(syncUrl: string, nodeId: string) {
    this.db = new SyncDatabase();
    this.crdt = new CRDTManager();
    this.syncUrl = syncUrl;
    this.nodeId = nodeId;

    window.addEventListener('online', () => this.triggerSync());
  }

  // Expose the CRDT manager so the UI can interact with it
  public getCRDT(): CRDTManager {
    return this.crdt;
  }

  /**
   * Hook this up in the UI: Call this when a user edits a form.
   * It will automatically queue the change for sync.
   */
  public registerRecord(recordId: string) {
    this.crdt.onLocalUpdate(recordId, async (base64Update) => {
      const queueItem: OutboxRecord = {
        id: crypto.randomUUID(),
        recordId,
        operation: 'CRDT_UPDATE',
        payload: base64Update,
        status: 'PENDING',
        retryCount: 0,
      };
      await this.db.addToQueue(queueItem);
      this.triggerSync();
    });
  }

  public async triggerSync() {
    if (this.isSyncing || !navigator.onLine) return;
    
    this.isSyncing = true;
    try {
      const pending = await this.db.getPending();
      if (pending.length === 0) return;

      const response = await fetch(this.syncUrl, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'X-Node-ID': this.nodeId
        },
        body: JSON.stringify({ records: pending }),
      });

      if (!response.ok) throw new Error(`Server error: ${response.status}`);

      const result: SyncResponse = await response.json();

      if (result.success && result.synced) {
        for (const syncedRecord of result.synced) {
          await this.db.removeFromQueue(syncedRecord.id);
        }
      }
    } catch (error) {
      console.error('Sync failed:', error);
      
      // Exponential backoff logic
      const pending = await this.db.getPending();
      for (const item of pending) {
        await this.db.updateStatus(item.id, 'FAILED', error instanceof Error ? error.message : 'Unknown error');
      }
      
      const maxRetries = Math.max(...pending.map(p => p.retryCount));
      if (maxRetries < 5) {
        setTimeout(() => this.triggerSync(), Math.pow(2, maxRetries) * 1000);
      }
    } finally {
      this.isSyncing = false;
    }
  }
}
