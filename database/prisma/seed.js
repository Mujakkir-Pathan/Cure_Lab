const path = require("path");

require("dotenv").config({ path: path.join(__dirname, "../../backend/.env") });

const bcrypt = require("bcrypt");
const { PrismaClient } = require("../generated");
const { syncSequences } = require("./sequences");

const prisma = new PrismaClient();

const now = new Date();

async function main() {
  await prisma.settings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });

  let admin = await prisma.user.findUnique({ where: { username: "admin" } });
  if (!admin) {
    const passwordHash = await bcrypt.hash("Admin@123", 10);
    admin = await prisma.user.upsert({
      where: { id: "U001" },
      update: {},
      create: {
        id: "U001",
        name: "Dr. Sameer Inamdar",
        username: "admin",
        passwordHash,
        role: "Administrator",
        active: true,
      },
    });
    console.log("Seeded administrator account: admin / Admin@123");
  }

  await prisma.patient.upsert({
    where: { id: "P001" },
    update: {},
    create: {
      id: "P001",
      name: "Karim Shaikh",
      mobile: "9876543210",
      dob: "1998-06-12",
      gender: "Male",
      address: "Sangamner",
    },
  });
  await prisma.patient.upsert({
    where: { id: "P002" },
    update: {},
    create: {
      id: "P002",
      name: "Sana Shaikh",
      mobile: "9876543222",
      dob: "1994-01-05",
      gender: "Female",
      address: "Sangamner",
    },
  });

  await prisma.test.upsert({
    where: { id: "T001" },
    update: {},
    create: {
      id: "T001",
      name: "CBC (Complete Blood Count)",
      code: "CBC",
      category: "Haematology",
      sampleType: "Blood",
      price: 450,
      tat: "24 Hours",
      description: "Complete blood count",
    },
  });
  await prisma.test.upsert({
    where: { id: "T002" },
    update: {},
    create: {
      id: "T002",
      name: "Blood Sugar",
      code: "BS",
      category: "Biochemistry",
      sampleType: "Blood",
      price: 120,
      tat: "12 Hours",
      description: "Blood glucose",
    },
  });

  const parameters = [
    ["TP001", "T001", "Hemoglobin (Hb)", "g/dL", "13.0 - 17.0", 1],
    ["TP002", "T001", "RBC Count", "million/µL", "4.50 - 5.50", 2],
    ["TP003", "T001", "Total WBC Count", "/µL", "4,000 - 11,000", 3],
    ["TP004", "T001", "Platelet Count", "lakh/µL", "1.50 - 4.50", 4],
    ["TP005", "T001", "Hematocrit (PCV)", "%", "40 - 50", 5],
    ["TP006", "T001", "MCV", "fL", "80 - 100", 6],
    ["TP007", "T002", "Blood Sugar", "mg/dL", "70 - 140", 1],
  ];
  for (const [id, testId, name, unit, range, order] of parameters) {
    await prisma.parameter.upsert({
      where: { id },
      update: {},
      create: { id, testId, name, unit, range, resultType: "Number", order },
    });
  }

  await prisma.visit.upsert({
    where: { id: "V001" },
    update: {},
    create: {
      id: "V001",
      patientId: "P001",
      date: now,
      refBy: "Dr. Sameer Inamdar",
      testStatus: "Completed",
      reportStatus: "Generated",
      paymentStatus: "Partial",
    },
  });
  await prisma.visitTest.upsert({
    where: { id: "VT001" },
    update: {},
    create: { id: "VT001", visitId: "V001", testId: "T001", status: "Completed" },
  });
  await prisma.sample.upsert({
    where: { id: "S001" },
    update: {},
    create: { id: "S001", visitTestId: "VT001", status: "Completed", reason: "" },
  });

  const results = [
    ["R001", "TP001", "13.5"],
    ["R002", "TP002", "4.80"],
    ["R003", "TP003", "7200"],
    ["R004", "TP004", "2.45"],
  ];
  for (const [id, parameterId, value] of results) {
    await prisma.result.upsert({
      where: { sampleId_parameterId: { sampleId: "S001", parameterId } },
      update: {},
      create: { id, sampleId: "S001", parameterId, value, verified: true },
    });
  }

  await prisma.report.upsert({
    where: { visitTestId: "VT001" },
    update: {},
    create: { id: "REP001", visitId: "V001", visitTestId: "VT001", createdAt: now },
  });
  await prisma.payment.upsert({
    where: { visitId: "V001" },
    update: {},
    create: {
      id: "PAY001",
      visitId: "V001",
      total: 450,
      paid: 250,
      method: "Cash",
      date: now,
    },
  });

  const existingActivity = await prisma.activity.findFirst({ where: { id: "ACT001" } });
  if (!existingActivity) {
    await prisma.activity.create({
      data: { id: "ACT001", text: "Demo CBC report generated", at: now },
    });
  }

  await syncSequences(prisma);

  console.log("Database seeded successfully.");
}

main()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
