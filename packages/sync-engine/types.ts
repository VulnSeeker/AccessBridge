export type SyncOperation = 'CRDT_UPDATE' | 'DELETE';
export type SyncStatus = 'PENDING' | 'SYNCING' | 'FAILED' | 'CONFLICT';

export interface OutboxRecord {
  id: string; // The queue ID (crypto.randomUUID)
  recordId: string; // The ID of the specific form/record
  operation: SyncOperation;
  // We send Base64 encoded Yjs updates instead of raw JSON
  payload: string; 
  status: SyncStatus;
  retryCount: number;
  lastAttempt?: number;
  error?: string;
}

export interface SyncResponse {
  success: boolean;
  synced: { id: string; serverHlc: string }[];
}
