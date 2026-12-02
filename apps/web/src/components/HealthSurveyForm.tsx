import { useState } from 'react';
import { engine } from '../store/syncStore';
import { useSyncStore } from '../store/syncStore';

export function HealthSurveyForm() {
  const [formData, setFormData] = useState({ name: '', age: '', notes: '' });
  const { updateStatus } = useSyncStore();

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Queue locally using our Part 2 Sync Engine
    await engine.queueAction(
      crypto.randomUUID(), // Record ID
      'INSERT',
      { type: 'Health Survey', ...formData }
    );
    
    // Update the UI immediately
    updateStatus();
    alert('Saved locally! Watch the sync banner.');
    setFormData({ name: '', age: '', notes: '' });
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 max-w-xl">
      <h2 className="text-xl font-bold mb-1">Health Survey</h2>
      <p className="text-gray-500 mb-6 text-sm">Collect essential health data from the community</p>
      
      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
          <input 
            type="text" required
            className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition"
            value={formData.name}
            onChange={e => setFormData({...formData, name: e.target.value})}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Age</label>
            <input 
              type="number" required
              className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none transition"
              value={formData.age}
              onChange={e => setFormData({...formData, age: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
            <select className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none transition">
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
            value={formData.notes}
            onChange={e => setFormData({...formData, notes: e.target.value})}
          />
        </div>
        <button 
          type="submit"
          className="w-full bg-brand-600 text-white py-2.5 rounded-lg font-medium hover:bg-brand-700 transition shadow-sm"
        >
          Save Record Locally
        </button>
      </form>
    </div>
  );
}
