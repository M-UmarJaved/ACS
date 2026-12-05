// Tiny IndexedDB cache for the last successful database load.
// Lets the app open instantly with yesterday's figures while fresh data downloads
// in the background (the Neon database is far away, so a full load can take a minute).

const DB_NAME = 'acs-school-cache';
const STORE = 'snapshots';
const KEY = 'live-v1';

function openDb() {
    return new Promise((resolve, reject) => {
        if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB unavailable'));
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => req.result.createObjectStore(STORE);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}

export async function readLiveSnapshot() {
    try {
        const db = await openDb();
        return await new Promise((resolve) => {
            const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(KEY);
            req.onsuccess = () => resolve(req.result?.results || null);
            req.onerror = () => resolve(null);
        });
    } catch {
        return null;
    }
}

export async function writeLiveSnapshot(results) {
    try {
        const db = await openDb();
        await new Promise((resolve) => {
            const tx = db.transaction(STORE, 'readwrite');
            tx.objectStore(STORE).put({ savedAt: Date.now(), results }, KEY);
            tx.oncomplete = resolve;
            tx.onerror = resolve;
        });
    } catch {
        // Cache is best-effort only
    }
}
