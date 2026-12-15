function renderDashboard() {
  let d = AppData.load(),
    hr = new Date().getHours(),
    g =
      hr < 12
        ? "morning"
        : hr < 17
          ? "afternoon"
          : hr < 21
            ? "evening"
            : "night",
    today = new Date().toDateString(),
    todayVisits = d.visits.filter(
      (v) => new Date(v.date).toDateString() === today,
    ),
    pending = d.visitTests.filter((x) => x.status !== "Completed").length,
    completed = d.visitTests.filter((x) => x.status === "Completed").length,
    pays = d.payments,
    month = new Date().getMonth(),
    rev = pays
      .filter((p) => new Date(p.date).getMonth() === month)
      .reduce((s, p) => s + Number(p.paid), 0),
    todayRev = pays
      .filter((p) => new Date(p.date).toDateString() === today)
      .reduce((s, p) => s + Number(p.paid), 0);
  layout(
    `<div class="greeting"><h2>Good ${g}, <span>${esc(d.settings.adminName)}</span>! 👋</h2><p class="muted">Here's what's happening in your laboratory today.</p></div><div class="grid cards">${[
      ["Total Patients", d.patients.length, "fa-users"],
      ["Today's Visits", todayVisits.length, "fa-stethoscope"],
      ["Pending Tests", pending, "fa-flask"],
      ["Completed Tests", completed, "fa-circle-check"],
      [
        "Pending Payments",
        pays.filter((p) => Number(p.paid) < Number(p.total)).length,
        "fa-wallet",
      ],
      ["Today's Revenue", AppData.money(d, todayRev), "fa-indian-rupee-sign"],
      ["This Month's Revenue", AppData.money(d, rev), "fa-chart-line"],
    ]
      .map(
        (x) =>
          `<div class="card metric"><div><span class="muted">${x[0]}</span><b>${x[1]}</b></div><i class="fa-solid ${x[2]}"></i></div>`,
      )
      .join(
        "",
      )}</div><div class="recent-grid" style="margin-top:18px"><div class="panel"><h3>Recent Visits</h3>${table(
      ["Patient", "Visit ID", "Date", "Tests", "Status"],
      d.visits
        .slice(-5)
        .reverse()
        .map(
          (v) =>
            `<tr><td>${esc(AppData.patient(d, v.patientId)?.name)}</td><td>${v.id}</td><td>${new Date(v.date).toLocaleDateString()}</td><td>${AppData.visitTests(d, v.id).length}</td><td>${badge(v.testStatus)}</td></tr>`,
        )
        .join(""),
    )}</div><div class="panel"><h3>Test Status</h3><div class="chart-box"><canvas id="statusChart"></canvas></div></div></div><div class="grid two-col" style="margin-top:18px"><div class="panel"><h3>Monthly Revenue</h3><div class="chart-box"><canvas id="revenueChart"></canvas></div></div><div class="panel"><h3>Recent Payments</h3>${table(
      ["Patient", "Amount", "Status"],
      pays
        .slice(-5)
        .reverse()
        .map((p) => {
          let v = AppData.visit(d, p.visitId);
          return `<tr><td>${esc(AppData.patient(d, v?.patientId)?.name)}</td><td>${AppData.money(d, p.paid)}</td><td>${badge(Number(p.paid) >= Number(p.total) ? "Paid" : Number(p.paid) ? "Partial" : "Pending")}</td></tr>`;
        })
        .join(""),
    )}</div></div>`,
  );
  if (window.Chart) {
    new Chart(document.getElementById("statusChart"), {
      type: "doughnut",
      data: {
        labels: ["Pending", "Processing", "Completed"],
        datasets: [
          {
            data: [
              d.visitTests.filter((x) => x.status === "Pending").length,
              d.visitTests.filter((x) => x.status === "Processing").length,
              completed,
            ],
            backgroundColor: ["#e89b20", "#5b8de5", "#16854c"],
          },
        ],
      },
      options: { plugins: { legend: { position: "bottom" } } },
    });
    let labels = [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec",
      ],
      vals = labels.map((_, i) =>
        pays
          .filter((p) => new Date(p.date).getMonth() === i)
          .reduce((s, p) => s + Number(p.paid), 0),
      );
    new Chart(document.getElementById("revenueChart"), {
      type: "bar",
      data: {
        labels,
        datasets: [
          { label: "Revenue", data: vals, backgroundColor: "#16854c" },
        ],
      },
      options: { maintainAspectRatio: false },
    });
  }
}
AppData.ready(renderDashboard);
