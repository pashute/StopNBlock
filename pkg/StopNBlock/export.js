// The Excel export, shared by the app popup (popup.js) and the list page (listUI.js).
// Both buttons call runExport(setStatus). The steps are the same for both: the export folder is
// loaded, a save dialog opens, and all records are written to the chosen .xlsx file.
// Loaded as a classic script after exportFolder.js and exportWorkbook.js.
(() => {
  if (globalThis.runExport) return;

  async function runExport(setStatus) {
    try {
      const folder = await exportFolder.load();
      const handle = await showSaveFilePicker({
        suggestedName: "StopNBlock.xlsx",
        startIn: folder ?? "documents",
        types: [{
          description: "Excel workbook",
          accept: { "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"] }
        }]
      });
      const { buffer, count } = await exportWorkbook.build();
      const writable = await handle.createWritable(); // a new write replaces the whole file
      await writable.write(buffer);
      await writable.close();
      setStatus(`Saved ${count} record(s) to ${handle.name}.`);
    } catch (error) {
      if (error.name !== "AbortError") setStatus(`Export failed: ${error.message}`);
    }
  }

  globalThis.runExport = runExport;
})();
