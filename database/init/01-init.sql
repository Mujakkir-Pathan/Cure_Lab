-- The PostgreSQL Docker image creates the shifa_plms database automatically.
-- Prisma migrations own the table definitions, so this file intentionally
-- performs no schema changes. It exists as the place for future extensions or
-- one-off initialization SQL that must run before Prisma migrations.
SELECT 'SHIFA PLMS database initialized' AS message;
