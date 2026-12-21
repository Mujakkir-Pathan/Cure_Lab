const prisma = require("../config/prisma");
const { nextId } = require("../utils/ids");
const HttpError = require("../utils/httpError");

const VISIT_INCLUDE = {
  patient: true,
  appointment: true,
  payment: true,
  reports: true,
  visitTests: {
    include: {
      test: true,
      sample: { include: { results: true } },
      reports: true,
    },
    orderBy: { id: "asc" },
  },
};

async function listVisits() {
  return prisma.visit.findMany({
    orderBy: { createdAt: "desc" },
    include: VISIT_INCLUDE,
  });
}

async function getVisit(id) {
  const visit = await prisma.visit.findUnique({
    where: { id },
    include: VISIT_INCLUDE,
  });
  if (!visit) throw new HttpError(404, "Visit not found");
  return visit;
}

function deriveVisitTestStatus(visitTests) {
  if (!visitTests.length) return "Pending";
  if (visitTests.every((vt) => vt.status === "Completed")) return "Completed";
  if (visitTests.some((vt) => ["Rejected", "Recollection Required"].includes(vt.status))) {
    return "Sample Issue";
  }
  return "Processing";
}

async function createVisit({ patientId, appointmentId, refBy, testIds }) {
  const patient = await prisma.patient.findUnique({ where: { id: patientId } });
  if (!patient) throw new HttpError(422, "Selected patient does not exist");

  const uniqueTestIds = [...new Set(testIds)];
  const tests = await prisma.test.findMany({ where: { id: { in: uniqueTestIds } } });
  if (tests.length !== uniqueTestIds.length) {
    throw new HttpError(422, "One or more selected tests do not exist");
  }
  if (tests.some((test) => !test.active)) {
    throw new HttpError(422, "Inactive tests cannot be added to a new visit");
  }

  let appointment = null;
  if (appointmentId) {
    appointment = await prisma.appointment.findUnique({ where: { id: appointmentId } });
    if (!appointment) throw new HttpError(422, "Selected appointment does not exist");
    if (appointment.patientId !== patientId) {
      throw new HttpError(422, "Appointment does not belong to the selected patient");
    }
  }

  return prisma.$transaction(async (tx) => {
    const id = await nextId(tx, "visit", "V");
    const visit = await tx.visit.create({
      data: {
        id,
        patientId,
        appointmentId: appointmentId || null,
        refBy: refBy || "",
        testStatus: "Pending",
        reportStatus: "Not Generated",
        paymentStatus: "Pending",
      },
    });
    for (const test of tests) {
      const visitTestId = await nextId(tx, "visitTest", "VT");
      await tx.visitTest.create({
        data: { id: visitTestId, visitId: id, testId: test.id, status: "Pending" },
      });
    }
    if (appointmentId) {
      await tx.appointment.update({
        where: { id: appointmentId },
        data: { status: "Completed" },
      });
    }
    const activityId = await nextId(tx, "activity", "ACT");
    await tx.activity.create({
      data: { id: activityId, text: `Visit created: ${visit.id}` },
    });
    return tx.visit.findUnique({ where: { id }, include: VISIT_INCLUDE });
  });
}

async function deleteVisit(id) {
  const visit = await prisma.visit.findUnique({ where: { id } });
  if (!visit) throw new HttpError(404, "Visit not found");
  await prisma.$transaction(async (tx) => {
    await tx.visit.delete({ where: { id } });
    const activityId = await nextId(tx, "activity", "ACT");
    await tx.activity.create({
      data: { id: activityId, text: `Visit deleted: ${visit.id}` },
    });
  });
  return { message: "Visit deleted" };
}

async function upsertSample(visitTestId, { status, reason }) {
  const visitTest = await prisma.visitTest.findUnique({
    where: { id: visitTestId },
    include: { visit: true, sample: true, reports: { select: { id: true } } },
  });
  if (!visitTest) throw new HttpError(404, "Visit test not found");
  if (visitTest.status === "Completed" || visitTest.reports.length) {
    throw new HttpError(409, "Completed tests are locked. Delete the sample to repeat the test.");
  }

  const visitTestStatus =
    status === "Collected" ? "Sample Collected" : status === "Completed" ? "Completed" : status;

  return prisma.$transaction(async (tx) => {
    let sample;
    if (visitTest.sample) {
      sample = await tx.sample.update({
        where: { id: visitTest.sample.id },
        data: { status, reason: reason || "" },
      });
    } else {
      const id = await nextId(tx, "sample", "S");
      sample = await tx.sample.create({
        data: { id, visitTestId, status, reason: reason || "" },
      });
    }

    await tx.visitTest.update({
      where: { id: visitTestId },
      data: { status: visitTestStatus },
    });

    const siblings = await tx.visitTest.findMany({
      where: { visitId: visitTest.visitId },
      select: { status: true },
    });
    await tx.visit.update({
      where: { id: visitTest.visitId },
      data: { testStatus: deriveVisitTestStatus(siblings) },
    });

    const activityId = await nextId(tx, "activity", "ACT");
    await tx.activity.create({
      data: { id: activityId, text: `Sample ${status.toLowerCase()}` },
    });
    return sample;
  });
}

async function saveResults(visitTestId, rawResults) {
  const visitTest = await prisma.visitTest.findUnique({
    where: { id: visitTestId },
    include: { sample: true, reports: { select: { id: true } } },
  });
  if (!visitTest) throw new HttpError(404, "Visit test not found");
  if (!visitTest.sample) {
    throw new HttpError(422, "Collect a sample before entering results");
  }
  if (visitTest.status === "Completed" || visitTest.reports.length) {
    throw new HttpError(409, "Completed tests are locked. Delete the sample to repeat the test.");
  }

  const parameterIds = Object.keys(rawResults);
  const parameters = await prisma.parameter.findMany({
    where: { id: { in: parameterIds }, testId: visitTest.testId },
  });
  if (parameters.length !== parameterIds.length) {
    throw new HttpError(422, "One or more parameters do not belong to this test");
  }

  return prisma.$transaction(async (tx) => {
    for (const [parameterId, value] of Object.entries(rawResults)) {
      const existing = await tx.result.findUnique({
        where: {
          sampleId_parameterId: { sampleId: visitTest.sample.id, parameterId },
        },
      });
      if (existing) {
        await tx.result.update({
          where: { id: existing.id },
          data: { value: String(value) },
        });
      } else {
        const id = await nextId(tx, "result", "R");
        await tx.result.create({
          data: {
            id,
            sampleId: visitTest.sample.id,
            parameterId,
            value: String(value),
            verified: false,
          },
        });
      }
    }
    await tx.visitTest.update({
      where: { id: visitTestId },
      data: { status: "Result Entered" },
    });
    const siblings = await tx.visitTest.findMany({
      where: { visitId: visitTest.visitId },
      select: { status: true },
    });
    await tx.visit.update({
      where: { id: visitTest.visitId },
      data: { testStatus: deriveVisitTestStatus(siblings) },
    });
    const activityId = await nextId(tx, "activity", "ACT");
    await tx.activity.create({
      data: { id: activityId, text: `Result entered for ${visitTestId}` },
    });
    return tx.visitTest.findUnique({
      where: { id: visitTestId },
      include: { sample: { include: { results: true } } },
    });
  });
}

async function verifyResults(visitTestId) {
  const visitTest = await prisma.visitTest.findUnique({
    where: { id: visitTestId },
    include: { sample: { include: { results: true } }, visit: true },
  });
  if (!visitTest) throw new HttpError(404, "Visit test not found");
  if (!visitTest.sample?.results.length) {
    throw new HttpError(422, "Enter and save results before verification");
  }

  return prisma.$transaction(async (tx) => {
    await tx.result.updateMany({
      where: { sampleId: visitTest.sample.id },
      data: { verified: true },
    });
    await tx.visitTest.update({
      where: { id: visitTestId },
      data: { status: "Completed" },
    });
    await tx.sample.update({
      where: { id: visitTest.sample.id },
      data: { status: "Completed" },
    });

    const siblings = await tx.visitTest.findMany({
      where: { visitId: visitTest.visitId },
      select: { status: true },
    });
    const visitStatus = deriveVisitTestStatus(siblings);

    let report = await tx.report.findUnique({ where: { visitTestId } });
    if (!report) {
      const reportId = await nextId(tx, "report", "REP");
      report = await tx.report.create({
        data: { id: reportId, visitId: visitTest.visitId, visitTestId },
      });
    }
    await tx.visit.update({
      where: { id: visitTest.visitId },
      data: { testStatus: visitStatus, reportStatus: "Generated" },
    });
    const activityId = await nextId(tx, "activity", "ACT");
    await tx.activity.create({
      data: { id: activityId, text: `Results verified and report generated: ${report.id}` },
    });
    return report;
  });
}


async function deleteSample(id) {
  const sample = await prisma.sample.findUnique({
    where: { id },
    include: { visitTest: true },
  });
  if (!sample) throw new HttpError(404, "Sample not found");

  return prisma.$transaction(async (tx) => {
    await tx.report.deleteMany({ where: { visitTestId: sample.visitTestId } });
    await tx.sample.delete({ where: { id } });
    await tx.visitTest.update({
      where: { id: sample.visitTestId },
      data: { status: "Pending" },
    });
    const siblings = await tx.visitTest.findMany({
      where: { visitId: sample.visitTest.visitId },
      select: { status: true },
    });
    await tx.visit.update({
      where: { id: sample.visitTest.visitId },
      data: { testStatus: deriveVisitTestStatus(siblings) },
    });
    const activityId = await nextId(tx, "activity", "ACT");
    await tx.activity.create({
      data: { id: activityId, text: `Sample deleted: ${sample.id}` },
    });
    return { message: "Sample deleted" };
  });
}

module.exports = {
  listVisits,
  getVisit,
  createVisit,
  deleteVisit,
  upsertSample,
  saveResults,
  verifyResults,
  deleteSample,
};
