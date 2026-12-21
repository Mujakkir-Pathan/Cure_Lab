CREATE SEQUENCE "appointments_id_seq";
CREATE SEQUENCE "patients_id_seq";
CREATE SEQUENCE "tests_id_seq";
CREATE SEQUENCE "parameters_id_seq";
CREATE SEQUENCE "visits_id_seq";
CREATE SEQUENCE "visit_tests_id_seq";
CREATE SEQUENCE "samples_id_seq";
CREATE SEQUENCE "results_id_seq";
CREATE SEQUENCE "reports_id_seq";
CREATE SEQUENCE "payments_id_seq";
CREATE SEQUENCE "users_id_seq";
CREATE SEQUENCE "activity_id_seq";

SELECT setval('appointments_id_seq', GREATEST(
    COALESCE((SELECT "value"::bigint FROM "counters" WHERE "key" = 'appointment'), 0::bigint),
    COALESCE((SELECT MAX(CASE WHEN "id" ~ '^A[0-9]+$' THEN substring("id" FROM 2)::bigint END) FROM "appointments"), 0::bigint)
) + 1, false);

SELECT setval('patients_id_seq', GREATEST(
    COALESCE((SELECT "value"::bigint FROM "counters" WHERE "key" = 'patient'), 0::bigint),
    COALESCE((SELECT MAX(CASE WHEN "id" ~ '^P[0-9]+$' THEN substring("id" FROM 2)::bigint END) FROM "patients"), 0::bigint)
) + 1, false);

SELECT setval('tests_id_seq', GREATEST(
    COALESCE((SELECT "value"::bigint FROM "counters" WHERE "key" = 'test'), 0::bigint),
    COALESCE((SELECT MAX(CASE WHEN "id" ~ '^T[0-9]+$' THEN substring("id" FROM 2)::bigint END) FROM "tests"), 0::bigint)
) + 1, false);

SELECT setval('parameters_id_seq', GREATEST(
    COALESCE((SELECT "value"::bigint FROM "counters" WHERE "key" = 'parameter'), 0::bigint),
    COALESCE((SELECT MAX(CASE WHEN "id" ~ '^TP[0-9]+$' THEN substring("id" FROM 3)::bigint END) FROM "parameters"), 0::bigint)
) + 1, false);

SELECT setval('visits_id_seq', GREATEST(
    COALESCE((SELECT "value"::bigint FROM "counters" WHERE "key" = 'visit'), 0::bigint),
    COALESCE((SELECT MAX(CASE WHEN "id" ~ '^V[0-9]+$' THEN substring("id" FROM 2)::bigint END) FROM "visits"), 0::bigint)
) + 1, false);

SELECT setval('visit_tests_id_seq', GREATEST(
    COALESCE((SELECT "value"::bigint FROM "counters" WHERE "key" = 'visitTest'), 0::bigint),
    COALESCE((SELECT MAX(CASE WHEN "id" ~ '^VT[0-9]+$' THEN substring("id" FROM 3)::bigint END) FROM "visit_tests"), 0::bigint)
) + 1, false);

SELECT setval('samples_id_seq', GREATEST(
    COALESCE((SELECT "value"::bigint FROM "counters" WHERE "key" = 'sample'), 0::bigint),
    COALESCE((SELECT MAX(CASE WHEN "id" ~ '^S[0-9]+$' THEN substring("id" FROM 2)::bigint END) FROM "samples"), 0::bigint)
) + 1, false);

SELECT setval('results_id_seq', GREATEST(
    COALESCE((SELECT "value"::bigint FROM "counters" WHERE "key" = 'result'), 0::bigint),
    COALESCE((SELECT MAX(CASE WHEN "id" ~ '^R[0-9]+$' THEN substring("id" FROM 2)::bigint END) FROM "results"), 0::bigint)
) + 1, false);

SELECT setval('reports_id_seq', GREATEST(
    COALESCE((SELECT "value"::bigint FROM "counters" WHERE "key" = 'report'), 0::bigint),
    COALESCE((SELECT MAX(CASE WHEN "id" ~ '^REP[0-9]+$' THEN substring("id" FROM 4)::bigint END) FROM "reports"), 0::bigint)
) + 1, false);

SELECT setval('payments_id_seq', GREATEST(
    COALESCE((SELECT "value"::bigint FROM "counters" WHERE "key" = 'payment'), 0::bigint),
    COALESCE((SELECT MAX(CASE WHEN "id" ~ '^PAY[0-9]+$' THEN substring("id" FROM 4)::bigint END) FROM "payments"), 0::bigint)
) + 1, false);

SELECT setval('users_id_seq', GREATEST(
    COALESCE((SELECT "value"::bigint FROM "counters" WHERE "key" = 'user'), 0::bigint),
    COALESCE((SELECT MAX(CASE WHEN "id" ~ '^U[0-9]+$' THEN substring("id" FROM 2)::bigint END) FROM "users"), 0::bigint)
) + 1, false);

SELECT setval('activity_id_seq', GREATEST(
    COALESCE((SELECT "value"::bigint FROM "counters" WHERE "key" = 'activity'), 0::bigint),
    COALESCE((SELECT MAX(CASE WHEN "id" ~ '^ACT[0-9]+$' THEN substring("id" FROM 4)::bigint END) FROM "activity"), 0::bigint)
) + 1, false);

UPDATE "visit_tests" vt
SET "status" = 'Completed'
WHERE EXISTS (
    SELECT 1 FROM "reports" r WHERE r."visitTestId" = vt."id"
);

UPDATE "samples" s
SET "status" = 'Completed'
WHERE EXISTS (
    SELECT 1
    FROM "reports" r
    JOIN "visit_tests" vt ON vt."id" = r."visitTestId"
    WHERE vt."id" = s."visitTestId"
);

UPDATE "results" res
SET "verified" = true
WHERE EXISTS (
    SELECT 1
    FROM "reports" r
    JOIN "visit_tests" vt ON vt."id" = r."visitTestId"
    JOIN "samples" s ON s."visitTestId" = vt."id"
    WHERE s."id" = res."sampleId"
);

DROP TABLE "counters";
