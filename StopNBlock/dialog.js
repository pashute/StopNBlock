// Dialog window, opened from the popup (dialog.html?action=folder or ?action=export).
// The popup closes when a system dialog opens, so the system dialog runs here, in a small window
// that stays open. The browser only opens a file or folder dialog after a click, so the user
// presses the button in this window.
//   folder: choose the export folder (the save dialog starts there).
//   export: save the blocked-ads list as StopNBlock.xlsx. The file is overwritten with all records.

const EXPORT_FILE_NAME = "StopNBlock.xlsx";
const SHEET_NAME = "Blocked ads";

const titleEl = document.getElementById("title");
const messageEl = document.getElementById("message");
const actionButton = document.getElementById("action");
const statusEl = document.getElementById("status");

function setStatus(text) {
  statusEl.textContent = text;
}

function closeSoon() {
  setTimeout(() => window.close(), 1200);
}

// All records as an Excel workbook.
async function buildWorkbook() {
  const records = await simpDataStore.get();

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(SHEET_NAME);
  sheet.columns = [
    { header: "Date and Time", key: "date", width: 18 },
    { header: "Advertiser", key: "advertiser", width: 26 },
    { header: "Site", key: "site", width: 26 },
    { header: "Advertisement", key: "headline", width: 34 },
    { header: "Summary", key: "summary", width: 70 }
  ];
  for (const record of records) {
    sheet.addRow({
      date: simpDataStore.toDate(record.ts),
      advertiser: record.advertiser,
      site: record.site,
      headline: record.headline,
      summary: record.summary
    });
  }
  sheet.getColumn("date").numFmt = "yyyy-mm-dd hh:mm";
  sheet.getRow(1).font = { bold: true };
  sheet.views = [{ state: "frozen", ySplit: 1 }];

  return { buffer: await workbook.xlsx.writeBuffer(), count: records.length };
}

async function chooseFolder() {
  const folder = await showDirectoryPicker({ mode: "readwrite" });
  await exportFolder.save(folder);
  setStatus(`Export folder set: ${folder.name}`);
  closeSoon();
}

async function saveWorkbook() {
  const folder = await exportFolder.load();
  const handle = await showSaveFilePicker({
    suggestedName: EXPORT_FILE_NAME,
    startIn: folder ?? "documents",
    types: [{
      description: "Excel workbook",
      accept: { "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"] }
    }]
  });
  const { buffer, count } = await buildWorkbook();
  const writable = await handle.createWritable(); // a new write replaces the whole file
  await writable.write(buffer);
  await writable.close();
  setStatus(`Saved ${count} record(s) to ${handle.name}.`);
  closeSoon();
}

const ACTIONS = {
  folder: {
    title: "Export folder",
    message: "Choose the folder the save dialog starts in.",
    button: "Choose folder…",
    run: chooseFolder
  },
  export: {
    title: "Export",
    message: "Save the blocked-ads list as an Excel file. An existing file with the same name is overwritten.",
    button: "Save…",
    run: saveWorkbook
  }
};

const current = ACTIONS[new URLSearchParams(location.search).get("action")];
if (current) {
  titleEl.textContent = current.title;
  messageEl.textContent = current.message;
  actionButton.textContent = current.button;
  actionButton.addEventListener("click", async () => {
    actionButton.disabled = true;
    try {
      await current.run();
    } catch (error) {
      if (error.name === "AbortError") {
        window.close(); // the user cancelled the dialog: nothing is written
        return;
      }
      setStatus(`Failed: ${error.message}`);
      actionButton.disabled = false;
    }
  });
} else {
  messageEl.textContent = "Nothing to do.";
  actionButton.hidden = true;
}
