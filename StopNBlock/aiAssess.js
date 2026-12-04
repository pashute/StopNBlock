// All AI code for StopNBlock: asks Gemini for the advertiser, site, headline and summary.
// Loaded by background.js with importScripts.
(() => {
  if (globalThis.aiAssess) return;

  const DEFAULT_MODEL = "gemini-2.5-flash-lite";
  const SUMMARY_TIMEOUT_MS = 15000;
  // Statuses that mean the key cannot use the stored model.
  const ACCESS_FAILED = [403, 404];

  // Storage is now built in, therefore a required permission
  async function hasStorage() {
    return chrome.permissions.contains({ permissions: ["storage"] });
  }

  // Finds a working Gemini model online: lists the models this key can use and picks a Flash model.
  async function findWorkingModel(key, signal) {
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

  function askModel(model, key, prompt, signal) {
    return fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" }
      }),
      signal
    });
  }

  // The only keywords the AI may return for "suspected".
  const SUSPECT_KEYWORDS = [
    "Lewd", "Violent", "Rival", "Religion", "Politics", "AI Figures", "AI Narrated",
    "Fake Product", "AI Video", "Advice", "Dubious", "Repeated", "Unscientific", "Opinion", "Revision"
  ];

  // Keeps only the words from the list, in the list's spelling. Any other word is dropped.
  function parseSuspected(value) {
    if (!Array.isArray(value)) return [];
    const found = value.map((word) => SUSPECT_KEYWORDS.find((k) => k.toLowerCase() === String(word).trim().toLowerCase()));
    return [...new Set(found.filter(Boolean))];
  }

  // The reply is JSON with six keys. If it is not JSON, the whole text is used as the summary.
  function parseReply(text) {
    try {
      const data = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
      const clean = (value) => (typeof value === "string" && value.trim() ? value.trim() : null);
      return {
        advertiser: clean(data.advertiser),
        location: clean(data.location),
        site: clean(data.site),
        headline: clean(data.headline),
        summary: clean(data.summary),
        suspected: parseSuspected(data.suspected)
      };
    } catch {
      return { advertiser: null, location: null, site: null, headline: null, summary: text.trim() || null, suspected: [] };
    }
  }

  // Returns { advertiser, site, headline, summary } or { summary: null, error }.
  // Returns { summary: null } when "Use AI" is off or there is no key.
  async function summarize(details) {
    if (!(await hasStorage())) return { summary: null };
    const { geminiKey, useAi = true, geminiModel } =
      await chrome.storage.local.get(["geminiKey", "useAi", "geminiModel"]);
    if (!geminiKey || !useAi) return { summary: null };

    // Both scraped texts go to the AI as JSON: the Ad Center popup and the YouTube ad overlay.
    const scraped = JSON.stringify({
      adCenterPopup: { paidForBy: details.advertiser, location: details.location },
      youtubeOverlay: { headline: details.headline, site: details.site, text: details.overlayText }
    }, null, 2);

    const prompt =
      "The text below is JSON, scraped from the Ad Center popup and the YouTube ad overlay.\n" +
      "Reply with JSON only, with six keys: advertiser, location, site, headline, summary, suspected.\n" +
      "\"advertiser\": the advertiser's name from \"paidForBy\". The words \"Paid for by\" are not part of " +
      "the name, so leave them out. For example, \"Paid for by Chesmint Ltd.\" gives \"Chesmint Ltd.\".\n" +
      "\"location\": the advertiser's location from the Ad Center popup. Otherwise null.\n" +
      "\"site\": the website (domain) of the advertiser or the ad, if one appears in the text. Otherwise null.\n" +
      "\"headline\": the ad's headline, short and clean.\n" +
      "\"summary\": a telegraphic headline of under 15 words saying what the ad is really promoting. " +
      "Mention known affiliations or doubtful claims. If a website is given, say what you know about it " +
      "from internal knowledge, without visiting that website.\n" +
      "\"suspected\": a list of keywords from this list that seem to match the ad: Lewd (explicit sexual " +
      "content or profanity), Violent, Rival, Religion, Politics, AI Figures, AI Narrated, Fake Product, " +
      "AI Video, Advice, Dubious, Repeated, Unscientific, Opinion, Revision. Use only these words, exactly as " +
      "written. Use an empty list if none seem to match.\n\n" + scraped;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), SUMMARY_TIMEOUT_MS);
    try {
      let model = geminiModel || DEFAULT_MODEL;
      let response = await askModel(model, geminiKey, prompt, controller.signal);
      if (ACCESS_FAILED.includes(response.status)) {
        // The stored or default model cannot be accessed: find a working one, store it, and use it.
        model = await findWorkingModel(geminiKey, controller.signal);
        await chrome.storage.local.set({ geminiModel: model });
        response = await askModel(model, geminiKey, prompt, controller.signal);
      }
      if (!response.ok) return { summary: null, error: `Gemini answered HTTP ${response.status}` };
      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      return parseReply(text);
    } catch (error) {
      return { summary: null, error: error.name === "AbortError" ? "no answer within 15 seconds" : error.message };
    } finally {
      clearTimeout(timer);
    }
  }

  globalThis.aiAssess = { summarize };
})();
