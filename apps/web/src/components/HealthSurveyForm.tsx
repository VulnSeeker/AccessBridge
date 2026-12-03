import { useYjsRecord } from '../hooks/useYjsRecord';
import { useSyncStore } from '../store/syncStore';

export function HealthSurveyForm() {
  // Use a static record ID for this demo. In a real app, this would come from a route param (e.g., /form/:id)
  const RECORD_ID = '123e4567-e89b-12d3-a456-426614174000'; 
  
  const { data, updateField } = useYjsRecord(RECORD_ID);
  const { updateStatus } = useSyncStore();

  const handleSave = () => {
    // Because Yjs saves locally instantly and queues the sync in the background,
    // we don't even need to do anything here except update the UI banner!
    updateStatus();
    alert('Saved to local CRDT! Watch the sync banner.');
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 max-w-xl">
      <h2 className="text-xl font-bold mb-1">Health Survey</h2>
      <p className="text-gray-500 mb-6 text-sm">Data is automatically saved locally as you type.</p>
      
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
          <input 
            type="text" 
            className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition"
            value={data.name || ''}
            onChange={e => updateField('name', e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Age</label>
            <input 
              type="number" 
              className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none transition"
              value={data.age || ''}
              onChange={e => updateField('age', e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
            <select 
              className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none transition"
              value={data.gender || 'Male'}
              onChange={e => updateField('gender', e.target.value)}
            >
              <option>Male</option>
              <option>Female</option>
              <option>Other</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Clinical Notes</label>
          <textarea 
            rows={3}
            className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none transition"
            value={data.notes || ''}
            onChange={e => updateField('notes', e.target.value)}
          />
        </div>
        <button 
          onClick={handleSave}
          className="w-full bg-brand-600 text-white py-2.5 rounded-lg font-medium hover:bg-brand-700 transition shadow-sm"
        >
          Confirm Record
        </button>
      </div>
    </div>
  );
}
