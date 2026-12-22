const API_BASE = String(window.SHIFA_API_BASE || "http://localhost:5000/api").replace(/\/$/, "");
const TOKEN_KEY = "shifa_plms_token";
const USER_KEY = "shifa_plms_user";
let __data = null;

class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

const AppData = {
  token() {
    return localStorage.getItem(TOKEN_KEY);
  },
  user() {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || "null");
    } catch {
      return null;
    }
  },
  setSession(token, user) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    __data = null;
  },
  loginPath() {
    return (location.pathname.includes("/pages/") ? "../" : "") + "login.html";
  },
  logout() {
    this.clearSession();
    if (!location.pathname.endsWith("login.html")) {
      location.href = this.loginPath();
    }
  },
  async api(method, path, body) {
    const headers = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const token = this.token();
    if (token) headers.Authorization = "Bearer " + token;

    let response;
    try {
      response = await fetch(API_BASE + path, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new ApiError("Cannot reach the backend server. Make sure it is running.", 0);
    }

    const text = await response.text();
    let payload = null;
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = text;
      }
    }

    if (!response.ok) {
      const message =
        (payload && payload.error && payload.error.details && payload.error.details[0]?.message) ||
        (payload && payload.error && payload.error.message) ||
        (typeof payload === "string" && payload) ||
        `Request failed with status ${response.status}`;
      const error = new ApiError(message, response.status, payload?.error?.details);
      if (response.status === 401 && !path.startsWith("/auth/login")) {
        this.logout();
      }
      throw error;
    }
    return payload;
  },
  async authStatus() {
    return this.api("GET", "/auth/status");
  },
  async login(username, password) {
    const result = await this.api("POST", "/auth/login", { username, password });
    this.setSession(result.token, result.user);
    return result;
  },
  async setup(payload) {
    const result = await this.api("POST", "/auth/setup", payload);
    this.setSession(result.token, result.user);
    return result;
  },
  async forgotPassword(payload) {
    return this.api("POST", "/auth/forgot-password", payload);
  },
  async refresh() {
    __data = await this.api("GET", "/bootstrap");
    return __data;
  },
  ready(render) {
    if (!this.token()) {
      location.href = this.loginPath();
      return;
    }
    this.refresh()
      .then(() => render())
      .catch((error) => {
        if (error.status === 401) return;
        console.error(error);
        const root = document.getElementById("app");
        if (root) {
          root.innerHTML = `<div class="panel" style="margin:24px"><h2>Unable to load application data</h2><p>${esc(error.message)}</p></div>`;
        } else {
          alert(error.message);
        }
      });
  },
  load() {
    if (!__data) throw new Error("Application data has not been loaded yet.");
    return __data;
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
    return (d.settings.currency || "₹") + Number(n || 0).toLocaleString("en-IN");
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
};
