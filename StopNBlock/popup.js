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
const storageNoteEl = document.getElementById("storageNote");
const allowStorageButton = document.getElementById("allowStorage");
const listButton = document.getElementById("listButton");
const exportButton = document.getElementById("exportList");
const folderLineEl = document.getElementById("folderLine");
const changeFolderButton = document.getElementById("changeFolder");

listButton.addEventListener("click", () => {
  chrome.tabs.create({ url: chrome.runtime.getURL("ListUI.html") });
});

function setStatus(text) {
  statusEl.textContent = text;
}

// Change...: the folder dialog opens straight from this click.
changeFolderButton.addEventListener("click", async () => {
  try {
    const folder = await showDirectoryPicker({ mode: "readwrite" });
    await exportFolder.save(folder);
    setStatus(`Export folder set: ${folder.name}`);
    await refresh();
  } catch (error) {
    if (error.name !== "AbortError") setStatus(`Could not choose a folder: ${error.message}`);
  }
});

// Export...: the save dialog opens straight from this click. It starts in the export folder if one
// is set. The file is overwritten with all records.
exportButton.addEventListener("click", async () => {
  try {
    const folder = await exportFolder.load();
    const handle = await showSaveFilePicker({
      suggestedName: "StopNBlock.xlsx",
      startIn: folder ?? "documents",
      types: [{
        description: "Excel workbook",
        accept: { "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"] }
      }]
    });
    const { buffer, count } = await exportWorkbook.build();
    const writable = await handle.createWritable(); // a new write replaces the whole file
    await writable.write(buffer);
    await writable.close();
    setStatus(`Saved ${count} record(s) to ${handle.name}.`);
  } catch (error) {
    if (error.name !== "AbortError") setStatus(`Export failed: ${error.message}`);
  }
});

versionEl.textContent = `v${APP_VERSION}`;
// log("DEBUG", `[popup] ${APP_NAME} v${APP_VERSION} opened`);

// Check: these hosts were removed from the manifest, so none of them may be granted.
const REMOVED_ORIGINS = ["*://adsettings.google.com/*", "*://adssettings.google.com/*", "*://myadcenter.google.com/*"];
async function checkRemovedOrigins() {
  for (const origin of REMOVED_ORIGINS) {
    if (await chrome.permissions.contains({ origins: [origin] })) {
      log("WARN", `Removed permission is still granted: ${origin}`);
    }
  }
}
void checkRemovedOrigins().catch((error) => setStatus(`Error: ${error.message}`));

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

async function refresh() {
  const granted = await chrome.permissions.contains(PERMISSION);
  const stored = granted
    ? await chrome.storage.local.get(["geminiKey", "useAi", "geminiModel"])
    : {};
  const hasKey = Boolean(stored.geminiKey);

  // Without storage nothing can be saved or shown, so everything waits for "Allow storage".
  storageNoteEl.hidden = granted;
  for (const control of [startButton, setKeyButton, listButton, exportButton, changeFolderButton]) {
    control.disabled = !granted;
  }

  ledEl.classList.toggle("on", granted && hasKey);
  setKeyButton.textContent = hasKey ? "Change AI Key" : "Set AI Key";
  keyStatusEl.textContent = !granted
    ? "Allow storage first."
    : hasKey
      ? "Key saved on this computer only. It is not shared with anyone."
      : "No key saved. Summaries are skipped.";
  // "Use AI" is only available with a key. Without one it is disabled and off.
  useAiToggle.disabled = !granted || !hasKey;
  useAiToggle.checked = granted && hasKey && (stored.useAi ?? true);
  removeKeyButton.hidden = !(LOG_LEVEL === LogLevel.Debug && hasKey);

  const folder = granted ? await exportFolder.load() : null;
  folderLineEl.textContent = `Export folder: ${folder ? folder.name : "not set"}`;
}

allowStorageButton.addEventListener("click", async () => {
  const granted = await askForStorage();
  setStatus(granted ? "Storage allowed." : "Storage was not allowed, so StopNBlock cannot save anything.");
  await refresh();
});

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

void showShortcut().catch((error) => setStatus(`Error: ${error.message}`));
void refresh().catch((error) => setStatus(`Error: ${error.message}`));
