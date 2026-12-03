import * as Y from 'yjs';
import { IndexeddbPersistence } from 'y-indexeddb';

// Export Y so the frontend React hook can use it
export { Y };

export class CRDTManager {
  private docs: Map<string, Y.Doc> = new Map();
  private persistence: Map<string, IndexeddbPersistence> = new Map();

  /**
   * Get or create a Yjs document for a specific record.
   * Yjs will automatically persist this to IndexedDB.
   */
  public getDocument(recordId: string): Y.Doc {
    if (this.docs.has(recordId)) {
      return this.docs.get(recordId)!;
    }

    const doc = new Y.Doc();
    // Bind to IndexedDB so it saves locally automatically
    const persistence = new IndexeddbPersistence(`accessbridge-crdt-${recordId}`, doc);
    
    this.docs.set(recordId, doc);
    this.persistence.set(recordId, persistence);

    return doc;
  }

  /**
   * Apply a remote update received from the server.
   * Yjs handles the merging automatically.
   */
  public applyRemoteUpdate(recordId: string, base64Update: string): void {
    const doc = this.getDocument(recordId);
    const update = this.base64ToUint8Array(base64Update);
    // Mark origin as remote to prevent re-queueing
    Y.applyUpdate(doc, update, 'remote'); 
  }

  /**
   * Get the entire state of the document to send to the server.
   */
  public getStateAsUpdate(recordId: string): string {
    const doc = this.getDocument(recordId);
    const state = Y.encodeStateAsUpdate(doc);
    return this.uint8ArrayToBase64(state);
  }

  /**
   * Listen for local changes so we know when to push to the outbox.
   */
  public onLocalUpdate(recordId: string, callback: (base64Update: string) => void): void {
    const doc = this.getDocument(recordId);
    
    doc.on('update', (update: Uint8Array, origin: any) => {
      // If the update came from the network (server), we don't want to re-queue it
      if (origin === 'remote') return; 
      
      const base64Update = this.uint8ArrayToBase64(update);
      callback(base64Update);
    });
  }

  // --- Utilities for converting binary to Base64 for JSON transport ---

  private uint8ArrayToBase64(array: Uint8Array): string {
    let binary = '';
    const len = array.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(array[i]);
    }
    return btoa(binary);
  }

  private base64ToUint8Array(base64: string): Uint8Array {
    const binary_string = atob(base64);
    const len = binary_string.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binary_string.charCodeAt(i);
    }
    return bytes;
  }
}
