const prisma = require("../config/prisma");
const { nextId } = require("../utils/ids");
const HttpError = require("../utils/httpError");

async function listPayments() {
  return prisma.payment.findMany({
    orderBy: { date: "desc" },
    include: { visit: { include: { patient: true } } },
  });
}

async function visitTotal(visitId) {
  const visitTests = await prisma.visitTest.findMany({
    where: { visitId },
    include: { test: true },
  });
  return visitTests.reduce((sum, vt) => sum + Number(vt.test.price), 0);
}

async function upsertPayment({ visitId, total, paid, method, date }) {
  const visit = await prisma.visit.findUnique({ where: { id: visitId } });
  if (!visit) throw new HttpError(422, "Selected visit does not exist");

  const resolvedTotal = total === undefined ? await visitTotal(visitId) : total;
  const paymentStatus =
    Number(paid) >= Number(resolvedTotal) ? "Paid" : Number(paid) > 0 ? "Partial" : "Pending";

  return prisma.$transaction(async (tx) => {
    const existing = await tx.payment.findUnique({ where: { visitId } });
    let payment;
    if (existing) {
      payment = await tx.payment.update({
        where: { id: existing.id },
        data: {
          total: resolvedTotal,
          paid,
          method: method || existing.method,
          ...(date ? { date: new Date(date) } : {}),
        },
      });
    } else {
      const id = await nextId(tx, "payment", "PAY");
      payment = await tx.payment.create({
        data: {
          id,
          visitId,
          total: resolvedTotal,
          paid,
          method: method || "Cash",
          ...(date ? { date: new Date(date) } : {}),
        },
      });
    }
    await tx.visit.update({ where: { id: visitId }, data: { paymentStatus } });
    const activityId = await nextId(tx, "activity", "ACT");
    await tx.activity.create({
      data: { id: activityId, text: `Payment recorded for visit ${visitId}` },
    });
    return payment;
  });
}

async function deletePayment(id) {
  const payment = await prisma.payment.findUnique({ where: { id } });
  if (!payment) throw new HttpError(404, "Payment not found");
  await prisma.$transaction(async (tx) => {
    await tx.payment.delete({ where: { id } });
    await tx.visit.update({
      where: { id: payment.visitId },
      data: { paymentStatus: "Pending" },
    });
    const activityId = await nextId(tx, "activity", "ACT");
    await tx.activity.create({
      data: { id: activityId, text: `Payment deleted: ${payment.id}` },
    });
  });
  return { message: "Payment deleted" };
}

module.exports = { listPayments, upsertPayment, deletePayment };
