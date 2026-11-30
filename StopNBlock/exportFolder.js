// The export folder, kept in IndexedDB. A folder handle cannot go in localStorage.
// Loaded as a classic script by popup.html and dialog.html.
// The folder picker must run in a page that stays open (dialog.html), not in the popup.
(() => {
  if (globalThis.exportFolder) return;

  const DB_NAME = "stopnblock-export";
  const FOLDER_KEY = "folder";

  function openDb() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => request.result.createObjectStore("handles");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // The chosen folder handle, or null when none is set.
  async function load() {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const request = db.transaction("handles").objectStore("handles").get(FOLDER_KEY);
      request.onsuccess = () => resolve(request.result ?? null);
      request.onerror = () => reject(request.error);
    });
  }

  async function save(folder) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("handles", "readwrite");
      tx.objectStore("handles").put(folder, FOLDER_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  globalThis.exportFolder = { load, save };
})();
