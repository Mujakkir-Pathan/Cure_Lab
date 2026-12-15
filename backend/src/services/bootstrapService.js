const prisma = require("../config/prisma");
const settingsService = require("./settingsService");

async function getBootstrapData() {
  const [
    settings,
    users,
    patients,
    tests,
    parameters,
    appointments,
    visits,
    visitTests,
    samples,
    results,
    reports,
    payments,
    activity,
  ] = await Promise.all([
    settingsService.getSettings(),
    prisma.user.findMany({
      orderBy: { id: "asc" },
      select: { id: true, name: true, username: true, role: true, active: true, createdAt: true },
    }),
    prisma.patient.findMany({ orderBy: { id: "asc" } }),
    prisma.test.findMany({ orderBy: { id: "asc" } }),
    prisma.parameter.findMany({ orderBy: [{ testId: "asc" }, { order: "asc" }] }),
    prisma.appointment.findMany({ orderBy: { id: "asc" } }),
    prisma.visit.findMany({ orderBy: { id: "asc" } }),
    prisma.visitTest.findMany({ orderBy: { id: "asc" } }),
    prisma.sample.findMany({ orderBy: { id: "asc" } }),
    prisma.result.findMany({ orderBy: { id: "asc" } }),
    prisma.report.findMany({ orderBy: { id: "asc" } }),
    prisma.payment.findMany({ orderBy: { id: "asc" } }),
    prisma.activity.findMany({ orderBy: { at: "desc" }, take: 50 }),
  ]);

  return {
    settings,
    users,
    patients,
    tests,
    parameters,
    appointments,
    visits,
    visitTests,
    samples,
    results,
    reports,
    payments,
    activity,
  };
}

module.exports = { getBootstrapData };
