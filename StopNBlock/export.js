// Export of the blocked advertisers list to a file, opened in its own tab (export.html).
// A tab stays open while the export runs; the popup would close and stop it.
// The folder is chosen with a folder picker. The file is StopNBlock.csv inside that folder,
// created or appended by name. No save dialog is shown.

const EXPORT_HEADER = ["Advertiser", "Location", "Site", "Headline", "Summary"];
const EXPORT_FILE_NAME = "StopNBlock.csv";
const FOLDER_KEY = "folder";

const chooseFolderButton = document.getElementById("chooseFolder");
const currentFolderEl = document.getElementById("currentFolder");
const currentPathEl = document.getElementById("currentPath");
const exportButton = document.getElementById("exportList");
const statusEl = document.getElementById("status");

function setStatus(text) {
  statusEl.textContent = text;
}

// Shows the folder and the path used for export. The browser gives only the folder name,
// not the full folder path, so the path is shown as folder name + file name.
async function showState() {
  const folder = await loadHandle(FOLDER_KEY);
  currentFolderEl.textContent = folder ? folder.name : "none chosen";
  currentPathEl.textContent = folder ? `${folder.name}\\${EXPORT_FILE_NAME}` : "none (choose a folder first)";
  return folder;
}

// The folder handle is kept in IndexedDB, because a handle cannot go in localStorage.
function openHandleDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("stopnblock-export", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("handles");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function loadHandle(key) {
  const db = await openHandleDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction("handles").objectStore("handles").get(key);
    request.onsuccess = () => resolve(request.result ?? null);
    request.onerror = () => reject(request.error);
  });
}

async function saveHandle(key, value) {
  const db = await openHandleDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("handles", "readwrite");
    tx.objectStore("handles").put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

chooseFolderButton.addEventListener("click", async () => {
  try {
    const folder = await showDirectoryPicker({ mode: "readwrite" });
    await saveHandle(FOLDER_KEY, folder);
    await showState();
    setStatus(`Folder chosen: ${folder.name}`);
  } catch (error) {
    if (error.name !== "AbortError") setStatus(`Could not choose a folder: ${error.message}`);
  }
});

// One pipe-separated line ("|"). A value containing a pipe or a quote is wrapped in quotes,
// with its inner quotes doubled. Line breaks inside a value become spaces.
function exportField(value) {
  const text = String(value ?? "").replace(/\r?\n|\r/g, " ");
  return /["|]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function exportLine(values) {
  return values.map(exportField).join("|");
}

function entryValues(entry) {
  const item = typeof entry === "string" ? { name: entry } : entry;
  return [item.advertiser ?? item.name, item.location, item.site, item.headline, item.summary];
}

exportButton.addEventListener("click", async () => {
  try {
    const folder = await loadHandle(FOLDER_KEY);
    if (!folder) {
      setStatus("Choose a folder first.");
      return;
    }
    let mode = await folder.queryPermission({ mode: "readwrite" });
    if (mode !== "granted") mode = await folder.requestPermission({ mode: "readwrite" });
    if (mode !== "granted") return; // denied: nothing is written and nothing is said

    // Creates StopNBlock.csv in the folder if it does not exist yet; otherwise opens it for appending.
    const handle = await folder.getFileHandle(EXPORT_FILE_NAME, { create: true });

    const { advertiserList = [] } = await chrome.storage.local.get("advertiserList");
    const rows = advertiserList.map((entry) => exportLine(entryValues(entry)));
    const file = await handle.getFile();
    const existing = await file.text();
    const existingLines = new Set(existing.split(/\r?\n/));
    const fresh = rows.filter((row) => !existingLines.has(row));
    const hasHeader = existing.trim() !== "";
    const lines = hasHeader ? fresh : [exportLine(EXPORT_HEADER), ...fresh];
    if (lines.length === 0) {
      setStatus("Nothing new to add.");
      return;
    }

    // Append: start at the end of the existing file, adding a newline first if it lacks one.
    const prefix = existing === "" || existing.endsWith("\n") ? "" : "\n";
    const writable = await handle.createWritable({ keepExistingData: true });
    await writable.seek(file.size);
    await writable.write(prefix + lines.join("\n") + "\n");
    await writable.close();
    setStatus(`Added ${fresh.length} row(s) to ${folder.name}\\${EXPORT_FILE_NAME}.`);
  } catch (error) {
    setStatus(`Export failed: ${error.message}`);
  }
});

showState().catch((error) => setStatus(`Could not read the saved folder: ${error.message}`));
