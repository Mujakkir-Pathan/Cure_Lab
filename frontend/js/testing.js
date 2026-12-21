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
              has = d.results.some((r) => r.sampleId === s.id),
              completed = vt.status === "Completed";
            return `<tr><td>${vt.id}</td><td>${esc(AppData.patient(d, v.patientId)?.name)}</td><td>${esc(AppData.test(d, vt.testId)?.name)}</td><td>${badge(s.status)}</td><td>${badge(vt.status)}</td><td><button class="btn btn-secondary" onclick="resultsModal('${vt.id}')">${completed ? '<i class="fa-solid fa-circle-check"></i> Completed' : has ? "Review / Verify" : "Enter Results"}</button></td></tr>`;
          })
          .join(""),
      ),
  );
}
function resultsModal(vtid) {
  let d = AppData.load(),
    vt = d.visitTests.find((x) => x.id === vtid),
    s = AppData.sample(d, vtid),
    completed = vt.status === "Completed",
    report = AppData.reportForVisitTest(d, vtid),
    ps = d.parameters
      .filter((p) => p.testId === vt.testId)
      .sort((a, b) => a.order - b.order);
  modal(
    "Results — " + esc(AppData.test(d, vt.testId)?.name),
    `<form id="resultsForm">${completed ? '<p class="muted"><i class="fa-solid fa-circle-check"></i> Completed and verified. Results are locked.</p>' : ""}<table class="report-table"><thead><tr><th>Parameter</th><th>Result</th><th>Unit</th><th>Normal Range</th></tr></thead><tbody>${ps
      .map((p) => {
        let r = d.results.find(
          (x) => x.sampleId === s.id && x.parameterId === p.id,
        );
        return `<tr><td>${esc(p.name)}</td><td><input name="${p.id}" value="${esc(r?.value || "")}" ${completed ? "readonly" : "required"}></td><td>${esc(p.unit)}</td><td>${esc(p.range)}</td></tr>`;
      })
      .join(
        "",
      )}</tbody></table>${
        completed
          ? `<div class="form-actions"><a class="btn btn-secondary" href="reports.html"><i class="fa-solid fa-file-lines"></i> ${report ? "View Reports" : "Generate Report"}</a><button type="button" class="btn btn-secondary" onclick="closeModal()">Close</button></div>`
          : `<div class="form-actions"><button type="submit" class="btn btn-primary">Save Results</button><button type="button" class="btn btn-secondary" onclick="verifyResults('${vtid}')">Verify & Complete</button></div>`
      }</form>`,
  );
  if (!completed) {
    saveForm(document.getElementById("resultsForm"), async (x) => {
      await AppData.api("PUT", `/visit-tests/${vtid}/results`, { results: x });
    });
  }
}
async function verifyResults(vtid) {
  try {
    await AppData.api("POST", `/visit-tests/${vtid}/verify`);
    closeModal();
    location.reload();
  } catch (error) {
    alert(error.message || "Unable to verify results.");
  }
}
AppData.ready(renderTesting);
