/**
 * Local IndexedDB binary vault (`maha_documents_db`) for PDFs & medical reports.
 * Keeps large files strictly on the user's device (zero Firebase Storage required on Spark Plan),
 * while text summaries and structured lab parameters sync cleanly in Firestore / app state.
 */

const DB_NAME = 'maha_documents_db';
const DB_VERSION = 1;
const STORE_NAME = 'files';

export interface StoredDocumentBlob {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
  savedAt: string;
}

function openDocumentsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this environment.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open maha_documents_db'));
  });
}

export async function saveDocumentBlobToIndexedDb(entry: StoredDocumentBlob): Promise<void> {
  try {
    const db = await openDocumentsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Graceful noop if IndexedDB is blocked in private browsing
  }
}

export async function getDocumentBlobFromIndexedDb(
  id: string
): Promise<StoredDocumentBlob | null> {
  try {
    const db = await openDocumentsDb();
    const res = await new Promise<StoredDocumentBlob | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve((req.result as StoredDocumentBlob | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return res;
  } catch {
    return null;
  }
}

export async function deleteDocumentBlobFromIndexedDb(id: string): Promise<void> {
  try {
    const db = await openDocumentsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Graceful noop
  }
}
