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

  // The keywords and their meanings come from keywords.yaml in the package. Read once.
  let keywordList = null;
  async function loadKeywords() {
    if (!keywordList) {
      try {
        const text = await (await fetch(chrome.runtime.getURL("keywords.yaml"))).text();
        keywordList = parseKeywordsYaml(text);
      } catch (error) {
        keywordList = [];
        globalThis.logger.log("WARN", "Keywords: keywords.yaml could not be read.", error.message);
      }
      if (keywordList.length === 0) {
        globalThis.logger.log("WARN", "Keywords: no keywords found in keywords.yaml. The AI gets no keyword list.");
      }
    }
    return keywordList;
  }

  // Reads the simple format used in keywords.yaml: "- keyword: X" then "  meaning: Y" (meaning may be empty).
  function parseKeywordsYaml(text) {
    const items = [];
    for (const line of text.split(/\r?\n/)) {
      const key = line.match(/^- keyword:\s*(.+?)\s*$/);
      const meaning = line.match(/^\s+meaning:\s*(.*?)\s*$/);
      if (key) items.push({ keyword: key[1], meaning: "" });
      else if (meaning && items.length) items[items.length - 1].meaning = meaning[1];
    }
    return items;
  }

  // Keeps only the words from the list, in the list's spelling. Any other word is dropped.
  function parseSuspected(value, keywords) {
    if (!Array.isArray(value)) return [];
    const found = value.map((word) =>
      keywords.find((k) => k.keyword.toLowerCase() === String(word).trim().toLowerCase())?.keyword);
    return [...new Set(found.filter(Boolean))];
  }

  // The reply is JSON with six keys. If it is not JSON, the whole text is used as the summary.
  function parseReply(text, keywords) {
    try {
      const data = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
      const clean = (value) => (typeof value === "string" && value.trim() ? value.trim() : null);
      return {
        advertiser: clean(data.advertiser),
        location: clean(data.location),
        site: clean(data.site),
        headline: clean(data.headline),
        summary: clean(data.summary),
        suspected: parseSuspected(data.suspected, keywords)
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

    const keywords = await loadKeywords();
    const keywordLines = keywords
      .map((k) => (k.meaning ? `${k.keyword} (${k.meaning})` : k.keyword))
      .join(", ");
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
      "The user installed this tool to avoid ads they find \n" +
      "inappropriate, offensive, disturbing, or of dubious value. " +
      "You are evaluating an ad the user decided to block \n" +
      "(requesting Google to stop delivering it). \n" +
      "Each keyword is a possibly perceived negative attribute of the ad, \n" +
      "which may have been part of the user's decision to block it. \n" +
      "Search your knowledge base or the internet for as mush as possible \n" +
      "about this advertisement and about this company's advertisements. \n" + 
      "Take your time since the ad is stopped with the video (but don't time out) \n" +
      "Each keyword comes with an explanation to clarify when it should be chosen. \n" +
      "The resulting \"suspected\" keyword array should contain any possible reasons \n" +
      "for the user's decision to block the ad. \n" +
      "But it should only contain keywords from the list. \n" +
      "Do not include the keyword explanations. \n" +
      "If none of the keywords fit this advertisement, return 'no keyword fit'.\n" +
      "The chosen keywords say nothing about the advertiser, \n" +
      "the ad itself or its content category. \n" +
      "A loud argument may be perceived by users as violence \n" +
      "while no restriction would be made to any audience of such content. \n" +
      "The same goes for the choice of clothing, \n" +
      "or the linguistic register of the narrative.\n\n" +
      "These are the Keywords with their explanations: \n" + 
      keywordLines + ".\n" +
      "These are the scraped details: \n\n" +
      scraped;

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
      if (!text) {
        const reason = data.candidates?.[0]?.finishReason ?? data.promptFeedback?.blockReason ?? "no reason given";
        globalThis.logger.log("WARN", "AI summary missing. Gemini sent no text.", `Reason: ${reason}`);
      }
      return parseReply(text, keywords);
    } catch (error) {
      return { summary: null, error: error.name === "AbortError" ? "no answer within 15 seconds" : error.message };
    } finally {
      clearTimeout(timer);
    }
  }

  globalThis.aiAssess = { summarize };
})();
