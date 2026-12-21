function renderReports() {
  const d = AppData.load();
  const ready = d.visitTests
    .filter((vt) => vt.status === "Completed")
    .slice()
    .reverse();
  const unavailable = ready.length === 0;
  layout(
    heading("Reports") +
      `<div class="panel"><h3>Generate a report</h3><div class="toolbar"><select id="reportVisitTest" ${unavailable ? "disabled" : ""}><option value="">${unavailable ? "No completed tests available" : "Select a completed test"}</option>${ready
        .map((vt) => {
          const v = AppData.visit(d, vt.visitId),
            p = AppData.patient(d, v?.patientId),
            t = AppData.test(d, vt.testId),
            report = AppData.reportForVisitTest(d, vt.id);
          return `<option value="${vt.id}">${vt.id} · ${esc(p?.name)} · ${esc(t?.name)}${report ? " · Report ready" : ""}</option>`;
        })
        .join(
          "",
        )}</select><button class="btn btn-primary" onclick="generateReport()" ${unavailable ? "disabled" : ""}>Generate Report</button></div><p class="muted">${unavailable ? "No completed tests yet. Complete and verify a test in Testing / Results first." : `${ready.length} completed test${ready.length === 1 ? "" : "s"} available. Each completed test creates its own separate pathology report.`}</p></div><br>` +
      table(
        ["Report", "Patient", "Visit", "Test", "Generated", "Action"],
        d.reports
          .slice()
          .reverse()
          .map((r) => {
            const vt = d.visitTests.find((x) => x.id === r.visitTestId),
              v = AppData.visit(d, r.visitId),
              p = AppData.patient(d, v?.patientId),
              t = AppData.test(d, vt?.testId);
            return `<tr><td>${r.id}</td><td>${esc(p?.name)}</td><td>${r.visitId}</td><td>${esc(t?.name || "Legacy report")}</td><td>${new Date(r.createdAt).toLocaleString()}</td><td><button class="btn btn-secondary" onclick="viewReport('${r.id}')">View</button> <button class="btn btn-secondary" onclick="printReport('${r.id}')">Print</button> <button class="btn btn-secondary" onclick="confirmDelete('report','${r.id}','report ${r.id}')">Delete</button></td></tr>`;
          })
          .join(""),
      ),
  );
}
async function generateReport() {
  const visitTestId = document.getElementById("reportVisitTest").value;
  if (!visitTestId) return alert("Choose a completed test.");
  const button = document.querySelector(".toolbar .btn-primary");
  if (button) {
    button.disabled = true;
    button.textContent = "Generating...";
  }
  try {
    const report = await AppData.api("POST", "/reports", { visitTestId });
    await AppData.refresh();
    viewReport(report.id);
  } catch (error) {
    if (button) {
      button.disabled = false;
      button.textContent = "Generate Report";
    }
    alert(error.message || "Unable to generate report.");
  }
}
function abnormal(value, range) { const nums=String(range).match(/-?\d+(?:\.\d+)?/g), v=parseFloat(value); return nums?.length>=2 && !isNaN(v) && (v<parseFloat(nums[0]) || v>parseFloat(nums[1])); }
function reportMarkup(reportId) {
  const d=AppData.load(), r=d.reports.find((x)=>x.id===reportId), vt=d.visitTests.find((x)=>x.id===r?.visitTestId), v=AppData.visit(d,r?.visitId), p=AppData.patient(d,v?.patientId), t=AppData.test(d,vt?.testId), s=AppData.sample(d,vt?.id);
  if (!r || !vt || !v || !p || !t) return `<div class="panel"><h3>Report unavailable</h3><p>This legacy report cannot be linked to an individual test.</p></div>`;
  const parameters=d.parameters.filter((x)=>x.testId===t.id).sort((a,b)=>a.order-b.order);
  return `<article class="report-paper"><header class="report-header"><div class="report-logo"><i class="fa-solid fa-microscope"></i><div><b>SHIFA</b><span>COMPUTERISED LABORATORY</span></div></div><div class="report-contact">${esc(d.settings.address)}<br>${esc(d.settings.phone)}</div></header><div class="report-title">MEDICAL LAB TECHNOLOGICAL ANALYSIS RESULT SHEET</div><section class="patient-box"><div><b>Patient Name</b> &nbsp;: ${esc(p.name)}</div><div><b>Age / Gender</b> &nbsp;: ${AppData.age(p.dob)} Years / ${esc(p.gender)}</div><div><b>Ref. By</b> &nbsp;: ${esc(v.refBy || "—")}</div></section><section><h3 class="test-heading"><span>${esc(t.category.toUpperCase())} TEST</span></h3><div class="test-name">${esc(t.name)}</div><table class="report-table"><thead><tr><th>TESTS</th><th>OBSERVED VALUE</th><th>UNIT</th><th>NORMAL RANGE</th></tr></thead><tbody>${parameters.map((par)=>{const result=d.results.find((x)=>x.sampleId===s?.id && x.parameterId===par.id), isAbnormal=abnormal(result?.value,par.range); return `<tr><td>${esc(par.name)}</td><td class="${isAbnormal?"abnormal":""}">${esc(result?.value || "—")}</td><td>${esc(par.unit)}</td><td>${esc(par.range)}</td></tr>`;}).join("")}</tbody></table></section><section class="authorization"><div class="auth-box">${d.settings.signature?`<img class="signature" src="${d.settings.signature}">`:""}<b>${esc(d.settings.authorName)}</b><br><span>${esc(d.settings.authorDegree)}</span><br><span>${esc(d.settings.authorDesignation)}</span></div></section><footer class="report-footer">Thank you for trusting SHIFA Laboratory<br>${esc(d.settings.footer)}</footer></article>`;
}
function viewReport(reportId) { layout(`<button class="btn btn-secondary print-button" onclick="renderReports()"><i class="fa-solid fa-arrow-left"></i> Back to Reports</button><button class="btn btn-primary print-button" onclick="window.print()"><i class="fa-solid fa-print"></i> Print This Report</button>${reportMarkup(reportId)}`); }
function printReport(reportId) { viewReport(reportId); setTimeout(()=>window.print(),80); }
AppData.ready(renderReports);
