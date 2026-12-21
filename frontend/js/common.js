if (!AppData.token()) location.href = AppData.loginPath();
const PAGES = {
  dashboard: ["Dashboard", "fa-table-columns"],
  patients: ["Patients", "fa-users"],
  appointments: ["Appointments", "fa-calendar-days"],
  visits: ["Visits", "fa-stethoscope"],
  tests: ["Tests", "fa-vial"],
  samples: ["Samples", "fa-flask"],
  testing: ["Testing / Results", "fa-microscope"],
  reports: ["Reports", "fa-file-lines"],
  payments: ["Payments", "fa-credit-card"],
  analytics: ["Analytics", "fa-chart-pie"],
  "import-data": ["Import Data", "fa-file-import"],
  admin: ["Admin", "fa-user-shield"],
  settings: ["Settings", "fa-gear"],
};
const BASE = location.pathname.includes("/pages/") ? "../" : "";
function path(k) {
  return k === "dashboard"
    ? BASE + "dashboard.html"
    : BASE + "pages/" + k + ".html";
}
function esc(s) {
  return String(s ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
}
function badge(s) {
  const value = s || "Pending";
  return `<span class="badge ${AppData.statusClass(value)}">${value === "Completed" ? '<i class="fa-solid fa-circle-check"></i> ' : ""}${esc(value)}</span>`;
}
function layout(inner) {
  const d = AppData.load(),
    key = document.body.dataset.page,
    title = PAGES[key][0];
  document.getElementById("app").innerHTML =
    `<div class="shell"><aside class="sidebar"><a class="brand" href="${path("dashboard")}"><i class="fa-solid fa-microscope"></i><span><b>SHIFA</b><small>PATHOLOGY LABORATORY</small></span></a><nav class="nav">${Object.entries(
      PAGES,
    )
      .map(
        ([k, v]) =>
          `<a class="${k === key ? "active" : ""}" href="${path(k)}"><i class="fa-solid ${v[1]}"></i><span>${v[0]}</span></a>`,
      )
      .join(
        "",
      )}</nav><a href="#" onclick="AppData.logout();return false" style="margin:16px;color:#c0392b;font-weight:600"><i class="fa-solid fa-right-from-bracket"></i> Sign out</a></aside><main class="main"><header class="topbar"><h1>${title}</h1><div class="top-actions"><button class="icon-btn" onclick="toggleNotices()"><i class="fa-regular fa-bell"></i></button><div class="notify-panel" id="notices" hidden>${notifications(d)}</div><div class="profile"><span class="avatar">${esc((d.settings.adminName || "A")[0])}</span><div><b>${esc(d.settings.adminName)}</b><small class="muted">${esc(d.settings.role)}</small></div></div></div></header><section class="content">${inner}</section></main></div>`;
  setTimeout(attachSafetyDeleteActions, 0);
}
function notifications(d) {
  let p = d.visitTests.filter((x) => x.status !== "Completed").length,
    bal = d.payments.filter((x) => Number(x.paid) < Number(x.total)).length,
    re = d.samples.filter((x) => x.status === "Recollection Required").length;
  return `<b>Notifications</b><p>${p || "No"} pending test${p === 1 ? "" : "s"}</p><p>${bal || "No"} pending payment${bal === 1 ? "" : "s"}</p><p>${d.reports.length} report${d.reports.length === 1 ? "" : "s"} ready</p>${re ? `<p>${re} sample recollection required</p>` : ""}`;
}
function toggleNotices() {
  const e = document.getElementById("notices");
  e.hidden = !e.hidden;
}
function heading(title, button = "") {
  return `<div class="page-heading"><div><h2>${title}</h2><p class="muted">Manage your laboratory data in one connected workspace.</p></div>${button}</div>`;
}
function modal(title, body) {
  document.body.insertAdjacentHTML(
    "beforeend",
    `<div class="modal" id="modal"><div class="modal-box"><button class="icon-btn" style="float:right" onclick="closeModal()"><i class="fa-solid fa-xmark"></i></button><h2>${title}</h2>${body}</div></div>`,
  );
}
function closeModal() {
  document.getElementById("modal")?.remove();
}
function selectPatients(selected = "") {
  let d = AppData.load();
  return `<select name="patientId" required><option value="">Select patient</option>${d.patients.filter((p) => p.active !== false || p.id === selected).map((p) => `<option value="${p.id}" ${p.id === selected ? "selected" : ""}>${esc(p.name)} · ${p.id} · ${esc(p.mobile)}</option>`).join("")}</select>`;
}
function table(headers, rows) {
  return `<div class="table-wrap"><table><thead><tr>${headers.map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>${rows || `<tr><td colspan="${headers.length}" class="empty">No records yet.</td></tr>`}</tbody></table></div>`;
}
function saveForm(form, fn) {
  form.onsubmit = async (e) => {
    e.preventDefault();
    const submit = form.querySelector('button[type="submit"], button:not([type])');
    const previous = submit ? submit.innerHTML : "";
    if (submit) {
      submit.disabled = true;
      submit.innerHTML = "Saving...";
    }
    try {
      await fn(Object.fromEntries(new FormData(form)));
      closeModal();
      location.reload();
    } catch (error) {
      alert(error.message || "Unable to save changes.");
      if (submit) {
        submit.disabled = false;
        submit.innerHTML = previous;
      }
    }
  };
}
function currentPage() {
  return document.body.dataset.page;
}
const DELETE_ENDPOINTS = {
  patient: (id) => `/patients/${id}`,
  appointment: (id) => `/appointments/${id}`,
  visit: (id) => `/visits/${id}`,
  test: (id) => `/tests/${id}`,
  sample: (id) => `/samples/${id}`,
  report: (id) => `/reports/${id}`,
  payment: (id) => `/payments/${id}`,
  user: (id) => `/users/${id}`,
};
async function confirmDelete(type, id, label) {
  if (!confirm(`Permanently delete ${label}? This cannot be undone.`)) return;
  const endpoint = DELETE_ENDPOINTS[type];
  if (!endpoint) return alert("This record cannot be deleted here.");
  try {
    await AppData.api("DELETE", endpoint(id));
    closeModal();
    location.reload();
  } catch (error) {
    alert(error.message || "Unable to delete this record.");
  }
}
function attachSafetyDeleteActions() {
  const page = currentPage();
  if (page === "visits")
    document.querySelectorAll("tbody tr").forEach((row) => {
      const id = row.cells[0]?.textContent.trim();
      const cell = row.cells[row.cells.length - 1];
      if (id && cell && !cell.querySelector(".delete-record"))
        cell.insertAdjacentHTML(
          "beforeend",
          ` <button class="btn btn-secondary delete-record" onclick="confirmDelete('visit','${id}','visit ${id}')">Delete</button>`,
        );
    });
  if (page === "samples")
    document.querySelectorAll("tbody tr").forEach((row) => {
      const id = row.cells[3]?.textContent.trim();
      const cell = row.cells[row.cells.length - 1];
      if (id && id !== "—" && cell && !cell.querySelector(".delete-record"))
        cell.insertAdjacentHTML(
          "beforeend",
          ` <button class="btn btn-secondary delete-record" onclick="confirmDelete('sample','${id}','sample ${id}')">Delete</button>`,
        );
    });
}
