function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Unable to read the signature image."));
    reader.readAsDataURL(file);
  });
}

function renderSettings() {
  const d = AppData.load(),
    s = d.settings;
  layout(
    heading("Settings") +
      `<form id="settingsForm" class="grid two-col"><section class="panel"><h3>Admin Profile</h3><div class="form-grid"><label>Admin Name<input name="adminName" value="${esc(s.adminName)}"></label><label>Username<input name="username" value="${esc(s.username)}"></label><label>Role<input name="role" value="${esc(s.role)}"></label></div></section><section class="panel"><h3>Laboratory Information</h3><div class="form-grid"><label class="full">Laboratory Name<input name="labName" value="${esc(s.labName)}"></label><label class="full">Address<textarea name="address">${esc(s.address)}</textarea></label><label>Phone<input name="phone" value="${esc(s.phone)}"></label><label>Currency<input name="currency" value="${esc(s.currency)}"></label></div></section><section class="panel"><h3>Report Authorization</h3><p class="muted">This latest saved person information is used automatically on generated and printed reports.</p><div class="form-grid"><label>Authorized Name<input name="authorName" value="${esc(s.authorName)}"></label><label>Degree / Qualification<input name="authorDegree" value="${esc(s.authorDegree)}"></label><label class="full">Designation<input name="authorDesignation" value="${esc(s.authorDesignation)}"></label><label class="full">Optional Signature Image<input type="file" id="signatureFile" accept="image/*"></label>${s.signature ? '<img class="signature" src="' + s.signature + '">' : ""}</div></section><section class="panel"><h3>Report & Application Preferences</h3><div class="form-grid"><label>Default Category Heading<input name="categoryHeading" value="${esc(s.categoryHeading || "")}"></label><label>Date Format<input name="dateFormat" value="${esc(s.dateFormat)}"></label><label class="full">Report Footer<textarea name="footer">${esc(s.footer)}</textarea></label></div><div class="form-actions"><button type="button" class="btn btn-secondary" onclick="exportData()">Backup / Export Data</button><button class="btn btn-primary" type="submit">Save Settings</button></div></section></form><section class="panel" style="margin-top:18px"><h3>Data Management</h3><p class="muted">Reset permanently clears all accounts, laboratory records, imported data, reports and application history. Project source files are not affected.</p><button class="btn btn-secondary" onclick="resetAllData()">Reset All Application Data</button></section>`,
  );
  document.getElementById("settingsForm").onsubmit = async (e) => {
    e.preventDefault();
    const button = e.target.querySelector("button[type=submit]");
    button.disabled = true;
    button.textContent = "Saving...";
    try {
      const payload = Object.fromEntries(new FormData(e.target));
      const file = document.getElementById("signatureFile").files[0];
      if (file) payload.signature = await readFileAsDataURL(file);
      await AppData.api("PUT", "/settings", payload);
      alert("Settings saved.");
      location.reload();
    } catch (error) {
      alert(error.message || "Unable to save settings.");
      button.disabled = false;
      button.textContent = "Save Settings";
    }
  };
}

async function resetAllData() {
  if (!confirm("WARNING: This permanently deletes the administrator account and every stored patient, visit, sample, result, report, payment, imported record, notification and analytics record. Continue?")) return;
  if (!confirm("This cannot be undone. Reset all SHIFA application data now?")) return;
  try {
    await AppData.api("POST", "/settings/reset");
    AppData.clearSession();
    alert("All application data has been reset. Create a new administrator account.");
    location.href = "../login.html";
  } catch (error) {
    alert(error.message || "Unable to reset application data.");
  }
}

function exportData() {
  const blob = new Blob([JSON.stringify(AppData.load(), null, 2)], { type: "application/json" }),
    a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "shifa-plms-backup.json";
  a.click();
  URL.revokeObjectURL(a.href);
}

AppData.ready(renderSettings);
