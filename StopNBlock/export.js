// Export of the blocked-ads records to StopNBlock.xlsx in the export folder (export.html).
// It opens in its own tab from the popup, because the folder picker would close the popup.
// The workbook is rebuilt from all records each time and replaces the file.
// Opened with #choose, the tab only lets the user change the folder.

const EXPORT_FILE_NAME = "StopNBlock.xlsx";
const SHEET_NAME = "Blocked ads";

const chooseFolderButton = document.getElementById("chooseFolder");
const folderEl = document.getElementById("currentFolder");
const exportButton = document.getElementById("exportList");
const statusEl = document.getElementById("status");

function setStatus(text) {
  statusEl.textContent = text;
}

async function showFolder() {
  const folder = await exportFolder.load();
  folderEl.textContent = folder ? folder.name : "not set";
  exportButton.disabled = !folder;
  return folder;
}

// Builds the workbook from all records and writes it to the file in the folder.
async function writeWorkbook(folder) {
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

  const buffer = await workbook.xlsx.writeBuffer();
  const handle = await folder.getFileHandle(EXPORT_FILE_NAME, { create: true });
  const writable = await handle.createWritable();
  await writable.write(buffer);
  await writable.close();
  return records.length;
}

async function runExport(folder) {
  const count = await writeWorkbook(folder);
  setStatus(`Exported ${count} record(s) to ${folder.name}\\${EXPORT_FILE_NAME}.`);
}

chooseFolderButton.addEventListener("click", async () => {
  try {
    const folder = await showDirectoryPicker({ mode: "readwrite" });
    await exportFolder.save(folder);
    await showFolder();
    setStatus(`Folder chosen: ${folder.name}`);
  } catch (error) {
    if (error.name !== "AbortError") setStatus(`Could not choose a folder: ${error.message}`);
  }
});

// A click gives the browser the user action it needs to ask for folder permission.
exportButton.addEventListener("click", async () => {
  try {
    const folder = await exportFolder.load();
    if (!folder) {
      setStatus("Choose a folder first.");
      return;
    }
    let mode = await folder.queryPermission({ mode: "readwrite" });
    if (mode !== "granted") mode = await folder.requestPermission({ mode: "readwrite" });
    if (mode !== "granted") {
      setStatus("Permission to write to the folder was refused. Nothing was written.");
      return;
    }
    await runExport(folder);
  } catch (error) {
    setStatus(`Export failed: ${error.message}`);
  }
});

// Opened from the popup, the export runs by itself if the folder is already allowed.
// Otherwise the user presses Export list.
async function start() {
  const folder = await showFolder();
  if (!folder) {
    setStatus("Choose a folder first.");
    return;
  }
  if (location.hash === "#choose") {
    setStatus("Folder shown. Press Export list to write the file.");
    return;
  }
  if ((await folder.queryPermission({ mode: "readwrite" })) === "granted") {
    await runExport(folder);
  } else {
    setStatus("Press Export list to write the file.");
  }
}

start().catch((error) => setStatus(`Export failed: ${error.message}`));
