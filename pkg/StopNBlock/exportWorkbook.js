// Builds the blocked-ads list as an Excel workbook (ExcelJS, lib/exceljs.min.js).
// Loaded as a classic script by popup.html, after ExcelJS and simpDataStore.js.
(() => {
  if (globalThis.exportWorkbook) return;

  const SHEET_NAME = "Blocked ads";

  // All records. Returns the file bytes and the number of records.
  async function build() {
    const records = await simpDataStore.get();

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(SHEET_NAME);
    sheet.columns = [
      { header: "Date and Time", key: "date", width: 18 },
      { header: "Advertiser", key: "advertiser", width: 26 },
      { header: "Location", key: "location", width: 22 },
      { header: "Site", key: "site", width: 26 },
      { header: "Advertisement", key: "headline", width: 34 },
      { header: "Summary", key: "summary", width: 70 },
      { header: "Suspected", key: "suspected", width: 30 },
      { header: "Repeats", key: "repeats", width: 10 }
    ];
    for (const record of records) {
      sheet.addRow({
        date: simpDataStore.toDate(record.ts),
        advertiser: record.advertiser,
        location: record.location,
        site: record.site,
        headline: record.headline,
        summary: record.summary,
        suspected: record.suspected ?? "",
        repeats: record.duplicates ?? 1
      });
    }
    sheet.getColumn("date").numFmt = "yyyy-mm-dd hh:mm";
    sheet.getRow(1).font = { bold: true };
    sheet.views = [{ state: "frozen", ySplit: 1 }];

    return { buffer: await workbook.xlsx.writeBuffer(), count: records.length };
  }

  globalThis.exportWorkbook = { build };
})();
