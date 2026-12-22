const authRoot = document.getElementById("authScreen");

function passwordToggleMarkup() {
  return '<button type="button" class="password-toggle" aria-label="Show password" title="Show password" aria-pressed="false"><i class="fa-solid fa-eye" aria-hidden="true"></i></button>';
}

function showFormMessage(element, message, type = "error") {
  if (!element) return;
  if (!message) {
    element.hidden = true;
    element.textContent = "";
    element.className = "form-message";
    return;
  }
  element.textContent = message;
  element.className = `form-message ${type}`;
  element.hidden = false;
}

function bindPasswordToggles() {
  authRoot.querySelectorAll(".password-toggle").forEach((button) => {
    const input = button.closest(".password-field")?.querySelector("input");
    if (!input) return;
    button.addEventListener("click", () => {
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      button.setAttribute("aria-pressed", String(show));
      button.setAttribute("aria-label", show ? "Hide password" : "Show password");
      button.title = show ? "Hide password" : "Show password";
      const icon = button.querySelector("i");
      if (icon) icon.className = show ? "fa-solid fa-eye-slash" : "fa-solid fa-eye";
    });
  });
}

function loginScreen(notice = "") {
  authRoot.innerHTML = `<h1>Welcome back</h1><p>Sign in to manage your laboratory.</p><form id="loginForm"><label>Username<input id="username" required autocomplete="username"></label><label>Password<span class="password-field"><input id="password" type="password" required autocomplete="current-password">${passwordToggleMarkup()}</span></label><button type="button" class="forgot-link" id="forgotLink">Forgot Password?</button><p class="form-message" id="loginMessage" role="alert" hidden></p><button class="btn btn-primary" type="submit">Sign in <i class="fa-solid fa-arrow-right"></i></button></form>`;
  bindPasswordToggles();
  const message = document.getElementById("loginMessage");
  if (typeof notice === "string" && notice) showFormMessage(message, notice, "success");
  document.getElementById("forgotLink").addEventListener("click", () => forgotScreen());
  document.getElementById("loginForm").onsubmit = async (e) => {
    e.preventDefault();
    showFormMessage(message, "");
    const button = e.target.querySelector("button[type=submit]");
    button.disabled = true;
    button.innerHTML = "Signing in...";
    try {
      await AppData.login(
        document.getElementById("username").value.trim(),
        document.getElementById("password").value,
      );
      location.href = "dashboard.html";
    } catch (error) {
      showFormMessage(message, error.message || "Invalid username or password.", "error");
      button.disabled = false;
      button.innerHTML = 'Sign in <i class="fa-solid fa-arrow-right"></i>';
    }
  };
}

function setupScreen() {
  authRoot.innerHTML = `<h1>First-Time Setup</h1><p>Create the administrator account for SHIFA PLMS.</p><form id="setupForm"><label>Admin Name<input name="name" required></label><label>Username<input name="username" required autocomplete="username"></label><label>Password<span class="password-field"><input name="password" type="password" required minlength="6" autocomplete="new-password">${passwordToggleMarkup()}</span></label><label>Confirm Password<span class="password-field"><input name="confirmPassword" type="password" required minlength="6" autocomplete="new-password">${passwordToggleMarkup()}</span></label><p class="form-message" id="setupMessage" role="alert" hidden></p><button class="btn btn-primary" type="submit">Create Administrator</button></form>`;
  bindPasswordToggles();
  const message = document.getElementById("setupMessage");
  document.getElementById("setupForm").onsubmit = async (e) => {
    e.preventDefault();
    showFormMessage(message, "");
    const x = Object.fromEntries(new FormData(e.target));
    if (x.password.length < 6) {
      showFormMessage(message, "Password must be at least 6 characters.", "error");
      return;
    }
    if (x.password !== x.confirmPassword) {
      showFormMessage(message, "Passwords do not match.", "error");
      return;
    }
    const button = e.target.querySelector("button[type=submit]");
    button.disabled = true;
    button.textContent = "Creating...";
    try {
      await AppData.setup({ name: x.name, username: x.username, password: x.password });
      alert("Administrator account created.");
      location.href = "dashboard.html";
    } catch (error) {
      showFormMessage(message, error.message || "Unable to create administrator account.", "error");
      button.disabled = false;
      button.textContent = "Create Administrator";
    }
  };
}

function forgotScreen() {
  authRoot.innerHTML = `<h1>Reset Password</h1><p>Verify your administrator account, then choose a new password.</p><form id="forgotForm"><label>Admin Name<input name="name" required></label><label>Username<input name="username" required autocomplete="username"></label><label>New Password<span class="password-field"><input name="password" type="password" required minlength="6" autocomplete="new-password">${passwordToggleMarkup()}</span></label><label>Confirm New Password<span class="password-field"><input name="confirmPassword" type="password" required minlength="6" autocomplete="new-password">${passwordToggleMarkup()}</span></label><p class="form-message" id="forgotMessage" role="alert" hidden></p><button class="btn btn-primary" type="submit">Reset Password</button></form><button class="btn btn-secondary" type="button" id="backToLogin">Back to sign in</button>`;
  bindPasswordToggles();
  const message = document.getElementById("forgotMessage");
  document.getElementById("backToLogin").addEventListener("click", () => loginScreen());
  document.getElementById("forgotForm").onsubmit = async (e) => {
    e.preventDefault();
    showFormMessage(message, "");
    const x = Object.fromEntries(new FormData(e.target));
    if (x.password.length < 6) {
      showFormMessage(message, "Password must be at least 6 characters.", "error");
      return;
    }
    if (x.password !== x.confirmPassword) {
      showFormMessage(message, "Passwords do not match.", "error");
      return;
    }
    const button = e.target.querySelector("button[type=submit]");
    button.disabled = true;
    button.textContent = "Resetting...";
    try {
      await AppData.forgotPassword({
        name: x.name.trim(),
        username: x.username.trim(),
        password: x.password,
      });
      loginScreen("Password reset successfully. Please sign in with your new password.");
    } catch (error) {
      showFormMessage(message, error.message || "Account verification failed.", "error");
      button.disabled = false;
      button.textContent = "Reset Password";
    }
  };
}

(async function init() {
  try {
    const status = await AppData.authStatus();
    status.hasAdmin ? loginScreen() : setupScreen();
  } catch (error) {
    const message = String(error.message || "Backend is unavailable.").replace(
      /[&<>"]/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
    );
    authRoot.innerHTML = `<h1>SHIFA PLMS</h1><p>${message}</p><p class="muted">Start the backend server and reload this page.</p>`;
  }
})();
