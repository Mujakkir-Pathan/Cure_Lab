const prisma = require("../config/prisma");
const { nextId } = require("../utils/ids");
const HttpError = require("../utils/httpError");

async function listTests() {
  return prisma.test.findMany({
    orderBy: { id: "asc" },
    include: { parameters: { orderBy: { order: "asc" } } },
  });
}

async function getTest(id) {
  const test = await prisma.test.findUnique({
    where: { id },
    include: { parameters: { orderBy: { order: "asc" } } },
  });
  if (!test) throw new HttpError(404, "Test not found");
  return test;
}

async function createTest(data) {
  return prisma.$transaction(async (tx) => {
    const id = await nextId(tx, "test", "T");
    const test = await tx.test.create({ data: { id, ...data } });
    const activityId = await nextId(tx, "activity", "ACT");
    await tx.activity.create({
      data: { id: activityId, text: `Test added: ${test.name}` },
    });
    return test;
  });
}

async function updateTest(id, data) {
  await getTest(id);
  return prisma.test.update({ where: { id }, data });
}

async function toggleTest(id) {
  const test = await getTest(id);
  const updated = await prisma.test.update({
    where: { id },
    data: { active: !test.active },
  });
  await prisma.$transaction(async (tx) => {
    const activityId = await nextId(tx, "activity", "ACT");
    await tx.activity.create({
      data: {
        id: activityId,
        text: `Test ${updated.active ? "activated" : "deactivated"}: ${updated.name}`,
      },
    });
  });
  return updated;
}

async function deleteTest(id) {
  const test = await getTest(id);
  const used = await prisma.visitTest.count({ where: { testId: id } });
  if (used > 0) {
    throw new HttpError(
      409,
      "This test is used by existing visits. Deactivate it instead to preserve medical records.",
    );
  }
  await prisma.$transaction(async (tx) => {
    await tx.test.delete({ where: { id } });
    const activityId = await nextId(tx, "activity", "ACT");
    await tx.activity.create({
      data: { id: activityId, text: `Test deleted: ${test.name}` },
    });
  });
  return { message: "Test deleted" };
}

async function addParameter(testId, data) {
  await getTest(testId);
  return prisma.$transaction(async (tx) => {
    const id = await nextId(tx, "parameter", "TP");
    let order = data.order;
    if (!order) {
      const last = await tx.parameter.findFirst({
        where: { testId },
        orderBy: { order: "desc" },
      });
      order = (last?.order || 0) + 1;
    }
    return tx.parameter.create({
      data: { id, testId, ...data, order, resultType: data.resultType || "Number" },
    });
  });
}

async function updateParameter(id, data) {
  const parameter = await prisma.parameter.findUnique({ where: { id } });
  if (!parameter) throw new HttpError(404, "Parameter not found");
  return prisma.parameter.update({ where: { id }, data });
}

async function deleteParameter(id) {
  const parameter = await prisma.parameter.findUnique({ where: { id } });
  if (!parameter) throw new HttpError(404, "Parameter not found");
  await prisma.parameter.delete({ where: { id } });
  return { message: "Parameter deleted" };
}

module.exports = {
  listTests,
  getTest,
  createTest,
  updateTest,
  toggleTest,
  deleteTest,
  addParameter,
  updateParameter,
  deleteParameter,
};
