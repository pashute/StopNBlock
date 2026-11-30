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
const exportButton = document.getElementById("exportList");
const folderLineEl = document.getElementById("folderLine");
const changeFolderButton = document.getElementById("changeFolder");

// The list and the export open in their own tabs: a folder picker or a save would otherwise
// close this popup.
listButton.addEventListener("click", () => {
  chrome.tabs.create({ url: chrome.runtime.getURL("ListUI.html") });
});
exportButton.addEventListener("click", () => {
  chrome.tabs.create({ url: chrome.runtime.getURL("export.html") });
});
changeFolderButton.addEventListener("click", () => {
  chrome.tabs.create({ url: chrome.runtime.getURL("export.html#choose") });
});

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

async function refresh() {
  const granted = await chrome.permissions.contains(PERMISSION);
  const stored = granted
    ? await chrome.storage.local.get(["geminiKey", "storeAdvertisers", "useAi"])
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

  const folder = await exportFolder.load();
  folderLineEl.textContent = `Export folder: ${folder ? folder.name : "not set"}`;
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

void showShortcut().catch((error) => setStatus(`Error: ${error.message}`));
void refresh().catch((error) => setStatus(`Error: ${error.message}`));
