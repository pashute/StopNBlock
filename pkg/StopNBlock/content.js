(() => {
  // logger.js is injected before this file and provides log().
  const { APP_NAME, APP_VERSION, log, logError } = globalThis.logger;

  if (globalThis.__stopNBlockStarted) return;
  globalThis.__stopNBlockStarted = true;

  const triggerSource = globalThis.__stopNBlockSource || "unknown";
  const frameKind = window === window.top ? "top frame" : "sub-frame";

  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const visible = (element) => element && element.getClientRects().length > 0 &&
    getComputedStyle(element).visibility !== "hidden";

  function describe(element) {
    if (!element) return null;
    return {
      tag: element.tagName,
      text: (element.textContent || "").trim().slice(0, 80),
      html: element.outerHTML.slice(0, 300)
    };
  }

  // Collects every element, including inside open shadow roots.
  function allElements(root = document, found = []) {
    for (const element of root.querySelectorAll("*")) {
      found.push(element);
      if (element.shadowRoot) allElements(element.shadowRoot, found);
    }
    return found;
  }



  // Ad headline and website, read from the YouTube player's ad overlay.
  // The website comes from the "Visit site" control: a domain in its link, its label or its title.
    function adOverlay() {
    const player = document.querySelector("#movie_player") || document;
    const domainOf = (text) => {
      const match = String(text || "").match(/(?:https?:\/\/)?((?:[a-z0-9-]+\.)+[a-z]{2,})(?=[\/?#:\s]|$)/i);
      // A label such as "blogstay22.comVisit" joins the site to the word "Visit": strip that suffix.
      return match && !/youtube\.com|google\./i.test(match[1]) ? match[1].toLowerCase().replace(/(\.[a-z]{2,})visit$/, "$1") : null;
    };
    const lines = (player.innerText || "").split("\n").map((line) => line.trim())
      .filter((line) => line && !/^(ad|sponsored|advertisement|visit site|skip)$/i.test(line) && !/^\d+:\d+/.test(line));
    // Only short labels count, so a large container that happens to contain the word "visit" is not picked.
    const visit = [...player.querySelectorAll("a, button, [role='button'], div, span")]
      .find((element) => {
        const label = `${element.textContent || ""} ${element.getAttribute("aria-label") || ""}`.trim();
        return label.length <= 60 && /visit/i.test(label);
      });
    let site = null;
    if (visit) {
      const anchor = visit.closest("a[href]") || visit.querySelector("a[href]");
      const values = [anchor?.href, visit.getAttribute("href"), visit.getAttribute("aria-label"),
        visit.getAttribute("title"), visit.textContent];
      site = values.map(domainOf).find(Boolean) ?? null;
    }
    // No domain from the "Visit" control: a line that is only a website is taken as the site.
    if (!site) {
      const websiteLine = lines.find((line) => /^(https?:\/\/)?(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}\/?$/i.test(line));
      site = websiteLine ? domainOf(websiteLine) : null;
    }
    return {
      headline: lines.find((line) => !domainOf(line)) ?? null,
      site,
      overlayText: lines.slice(0, 6).join(" | ").slice(0, 300),
      visitHtml: visit ? visit.outerHTML.slice(0, 300) : null
    };
  }

  // Start of the visible text of the About this ad / Ad Center frame.
  function pageSummary() {
    return (document.body?.innerText || "").replace(/\s+/g, " ").trim().slice(0, 300);
  }

  // Value next to a row label such as "Advertiser" or "Location" in the About this advertiser panel.
  function rowValue(label) {
    const labelElement = [...document.querySelectorAll("div")].find((element) =>
      element.childElementCount === 0 && element.textContent.trim() === label
    );
    return labelElement?.nextElementSibling?.textContent.trim() || null;
  }


  async function waitForElement(find, description, timeout = 15000) {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
      const element = find();
      if (element) return element;
      await delay(200);
    }
    throw new Error(`Timed out waiting for ${description}.`);
  }

  function findByText(labels, root = document) {
    const names = labels.map((label) => label.toLowerCase());
    return [...root.querySelectorAll('button, [role="button"], input[type="button"]')]
      .find((element) => {
        const values = [element.textContent, element.getAttribute("aria-label"), element.value];
        return visible(element) && values.some((value) =>
          value && names.includes(value.trim().toLowerCase())
        );
      });
  }

  function adCenterFrame() {
    return [...document.querySelectorAll("iframe")].find((frame) =>
      visible(frame) && /youtube\.com\/aboutthisad/i.test(frame.src)
    );
  }

  async function onYouTube() {
    if (window !== window.top) return;
    let result;
    let step = "step1";
    const onMessage = (message) => {
      if (message?.source === "stopnblock" && message.type === "ad-center-result") {
        result = message;
      }
    };
    chrome.runtime.onMessage.addListener(onMessage);

    try {
      const video = await waitForElement(
        () => {
          const videos = [...document.querySelectorAll("video")].filter(visible);
          return videos.find((candidate) => !candidate.paused) ||
            videos.find((candidate) => candidate.classList.contains("html5-main-video")) ||
            videos[0];
        },
        "a visible video"
      );
      video.pause();

      step = "step2";
      const info = await waitForElement(
        () => [...document.querySelectorAll(
          '.ytp-ad-button-icon, [aria-label*="My Ad Center" i], [aria-label*="Why this ad" i]'
        )].find(visible),
        "the ad information button"
      );
      // Read the overlay; if the site is not there yet, retry every 200 ms for up to 2 s.
      // The site counts as found when adOverlay() returns one (from the "Visit" control or a website line).
      const readStart = Date.now();
      let overlay = adOverlay();
      while (!overlay.site && Date.now() - readStart < 2000) {
        await delay(200);
        overlay = adOverlay();
      }
      const { visitHtml, ...adInfo } = overlay;
      log("DEBUG", `[step2] ad overlay (${Date.now() - readStart} ms, site ${adInfo.site ? "found" : "missing"}): ${JSON.stringify(adInfo)}`);
      if (!adInfo.site) log("WARN", `[step2] site info missing. Visit element: ${visitHtml ? "found" : "not found"}.`);
      chrome.runtime.sendMessage({ source: "stopnblock", type: "ad-info", info: adInfo }).catch(() => null);
      (info.closest('button, [role="button"]') || info).click();

      await waitForElement(() => adCenterFrame() || result, "My Ad Center");

      step = "step3";
      await waitForElement(() => result, "the Ad Center confirmation", 50000);
      if (result.error) throw new Error(result.error);

      step = "step7";
      await waitForElement(() => !adCenterFrame(), "the Ad Center to close", 10000);

      await delay(2000);
      step = "step8";
      // The player carries the "ad-showing" class only while an ad is playing.
      const adStillPlaying = document.querySelector("#movie_player.ad-showing") !== null;
      if (adStillPlaying) {
        // Leave the video paused; the catch block reports the failure.
        throw new Error("The ad is still playing, so the video was not resumed.");
      }

      step = "step7";
      const continueButton = findByText(["Continue", "Return to video"]);
      if (continueButton) continueButton.click();
      await video.play();
      await chrome.runtime.sendMessage({ source: "stopnblock", type: "finished" });
    } catch (error) {
      logError(`[${step}] the ad flow failed`, error);
      await chrome.runtime.sendMessage({
        source: "stopnblock", type: "finished", error: error.message
      });
    } finally {
      chrome.runtime.onMessage.removeListener(onMessage);
    }
  }

  async function onAdCenter() {
    let step = "step3";
    try {
      const block = await waitForElement(() => findByText(["Block ad", "Block"]), "Block ad");

      const state = await chrome.runtime.sendMessage({ source: "stopnblock", type: "state" })
        .catch((error) => {
          logError("could not read the settings from the extension", error);
          return null;
        });
      // The advertiser-details warnings only matter when the AI or the stored list is on.
      const watching = Boolean(state && (state.aiKey || state.storedList));

      // Open "About this advertiser" to read who paid for the ad. Optional: skipped if it doesn't appear.
      let advertiser = null;
      const aboutButton = await waitForElement(
        () => findByText(["About this advertiser"]), "About this advertiser", 3000
      ).catch(() => null);
      if (!aboutButton) {
        if (watching) log("WARN", "Step: Advertiser details. Msg: Advertiser details expander button not found.");
      } else {
        aboutButton.click();
        advertiser = await waitForElement(
          () => rowValue("Advertiser"), "the advertiser name", 3000
        ).catch(() => null);
        if (!advertiser && watching) {
          log("WARN", "Step: Advertiser details. Msg: Expanded advertiser details not found.");
        }
      }

      let location = null;
      if (advertiser) {
        location = rowValue("Location");
        log("IMPORTANT", `Advertiser: ${advertiser}. Location: ${location ?? "unknown"}.`);
      } else if (watching) {
      }

      log("IMPORTANT", `v${APP_VERSION}  Block called.`);
      log("IMPORTANT", state
        ? `AI Key: ${state.aiKey ? "Yes" : "No"}, Stored List: ${state.storedList ? "Yes" : "No"}, Storage permission: ${state.permission}`
        : "Settings: unknown");
      block.click();
      if (advertiser) {
        // Runs in the background, in parallel with the rest of the flow.
        const pendingSummary = chrome.runtime.sendMessage({
          source: "stopnblock", type: "block-details", details: { advertiser, location }
        }).catch((error) => ({ summary: null, error: error.message }));
        void pendingSummary.then((answer) => {
          if (answer?.summary) {
            log("IMPORTANT", `Summary: ${answer.summary}`);
          } else if (answer?.error) {
            log("WARN", "Step: Advertiser ai summary. Msg: AI summary missing. AI timed out (limit 15 s).", answer.error);
          }
        });
      }

      step = "step4";
      const continueButton = await waitForElement(() => findByText(["Continue"]), "Continue");

      step = "step5";
      continueButton.click();
      await delay(2000);

      step = "step6";

      step = "step7";
      const close = await waitForElement(() => [...document.querySelectorAll(
        'button[aria-label*="Close" i], [role="button"][aria-label*="Close" i]'
      )].find(visible), "the Ad Center close (X) button");
      await chrome.runtime.sendMessage({ source: "stopnblock", type: "ad-center-result" });
      close.click();
    } catch (error) {
      logError(`[${step}] the Ad Center steps failed`, error);
      await chrome.runtime.sendMessage({
        source: "stopnblock", type: "ad-center-result", error: error.message
      });
    }
  }

  // Block (and later Close) run ONLY inside the About this ad / Ad Center iframe.
  const isAdCenterFrame = window !== window.top && /\/aboutthisad/i.test(location.pathname);
  const hostname = location.hostname.toLowerCase();
  if (isAdCenterFrame) {
    void onAdCenter();
  } else if (hostname === "youtube.com" || hostname.endsWith(".youtube.com")) {
    void onYouTube();
  }
})();
