# SHIFA PLMS Database

This folder owns everything related to the PostgreSQL database:

```text
database/
├── init/
│   └── 01-init.sql        # optional container bootstrap SQL
├── prisma/
│   ├── schema.prisma      # Prisma data model
│   ├── migrations/        # versioned SQL migrations
│   └── seed.js            # initial/demo data
└── README.md
```

The backend imports the generated Prisma client from `database/generated/`. The generated client is created by `prisma generate` and should not be committed. Prisma CLI and `@prisma/client` dependencies live in this folder (`database/package.json`).

## 1. Prerequisites

- PostgreSQL 16 running locally or through Docker
- `backend/.env` containing a valid `DATABASE_URL`
- Database tooling installed (`cd database && npm install`)
- Backend dependencies installed (`cd backend && npm install`)

Example `backend/.env`:

```env
DATABASE_URL=postgresql://shifa:shifa_dev_password@localhost:5432/shifa_plms?schema=public
```

## 2. Start PostgreSQL with Docker

From the project root:

```bash
docker compose up -d
docker compose ps
```

This starts:

- Container: `shifa_plms_postgres`
- Database: `shifa_plms`
- User: `shifa`
- Password: `shifa_dev_password`
- Port: `5432`

Data is persisted in the Docker volume `shifa_pgdata`.

To stop PostgreSQL:

```bash
docker compose down
```

To remove all database data as well:

```bash
docker compose down -v
```

## 3. Create the Database Manually

If you use a local PostgreSQL installation instead of Docker:

```sql
CREATE USER shifa WITH PASSWORD 'shifa_dev_password';
CREATE DATABASE shifa_plms OWNER shifa;
GRANT ALL PRIVILEGES ON DATABASE shifa_plms TO shifa;
```

Then make sure `DATABASE_URL` in `backend/.env` matches your host, port, username, password and database name.

## 4. Data Model

The Prisma schema is in `prisma/schema.prisma`.

### Entities

| Model | Purpose |
|---|---|
| `Settings` | Singleton laboratory profile, currency, report footer, authorization details and signature |
| `User` | Application users with bcrypt-hashed passwords and roles (`Administrator`, `Staff`) |
| `Patient` | Patient demographics and active status |
| `Test` | Laboratory test catalogue (code, category, price, TAT, sample type) |
| `Parameter` | Test parameters/reference ranges belonging to a test |
| `Appointment` | Scheduled patient appointments |
| `Visit` | A patient visit containing one or more tests and payment/report status |
| `VisitTest` | Join entity between a visit and a test, with workflow status |
| `Sample` | Sample collected for a specific visit test |
| `Result` | Result value for one parameter of a sample |
| `Report` | Generated report for a completed visit test (one per visit test) |
| `Payment` | Payment record for a visit (one per visit) |
| `Activity` | Recent system activity feed |
| `Counter` | Atomic ID sequence generator for human-readable IDs such as `P001`, `V001`, `REP001` |

### Relationships

- `Patient` 1 → many `Appointment`
- `Patient` 1 → many `Visit`
- `Appointment` 1 → many `Visit` (optional link; deletion sets `Visit.appointmentId` to `NULL`)
- `Visit` 1 → many `VisitTest`
- `Test` 1 → many `Parameter`
- `Test` 1 → many `VisitTest` (restricted deletion while used by visits)
- `VisitTest` 1 → 0..1 `Sample`
- `Sample` 1 → many `Result`
- `Parameter` 1 → many `Result`
- `Visit` 1 → 0..1 `Payment`
- `Visit` 1 → many `Report`
- `VisitTest` 1 → 0..1 `Report`
- `Visit` 1 → many `Activity` (logically; no foreign key)

### Delete behavior

- Deleting a patient cascades to their appointments and visits.
- Deleting a visit cascades to its visit tests, samples, results, reports and payment.
- Deleting a sample cascades to its results; the workflow service also removes the associated report.
- Deleting a parameter cascades to results using that parameter.
- Deleting a test is blocked (HTTP 409) if any visit test references it. Deactivate the test instead.
- Deleting a user is blocked if it is the only administrator account.

### Indexes and constraints

- Unique constraints: `User.username`, `Test.code`, `Sample.visitTestId`, `Result(sampleId, parameterId)`, `Report.visitTestId`, `Payment.visitId`
- Indexes on patient name/mobile, test category, parameter test, appointment patient/date, visit patient/appointment, visit-test visit/test, result parameter, report visit, activity time, user role.

## 5. Prisma Commands

Run these from `backend/`:

```bash
# Generate the Prisma client into database/generated
npm run prisma:generate

# Create and apply a migration during development
npm run prisma:migrate

# Apply committed migrations without creating a new one
npm run prisma:deploy

# Open Prisma Studio
npm run prisma:studio

# Seed initial data
npm run db:seed

# Reset database, re-apply migrations and seed (destructive)
npm run db:reset
```

From the project root:

```bash
npm run prisma:generate
npm run db:migrate
npm run db:deploy
npm run db:seed
npm run db:reset
```

You can also run the Prisma commands directly inside `database/`:

```bash
cd database
npm install
npm run generate
npm run migrate
npm run deploy
npm run seed
npm run reset
npm run studio
```

The database scripts use `dotenv-cli` to read `backend/.env`, so `DATABASE_URL` only needs to be maintained in one place.

## 6. Migrations

Migrations are stored in `prisma/migrations/`.

To create a new migration after editing `schema.prisma`:

```bash
cd backend
npx prisma migrate dev --name describe_your_change --schema ../database/prisma/schema.prisma
```

To apply existing migrations on another machine:

```bash
cd backend
npm run prisma:deploy
```

## 7. Seeding

Run from `backend/`:

```bash
npm run db:seed
```

The seed script:

1. Loads `backend/.env`.
2. Creates an administrator account (`admin` / `Admin@123`) if missing.
3. Inserts default settings.
4. Inserts demo patients, tests, parameters and a sample completed visit with results, a report and a payment.
5. Synchronizes the `Counter` table so future generated IDs continue correctly.

The seed uses upserts for demo records, so it can be run more than once safely. Existing customized settings are not overwritten.

> Change the seeded administrator password before using the application in production.

## 8. Initialization SQL

`init/01-init.sql` is mounted into the Docker PostgreSQL container's `/docker-entrypoint-initdb.d/` directory. It currently performs no schema changes because Prisma owns the schema. It is a placeholder for future database extensions or one-time initialization SQL.

## 9. Backups

Use standard PostgreSQL tooling:

```bash
docker exec shifa_plms_postgres pg_dump -U shifa shifa_plms > shifa_plms_backup.sql
```

Restore:

```bash
cat shifa_plms_backup.sql | docker exec -i shifa_plms_postgres psql -U shifa shifa_plms
```

The application Settings page also provides a JSON export of the current database snapshot for convenience.
