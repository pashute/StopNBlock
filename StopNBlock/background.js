importScripts("logger.js", "aiAssess.js"); // logger: log() and logError(); aiAssess: all AI code
const { APP_NAME, APP_VERSION, log, logError } = globalThis.logger;
const running = new Map();
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function setBadge(tabId, text) {
  await chrome.action.setBadgeText({ tabId, text });
  if (text) {
    await chrome.action.setBadgeBackgroundColor({ tabId, color: "#b3261e" });
  }
}

async function trigger(tab, source) {
  if (!tab?.id || !tab.url) return;
  // log("DEBUG", `[trigger] ${APP_NAME} v${APP_VERSION} triggered by ${source} on tab ${tab.id}`);

  const hostname = new URL(tab.url).hostname.toLowerCase();
  if (hostname !== "youtube.com" && !hostname.endsWith(".youtube.com")) {
    log("ERROR", "the active tab is not YouTube.");
    await setBadge(tab.id, "ERR");
    return;
  }
  if (running.has(tab.id)) return;

  const run = { finished: false, error: null, adInfo: null };
  running.set(tab.id, run);
  try {
    await setBadge(tab.id, "");
    await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      func: (source) => {
        globalThis.__stopNBlockStarted = false;
        globalThis.__stopNBlockSource = source;
      },
      args: [source]
    });

    const deadline = Date.now() + 100000;
    while (!run.finished && Date.now() < deadline) {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id, allFrames: true },
        files: ["logger.js", "content.js"]
      });
      if (!run.finished) await delay(500);
    }
    if (!run.finished) throw new Error("Timed out waiting for the ad-blocking flow.");
    if (run.error) throw new Error(run.error);
  } catch (error) {
    logError("the ad-blocking flow failed", error);
    await setBadge(tab.id, "ERR");
  } finally {
    running.delete(tab.id);
  }
}

chrome.commands.onCommand.addListener((command) => {
  if (command !== "trigger-stop-block") return;
  void (async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    await trigger(tab, "keyboard shortcut");
  })().catch((error) => logError("the keyboard shortcut failed", error));
});

const LIST_SIZE = 10;

// Storage is an optional permission: it is only ever requested from the popup.
async function hasStorage() {
  return chrome.permissions.contains({ permissions: ["storage"] });
}

// The advertiser name without the "Paid for by" wording.
function cleanAdvertiser(text) {
  return String(text ?? "").replace(/^\s*paid for by\s*/i, "").trim() || null;
}

// Called when Block is clicked. Without AI, the four fields come from the Ad Center popup and the
// overlay. The row is stored first (when "Store in list" is on). With AI, the AI's four fields
// replace those values in the same row.
async function recordBlock(details, tabId) {
  const overlay = running.get(tabId)?.adInfo ?? {};
  const granted = await hasStorage();
  const { storeAdvertisers, advertiserList = [] } = granted
    ? await chrome.storage.local.get(["storeAdvertisers", "advertiserList"])
    : {};
  const storing = granted && Boolean(storeAdvertisers);

  const entry = {
    id: crypto.randomUUID(),
    advertiser: cleanAdvertiser(details.advertiser),
    location: details.location ?? null,
    site: overlay.site ?? null,
    headline: overlay.headline ?? null,
    summary: null
  };
  if (storing) {
    const list = [entry, ...advertiserList.filter((item) => (item.advertiser ?? item.name) !== entry.advertiser)];
    await chrome.storage.local.set({ advertiserList: list.slice(0, LIST_SIZE) });
  }

  const result = await aiAssess.summarize({
    advertiser: details.advertiser,
    location: details.location,
    headline: overlay.headline,
    site: overlay.site,
    overlayText: overlay.overlayText
  });
  if (storing && (result.advertiser || result.location || result.site || result.headline || result.summary)) {
    const { advertiserList: current = [] } = await chrome.storage.local.get("advertiserList");
    const updated = current.map((item) => (item.id === entry.id
      ? {
        ...item,
        advertiser: result.advertiser || item.advertiser,
        location: result.location || item.location,
        site: result.site || item.site,
        headline: result.headline || item.headline,
        summary: result.summary || null
      }
      : item));
    await chrome.storage.local.set({ advertiserList: updated });
  }
  return result;
}

// What the user has switched on. Storage is "Not-needed" when neither the key nor the list is on.
async function settingsState() {
  const granted = await hasStorage();
  const stored = granted ? await chrome.storage.local.get(["geminiKey", "storeAdvertisers"]) : {};
  const aiKey = Boolean(stored.geminiKey);
  const storedList = Boolean(stored.storeAdvertisers);
  const permission = !aiKey && !storedList ? "Not-needed" : granted ? "Yes" : "No";
  return { aiKey, storedList, permission };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.source === "stopnblock" && message.type === "state") {
    void settingsState()
      .then(sendResponse)
      .catch(() => sendResponse(null));
    return true;
  }
  if (message?.source === "stopnblock" && message.type === "block-details") {
    void recordBlock(message.details, sender.tab?.id)
      .then(sendResponse)
      .catch((error) => sendResponse({ summary: null, error: error.message }));
    return true; // keep the channel open for the async reply
  }
  if (message?.source === "stopnblock" && message.type === "ad-info") {
    // Ad headline, site and overlay text, read from the YouTube player overlay.
    const run = running.get(sender.tab?.id);
    if (run) run.adInfo = message.info;
    return;
  }
  if (message?.source === "stopnblock" && message.type === "start") {
    // Sent by the popup's Start button.
    void chrome.tabs.get(message.tabId)
      .then((tab) => trigger(tab, "popup button"))
      .catch((error) => logError("the popup Start button failed", error));
    return;
  }
  const tabId = sender.tab?.id;
  const run = running.get(tabId);
  if (!run || message?.source !== "stopnblock") return;

  if (message.type === "ad-center-result" && sender.frameId !== 0) {
    chrome.tabs.sendMessage(tabId, message, { frameId: 0 }).catch((error) => {
      logError("could not notify the YouTube page", error);
    });
  } else if (message.type === "finished" && sender.frameId === 0) {
    run.error = message.error || null;
    run.finished = true;
  }
});
