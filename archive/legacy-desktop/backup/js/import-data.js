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
function importCsv(type) {
  let d = AppData.load(),
    n = 0;
  imported.forEach((x) => {
    if (type === "patients" && x.name) {
      AppData.add(
        d,
        "patients",
        {
          name: x.name,
          mobile: x.mobile || "",
          dob: x.dob || "",
          gender: x.gender || "Other",
          address: x.address || "",
          registrationDate: new Date().toISOString(),
        },
        "P",
      );
      n++;
    }
    if (type === "tests" && x.name) {
      AppData.add(
        d,
        "tests",
        {
          name: x.name,
          code: x.code || "T" + Date.now(),
          category: x.category || "Other",
          sampleType: x.sampleType || "Blood",
          price: Number(x.price) || 0,
          tat: x.tat || "",
          description: x.description || "",
          active: true,
        },
        "T",
      );
      n++;
    }
    if (type === "appointments" && x.patientId) {
      AppData.add(
        d,
        "appointments",
        {
          patientId: x.patientId,
          date: x.date || "",
          time: x.time || "",
          status: x.status || "Scheduled",
          notes: x.notes || "",
        },
        "A",
      );
      n++;
    }
    if (type === "payments" && x.visitId) {
      AppData.add(
        d,
        "payments",
        {
          visitId: x.visitId,
          total: Number(x.total) || 0,
          paid: Number(x.paid) || 0,
          method: x.method || "Cash",
          date: x.date || new Date().toISOString(),
        },
        "PAY",
      );
      n++;
    }
    if (type === "parameters" && x.testId && x.name) {
      AppData.add(
        d,
        "parameters",
        {
          testId: x.testId,
          name: x.name,
          unit: x.unit || "",
          range: x.range || "",
          resultType: "Number",
          order: Number(x.order) || 1,
        },
        "TP",
      );
      n++;
    }
  });
  AppData.activity(d, `${n} ${type} imported`);
  AppData.save(d);
  alert(`${n} records imported into shared data.`);
  renderImport();
}
renderImport();
