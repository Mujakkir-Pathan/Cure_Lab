const { z } = require("zod");

const text = (max = 500) => z.string().trim().max(max);
const optionalText = (max = 500) => text(max).optional();
const requiredText = (max = 500) => text(max).min(1, "This field is required");

const gender = z.enum(["Male", "Female", "Other"]);

const patientBase = z.object({
  name: requiredText(150),
  mobile: optionalText(30),
  dob: z
    .string()
    .trim()
    .regex(/^$|^\d{4}-\d{2}-\d{2}$/, "Date of birth must use YYYY-MM-DD")
    .optional(),
  gender: gender.optional(),
  address: optionalText(500),
  registrationDate: z.string().datetime().optional(),
  active: z.boolean().optional(),
});

const patientCreate = patientBase;
const patientUpdate = patientBase.partial();

const testBase = z.object({
  name: requiredText(150),
  code: requiredText(30),
  category: optionalText(80),
  sampleType: optionalText(80),
  price: z.coerce.number().min(0).max(99999999),
  tat: optionalText(80),
  description: optionalText(1000),
  active: z.boolean().optional(),
});

const testCreate = testBase;
const testUpdate = testBase.partial();

const parameterBase = z.object({
  name: requiredText(150),
  unit: optionalText(50),
  range: optionalText(120),
  resultType: optionalText(30),
  order: z.coerce.number().int().min(1).max(9999).optional(),
});

const parameterCreate = parameterBase;
const parameterUpdate = parameterBase.partial();

const appointmentBase = z.object({
  patientId: requiredText(30),
  date: requiredText(30),
  time: requiredText(20),
  status: optionalText(40),
  notes: optionalText(500),
});

const appointmentCreate = appointmentBase;
const appointmentUpdate = appointmentBase.partial();

const visitCreate = z.object({
  patientId: requiredText(30),
  appointmentId: z.string().trim().max(30).optional().nullable(),
  refBy: optionalText(150),
  testIds: z.array(requiredText(30)).min(1, "Select at least one test"),
});

const sampleUpdate = z.object({
  status: requiredText(60),
  reason: optionalText(500),
});

const resultsSave = z.object({
  results: z.record(z.union([z.string(), z.number()])),
});

const paymentUpsert = z.object({
  visitId: requiredText(30),
  total: z.coerce.number().min(0).max(99999999).optional(),
  paid: z.coerce.number().min(0).max(99999999),
  method: optionalText(40),
  date: z.string().datetime().optional(),
});

const settingsUpdate = z
  .object({
    adminName: optionalText(150),
    username: optionalText(80),
    role: optionalText(40),
    labName: optionalText(200),
    address: optionalText(500),
    phone: optionalText(100),
    currency: optionalText(10),
    dateFormat: optionalText(30),
    footer: optionalText(1000),
    authorName: optionalText(150),
    authorDegree: optionalText(150),
    authorDesignation: optionalText(150),
    categoryHeading: optionalText(150),
    signature: z.string().max(5_000_000).optional(),
  })
  .strict();

const login = z.object({
  username: requiredText(80),
  password: z.string().min(1).max(200),
});

const setup = z.object({
  name: requiredText(150),
  username: requiredText(80),
  password: z.string().min(6, "Password must be at least 6 characters").max(200),
});

const forgotPassword = z.object({
  name: requiredText(150),
  username: requiredText(80),
  password: z.string().min(6, "Password must be at least 6 characters").max(200),
});

const userBase = z.object({
  name: requiredText(150),
  username: requiredText(80),
  password: z.string().min(6).max(200).optional(),
  role: z.enum(["Administrator", "Staff"]).optional(),
  active: z.boolean().optional(),
});

const userCreate = userBase.extend({
  password: z.string().min(6).max(200),
});
const userUpdate = userBase.partial();

const reportGenerate = z.object({
  visitTestId: requiredText(30),
});

const importPayload = z.object({
  records: z.array(z.record(z.any())).min(1).max(5000),
});

module.exports = {
  patientCreate,
  patientUpdate,
  testCreate,
  testUpdate,
  parameterCreate,
  parameterUpdate,
  appointmentCreate,
  appointmentUpdate,
  visitCreate,
  sampleUpdate,
  resultsSave,
  paymentUpsert,
  settingsUpdate,
  login,
  setup,
  forgotPassword,
  userCreate,
  userUpdate,
  reportGenerate,
  importPayload,
};
