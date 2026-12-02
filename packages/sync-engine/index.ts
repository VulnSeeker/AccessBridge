import { HLC } from './hlc';
import { SyncDatabase } from './db';
import { OutboxRecord, SyncResponse, SyncOperation } from './types';

export class SyncEngine {
  private db: SyncDatabase;
  private hlc: HLC;
  private isSyncing: boolean = false;
  private syncUrl: string;
  private nodeId: string;

  constructor(syncUrl: string, nodeId: string) {
    this.db = new SyncDatabase();
    this.hlc = new HLC(nodeId);
    this.syncUrl = syncUrl;
    this.nodeId = nodeId;

    // Auto-sync when internet returns
    window.addEventListener('online', () => this.triggerSync());
  }

  // 1. Queue an action locally
  public async queueAction(recordId: string, operation: SyncOperation, data: Record<string, unknown>) {
    const record: OutboxRecord = {
      id: crypto.randomUUID(), // Idempotency key
      recordId,
      operation,
      payload: data,
      hlc: this.hlc.now(), // Stamp with local time
      status: 'PENDING',
      retryCount: 0,
    };

    await this.db.addToQueue(record);
    this.triggerSync(); // Fire and forget
  }

  // 2. The Core Sync Loop
  public async triggerSync() {
    if (this.isSyncing || !navigator.onLine) return;
    
    this.isSyncing = true;
    try {
      const pending = await this.db.getPending();
      if (pending.length === 0) return;

      // Batch upload
      const response = await fetch(this.syncUrl, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'X-Node-ID': this.nodeId // For server HLC tracking
        },
        body: JSON.stringify({ records: pending }),
      });

      if (!response.ok) throw new Error(`Server error: ${response.status}`);

      const result: SyncResponse = await response.json();

      // Process success
      if (result.success && result.synced) {
        for (const syncedRecord of result.synced) {
          await this.db.removeFromQueue(syncedRecord.id);
          // Update local HLC based on the server's timestamp
          this.hlc.receive(syncedRecord.serverHlc);
        }
      }

      // Handle conflicts (if any)
      if (result.conflicts && result.conflicts.length > 0) {
        // Move to conflict resolution UI (Part 4)
        console.warn('Conflicts detected:', result.conflicts);
      }

    } catch (error) {
      console.error('Sync failed:', error);
      
      // Exponential Backoff for retries
      const pending = await this.db.getPending();
      for (const item of pending) {
        await this.db.updateStatus(item.id, 'FAILED', error instanceof Error ? error.message : 'Unknown error');
      }
      
      // Retry after 5 seconds * (number of failed attempts)
      const maxRetries = Math.max(...pending.map(p => p.retryCount));
      if (maxRetries < 5) {
        setTimeout(() => this.triggerSync(), Math.pow(2, maxRetries) * 1000);
      }
    } finally {
      this.isSyncing = false;
    }
  }

  public async getPendingCount(): Promise<number> {
    const pending = await this.db.getPending();
    return pending.length;
  }
}
