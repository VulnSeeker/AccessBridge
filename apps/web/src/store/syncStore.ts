import { create } from 'zustand';
import { SyncEngine } from '@accessbridge/sync-engine';

// Initialize the engine (pointing to our Fastify backend)
export const engine = new SyncEngine('http://localhost:3000/api/sync/push', 'client-node-1');

interface SyncState {
  isOnline: boolean;
  pendingCount: number;
  isSyncing: boolean;
  updateStatus: () => Promise<void>;
}

export const useSyncStore = create<SyncState>((set) => ({
  isOnline: navigator.onLine,
  pendingCount: 0,
  isSyncing: false,
  updateStatus: async () => {
    const count = await engine.getPendingCount();
    set({ 
      pendingCount: count, 
      isOnline: navigator.onLine,
      isSyncing: count > 0 && navigator.onLine
    });
  },
}));

// Listen for network changes globally
window.addEventListener('online', () => useSyncStore.setState({ isOnline: true }));
window.addEventListener('offline', () => useSyncStore.setState({ isOnline: false }));
