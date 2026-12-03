import { useEffect, useState } from 'react';
import { engine } from '../store/syncStore';
import { Y } from '@accessbridge/sync-engine/crdt'; // We'll expose Y from crdt.ts

export function useYjsRecord(recordId: string) {
  const crdtManager = engine.getCRDT();
  const doc = crdtManager.getDocument(recordId);
  const yMap = doc.getMap('formData');

  const [data, setData] = useState<Record<string, any>>(yMap.toJSON());

  useEffect(() => {
    // 1. Register this record with the sync engine so changes get queued
    engine.registerRecord(recordId);

    // 2. Observe changes from the CRDT (either local typing or remote syncs)
    const observer = () => {
      setData(yMap.toJSON());
    };

    yMap.observe(observer);
    
    // Initialize if empty
    if (yMap.size === 0) {
      yMap.set('name', '');
      yMap.set('age', '');
      yMap.set('notes', '');
    }

    return () => {
      yMap.unobserve(observer);
    };
  }, [recordId, yMap]);

  // Function to update data locally
  const updateField = (key: string, value: string) => {
    // Yjs automatically triggers the 'update' event which the SyncEngine catches
    yMap.set(key, value);
  };

  return { data, updateField };
}
