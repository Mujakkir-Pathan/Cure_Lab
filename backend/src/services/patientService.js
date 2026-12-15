const prisma = require("../config/prisma");
const { nextId } = require("../utils/ids");
const HttpError = require("../utils/httpError");

async function listPatients() {
  return prisma.patient.findMany({ orderBy: { id: "asc" } });
}

async function getPatient(id) {
  const patient = await prisma.patient.findUnique({
    where: { id },
    include: {
      visits: {
        orderBy: { date: "desc" },
        include: {
          visitTests: { include: { test: true, sample: true } },
          payment: true,
          reports: true,
        },
      },
      appointments: { orderBy: { date: "desc" } },
    },
  });
  if (!patient) throw new HttpError(404, "Patient not found");
  return patient;
}

async function createPatient(data) {
  return prisma.$transaction(async (tx) => {
    const id = await nextId(tx, "patient", "P");
    const patient = await tx.patient.create({ data: { id, ...data } });
    const activityId = await nextId(tx, "activity", "ACT");
    await tx.activity.create({
      data: { id: activityId, text: `Patient added: ${patient.name}` },
    });
    return patient;
  });
}

async function updatePatient(id, data) {
  const existing = await prisma.patient.findUnique({ where: { id } });
  if (!existing) throw new HttpError(404, "Patient not found");
  return prisma.patient.update({ where: { id }, data });
}

async function togglePatient(id) {
  const patient = await prisma.patient.findUnique({ where: { id } });
  if (!patient) throw new HttpError(404, "Patient not found");
  const updated = await prisma.patient.update({
    where: { id },
    data: { active: !patient.active },
  });
  await prisma.$transaction(async (tx) => {
    const activityId = await nextId(tx, "activity", "ACT");
    await tx.activity.create({
      data: {
        id: activityId,
        text: `Patient ${updated.active ? "activated" : "deactivated"}: ${updated.name}`,
      },
    });
  });
  return updated;
}

async function deletePatient(id) {
  const patient = await prisma.patient.findUnique({ where: { id } });
  if (!patient) throw new HttpError(404, "Patient not found");
  await prisma.$transaction(async (tx) => {
    await tx.patient.delete({ where: { id } });
    const activityId = await nextId(tx, "activity", "ACT");
    await tx.activity.create({
      data: { id: activityId, text: `Patient deleted: ${patient.name}` },
    });
  });
  return { message: "Patient deleted" };
}

module.exports = {
  listPatients,
  getPatient,
  createPatient,
  updatePatient,
  togglePatient,
  deletePatient,
};
