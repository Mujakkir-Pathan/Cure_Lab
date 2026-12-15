const DB_KEY = "shifa_plms_v1";
const AppData = {
  load() {
    let d = localStorage.getItem(DB_KEY);
    if (!d) {
      d = this.seed();
      localStorage.setItem(DB_KEY, JSON.stringify(d));
    }
    const data = JSON.parse(d);
    this.migrate(data);
    localStorage.setItem(DB_KEY, JSON.stringify(data));
    return data;
  },
  save(d) {
    localStorage.setItem(DB_KEY, JSON.stringify(d));
  },
  seed() {
    const now = new Date().toISOString();
    return {
      settings: {
        adminName: "",
        username: "",
        role: "Administrator",
        labName: "SHIFA COMPUTERISED LABORATORY",
        address:
          "Opp. Shifa Hospital, Devi Galli, Sangamner, Maharashtra - 422605",
        phone: "9555796396, 9096921688",
        currency: "₹",
        dateFormat: "DD-MM-YYYY",
        footer:
          "These are only laboratory and technical results. Kindly consult your physician for diagnosis and treatment.",
        authorName: "Dr. Sameer Inamdar",
        authorDegree: "M.B.B.S., D.C.P. (Pathology)",
        authorDesignation: "Consultant Pathologist",
        signature: "",
      },
      users: [],
      patients: [
        {
          id: "P001",
          name: "Karim Shaikh",
          mobile: "9876543210",
          dob: "1998-06-12",
          gender: "Male",
          address: "Sangamner",
          registrationDate: now,
        },
        {
          id: "P002",
          name: "Sana Shaikh",
          mobile: "9876543222",
          dob: "1994-01-05",
          gender: "Female",
          address: "Sangamner",
          registrationDate: now,
        },
      ],
      tests: [
        {
          id: "T001",
          name: "CBC (Complete Blood Count)",
          code: "CBC",
          category: "Haematology",
          sampleType: "Blood",
          price: 450,
          tat: "24 Hours",
          description: "Complete blood count",
          active: true,
        },
        {
          id: "T002",
          name: "Blood Sugar",
          code: "BS",
          category: "Biochemistry",
          sampleType: "Blood",
          price: 120,
          tat: "12 Hours",
          description: "Blood glucose",
          active: true,
        },
      ],
      parameters: [
        {
          id: "TP001",
          testId: "T001",
          name: "Hemoglobin (Hb)",
          unit: "g/dL",
          range: "13.0 - 17.0",
          resultType: "Number",
          order: 1,
        },
        {
          id: "TP002",
          testId: "T001",
          name: "RBC Count",
          unit: "million/µL",
          range: "4.50 - 5.50",
          resultType: "Number",
          order: 2,
        },
        {
          id: "TP003",
          testId: "T001",
          name: "Total WBC Count",
          unit: "/µL",
          range: "4,000 - 11,000",
          resultType: "Number",
          order: 3,
        },
        {
          id: "TP004",
          testId: "T001",
          name: "Platelet Count",
          unit: "lakh/µL",
          range: "1.50 - 4.50",
          resultType: "Number",
          order: 4,
        },
        {
          id: "TP005",
          testId: "T001",
          name: "Hematocrit (PCV)",
          unit: "%",
          range: "40 - 50",
          resultType: "Number",
          order: 5,
        },
        {
          id: "TP006",
          testId: "T001",
          name: "MCV",
          unit: "fL",
          range: "80 - 100",
          resultType: "Number",
          order: 6,
        },
        {
          id: "TP007",
          testId: "T002",
          name: "Blood Sugar",
          unit: "mg/dL",
          range: "70 - 140",
          resultType: "Number",
          order: 1,
        },
      ],
      appointments: [],
      visits: [
        {
          id: "V001",
          patientId: "P001",
          appointmentId: "",
          date: now,
          refBy: "Dr. Sameer Inamdar",
          testStatus: "Completed",
          reportStatus: "Generated",
          paymentStatus: "Partial",
        },
      ],
      visitTests: [
        { id: "VT001", visitId: "V001", testId: "T001", status: "Completed" },
      ],
      samples: [
        { id: "S001", visitTestId: "VT001", status: "Completed", reason: "" },
      ],
      results: [
        {
          id: "R001",
          sampleId: "S001",
          parameterId: "TP001",
          value: "13.5",
          verified: true,
        },
        {
          id: "R002",
          sampleId: "S001",
          parameterId: "TP002",
          value: "4.80",
          verified: true,
        },
        {
          id: "R003",
          sampleId: "S001",
          parameterId: "TP003",
          value: "7200",
          verified: true,
        },
        {
          id: "R004",
          sampleId: "S001",
          parameterId: "TP004",
          value: "2.45",
          verified: true,
        },
      ],
      reports: [{ id: "REP001", visitId: "V001", visitTestId: "VT001", createdAt: now }],
      payments: [
        {
          id: "PAY001",
          visitId: "V001",
          total: 450,
          paid: 250,
          method: "Cash",
          date: now,
        },
      ],
      activity: [{ text: "Demo CBC report generated", at: now }],
    };
  },
  id(d, key, prefix) {
    const n = (d[key] || []).length + 1;
    return prefix + String(n).padStart(3, "0");
  },
  add(d, key, item, prefix) {
    item.id = this.id(d, key, prefix);
    d[key].push(item);
    return item;
  },
  activity(d, text) {
    d.activity.unshift({ text, at: new Date().toISOString() });
    d.activity = d.activity.slice(0, 50);
  },
  patient(d, id) {
    return d.patients.find((x) => x.id === id);
  },
  test(d, id) {
    return d.tests.find((x) => x.id === id);
  },
  visit(d, id) {
    return d.visits.find((x) => x.id === id);
  },
  visitTests(d, id) {
    return d.visitTests.filter((x) => x.visitId === id);
  },
  sample(d, vt) {
    return d.samples.find((x) => x.visitTestId === vt);
  },
  money(d, n) {
    return (
      (d.settings.currency || "₹") + Number(n || 0).toLocaleString("en-IN")
    );
  },
  age(dob) {
    if (!dob) return "—";
    let a = new Date().getFullYear() - new Date(dob).getFullYear();
    return a;
  },
  statusClass(s) {
    return String(s || "")
      .toLowerCase()
      .replaceAll(" ", "");
  },
  visitTotal(d, id) {
    return this.visitTests(d, id).reduce(
      (s, x) => s + Number(this.test(d, x.testId)?.price || 0),
      0,
    );
  },
  payment(d, id) {
    return d.payments.find((x) => x.visitId === id);
  },
  reportForVisitTest(d, visitTestId) {
    return d.reports.find((x) => x.visitTestId === visitTestId);
  },
  migrate(d) {
    d.patients.forEach((p) => { if (typeof p.active !== "boolean") p.active = true; });
    (d.reports || []).filter((r) => !r.visitTestId).forEach((r) => {
      const visitTests = this.visitTests(d, r.visitId);
      if (!visitTests.length) return;
      r.visitTestId = visitTests[0].id;
      visitTests.slice(1).forEach((vt) => {
        if (!d.reports.some((x) => x.visitTestId === vt.id)) this.add(d, "reports", { visitId: r.visitId, visitTestId: vt.id, createdAt: r.createdAt }, "REP");
      });
    });
  },
  hasAdminAccount(d) { return d.users.some((u) => u.role === "Administrator" && u.active !== false && !!u.password); },
  reset() { const d=this.seed(); d.users=[]; d.patients=[]; d.tests=[]; d.parameters=[]; d.appointments=[]; d.visits=[]; d.visitTests=[]; d.samples=[]; d.results=[]; d.reports=[]; d.payments=[]; d.activity=[]; Object.assign(d.settings,{adminName:"",username:"",role:"Administrator",labName:"",address:"",phone:"",authorName:"",authorDegree:"",authorDesignation:"",signature:""}); localStorage.setItem(DB_KEY,JSON.stringify(d)); sessionStorage.removeItem("shifaAuth"); },
  remove(d, type, id) {
    const byId = (key, value) => d[key].filter((x) => x.id !== value);
    if (type === "patient") { d.appointments = d.appointments.filter((x) => x.patientId !== id); d.visits.filter((x) => x.patientId === id).map((x) => x.id).forEach((visitId) => this.remove(d, "visit", visitId)); d.patients = byId("patients", id); }
    else if (type === "appointment") { d.visits.filter((x) => x.appointmentId === id).forEach((x) => x.appointmentId = ""); d.appointments = byId("appointments", id); }
    else if (type === "visit") { this.visitTests(d, id).map((x) => x.id).forEach((visitTestId) => this.remove(d, "visitTest", visitTestId)); d.payments = d.payments.filter((x) => x.visitId !== id); d.reports = d.reports.filter((x) => x.visitId !== id); d.visits = byId("visits", id); }
    else if (type === "visitTest") { const sample = this.sample(d, id); if (sample) this.remove(d, "sample", sample.id); d.reports = d.reports.filter((x) => x.visitTestId !== id); d.visitTests = byId("visitTests", id); }
    else if (type === "test") { if (d.visitTests.some((x) => x.testId === id)) return { ok:false, message:"This test is used by existing visits. Deactivate it instead to preserve medical records." }; d.parameters = d.parameters.filter((x) => x.testId !== id); d.tests = byId("tests", id); }
    else if (type === "sample") { const s=d.samples.find((x) => x.id === id); if (s) { d.results=d.results.filter((x) => x.sampleId !== id); d.reports=d.reports.filter((x) => x.visitTestId !== s.visitTestId); } d.samples=byId("samples",id); }
    else if (type === "result") d.results=byId("results",id);
    else if (type === "report") d.reports=byId("reports",id);
    else if (type === "payment") { const p=d.payments.find((x) => x.id === id); if (p) { const v=this.visit(d,p.visitId); if(v) v.paymentStatus="Pending"; } d.payments=byId("payments",id); }
    else if (type === "user") { const u=d.users.find((x) => x.id === id); if (u?.role === "Administrator" && d.users.filter((x) => x.role === "Administrator" && x.password).length <= 1) return {ok:false,message:"The only administrator account cannot be deleted."}; d.users=byId("users",id); }
    return { ok:true };
  },
};
