const prisma = require("../config/prisma");
const { nextId } = require("../utils/ids");
const HttpError = require("../utils/httpError");

const REPORT_INCLUDE = {
  visit: { include: { patient: true, visitTests: { include: { test: true, sample: { include: { results: true } } } } } },
  visitTest: { include: { test: true, sample: { include: { results: true } } } },
};

async function listReports() {
  return prisma.report.findMany({
    orderBy: { createdAt: "desc" },
    include: REPORT_INCLUDE,
  });
}

async function getReport(id) {
  const report = await prisma.report.findUnique({
    where: { id },
    include: REPORT_INCLUDE,
  });
  if (!report) throw new HttpError(404, "Report not found");
  return report;
}

async function generateReport(visitTestId) {
  const visitTest = await prisma.visitTest.findUnique({ where: { id: visitTestId } });
  if (!visitTest) throw new HttpError(404, "Visit test not found");
  if (visitTest.status !== "Completed") {
    throw new HttpError(422, "Only completed tests can be reported");
  }
  const existing = await prisma.report.findUnique({ where: { visitTestId } });
  if (existing) return getReport(existing.id);

  return prisma.$transaction(async (tx) => {
    const id = await nextId(tx, "report", "REP");
    const report = await tx.report.create({
      data: { id, visitId: visitTest.visitId, visitTestId },
    });
    await tx.visit.update({
      where: { id: visitTest.visitId },
      data: { reportStatus: "Generated" },
    });
    const activityId = await nextId(tx, "activity", "ACT");
    await tx.activity.create({
      data: { id: activityId, text: `Report generated: ${report.id}` },
    });
    return tx.report.findUnique({ where: { id }, include: REPORT_INCLUDE });
  });
}

async function deleteReport(id) {
  const report = await prisma.report.findUnique({ where: { id } });
  if (!report) throw new HttpError(404, "Report not found");
  await prisma.$transaction(async (tx) => {
    await tx.report.delete({ where: { id } });
    const activityId = await nextId(tx, "activity", "ACT");
    await tx.activity.create({
      data: { id: activityId, text: `Report deleted: ${report.id}` },
    });
  });
  return { message: "Report deleted" };
}

module.exports = { listReports, getReport, generateReport, deleteReport };
