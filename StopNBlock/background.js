importScripts("logger.js"); // provides APP_NAME, APP_VERSION, log() and logError() (see logger.js)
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

const SUMMARY_TIMEOUT_MS = 15000;
const LIST_SIZE = 10;

// Storage is an optional permission: it is only ever requested from the popup.
async function hasStorage() {
  return chrome.permissions.contains({ permissions: ["storage"] });
}

// Asks Gemini which models this key can use and picks a Flash model (Flash-Lite first).
async function findModel(key, signal) {
  const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models", {
    headers: { "x-goog-api-key": key },
    signal
  });
  if (!response.ok) throw new Error(`model list answered HTTP ${response.status}`);
  const data = await response.json();
  const usable = (data.models || [])
    .filter((model) => model.supportedGenerationMethods?.includes("generateContent"))
    .map((model) => model.name.replace(/^models\//, ""))
    .filter((name) => /^gemini-.*flash/.test(name) && !/preview|exp|image|tts|live|thinking/.test(name));
  const pick = usable.find((name) => name.includes("flash-lite")) || usable[0];
  if (!pick) throw new Error("no Flash model is available for this key");
  return pick;
}

// Telegraphic headline from everything we know about the ad. Returns null when AI is off or there is no key.
async function summarize(details) {
  if (!(await hasStorage())) return { summary: null };
  const { geminiKey, useAi = true, geminiModel } =
    await chrome.storage.local.get(["geminiKey", "useAi", "geminiModel"]);
  if (!geminiKey || !useAi) return { summary: null };

  const facts = [
    `Advertiser: ${details.advertiser}`,
    details.location && `Advertiser location: ${details.location}`,
    details.headline && `Ad headline: ${details.headline}`,
    details.description && `Ad short description: ${details.description}`,
    details.site && `Website: ${details.site}`
  ].filter(Boolean).join("\n");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SUMMARY_TIMEOUT_MS);
  try {
    const model = geminiModel || await findModel(geminiKey, controller.signal);
    if (!geminiModel) await chrome.storage.local.set({ geminiModel: model });
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": geminiKey },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: "Using the information below, write a telegraphic informative headline (under 15 words) " +
                "saying what this ad is really promoting and who is behind it. Mention known affiliations " +
                "or doubtful claims. Reply with the headline only.\n\n" + facts
            }]
          }]
        }),
        signal: controller.signal
      }
    );
    if (!response.ok) {
      // A model that is gone or refused is forgotten, so the next run looks again.
      if (response.status === 404) await chrome.storage.local.remove("geminiModel");
      return { summary: null, error: `Gemini answered HTTP ${response.status}` };
    }
    const data = await response.json();
    return { summary: data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null };
  } catch (error) {
    return { summary: null, error: error.name === "AbortError" ? "no answer within 15 seconds" : error.message };
  } finally {
    clearTimeout(timer);
  }
}

// Called when Block is clicked. Stores the row first (when "Store in list" is on), then asks the AI
// and fills in the summary cell of that same row.
async function recordBlock(details, tabId) {
  const adInfo = running.get(tabId)?.adInfo ?? {};
  const full = { ...adInfo, ...details };
  const granted = await hasStorage();
  const { storeAdvertisers, advertiserList = [] } = granted
    ? await chrome.storage.local.get(["storeAdvertisers", "advertiserList"])
    : {};
  const storing = granted && Boolean(storeAdvertisers);

  const entry = {
    id: crypto.randomUUID(),
    name: full.advertiser,
    location: full.location ?? null,
    headline: full.headline ?? null,
    description: full.description ?? null,
    site: full.site ?? null,
    summary: null,
    time: new Date().toISOString()
  };
  if (storing) {
    const list = [entry, ...advertiserList.filter((item) => (item.name ?? item) !== entry.name)];
    await chrome.storage.local.set({ advertiserList: list.slice(0, LIST_SIZE) });
  }

  const result = await summarize(full);
  if (result.summary && storing) {
    const { advertiserList: current = [] } = await chrome.storage.local.get("advertiserList");
    const updated = current.map((item) => (item.id === entry.id ? { ...item, summary: result.summary } : item));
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
    // Ad headline, short description and site, read from the YouTube player overlay.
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
