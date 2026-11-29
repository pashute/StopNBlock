// Export of the blocked advertisers list to a file, opened in its own tab (export.html).
// A tab stays open while the save dialog is shown; the popup would close and stop the export.

const EXPORT_HEADER = ["Advertiser", "Location", "Site", "Headline", "Summary"];
const EXPORT_NAME_KEY = "stopnblock.exportName";
const EXPORT_DEFAULT_NAME = "StopNBlock.csv";

const exportButton = document.getElementById("exportList");
const chooseButton = document.getElementById("chooseFile");
const currentFileEl = document.getElementById("currentFile");
const statusEl = document.getElementById("status");

function setStatus(text) {
  statusEl.textContent = text;
}

function showCurrentFile() {
  currentFileEl.textContent = localStorage.getItem(EXPORT_NAME_KEY) || "none chosen";
}

showCurrentFile();

// Always opens the save dialog, so the file can be changed at any time.
chooseButton.addEventListener("click", async () => {
  try {
    const handle = await showSaveFilePicker({
      suggestedName: localStorage.getItem(EXPORT_NAME_KEY) || EXPORT_DEFAULT_NAME,
      types: [{ description: "Pipe-separated list", accept: { "text/csv": [".csv"] } }]
    });
    await saveHandle(handle);
    localStorage.setItem(EXPORT_NAME_KEY, handle.name);
    showCurrentFile();
    setStatus(`File chosen: ${handle.name}`);
  } catch (error) {
    if (error.name !== "AbortError") setStatus(`Could not choose a file: ${error.message}`);
  }
});

// The file handle cannot go in localStorage (it is not a string), so it is kept in IndexedDB.
function openHandleDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("stopnblock-export", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("handles");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function loadHandle() {
  const db = await openHandleDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction("handles").objectStore("handles").get("csv");
    request.onsuccess = () => resolve(request.result ?? null);
    request.onerror = () => reject(request.error);
  });
}

async function saveHandle(handle) {
  const db = await openHandleDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("handles", "readwrite");
    tx.objectStore("handles").put(handle, "csv");
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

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
    let handle = await loadHandle();
    if (handle) {
      let mode = await handle.queryPermission({ mode: "readwrite" });
      if (mode !== "granted") mode = await handle.requestPermission({ mode: "readwrite" });
      if (mode !== "granted") return; // denied: nothing is written and nothing is said
    } else {
      try {
        handle = await showSaveFilePicker({
          suggestedName: localStorage.getItem(EXPORT_NAME_KEY) || EXPORT_DEFAULT_NAME,
          types: [{ description: "Pipe-separated list", accept: { "text/csv": [".csv"] } }]
        });
      } catch (error) {
        if (error.name !== "AbortError") setStatus(`Could not choose a file: ${error.message}`);
        return; // cancelled: nothing is written and nothing is said
      }
      await saveHandle(handle);
      localStorage.setItem(EXPORT_NAME_KEY, handle.name);
    }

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
