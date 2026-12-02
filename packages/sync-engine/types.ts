export type SyncOperation = 'INSERT' | 'UPDATE' | 'DELETE';
export type SyncStatus = 'PENDING' | 'SYNCING' | 'FAILED' | 'CONFLICT';

export interface OutboxRecord {
  id: string; // Client-generated UUID
  recordId: string; // The ID of the actual data record
  operation: SyncOperation;
  payload: Record<string, unknown>; // The data to sync
  hlc: string; // Hybrid Logical Clock timestamp
  status: SyncStatus;
  retryCount: number;
  lastAttempt?: number;
  error?: string;
}

export interface SyncResponse {
  success: boolean;
  synced: { id: string; serverHlc: string }[];
  conflicts?: unknown[];
}
