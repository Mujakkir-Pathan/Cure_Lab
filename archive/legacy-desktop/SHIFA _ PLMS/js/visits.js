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
      )}</select></label><div class="form-actions full"><button class="btn btn-primary">Create Visit</button></div></form>`,
  );
  saveForm(document.getElementById("visitForm"), (x) => {
    let d = AppData.load(),
      ids = [
        ...document.getElementById("visitForm").elements.testIds
          .selectedOptions,
      ].map((o) => o.value),
      v = AppData.add(
        d,
        "visits",
        {
          patientId: x.patientId,
          appointmentId: x.appointmentId,
          date: new Date().toISOString(),
          refBy: x.refBy,
          testStatus: "Pending",
          reportStatus: "Not Generated",
          paymentStatus: "Pending",
        },
        "V",
      );
    ids.forEach((t) =>
      AppData.add(
        d,
        "visitTests",
        { visitId: v.id, testId: t, status: "Pending" },
        "VT",
      ),
    );
    if (x.appointmentId) {
      let ap = d.appointments.find((a) => a.id === x.appointmentId);
      if (ap) ap.status = "Completed";
    }
    AppData.activity(d, "Visit created: " + v.id);
    AppData.save(d);
  });
}
function patientModalFromVisit() {
  modal(
    "Add Patient for Visit",
    `<form id="np" class="form-grid"><label>Name<input name="name" required></label><label>Mobile<input name="mobile" required></label><label>DOB<input type="date" name="dob"></label><label>Gender<select name="gender"><option>Male</option><option>Female</option><option>Other</option></select></label><label class="full">Address<input name="address"></label><div class="form-actions full"><button class="btn btn-primary">Save & continue</button></div></form>`,
  );
  document.getElementById("np").onsubmit = (e) => {
    e.preventDefault();
    let d = AppData.load(),
      x = Object.fromEntries(new FormData(e.target)),
      p = AppData.add(
        d,
        "patients",
        { ...x, registrationDate: new Date().toISOString() },
        "P",
      );
    AppData.activity(d, "Patient added from visit");
    AppData.save(d);
    sessionStorage.setItem("newVisitPatient", p.id);
    closeModal();
    visitModal();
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
renderVisits();
