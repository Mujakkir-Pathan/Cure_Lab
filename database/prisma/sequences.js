const SEQUENCES = [
  { key: "appointment", table: "appointments", prefix: "A", sequence: "appointments_id_seq" },
  { key: "patient", table: "patients", prefix: "P", sequence: "patients_id_seq" },
  { key: "test", table: "tests", prefix: "T", sequence: "tests_id_seq" },
  { key: "parameter", table: "parameters", prefix: "TP", sequence: "parameters_id_seq" },
  { key: "visit", table: "visits", prefix: "V", sequence: "visits_id_seq" },
  { key: "visitTest", table: "visit_tests", prefix: "VT", sequence: "visit_tests_id_seq" },
  { key: "sample", table: "samples", prefix: "S", sequence: "samples_id_seq" },
  { key: "result", table: "results", prefix: "R", sequence: "results_id_seq" },
  { key: "report", table: "reports", prefix: "REP", sequence: "reports_id_seq" },
  { key: "payment", table: "payments", prefix: "PAY", sequence: "payments_id_seq" },
  { key: "user", table: "users", prefix: "U", sequence: "users_id_seq" },
  { key: "activity", table: "activity", prefix: "ACT", sequence: "activity_id_seq" },
];

const BY_KEY = Object.fromEntries(SEQUENCES.map((entry) => [entry.key, entry]));

async function nextId(client, key, prefix) {
  const entry = BY_KEY[key];
  if (!entry) throw new Error(`Unknown ID sequence: ${key}`);
  const rows = await client.$queryRaw`SELECT nextval(${entry.sequence}::regclass)::text AS value`;
  return `${prefix || entry.prefix}${String(rows[0].value).padStart(3, "0")}`;
}

async function sequenceState(client, entry) {
  const rows = await client.$queryRawUnsafe(
    `SELECT last_value::text AS last_value, is_called FROM "${entry.sequence}"`,
  );
  const state = rows[0];
  return state.is_called
    ? BigInt(state.last_value) + 1n
    : BigInt(state.last_value);
}

async function syncSequences(client) {
  for (const entry of SEQUENCES) {
    const rows = await client.$queryRawUnsafe(
      `SELECT COALESCE(MAX(CASE WHEN "id" ~ $1 THEN substring("id" FROM $2::integer)::bigint END), 0)::text AS max FROM "${entry.table}"`,
      `^${entry.prefix}[0-9]+$`,
      entry.prefix.length + 1,
    );
    const desiredNext = BigInt(rows[0].max) + 1n;
    const currentNext = await sequenceState(client, entry);
    if (currentNext < desiredNext) {
      await client.$queryRawUnsafe(
        "SELECT setval($1::regclass, $2::bigint, false)",
        entry.sequence,
        desiredNext.toString(),
      );
    }
  }
}

async function restartSequences(client) {
  for (const entry of SEQUENCES) {
    await client.$queryRawUnsafe(
      "SELECT setval($1::regclass, 1::bigint, false)",
      entry.sequence,
    );
  }
}

module.exports = { SEQUENCES, nextId, syncSequences, restartSequences };
