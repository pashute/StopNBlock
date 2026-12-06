// simpDataStore: the blocked-ads records, kept in chrome.storage.local under "blockRecords".
// Loaded as a classic script: popup.html, listTemplate.html, and importScripts() in background.js.
//
// A record: { id, key, ts, advertiser, location, site, headline, summary, suspected, duplicates }
//   suspected:  comma-separated keywords from the AI (or edited by the user), "" when none.
//   key:        SHA-256 hex of "advertiser|site|headline". The same key means the same ad.
//   ts:         timestamp in 5 bytes, as 10 hex characters:
//               byte 1: year - 2000
//               bytes 2-3: month * 32 + day
//               bytes 4-5: minutes since midnight
//               Hex order is time order, so sorting by ts sorts by date and time.
//   duplicates: how many times this ad was blocked. Starts at 1.
(() => {
  if (globalThis.simpDataStore) return;

  const STORAGE_KEY = "blockRecords";
  const OLD_LIST_KEY = "advertiserList"; // the list of version 1.7.1.1 and earlier, migrated once
  const BASE_YEAR = 2000;

  const hex = (n) => n.toString(16).padStart(2, "0");
  const pad = (n) => String(n).padStart(2, "0");

  function encodeTs(date) {
    const year = date.getFullYear() - BASE_YEAR;
    if (year < 0 || year > 255) throw new Error(`year ${date.getFullYear()} cannot be stored`);
    const monthDay = (date.getMonth() + 1) * 32 + date.getDate();
    const minutes = date.getHours() * 60 + date.getMinutes();
    return [year, monthDay >> 8, monthDay & 255, minutes >> 8, minutes & 255].map(hex).join("");
  }

  // "yyyy-mm-dd hh:mm"
  function formatTs(ts) {
    const b = ts.match(/../g).map((h) => parseInt(h, 16));
    const monthDay = (b[1] << 8) | b[2];
    const minutes = (b[3] << 8) | b[4];
    return `${BASE_YEAR + b[0]}-${pad(Math.floor(monthDay / 32))}-${pad(monthDay % 32)} `
      + `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
  }

  // The local date and time of ts, as a Date (used for the Excel date cells).
  function toDate(ts) {
    const b = ts.match(/../g).map((h) => parseInt(h, 16));
    const monthDay = (b[1] << 8) | b[2];
    const minutes = (b[3] << 8) | b[4];
    return new Date(BASE_YEAR + b[0], Math.floor(monthDay / 32) - 1, monthDay % 32, Math.floor(minutes / 60), minutes % 60);
  }

  async function hashKey(fields) {
    const text = [fields.advertiser, fields.site, fields.headline].map((value) => value ?? "").join("|");
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(digest)].map(hex).join("");
  }

  function makeRecord(fields, date) {
    return {
      id: crypto.randomUUID(),
      key: null, // filled in by the caller with hashKey()
      ts: encodeTs(date),
      advertiser: fields.advertiser ?? null,
      location: fields.location ?? null,
      site: fields.site ?? null,
      headline: fields.headline ?? null,
      summary: fields.summary ?? null,
      suspected: "",
      duplicates: 1
    };
  }

  async function writeRecords(records) {
    await chrome.storage.local.set({ [STORAGE_KEY]: records });
  }

  // Reads the records. The first time, it converts the old list (version 1.7.1.1 and earlier).
  // Old entries have no time, so they get the time of the migration.
  async function readRecords() {
    const stored = await chrome.storage.local.get([STORAGE_KEY, OLD_LIST_KEY]);
    if (Array.isArray(stored[STORAGE_KEY])) return stored[STORAGE_KEY];

    const old = stored[OLD_LIST_KEY] ?? [];
    const records = [];
    for (const item of old) {
      const fields = typeof item === "string"
        ? { advertiser: item }
        : { ...item, advertiser: item.advertiser ?? item.name ?? null };
      const record = makeRecord(fields, new Date());
      record.key = await hashKey(fields);
      if (!records.some((existing) => existing.key === record.key)) records.push(record);
    }
    if (old.length > 0) {
      await writeRecords(records);
      await chrome.storage.local.remove(OLD_LIST_KEY);
    }
    return records;
  }

  // Indexes by advertiser, site and headline (ad). Each maps a lower-case value to record ids.
  function buildIndexes(records) {
    const indexes = { advertiser: new Map(), site: new Map(), headline: new Map() };
    for (const record of records) {
      for (const field of Object.keys(indexes)) {
        const value = (record[field] ?? "").toLowerCase();
        if (!indexes[field].has(value)) indexes[field].set(value, new Set());
        indexes[field].get(value).add(record.id);
      }
    }
    return indexes;
  }

  // Adds the ad. A record with the same key is not added again: its duplicates count goes up.
  async function add(fields, date = new Date()) {
    const records = await readRecords();
    const key = await hashKey(fields);
    const existing = records.find((record) => record.key === key);
    if (existing) {
      existing.duplicates += 1;
      await writeRecords(records);
      return { added: false, record: existing };
    }
    const record = makeRecord(fields, date);
    record.key = key;
    records.push(record);
    await writeRecords(records);
    return { added: true, record };
  }

  // Records, with date ("yyyy-mm-dd hh:mm") added. from and to are "yyyy-mm-dd", both inclusive.
  // sortBy: "datetime" (default), "advertiser" or "site".
  async function get({ from, to, sortBy = "datetime" } = {}) {
    const rows = (await readRecords())
      .map((record) => ({ ...record, date: formatTs(record.ts) }))
      .filter((row) => (!from || row.date.slice(0, 10) >= from) && (!to || row.date.slice(0, 10) <= to));

    const text = (field) => (a, b) => (a[field] ?? "").localeCompare(b[field] ?? "");
    const byField = {
      datetime: (a, b) => (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0),
      advertiser: text("advertiser"),
      site: text("site")
    };
    if (!byField[sortBy]) throw new Error(`unknown sort: ${sortBy}`);
    return rows.sort(byField[sortBy]);
  }

  // by: "datetime" (a prefix of "yyyy-mm-dd hh:mm", e.g. "2026-11"), "key" (a key prefix),
  // "headline" or "advertiser" (part of the text, not case-sensitive).
  async function search(by, text) {
    const records = await readRecords();
    const needle = String(text ?? "").trim().toLowerCase();
    if (!needle) return [];

    let ids;
    if (by === "advertiser" || by === "headline") {
      const index = buildIndexes(records)[by];
      ids = new Set();
      for (const [value, valueIds] of index) {
        if (value.includes(needle)) valueIds.forEach((id) => ids.add(id));
      }
    } else if (by === "datetime") {
      ids = new Set(records.filter((r) => formatTs(r.ts).startsWith(needle)).map((r) => r.id));
    } else if (by === "key") {
      ids = new Set(records.filter((r) => r.key.startsWith(needle)).map((r) => r.id));
    } else {
      throw new Error(`unknown search field: ${by}`);
    }
    return records.filter((r) => ids.has(r.id)).map((r) => ({ ...r, date: formatTs(r.ts) }));
  }

  async function remove(id) {
    const records = await readRecords();
    await writeRecords(records.filter((record) => record.id !== id));
  }

  // Sets the summary only while it is still empty (the AI summary is written once).
  async function updateSummary(id, summary) {
    const records = await readRecords();
    const record = records.find((r) => r.id === id);
    if (!record || record.summary) return false;
    record.summary = summary;
    await writeRecords(records);
    return true;
  }

  // Sets the suspected keywords (AI result, or the text the user edited in the list).
  async function updateSuspected(id, suspected) {
    const records = await readRecords();
    const record = records.find((r) => r.id === id);
    if (!record) return false;
    record.suspected = suspected;
    await writeRecords(records);
    return true;
  }

  async function clear() {
    await writeRecords([]);
  }

  globalThis.simpDataStore = { add, get, search, remove, updateSummary, updateSuspected, clear, formatTs, toDate };
})();
