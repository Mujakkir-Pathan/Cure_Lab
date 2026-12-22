const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const prisma = require("../src/config/prisma");

const ADMIN = { username: "admin", password: "Admin@123" };

async function login() {
  const response = await request(app).post("/api/auth/login").send(ADMIN);
  assert.equal(response.status, 200);
  assert.ok(response.body.token);
  return response.body.token;
}

test("SHIFA PLMS API integration", async (t) => {
  let token;
  const created = { patient: null, appointment: null, visit: null, report: null, payment: null, user: null };

  try {
    await t.test("health and public auth status respond", async () => {
      const health = await request(app).get("/api/health");
      assert.equal(health.status, 200);
      assert.equal(health.body.status, "ok");

      const status = await request(app).get("/api/auth/status");
      assert.equal(status.status, 200);
      assert.equal(status.body.hasAdmin, true);
    });

    await t.test("rejects invalid login and protects private routes", async () => {
      const bad = await request(app)
        .post("/api/auth/login")
        .send({ username: ADMIN.username, password: "wrong-password" });
      assert.equal(bad.status, 401);

      const unauthorized = await request(app).get("/api/bootstrap");
      assert.equal(unauthorized.status, 401);
    });

    await t.test("resets administrator password and allows login with the new password", async () => {
      const admin = await prisma.user.findUnique({ where: { username: ADMIN.username } });
      assert.ok(admin);

      const invalid = await request(app).post("/api/auth/forgot-password").send({
        name: "Wrong Name",
        username: ADMIN.username,
        password: "Admin@456",
      });
      assert.equal(invalid.status, 422);

      const newPassword = "Admin@456";
      try {
        const reset = await request(app).post("/api/auth/forgot-password").send({
          name: admin.name,
          username: ADMIN.username,
          password: newPassword,
        });
        assert.equal(reset.status, 200);
        assert.equal(reset.body.message, "Password reset successfully");

        const oldLogin = await request(app).post("/api/auth/login").send(ADMIN);
        assert.equal(oldLogin.status, 401);

        const newLogin = await request(app).post("/api/auth/login").send({
          username: ADMIN.username,
          password: newPassword,
        });
        assert.equal(newLogin.status, 200);
        assert.ok(newLogin.body.token);
      } finally {
        const restore = await request(app).post("/api/auth/forgot-password").send({
          name: admin.name,
          username: ADMIN.username,
          password: ADMIN.password,
        });
        assert.equal(restore.status, 200);
      }
    });

    token = await login();
    const auth = { Authorization: `Bearer ${token}` };

    await t.test("returns the bootstrap snapshot", async () => {
      const response = await request(app).get("/api/bootstrap").set(auth);
      assert.equal(response.status, 200);
      for (const key of [
        "settings",
        "users",
        "patients",
        "tests",
        "parameters",
        "appointments",
        "visits",
        "visitTests",
        "samples",
        "results",
        "reports",
        "payments",
        "activity",
      ]) {
        assert.ok(key in response.body, `missing bootstrap key ${key}`);
      }
      assert.ok(response.body.patients.length >= 2);
      assert.ok(!("passwordHash" in response.body.users[0]));
    });

    await t.test("validates patient input and performs patient CRUD", async () => {
      const invalid = await request(app)
        .post("/api/patients")
        .set(auth)
        .send({ name: "" });
      assert.equal(invalid.status, 422);

      const createdPatient = await request(app)
        .post("/api/patients")
        .set(auth)
        .send({
          name: "API Test Patient",
          mobile: "9000000001",
          dob: "1990-02-03",
          gender: "Other",
          address: "Test address",
        });
      assert.equal(createdPatient.status, 201);
      created.patient = createdPatient.body.id;

      const updated = await request(app)
        .put(`/api/patients/${created.patient}`)
        .set(auth)
        .send({ address: "Updated address" });
      assert.equal(updated.status, 200);
      assert.equal(updated.body.address, "Updated address");

      const toggled = await request(app)
        .patch(`/api/patients/${created.patient}/toggle`)
        .set(auth);
      assert.equal(toggled.status, 200);
      assert.equal(toggled.body.active, false);

      await request(app).patch(`/api/patients/${created.patient}/toggle`).set(auth);
    });

    await t.test("runs the sample, result, report and payment workflow", async () => {
      const appointment = await request(app)
        .post("/api/appointments")
        .set(auth)
        .send({
          patientId: created.patient,
          date: "2026-12-20",
          time: "10:30",
          status: "Scheduled",
          notes: "API test",
        });
      assert.equal(appointment.status, 201);
      created.appointment = appointment.body.id;

      const visit = await request(app)
        .post("/api/visits")
        .set(auth)
        .send({
          patientId: created.patient,
          appointmentId: created.appointment,
          refBy: "Dr API",
          testIds: ["T002"],
        });
      assert.equal(visit.status, 201);
      created.visit = visit.body.id;
      assert.equal(visit.body.visitTests.length, 1);
      const visitTestId = visit.body.visitTests[0].id;

      const sample = await request(app)
        .put(`/api/visit-tests/${visitTestId}/sample`)
        .set(auth)
        .send({ status: "Collected", reason: "" });
      assert.equal(sample.status, 200);

      const bootstrap = await request(app).get("/api/bootstrap").set(auth);
      const parameter = bootstrap.body.parameters.find((p) => p.testId === "T002");
      assert.ok(parameter);

      const results = await request(app)
        .put(`/api/visit-tests/${visitTestId}/results`)
        .set(auth)
        .send({ results: { [parameter.id]: "95" } });
      assert.equal(results.status, 200);

      const verified = await request(app)
        .post(`/api/visit-tests/${visitTestId}/verify`)
        .set(auth);
      assert.equal(verified.status, 200);
      created.report = verified.body.id;
      assert.match(created.report, /^REP/);

      const completed = await request(app).get("/api/bootstrap").set(auth);
      assert.equal(
        completed.body.visitTests.find((vt) => vt.id === visitTestId).status,
        "Completed",
      );
      assert.equal(
        completed.body.samples.find((s) => s.visitTestId === visitTestId).status,
        "Completed",
      );
      assert.ok(completed.body.reports.some((r) => r.id === created.report));

      const lockedResults = await request(app)
        .put(`/api/visit-tests/${visitTestId}/results`)
        .set(auth)
        .send({ results: { [parameter.id]: "100" } });
      assert.equal(lockedResults.status, 409);

      const lockedSample = await request(app)
        .put(`/api/visit-tests/${visitTestId}/sample`)
        .set(auth)
        .send({ status: "Collected", reason: "" });
      assert.equal(lockedSample.status, 409);

      const regenerated = await request(app)
        .post("/api/reports")
        .set(auth)
        .send({ visitTestId });
      assert.equal(regenerated.status, 201);
      assert.equal(regenerated.body.id, created.report);

      const stillCompleted = await request(app).get("/api/bootstrap").set(auth);
      assert.equal(
        stillCompleted.body.visitTests.find((vt) => vt.id === visitTestId).status,
        "Completed",
      );
      assert.ok(stillCompleted.body.reports.some((r) => r.id === created.report));

      const payment = await request(app)
        .post("/api/payments")
        .set(auth)
        .send({ visitId: created.visit, total: 120, paid: 120, method: "UPI" });
      assert.equal(payment.status, 201);
      created.payment = payment.body.id;

      const after = await request(app).get("/api/bootstrap").set(auth);
      const report = after.body.reports.find((r) => r.id === created.report);
      assert.ok(report);
      const pay = after.body.payments.find((p) => p.id === created.payment);
      assert.ok(pay);
      assert.equal(after.body.visits.find((v) => v.id === created.visit).paymentStatus, "Paid");
    });

    await t.test("enforces administrator-only user management", async () => {
      const user = await request(app)
        .post("/api/users")
        .set(auth)
        .send({
          name: "API Staff",
          username: `api_staff_${Date.now()}`,
          password: "Staff@123",
          role: "Staff",
        });
      assert.equal(user.status, 201);
      created.user = user.body.id;

      const staffLogin = await request(app)
        .post("/api/auth/login")
        .send({ username: user.body.username, password: "Staff@123" });
      assert.equal(staffLogin.status, 200);

      const forbidden = await request(app)
        .get("/api/users")
        .set({ Authorization: `Bearer ${staffLogin.body.token}` });
      assert.equal(forbidden.status, 403);
    });
  } finally {
    if (token) {
      const auth = { Authorization: `Bearer ${token}` };
      if (created.user) await request(app).delete(`/api/users/${created.user}`).set(auth);
      if (created.report) await request(app).delete(`/api/reports/${created.report}`).set(auth);
      if (created.payment) await request(app).delete(`/api/payments/${created.payment}`).set(auth);
      if (created.visit) await request(app).delete(`/api/visits/${created.visit}`).set(auth);
      if (created.appointment) await request(app).delete(`/api/appointments/${created.appointment}`).set(auth);
      if (created.patient) await request(app).delete(`/api/patients/${created.patient}`).set(auth);
    }
    await prisma.$disconnect();
  }
});
