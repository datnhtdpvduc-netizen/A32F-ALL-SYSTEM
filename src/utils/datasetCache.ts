import { AvionicsDataset } from '../types/avionics';

const DB_NAME = 'a320_avionics_github_cache_v1';
const STORE_NAME = 'datasets';
const DB_VERSION = 1;

export interface CachedGitHubDatasetRecord {
  cacheKey: string;
  signatureSha: string;
  savedAt: number;
  sourceLabel: string;
  fileNames: string[];
  totalBytes: number;
  dataset: AvionicsDataset;
}

function openCacheDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'cacheKey' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB cache.'));
  });
}

export async function getCachedDataset(
  cacheKey: string
): Promise<CachedGitHubDatasetRecord | null> {
  try {
    const db = await openCacheDb();
    return await new Promise<CachedGitHubDatasetRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(cacheKey);
      req.onsuccess = () => resolve((req.result as CachedGitHubDatasetRecord) || null);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return null;
  }
}

export async function putCachedDataset(record: CachedGitHubDatasetRecord): Promise<void> {
  try {
    const db = await openCacheDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(record);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Non-fatal: cache write failure should not block rendering loaded dataset
  }
}

export async function clearAllCachedDatasets(): Promise<void> {
  try {
    const db = await openCacheDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Ignore errors
  }
}
