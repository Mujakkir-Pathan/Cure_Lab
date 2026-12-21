const prisma = require("../config/prisma");
const { nextId } = require("../utils/ids");
const { restartSequences } = require("../../../database/prisma/sequences");

const DEFAULTS = {
  id: 1,
  adminName: "",
  username: "",
  role: "Administrator",
  labName: "SHIFA COMPUTERISED LABORATORY",
  address: "Opp. Shifa Hospital, Devi Galli, Sangamner, Maharashtra - 422605",
  phone: "9555796396, 9096921688",
  currency: "₹",
  dateFormat: "DD-MM-YYYY",
  footer:
    "These are only laboratory and technical results. Kindly consult your physician for diagnosis and treatment.",
  authorName: "Dr. Sameer Inamdar",
  authorDegree: "M.B.B.S., D.C.P. (Pathology)",
  authorDesignation: "Consultant Pathologist",
  categoryHeading: "",
  signature: "",
};

async function getSettings() {
  return prisma.settings.upsert({
    where: { id: 1 },
    update: {},
    create: DEFAULTS,
  });
}

async function updateSettings(data) {
  await prisma.settings.upsert({
    where: { id: 1 },
    update: data,
    create: { ...DEFAULTS, ...data },
  });
  await prisma.$transaction(async (tx) => {
    const activityId = await nextId(tx, "activity", "ACT");
    await tx.activity.create({ data: { id: activityId, text: "Settings updated" } });
  });
  return getSettings();
}

async function resetAllData() {
  await prisma.$transaction(async (tx) => {
    await tx.result.deleteMany();
    await tx.sample.deleteMany();
    await tx.report.deleteMany();
    await tx.payment.deleteMany();
    await tx.visitTest.deleteMany();
    await tx.visit.deleteMany();
    await tx.appointment.deleteMany();
    await tx.patient.deleteMany();
    await tx.parameter.deleteMany();
    await tx.test.deleteMany();
    await tx.activity.deleteMany();
    await tx.user.deleteMany();
    await tx.settings.deleteMany();
    await tx.settings.create({
      data: {
        ...DEFAULTS,
        labName: "",
        address: "",
        phone: "",
        authorName: "",
        authorDegree: "",
        authorDesignation: "",
      },
    });
    await restartSequences(tx);
  });
}

module.exports = { getSettings, updateSettings, resetAllData, DEFAULTS };
