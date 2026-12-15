function renderAnalytics() {
  let d = AppData.load(),
    paid = d.payments.reduce((s, p) => s + Number(p.paid), 0),
    due = d.payments.reduce((s, p) => s + Number(p.total - p.paid), 0),
    cats = {};
  d.visitTests.forEach((v) => {
    let c = AppData.test(d, v.testId)?.category || "Other";
    cats[c] = (cats[c] || 0) + 1;
  });
  layout(
    heading("Analytics") +
      `<div class="grid cards"><div class="card"><span class="muted">Total Patients</span><b>${d.patients.length}</b></div><div class="card"><span class="muted">Total Visits</span><b>${d.visits.length}</b></div><div class="card"><span class="muted">Paid Amount</span><b>${AppData.money(d, paid)}</b></div><div class="card"><span class="muted">Pending Amount</span><b>${AppData.money(d, due)}</b></div></div><div class="grid two-col" style="margin-top:18px"><div class="panel"><h3>Monthly Revenue</h3><div class="chart-box"><canvas id="monthly"></canvas></div></div><div class="panel"><h3>Tests by Category</h3><div class="chart-box"><canvas id="categories"></canvas></div></div></div><div class="panel" style="margin-top:18px"><h3>Most Performed Tests</h3>${table(
        ["Test", "Times Performed"],
        Object.entries(
          d.visitTests.reduce((a, vt) => {
            let n = AppData.test(d, vt.testId)?.name || "Test";
            a[n] = (a[n] || 0) + 1;
            return a;
          }, {}),
        )
          .sort((a, b) => b[1] - a[1])
          .map((x) => `<tr><td>${esc(x[0])}</td><td>${x[1]}</td></tr>`)
          .join(""),
      )}</div>`,
  );
  let vals = Array.from({ length: 12 }, (_, i) =>
    d.payments
      .filter((p) => new Date(p.date).getMonth() === i)
      .reduce((s, p) => s + Number(p.paid), 0),
  );
  new Chart(document.getElementById("monthly"), {
    type: "line",
    data: {
      labels: [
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
      datasets: [
        {
          label: "Revenue",
          data: vals,
          borderColor: "#14854c",
          backgroundColor: "#14854c44",
          fill: true,
        },
      ],
    },
    options: { maintainAspectRatio: false },
  });
  new Chart(document.getElementById("categories"), {
    type: "doughnut",
    data: {
      labels: Object.keys(cats),
      datasets: [
        {
          data: Object.values(cats),
          backgroundColor: ["#075c58", "#16854c", "#e89b20", "#5b8de5"],
        },
      ],
    },
    options: { maintainAspectRatio: false },
  });
}
AppData.ready(renderAnalytics);
