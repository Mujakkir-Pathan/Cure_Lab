const prisma = require("../config/prisma");
const { nextId } = require("../utils/ids");
const HttpError = require("../utils/httpError");

const TEXT = (value, fallback = "") => String(value ?? fallback).trim();

async function importRecords(type, records) {
  if (!["patients", "tests", "parameters", "appointments", "payments"].includes(type)) {
    throw new HttpError(400, "Unsupported import type");
  }

  return prisma.$transaction(async (tx) => {
    let imported = 0;
    let skipped = 0;

    for (const record of records) {
      try {
        if (type === "patients") {
          if (!TEXT(record.name)) {
            skipped++;
            continue;
          }
          const id = await nextId(tx, "patient", "P");
          await tx.patient.create({
            data: {
              id,
              name: TEXT(record.name),
              mobile: TEXT(record.mobile),
              dob: /^\d{4}-\d{2}-\d{2}$/.test(TEXT(record.dob)) ? TEXT(record.dob) : "",
              gender: ["Male", "Female", "Other"].includes(TEXT(record.gender))
                ? TEXT(record.gender)
                : "Other",
              address: TEXT(record.address),
            },
          });
          imported++;
        } else if (type === "tests") {
          if (!TEXT(record.name)) {
            skipped++;
            continue;
          }
          let code = TEXT(record.code) || `T${Date.now()}`;
          const duplicate = await tx.test.findUnique({ where: { code } });
          if (duplicate) {
            code = `${code}-${Date.now()}`;
          }
          const id = await nextId(tx, "test", "T");
          await tx.test.create({
            data: {
              id,
              name: TEXT(record.name),
              code,
              category: TEXT(record.category, "Other") || "Other",
              sampleType: TEXT(record.sampleType, "Blood") || "Blood",
              price: Number(record.price) || 0,
              tat: TEXT(record.tat),
              description: TEXT(record.description),
            },
          });
          imported++;
        } else if (type === "parameters") {
          const testId = TEXT(record.testId);
          if (!testId || !TEXT(record.name)) {
            skipped++;
            continue;
          }
          const test = await tx.test.findUnique({ where: { id: testId } });
          if (!test) {
            skipped++;
            continue;
          }
          const id = await nextId(tx, "parameter", "TP");
          await tx.parameter.create({
            data: {
              id,
              testId,
              name: TEXT(record.name),
              unit: TEXT(record.unit),
              range: TEXT(record.range),
              resultType: TEXT(record.resultType, "Number") || "Number",
              order: Number(record.order) || 1,
            },
          });
          imported++;
        } else if (type === "appointments") {
          const patientId = TEXT(record.patientId);
          if (!patientId) {
            skipped++;
            continue;
          }
          const patient = await tx.patient.findUnique({ where: { id: patientId } });
          if (!patient) {
            skipped++;
            continue;
          }
          const id = await nextId(tx, "appointment", "A");
          await tx.appointment.create({
            data: {
              id,
              patientId,
              date: TEXT(record.date),
              time: TEXT(record.time),
              status: TEXT(record.status, "Scheduled") || "Scheduled",
              notes: TEXT(record.notes),
            },
          });
          imported++;
        } else if (type === "payments") {
          const visitId = TEXT(record.visitId);
          if (!visitId) {
            skipped++;
            continue;
          }
          const visit = await tx.visit.findUnique({ where: { id: visitId } });
          if (!visit) {
            skipped++;
            continue;
          }
          const existing = await tx.payment.findUnique({ where: { visitId } });
          const total = Number(record.total) || 0;
          const paid = Number(record.paid) || 0;
          const method = TEXT(record.method, "Cash") || "Cash";
          const date = record.date ? new Date(record.date) : new Date();
          const validDate = Number.isNaN(date.getTime()) ? new Date() : date;
          if (existing) {
            await tx.payment.update({
              where: { id: existing.id },
              data: { total, paid, method, date: validDate },
            });
          } else {
            const id = await nextId(tx, "payment", "PAY");
            await tx.payment.create({
              data: { id, visitId, total, paid, method, date: validDate },
            });
          }
          await tx.visit.update({
            where: { id: visitId },
            data: {
              paymentStatus: paid >= total ? "Paid" : paid > 0 ? "Partial" : "Pending",
            },
          });
          imported++;
        }
      } catch {
        skipped++;
      }
    }

    const activityId = await nextId(tx, "activity", "ACT");
    await tx.activity.create({
      data: { id: activityId, text: `${imported} ${type} imported` },
    });
    return { imported, skipped };
  });
}

module.exports = { importRecords };
