// The blocked-ads list in its own tab (listTemplate.html). Sortable columns, an editable suspected field per record,
// and deletion of selected records. Deletion is off while the lock is on.
// Records come from simpDataStore; the first view sorts by date, so the last entries are at the bottom.

const COLUMNS = [
  { key: "date", title: "Date and Time" },
  { key: "advertiser", title: "Advertiser" },
  { key: "location", title: "Location" },
  { key: "site", title: "Site" },
  { key: "headline", title: "Advertisement" },
  { key: "summary", title: "Summary" },
  { key: "suspected", title: "Suspected" },
  { key: "duplicates", title: "Repeats" }
];

document.getElementById("version").textContent = `v${globalThis.logger.APP_VERSION}`;

const lockEl = document.getElementById("lock");
const lockLabelEl = document.getElementById("lockLabel");
const deleteButton = document.getElementById("deleteSelected");
const exportButton = document.getElementById("exportButton");
const countEl = document.getElementById("count");
const headEl = document.getElementById("head");
const bodyEl = document.getElementById("body");
const wrapEl = document.querySelector(".wrap");
const statusEl = document.getElementById("status");

let records = [];
let sortKey = "date";
let sortDesc = false;
const selected = new Set();

function setStatus(text) {
  statusEl.textContent = text;
}

function sortedRecords() {
  const sign = sortDesc ? -1 : 1;
  return [...records].sort((a, b) => sign * String(a[sortKey] ?? "").localeCompare(String(b[sortKey] ?? ""), undefined, { numeric: true }));
}

// The lock prevents deletion. The label's hover text says what clicking it does.
function updateControls() {
  const locked = lockEl.checked;
  lockLabelEl.title = locked ? "Enable deletion" : "Prevent deletion";
  deleteButton.disabled = locked || selected.size === 0;
  countEl.textContent = `${records.length} record(s)${selected.size ? `, ${selected.size} selected` : ""}`;
}

function renderHead() {
  headEl.innerHTML = "";

  const allBox = document.createElement("input");
  allBox.type = "checkbox";
  allBox.title = "Select all";
  allBox.checked = records.length > 0 && records.every((record) => selected.has(record.id));
  allBox.addEventListener("change", () => {
    for (const record of records) {
      if (allBox.checked) selected.add(record.id);
      else selected.delete(record.id);
    }
    render();
  });
  const checkTh = document.createElement("th");
  checkTh.className = "check nosort";
  checkTh.appendChild(allBox);
  headEl.appendChild(checkTh);

  for (const column of COLUMNS) {
    const th = document.createElement("th");
    const arrow = column.key === sortKey ? (sortDesc ? " ▼" : " ▲") : "";
    th.textContent = column.title + arrow;
    th.addEventListener("click", () => {
      if (sortKey === column.key) {
        sortDesc = !sortDesc;
      } else {
        sortKey = column.key;
        sortDesc = false;
      }
      render();
    });
    headEl.appendChild(th);
  }
}

function textCell(text, className) {
  const td = document.createElement("td");
  if (className) td.className = className;
  td.textContent = text || "-";
  return td;
}

function renderBody() {
  bodyEl.innerHTML = "";
  if (records.length === 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = COLUMNS.length + 1;
    td.className = "empty";
    td.textContent = "Nothing stored yet.";
    tr.appendChild(td);
    bodyEl.appendChild(tr);
    return;
  }

  for (const record of sortedRecords()) {
    const tr = document.createElement("tr");

    const checkTd = document.createElement("td");
    checkTd.className = "check";
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = selected.has(record.id);
    box.addEventListener("change", () => {
      if (box.checked) selected.add(record.id);
      else selected.delete(record.id);
      updateControls();
    });
    checkTd.appendChild(box);

    const suspectedTd = document.createElement("td");
    const suspected = document.createElement("input");
    suspected.type = "text";
    suspected.className = "suspected";
    suspected.placeholder = "No keywords";
    suspected.value = record.suspected ?? "";
    suspected.addEventListener("change", async () => {
      try {
        await simpDataStore.updateSuspected(record.id, suspected.value.trim());
        record.suspected = suspected.value.trim();
        setStatus("Suspected saved.");
      } catch (error) {
        setStatus(`Could not save the suspected keywords: ${error.message}`);
      }
    });
    suspectedTd.appendChild(suspected);

    tr.append(
      checkTd,
      textCell(record.date, "time"),
      textCell(record.advertiser),
      textCell(record.location),
      textCell(record.site),
      textCell(record.headline),
      textCell(record.summary, "summary"),
      suspectedTd,
      textCell(String(record.duplicates ?? 1), "repeats")
    );
    bodyEl.appendChild(tr);
  }
}

function render() {
  renderHead();
  renderBody();
  updateControls();
}

async function load() {
  if (!(await chrome.permissions.contains({ permissions: ["storage"] }))) {
    records = [];
    setStatus("Storage is not allowed, so no list is shown. Allow storage in the popup.");
    render();
    return;
  }
  records = await simpDataStore.get();
  const ids = new Set(records.map((record) => record.id));
  for (const id of [...selected]) {
    if (!ids.has(id)) selected.delete(id);
  }
  render();
  wrapEl.scrollTop = wrapEl.scrollHeight; // the last entries are at the bottom
}

lockEl.addEventListener("change", updateControls);

exportButton.addEventListener("click", () => runExport(setStatus));

deleteButton.addEventListener("click", async () => {
  if (lockEl.checked || selected.size === 0) return;
  if (!confirm(`Delete ${selected.size} record(s)? This cannot be undone.`)) return;
  try {
    for (const id of selected) await simpDataStore.remove(id);
    selected.clear();
    setStatus("Deleted.");
    await load();
  } catch (error) {
    setStatus(`Could not delete: ${error.message}`);
  }
});

load().catch((error) => setStatus(`Could not load the list: ${error.message}`));
