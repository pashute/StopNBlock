// Export of the blocked advertisers list to a file, opened in its own tab (export.html).
// A tab stays open while the save dialog is shown; the popup would close and stop the export.
// The folder is chosen first. The file must be directly inside that folder.

const EXPORT_HEADER = ["Advertiser", "Location", "Site", "Headline", "Summary"];
const EXPORT_NAME_KEY = "stopnblock.exportName";
const EXPORT_DEFAULT_NAME = "StopNBlock.csv";
const FOLDER_KEY = "folder";
const FILE_KEY = "csv";
const FILE_TYPES = [{ description: "Pipe-separated list", accept: { "text/csv": [".csv"] } }];

const chooseFolderButton = document.getElementById("chooseFolder");
const chooseFileButton = document.getElementById("chooseFile");
const exportButton = document.getElementById("exportList");
const currentFileEl = document.getElementById("currentFile");
const currentFolderEl = document.getElementById("currentFolder");
const statusEl = document.getElementById("status");

function setStatus(text) {
  statusEl.textContent = text;
}

function showCurrentFile() {
  currentFileEl.textContent = localStorage.getItem(EXPORT_NAME_KEY) || "none chosen";
}

// The folder name comes from the stored folder handle. The browser does not give the full path.
async function showCurrentFolder() {
  const folder = await loadHandle(FOLDER_KEY);
  currentFolderEl.textContent = folder ? folder.name : "none chosen";
  chooseFileButton.disabled = !folder;
  return folder;
}

showCurrentFile();
showCurrentFolder().catch((error) => setStatus(`Could not read the saved folder: ${error.message}`));

// The file handle cannot go in localStorage (it is not a string), so handles are kept in IndexedDB.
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

// The save dialog starts in the folder, but the user can still pick another one.
// So the chosen file is checked: it must be a direct child of the folder.
async function isDirectlyInFolder(folder, fileHandle) {
  const path = await folder.resolve(fileHandle);
  return path !== null && path.length === 1;
}

// Choosing a folder clears any file chosen earlier, since that file may be in another folder.
chooseFolderButton.addEventListener("click", async () => {
  try {
    const folder = await showDirectoryPicker({ mode: "readwrite" });
    await saveHandle(FOLDER_KEY, folder);
    await saveHandle(FILE_KEY, null);
    localStorage.removeItem(EXPORT_NAME_KEY);
    showCurrentFile();
    await showCurrentFolder();
    setStatus(`Folder chosen: ${folder.name}. Now choose the file.`);
  } catch (error) {
    if (error.name !== "AbortError") setStatus(`Could not choose a folder: ${error.message}`);
  }
});

chooseFileButton.addEventListener("click", async () => {
  try {
    const folder = await loadHandle(FOLDER_KEY);
    if (!folder) {
      setStatus("Choose a folder first.");
      return;
    }
    const handle = await showSaveFilePicker({
      suggestedName: localStorage.getItem(EXPORT_NAME_KEY) || EXPORT_DEFAULT_NAME,
      startIn: folder,
      types: FILE_TYPES
    });
    if (!(await isDirectlyInFolder(folder, handle))) {
      setStatus(`That file is not in the folder ${folder.name}. Choose a file in that folder.`);
      return;
    }
    await saveHandle(FILE_KEY, handle);
    localStorage.setItem(EXPORT_NAME_KEY, handle.name);
    showCurrentFile();
    setStatus(`File chosen: ${handle.name}`);
  } catch (error) {
    if (error.name !== "AbortError") setStatus(`Could not choose a file: ${error.message}`);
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
    const handle = await loadHandle(FILE_KEY);
    if (!handle) {
      setStatus("Choose a file first.");
      return;
    }
    let mode = await handle.queryPermission({ mode: "readwrite" });
    if (mode !== "granted") mode = await handle.requestPermission({ mode: "readwrite" });
    if (mode !== "granted") return; // denied: nothing is written and nothing is said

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
    setStatus(`Added ${fresh.length} row(s) to ${handle.name}.`);
  } catch (error) {
    setStatus(`Export failed: ${error.message}`);
  }
});
