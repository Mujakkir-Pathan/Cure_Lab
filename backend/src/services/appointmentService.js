const prisma = require("../config/prisma");
const { nextId } = require("../utils/ids");
const HttpError = require("../utils/httpError");

async function listAppointments() {
  return prisma.appointment.findMany({
    orderBy: { createdAt: "desc" },
    include: { patient: true },
  });
}

async function createAppointment(data) {
  const patient = await prisma.patient.findUnique({ where: { id: data.patientId } });
  if (!patient) throw new HttpError(422, "Selected patient does not exist");
  return prisma.$transaction(async (tx) => {
    const id = await nextId(tx, "appointment", "A");
    const appointment = await tx.appointment.create({
      data: {
        id,
        patientId: data.patientId,
        date: data.date,
        time: data.time,
        status: data.status || "Scheduled",
        notes: data.notes || "",
      },
    });
    const activityId = await nextId(tx, "activity", "ACT");
    await tx.activity.create({
      data: { id: activityId, text: `Appointment created: ${appointment.id}` },
    });
    return appointment;
  });
}

async function updateAppointment(id, data) {
  const appointment = await prisma.appointment.findUnique({ where: { id } });
  if (!appointment) throw new HttpError(404, "Appointment not found");
  if (data.patientId) {
    const patient = await prisma.patient.findUnique({ where: { id: data.patientId } });
    if (!patient) throw new HttpError(422, "Selected patient does not exist");
  }
  return prisma.appointment.update({ where: { id }, data });
}

async function deleteAppointment(id) {
  const appointment = await prisma.appointment.findUnique({ where: { id } });
  if (!appointment) throw new HttpError(404, "Appointment not found");
  await prisma.$transaction(async (tx) => {
    await tx.appointment.delete({ where: { id } });
    const activityId = await nextId(tx, "activity", "ACT");
    await tx.activity.create({
      data: { id: activityId, text: `Appointment deleted: ${appointment.id}` },
    });
  });
  return { message: "Appointment deleted" };
}

module.exports = {
  listAppointments,
  createAppointment,
  updateAppointment,
  deleteAppointment,
};
