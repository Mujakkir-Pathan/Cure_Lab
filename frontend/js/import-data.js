let imported = [];
function renderImport() {
  layout(
    heading("Import Data") +
      `<div class="panel"><h3>Import CSV into SHIFA</h3><p class="muted">Choose a target and CSV file. The first row must contain column headings.</p><div class="toolbar"><select id="importType"><option value="patients">Patients</option><option value="tests">Tests</option><option value="parameters">Test Parameters</option><option value="appointments">Appointments</option><option value="payments">Payments</option></select><input id="csvFile" type="file" accept=".csv"><button class="btn btn-primary" onclick="previewCsv()">Preview & Validate</button></div><div id="preview" class="empty">No file selected.</div></div>`,
  );
}
function previewCsv() {
  let f = document.getElementById("csvFile").files[0];
  if (!f) return alert("Select a CSV file first.");
  let r = new FileReader();
  r.onload = () => {
    let lines = r.result.trim().split(/\r?\n/),
      head = lines
        .shift()
        .split(",")
        .map((x) => x.trim()),
      type = document.getElementById("importType").value;
    imported = lines.map((line, i) =>
      Object.fromEntries(
        head.map((h, j) => [h, line.split(",")[j]?.trim() || ""]),
      ),
    );
    let valid = imported.filter(
      (x) => x.name || x.patientId || x.visitId,
    ).length;
    document.getElementById("preview").innerHTML =
      `<p><b>${valid}</b> valid records · <b>${imported.length - valid}</b> invalid records</p>${table(
        head,
        imported
          .slice(0, 8)
          .map(
            (x) =>
              `<tr>${head.map((h) => `<td>${esc(x[h])}</td>`).join("")}</tr>`,
          )
          .join(""),
      )}<p><button class="btn btn-primary" onclick="importCsv('${type}')">Import ${valid} valid records</button></p>`;
  };
  r.readAsText(f);
}
async function importCsv(type) {
  try {
    const result = await AppData.api("POST", `/import/${type}`, { records: imported });
    alert(`${result.imported} records imported.${result.skipped ? ` ${result.skipped} skipped.` : ""}`);
    await AppData.refresh();
    renderImport();
  } catch (error) {
    alert(error.message || "Unable to import records.");
  }
}
AppData.ready(renderImport);
