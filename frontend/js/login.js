const authRoot = document.getElementById("authScreen");

function loginScreen() {
  authRoot.innerHTML = `<h1>Welcome back</h1><p>Sign in to manage your laboratory.</p><form id="loginForm"><label>Username<input id="username" required autocomplete="username"></label><label>Password<input id="password" type="password" required autocomplete="current-password"></label><button class="btn btn-primary" type="submit">Sign in <i class="fa-solid fa-arrow-right"></i></button></form><button class="btn btn-secondary" type="button" onclick="forgotScreen()">Forgot password?</button>`;
  document.getElementById("loginForm").onsubmit = async (e) => {
    e.preventDefault();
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
      alert(error.message || "Invalid username or password.");
      button.disabled = false;
      button.innerHTML = 'Sign in <i class="fa-solid fa-arrow-right"></i>';
    }
  };
}

function setupScreen() {
  authRoot.innerHTML = `<h1>First-Time Setup</h1><p>Create the administrator account for SHIFA PLMS.</p><form id="setupForm"><label>Admin Name<input name="name" required></label><label>Username<input name="username" required autocomplete="username"></label><label>Password<input name="password" type="password" required autocomplete="new-password"></label><label>Confirm Password<input name="confirmPassword" type="password" required autocomplete="new-password"></label><button class="btn btn-primary" type="submit">Create Administrator</button></form>`;
  document.getElementById("setupForm").onsubmit = async (e) => {
    e.preventDefault();
    const x = Object.fromEntries(new FormData(e.target));
    if (x.password !== x.confirmPassword) return alert("Passwords do not match.");
    const button = e.target.querySelector("button[type=submit]");
    button.disabled = true;
    button.textContent = "Creating...";
    try {
      await AppData.setup({ name: x.name, username: x.username, password: x.password });
      alert("Administrator account created.");
      location.href = "dashboard.html";
    } catch (error) {
      alert(error.message || "Unable to create administrator account.");
      button.disabled = false;
      button.textContent = "Create Administrator";
    }
  };
}

function forgotScreen() {
  authRoot.innerHTML = `<h1>Reset Password</h1><p>Verify your administrator account, then choose a new password.</p><form id="forgotForm"><label>Admin Name<input name="name" required></label><label>Username<input name="username" required></label><label>New Password<input name="password" type="password" required></label><label>Confirm New Password<input name="confirmPassword" type="password" required></label><button class="btn btn-primary" type="submit">Reset Password</button></form><button class="btn btn-secondary" onclick="loginScreen()">Back to sign in</button>`;
  document.getElementById("forgotForm").onsubmit = async (e) => {
    e.preventDefault();
    const x = Object.fromEntries(new FormData(e.target));
    if (x.password !== x.confirmPassword) return alert("Passwords do not match.");
    const button = e.target.querySelector("button[type=submit]");
    button.disabled = true;
    button.textContent = "Resetting...";
    try {
      await AppData.forgotPassword({
        name: x.name,
        username: x.username,
        password: x.password,
      });
      alert("Password reset. Please sign in.");
      loginScreen();
    } catch (error) {
      alert(error.message || "Account verification failed.");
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
