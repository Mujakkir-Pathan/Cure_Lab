# SHIFA PLMS Database

This folder owns everything related to the local PostgreSQL database:

```text
database/
├── generated/              # generated Prisma client (ignored by Git)
├── prisma/
│   ├── schema.prisma       # Prisma data model
│   ├── migrations/         # versioned SQL migrations
│   ├── sequences.js        # PostgreSQL ID sequence definitions and helpers
│   └── seed.js             # initial/demo data
├── package.json            # Prisma CLI and client tooling
├── package-lock.json
└── README.md
```

The backend imports the generated Prisma client from `database/generated/`. The generated client is created by `prisma generate` and should not be committed. Prisma CLI and `@prisma/client` dependencies live in this folder.

The database runs as a locally installed PostgreSQL service on `127.0.0.1:5432`. No containers are required.

## 1. Prerequisites

- A locally installed **PostgreSQL 16 or newer** service running on port `5432`
- A local database named `shifa_plms`
- `backend/.env` with a valid `DATABASE_URL`
- Database tooling installed (run `npm install` inside `database/`)
- Backend dependencies installed (run `npm install` inside `backend/`)

For full beginner-friendly installation instructions for Windows, see the root [`README.md`](../README.md).

Example `backend/.env`:

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@127.0.0.1:5432/shifa_plms?schema=public"
```

Replace `YOUR_PASSWORD` with the password configured for your local `postgres` user. This is the **PostgreSQL database password**, separate from the SHIFA browser login password (`admin` / `Admin@123`). Never commit real passwords.

## 2. Start Local PostgreSQL

### Windows (Administrator PowerShell)

```powershell
Get-Service *postgres*
Start-Service postgresql-x64-16   # replace with the service name shown above
Get-Service postgresql-x64-16     # replace with the service name shown above
pg_isready -h localhost -p 5432 -U postgres
```

Use the actual service name shown by `Get-Service *postgres*` (for example `postgresql-x64-17` or `postgresql-x64-18`).

## 3. Create the Database

Connect as the PostgreSQL superuser and create the database:

```powershell
psql -U postgres -h localhost -c "CREATE DATABASE shifa_plms;"
```

Verify:

```powershell
psql -U postgres -h localhost -d shifa_plms -c "SELECT current_database();"
```

The connection string in `backend/.env` must match your host, port, username, password and database name.

If you prefer a dedicated application user instead of `postgres`:

```sql
CREATE USER shifa WITH PASSWORD 'your_local_password';
CREATE DATABASE shifa_plms OWNER shifa;
GRANT ALL PRIVILEGES ON DATABASE shifa_plms TO shifa;
```

Then use that user in `DATABASE_URL`.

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

Human-readable prefixed IDs such as `P001`, `V001`, and `REP001` are generated from PostgreSQL sequences (`patients_id_seq`, `visits_id_seq`, `reports_id_seq`, and so on) through `prisma/sequences.js`. There is no separate counters table.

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

Run normal database commands from the **project root** (the folder containing `package.json`).

For first-time database setup:

```powershell
npm run db:setup
```

This generates the Prisma client, applies committed migrations, and seeds demo data.

For individual tasks, use the recommended root commands:

| Task | Command from project root |
|---|---|
| Generate Prisma client | `npm run prisma:generate` |
| Apply committed migrations | `npm run db:deploy` |
| Seed initial data | `npm run db:seed` |
| Reset database (destructive) | `npm run db:reset` |
| Create a new migration | `npm run db:migrate -- --name describe_your_change` |

### Advanced: running directly inside `database/`

The `database/` package also exposes the underlying scripts. These are only needed for advanced database work:

```powershell
cd database
npm install
npm run generate
npm run deploy
npm run seed
npm run studio
npm run reset
```

The database scripts use `dotenv-cli` to read `backend/.env`, so `DATABASE_URL` only needs to be maintained in one place.

## 6. Migrations

Migrations are stored in `prisma/migrations/`.

First-time setup (generate client, apply migrations, and seed):

```powershell
npm run db:setup
```

Apply existing committed migrations without creating a new migration, from the project root:

```powershell
npm run db:deploy
```

To create a new migration after editing `schema.prisma`, from the project root:

```powershell
npm run db:migrate -- --name describe_your_change
```

## 7. Seeding

Seeding is already included in `npm run db:setup`. To reseed manually from the project root:

```powershell
npm run db:seed
```

The seed script:

1. Loads `backend/.env`.
2. Creates an administrator account (`admin` / `Admin@123`) if missing.
3. Inserts default settings.
4. Inserts demo patients, tests, parameters and a sample completed visit with results, a report and a payment.
5. Synchronizes the PostgreSQL ID sequences so future generated IDs continue correctly without reusing deleted IDs.

The seed uses upserts for demo records, so it can be run more than once safely. Existing customized settings are not overwritten.

> Change the seeded administrator password before using the application in production.

## 8. Verifying the Database Connection

Verify PostgreSQL directly:

```powershell
pg_isready -h localhost -p 5432 -U postgres
psql -U postgres -h localhost -d shifa_plms -c "SELECT 1;"
```

Verify Prisma can generate and migrate using `backend/.env`, from the project root:

```powershell
npm run prisma:generate
npm run db:deploy
```

Verify the backend connection, from the project root:

```powershell
npm run backend
```

The server only starts listening after `prisma.$connect()` succeeds:

```text
SHIFA PLMS API listening on http://localhost:5000/api
```

Then check a database-backed endpoint:

```powershell
Invoke-RestMethod http://localhost:5000/api/auth/status
```

## 9. Backups

Use standard PostgreSQL tooling with your local server:

```powershell
pg_dump -U postgres -h localhost -d shifa_plms -f shifa_plms_backup.sql
```

Restore:

```powershell
psql -U postgres -h localhost -d shifa_plms -f shifa_plms_backup.sql
```

The application Settings page also provides a JSON export of the current database snapshot for convenience.
