function renderVisits() {
  let d = AppData.load();
  layout(
    heading(
      "Visits",
      `<button class="btn btn-primary" onclick="visitModal()"><i class="fa-solid fa-plus"></i> New Visit</button>`,
    ) +
      table(
        [
          "Visit",
          "Patient",
          "Date",
          "Tests",
          "Test Status",
          "Report",
          "Payment",
          "Action",
        ],
        d.visits
          .slice()
          .reverse()
          .map(
            (v) =>
              `<tr><td>${v.id}</td><td>${esc(AppData.patient(d, v.patientId)?.name)}</td><td>${new Date(v.date).toLocaleString()}</td><td>${AppData.visitTests(
                d,
                v.id,
              )
                .map((vt) => esc(AppData.test(d, vt.testId)?.code))
                .join(
                  ", ",
                )}</td><td>${badge(v.testStatus)}</td><td>${badge(v.reportStatus)}</td><td>${badge(v.paymentStatus)}</td><td><button class="btn btn-secondary" onclick="visitDetails('${v.id}')">View</button></td></tr>`,
          )
          .join(""),
      ),
  );
}
function visitModal() {
  let d = AppData.load(),
    a = new URLSearchParams(location.search).get("appointment"),
    ap = d.appointments.find((x) => x.id === a),
    preset = sessionStorage.getItem("newVisitPatient") || ap?.patientId || "";
  sessionStorage.removeItem("newVisitPatient");
  modal(
    "Create Visit",
    `<form id="visitForm" class="form-grid"><label class="full">Existing Patient ${selectPatients(preset)}</label><p class="full muted">New patient? <button type="button" class="btn btn-secondary" onclick="closeModal();patientModalFromVisit()">Add patient directly</button></p><label>Ref. By<input name="refBy" placeholder="Doctor name"></label><label>Appointment<select name="appointmentId"><option value="">None</option>${d.appointments
      .filter((x) => x.status !== "Completed")
      .map(
        (x) =>
          `<option value="${x.id}" ${x.id === a ? "selected" : ""}>${x.id}</option>`,
      )
      .join(
        "",
      )}</select></label><label class="full">Select Tests <select name="testIds" multiple required size="${Math.min(5, d.tests.length)}">${d.tests
      .filter((t) => t.active)
      .map(
        (t) =>
          `<option value="${t.id}">${esc(t.name)} · ${AppData.money(d, t.price)}</option>`,
      )
      .join(
        "",
      )}</select></label><div class="form-actions full"><button class="btn btn-primary" type="submit">Create Visit</button></div></form>`,
  );
  saveForm(document.getElementById("visitForm"), async (x) => {
    const ids = [
      ...document.getElementById("visitForm").elements.testIds.selectedOptions,
    ].map((o) => o.value);
    await AppData.api("POST", "/visits", {
      patientId: x.patientId,
      appointmentId: x.appointmentId || null,
      refBy: x.refBy || "",
      testIds: ids,
    });
  });
}
function patientModalFromVisit() {
  modal(
    "Add Patient for Visit",
    `<form id="np" class="form-grid"><label>Name<input name="name" required></label><label>Mobile<input name="mobile" required></label><label>DOB<input type="date" name="dob"></label><label>Gender<select name="gender"><option>Male</option><option>Female</option><option>Other</option></select></label><label class="full">Address<input name="address"></label><div class="form-actions full"><button class="btn btn-primary" type="submit">Save & continue</button></div></form>`,
  );
  document.getElementById("np").onsubmit = async (e) => {
    e.preventDefault();
    const x = Object.fromEntries(new FormData(e.target));
    try {
      const patient = await AppData.api("POST", "/patients", {
        name: x.name,
        mobile: x.mobile,
        dob: x.dob || "",
        gender: x.gender,
        address: x.address || "",
      });
      await AppData.refresh();
      sessionStorage.setItem("newVisitPatient", patient.id);
      closeModal();
      visitModal();
    } catch (error) {
      alert(error.message || "Unable to add patient.");
    }
  };
}
function visitDetails(id) {
  let d = AppData.load(),
    v = AppData.visit(d, id);
  modal(
    "Visit " + id,
    `<p><b>${esc(AppData.patient(d, v.patientId)?.name)}</b> · ${new Date(v.date).toLocaleString()} · Ref. by ${esc(v.refBy || "—")}</p>${table(
      ["Visit Test", "Test", "Sample", "Status", "Action"],
      AppData.visitTests(d, id)
        .map((vt) => {
          let s = AppData.sample(d, vt.id);
          return `<tr><td>${vt.id}</td><td>${esc(AppData.test(d, vt.testId)?.name)}</td><td>${s ? s.id + " " + badge(s.status) : "Not collected"}</td><td>${badge(vt.status)}</td><td><a class="btn btn-secondary" href="samples.html?vt=${vt.id}">Workflow</a></td></tr>`;
        })
        .join(""),
    )}`,
  );
}
AppData.ready(renderVisits);
