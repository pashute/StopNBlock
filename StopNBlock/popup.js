const { APP_NAME, APP_VERSION, LogLevel, LOG_LEVEL } = globalThis.logger; // loaded by popup.html before this file

const PERMISSION = { permissions: ["storage"] };

const versionEl = document.getElementById("version");
const shortcutEl = document.getElementById("shortcut");
const startButton = document.getElementById("start");
const statusEl = document.getElementById("status");
const ledEl = document.getElementById("led");
const setKeyButton = document.getElementById("setKey");
const keyForm = document.getElementById("keyForm");
const keyInput = document.getElementById("keyInput");
const saveKeyButton = document.getElementById("saveKey");
const keyStatusEl = document.getElementById("keyStatus");
const useAiToggle = document.getElementById("useAiToggle");
const removeKeyButton = document.getElementById("removeKey");
const reloadButton = document.getElementById("reloadButton");
const storeToggle = document.getElementById("storeToggle");
const listButton = document.getElementById("listButton");
const foldMark = document.getElementById("foldMark");
const listArea = document.getElementById("listArea");
const clearListButton = document.getElementById("clearList");
const exportButton = document.getElementById("exportList");
const listEl = document.getElementById("list");

function setStatus(text) {
  statusEl.textContent = text;
}

versionEl.textContent = `v${APP_VERSION}`;
// log("DEBUG", `[popup] ${APP_NAME} v${APP_VERSION} opened`);

async function showShortcut() {
  const commands = await chrome.commands.getAll();
  const shortcut = commands.find((command) => command.name === "trigger-stop-block")?.shortcut;
  shortcutEl.innerHTML = shortcut
    ? `or press <kbd>${shortcut}</kbd> on a disturbing ad.`
    : `No shortcut set. Set one at chrome://extensions/shortcuts`;
}

// Chrome only shows the permission prompt when the request is made straight from the click,
// so this is called first in each handler, with no await before it.
function askForStorage() {
  return chrome.permissions.request(PERMISSION);
}

function cell(text) {
  const td = document.createElement("td");
  td.textContent = text || "-";
  return td;
}

// Table of the last 10 blocked advertisers. Older entries were plain names.
function renderList(entries) {
  listEl.innerHTML = "";
  const head = document.createElement("tr");
  for (const title of ["Name", "Location", "Ad headline", "Short desc", "Site", "Summary"]) {
    const th = document.createElement("th");
    th.textContent = title;
    head.appendChild(th);
  }
  listEl.appendChild(head);

  if (entries.length === 0) {
    const row = document.createElement("tr");
    const td = cell("Nothing stored yet.");
    td.colSpan = 6;
    row.appendChild(td);
    listEl.appendChild(row);
    return;
  }
  for (const entry of entries) {
    const item = typeof entry === "string" ? { name: entry } : entry;
    const row = document.createElement("tr");
    row.append(
      cell(item.name ?? item.advertiser),
      cell(item.location),
      cell(item.headline),
      cell(item.description),
      cell(item.site),
      cell(item.summary)
    );
    listEl.appendChild(row);
  }
}

async function refresh() {
  const granted = await chrome.permissions.contains(PERMISSION);
  const stored = granted
    ? await chrome.storage.local.get(["geminiKey", "storeAdvertisers", "advertiserList", "useAi"])
    : {};
  const hasKey = Boolean(stored.geminiKey);

  ledEl.classList.toggle("on", hasKey);
  setKeyButton.textContent = hasKey ? "Change AI Key" : "Set AI Key";
  keyStatusEl.textContent = hasKey
    ? "Key saved on this computer only. It is not shared with anyone."
    : "No key saved. Summaries are skipped.";
  // "Use AI" is only available with a key. Without one it is disabled and off.
  useAiToggle.disabled = !hasKey;
  useAiToggle.checked = hasKey && (stored.useAi ?? true);
  removeKeyButton.hidden = !(LOG_LEVEL === LogLevel.Debug && hasKey);
  storeToggle.checked = granted && Boolean(stored.storeAdvertisers);
  renderList(stored.advertiserList || []);
}

// A red ERR on the active tab means the last run failed, or debug mode is on: offer a refresh.
async function showRefreshButton() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const badge = tab?.id ? await chrome.action.getBadgeText({ tabId: tab.id }) : "";
  reloadButton.hidden = !(LOG_LEVEL === LogLevel.Debug || badge === "ERR");
}

reloadButton.addEventListener("click", () => {
  chrome.runtime.reload();
});

startButton.addEventListener("click", async () => {
  startButton.disabled = true;
  setStatus("Starting...");
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) {
      setStatus("No active tab found.");
      return;
    }
    // log("DEBUG", `[popup] start pressed on tab ${tab.id}`);
    await chrome.runtime.sendMessage({ source: "stopnblock", type: "start", tabId: tab.id });
    setStatus("Started. Check the YouTube tab's console (F12) for progress.");
  } catch (error) {
    setStatus(`Could not start: ${error.message}`);
  } finally {
    startButton.disabled = false;
  }
});

setKeyButton.addEventListener("click", () => {
  keyForm.hidden = !keyForm.hidden;
  if (!keyForm.hidden) keyInput.focus();
});

saveKeyButton.addEventListener("click", async () => {
  const key = keyInput.value.trim();
  if (!key) return;
  if (!(await askForStorage())) {
    keyStatusEl.textContent = "Storage permission was refused, so the key was not saved.";
    return;
  }
  await chrome.storage.local.set({ geminiKey: key, useAi: true });
  await chrome.storage.local.remove("geminiModel");
  keyInput.value = "";
  keyForm.hidden = true;
  await refresh();
});

removeKeyButton.addEventListener("click", async () => {
  await chrome.storage.local.remove(["geminiKey", "geminiModel"]);
  await chrome.storage.local.set({ useAi: false });
  await refresh();
});

useAiToggle.addEventListener("change", async () => {
  if (!(await chrome.permissions.contains(PERMISSION))) return;
  await chrome.storage.local.set({ useAi: useAiToggle.checked });
  await refresh();
});

storeToggle.addEventListener("change", async () => {
  if (storeToggle.checked) {
    const granted = await askForStorage();
    setStatus(granted ? "Storage permission: granted." : "Storage permission: not granted.");
    if (!granted) {
      storeToggle.checked = false;
      return;
    }
  }
  if (await chrome.permissions.contains(PERMISSION)) {
    await chrome.storage.local.set({ storeAdvertisers: storeToggle.checked });
  }
  await refresh();
});

listButton.addEventListener("click", async () => {
  listArea.hidden = !listArea.hidden;
  foldMark.textContent = listArea.hidden ? "v" : "^";
  if (!listArea.hidden) await refresh();
});

clearListButton.addEventListener("click", async () => {
  if (!(await chrome.permissions.contains(PERMISSION))) return;
  await chrome.storage.local.set({ advertiserList: [] });
  await refresh();
});

// ---- Export to a file (File System Access API) ----

const EXPORT_HEADER = ["Time", "Name", "Location", "Ad headline", "Short desc", "Site", "Summary"];
const EXPORT_NAME_KEY = "stopnblock.exportName";
const EXPORT_DEFAULT_NAME = "StopNBlock.csv";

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
  return [item.time, item.name ?? item.advertiser, item.location, item.headline,
    item.description, item.site, item.summary];
}

exportButton.addEventListener("click", async () => {
  // Chrome needs the picker and the permission prompt to start straight from this click.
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

void showShortcut().catch((error) => setStatus(`Error: ${error.message}`));
void refresh().catch((error) => setStatus(`Error: ${error.message}`));
void showRefreshButton().catch((error) => setStatus(`Error: ${error.message}`));
