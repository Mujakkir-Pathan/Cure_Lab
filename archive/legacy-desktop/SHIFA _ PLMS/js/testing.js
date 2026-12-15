function renderTesting() {
  let d = AppData.load(),
    eligible = d.visitTests.filter((vt) => AppData.sample(d, vt.id));
  layout(
    heading("Testing / Results") +
      table(
        [
          "Visit Test",
          "Patient",
          "Test",
          "Sample Status",
          "Result Status",
          "Action",
        ],
        eligible
          .map((vt) => {
            let v = AppData.visit(d, vt.visitId),
              s = AppData.sample(d, vt.id),
              has = d.results.some((r) => r.sampleId === s.id);
            return `<tr><td>${vt.id}</td><td>${esc(AppData.patient(d, v.patientId)?.name)}</td><td>${esc(AppData.test(d, vt.testId)?.name)}</td><td>${badge(s.status)}</td><td>${badge(vt.status)}</td><td><button class="btn btn-secondary" onclick="resultsModal('${vt.id}')">${has ? "Review / Verify" : "Enter Results"}</button></td></tr>`;
          })
          .join(""),
      ),
  );
}
function resultsModal(vtid) {
  let d = AppData.load(),
    vt = d.visitTests.find((x) => x.id === vtid),
    s = AppData.sample(d, vtid),
    ps = d.parameters
      .filter((p) => p.testId === vt.testId)
      .sort((a, b) => a.order - b.order);
  modal(
    "Results — " + esc(AppData.test(d, vt.testId)?.name),
    `<form id="resultsForm"><table class="report-table"><thead><tr><th>Parameter</th><th>Result</th><th>Unit</th><th>Normal Range</th></tr></thead><tbody>${ps
      .map((p) => {
        let r = d.results.find(
          (x) => x.sampleId === s.id && x.parameterId === p.id,
        );
        return `<tr><td>${esc(p.name)}</td><td><input name="${p.id}" value="${esc(r?.value || "")}" required></td><td>${esc(p.unit)}</td><td>${esc(p.range)}</td></tr>`;
      })
      .join(
        "",
      )}</tbody></table><div class="form-actions"><button type="submit" class="btn btn-primary">Save Results</button><button type="button" class="btn btn-secondary" onclick="verifyResults('${vtid}')">Verify & Complete</button></div></form>`,
  );
  saveForm(document.getElementById("resultsForm"), (x) => {
    let d = AppData.load(),
      s = AppData.sample(d, vtid);
    Object.entries(x).forEach(([parameterId, value]) => {
      let r = d.results.find(
        (r) => r.sampleId === s.id && r.parameterId === parameterId,
      );
      if (r) r.value = value;
      else
        AppData.add(
          d,
          "results",
          { sampleId: s.id, parameterId, value, verified: false },
          "R",
        );
    });
    let vt = d.visitTests.find((x) => x.id === vtid);
    vt.status = "Result Entered";
    AppData.activity(d, "Result entered for " + vtid);
    AppData.save(d);
  });
}
function verifyResults(vtid) {
  let d = AppData.load(),
    s = AppData.sample(d, vtid),
    rs = d.results.filter((r) => r.sampleId === s.id);
  if (!rs.length) return alert("Enter and save results before verification.");
  rs.forEach((r) => (r.verified = true));
  let vt = d.visitTests.find((x) => x.id === vtid);
  vt.status = "Completed";
  s.status = "Completed";
  let v = AppData.visit(d, vt.visitId);
  v.testStatus = AppData.visitTests(d, v.id).every(
    (x) => x.status === "Completed",
  )
    ? "Completed"
    : "Processing";
  if (!AppData.reportForVisitTest(d, vtid)) {
    const report = AppData.add(d, "reports", { visitId: v.id, visitTestId: vtid, createdAt: new Date().toISOString() }, "REP");
    v.reportStatus = "Generated";
    AppData.activity(d, "Report generated: " + report.id);
  }
  AppData.activity(d, "Results verified");
  AppData.save(d);
  closeModal();
  location.reload();
}
renderTesting();
