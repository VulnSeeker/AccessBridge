import { useEffect } from 'react';
import { useSyncStore } from '../store/syncStore';
import { CloudOff, RefreshCw, CheckCircle2 } from 'lucide-react';

export function SyncStatusBanner() {
  const { isOnline, pendingCount, updateStatus } = useSyncStore();

  useEffect(() => {
    updateStatus();
    const interval = setInterval(updateStatus, 2000); // Poll every 2s for UI updates
    return () => clearInterval(interval);
  }, [updateStatus]);

  if (isOnline && pendingCount === 0) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-sm font-medium border border-emerald-200 shadow-sm">
        <CheckCircle2 className="w-4 h-4" />
        All data synced
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 p-4 bg-white border border-gray-200 rounded-xl shadow-md w-80">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${isOnline ? 'bg-blue-100 text-blue-600' : 'bg-orange-100 text-orange-600'}`}>
          {isOnline ? <RefreshCw className="w-5 h-5 animate-spin" /> : <CloudOff className="w-5 h-5" />}
        </div>
        <div>
          <h4 className="font-semibold text-gray-900">
            {isOnline ? 'Syncing Data...' : 'Offline Mode Active'}
          </h4>
          <p className="text-xs text-gray-500">
            {isOnline ? 'Uploading local changes' : 'Your changes will sync automatically when online.'}
          </p>
        </div>
      </div>
      
      {pendingCount > 0 && (
        <div className="bg-orange-50 rounded-lg p-3 border border-orange-100 flex justify-between items-center">
          <span className="text-sm font-medium text-orange-800">Pending Sync</span>
          <span className="bg-orange-200 text-orange-800 px-2 py-0.5 rounded-full text-xs font-bold">
            {pendingCount} items
          </span>
        </div>
      )}
    </div>
  );
}
