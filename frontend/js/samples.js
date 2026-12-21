function renderSamples() {
  let d = AppData.load(),
    rows = d.visitTests
      .map((vt) => {
        let v = AppData.visit(d, vt.visitId),
          s = AppData.sample(d, vt.id);
        const locked = vt.status === "Completed";
        return `<tr><td>${vt.id}</td><td>${esc(AppData.patient(d, v?.patientId)?.name)}</td><td>${esc(AppData.test(d, vt.testId)?.name)}</td><td>${s ? s.id : "—"}</td><td>${badge(s?.status || "Pending")}</td><td>${s?.reason ? esc(s.reason) : "—"}</td><td>${locked ? '<span class="muted"><i class="fa-solid fa-lock"></i> Locked</span>' : `<button class="btn btn-secondary" onclick="sampleModal('${vt.id}')">${s ? "Update" : "Collect"}</button>`}</td></tr>`;
      })
      .join("");
  layout(
    heading("Sample Collection") +
      table(
        [
          "Visit Test",
          "Patient",
          "Test",
          "Sample",
          "Status",
          "Reason",
          "Action",
        ],
        rows,
      ),
  );
}
function sampleModal(vtid) {
  let d = AppData.load(),
    vt = d.visitTests.find((x) => x.id === vtid),
    s = AppData.sample(d, vtid) || {};
  if (vt?.status === "Completed") {
    return alert("Completed tests are locked. Delete the sample to repeat the test.");
  }
  modal(
    s.id ? "Update Sample" : "Collect Sample",
    `<form id="sampleForm" class="form-grid"><label>Status<select name="status">${["Collected", "Processing", "Completed", "Rejected", "Recollection Required"].map((x) => `<option ${s.status === x ? "selected" : ""}>${x}</option>`).join("")}</select></label><label>Rejection / recollection reason<input name="reason" value="${esc(s.reason)}"></label><div class="form-actions full"><button class="btn btn-primary" type="submit">Save Sample</button></div></form>`,
  );
  saveForm(document.getElementById("sampleForm"), async (x) => {
    await AppData.api("PUT", `/visit-tests/${vtid}/sample`, {
      status: x.status,
      reason: x.reason || "",
    });
  });
}
AppData.ready(renderSamples);
