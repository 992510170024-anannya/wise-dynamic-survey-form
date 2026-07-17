# WISE Dynamic Survey Form

WISE Dynamic Survey Form is a full-stack web application for dynamic railway workshop surveys.

RB and zonal users create dynamic form templates. Workshop users fill assigned forms for a selected month and year. Submitted data is designed to feed scoped dashboards, reports, and audit trails.

## Current Status

The project is completed up to Phase 2 from the project plan:

- Phase 0: repository setup, environment templates, docs skeleton, backend/frontend folder structure.
- Phase 1: PostgreSQL schema migrations, indexes, and seed data.
- Phase 2: backend auth and organization layer.

Phase 3 and later are still future work:

- Template CRUD with fields and targets.
- Submission create/list/detail flows.
- Dashboard, audit, and reports APIs.
- React frontend screens and routing.

## Tech Stack

Frontend:

- React
- Vite
- Context API
- Axios

Backend:

- Node.js
- Express.js
- PostgreSQL
- JWT authentication
- bcrypt password hashing

Database:

- PostgreSQL local installation
- SQL migrations in `database/migrations`
- Seed data in `014_seed_data.sql`

Container setup is not part of this project.

## Project Structure

```txt
wise-dynamic-survey-form/
├── backend/
│   ├── scripts/migrate.js
│   ├── server.js
│   └── src/
│       ├── app.js
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       ├── routes/
│       └── utils/
├── database/
│   └── migrations/
├── docs/
│   └── api-contracts.md
├── frontend/
│   └── src/
└── README.md
```

## Completed Backend Features

Auth:

- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- 15-minute JWT access token
- 7-day httpOnly refresh token cookie
- bcrypt password verification

Middleware:

- Bearer token verification
- `req.user` attachment
- role-based access checks
- write-route audit logging
- consistent error response shape

Organization and users:

- `GET /orgs`
- `GET /users`
- RB users see all organizations.
- Zonal users see their zone and child workshops.
- Workshop users see only their own workshop.
- `GET /users` is RB admin only.

## Database Tables

The migration set creates:

- `organization`
- `role`
- `role_permission`
- `user_account`
- `dynamic_template`
- `template_field`
- `field_option`
- `template_target`
- `form_submission`
- `submission_value`
- `submission_multi_value`
- `audit_log`
- `schema_migrations`

Indexes are created in `database/migrations/013_create_indexes.sql`.

Seed data is created in `database/migrations/014_seed_data.sql`.

## Local Setup

### 1. Install PostgreSQL

On macOS with Homebrew:

```bash
brew install postgresql@15
brew services start postgresql@15
```

Check PostgreSQL is running:

```bash
pg_isready -h localhost -p 5432
```

### 2. Create Local Database

From any terminal:

```bash
createdb wise_survey
```

If the database already exists, this command may show an error. That is fine; continue.

### 3. Configure Backend Env

Copy the backend env example:

```bash
cd backend
cp .env.example .env
```

For a normal local macOS PostgreSQL setup, use:

```env
PORT=5000
NODE_ENV=development
DATABASE_URL=postgres://localhost:5432/wise_survey
JWT_ACCESS_SECRET=replace_with_a_long_random_access_secret
JWT_REFRESH_SECRET=replace_with_a_long_random_refresh_secret
CORS_ORIGIN=http://localhost:5173
```

If your PostgreSQL uses a specific username and password, set `DATABASE_URL` like this:

```env
DATABASE_URL=postgres://your_user:your_password@localhost:5432/wise_survey
```

### 4. Install Backend Dependencies

```bash
cd backend
npm install
```

### 5. Run Migrations

```bash
npm run migrate
```

This creates all tables and seed users.

### 6. Start Backend

```bash
npm run dev
```

Backend runs at:

```txt
http://localhost:5000
```

Health check:

```bash
curl http://localhost:5000
```

### 7. Frontend Setup

The frontend is scaffolded but not yet runnable. The package currently does not include a Vite app or `dev` script. Frontend implementation starts in Phase 5.

```bash
cd frontend
npm install
```

Frontend env:

```env
VITE_API_URL=http://localhost:5000
```

## Seeded Test Users

| Username | Password | Role | Scope |
| --- | --- | --- | --- |
| `rb_admin` | `Admin@123` | `RB_ADMIN` | All organizations |
| `zone_nr` | `Zone@123` | `ZONE_OFFICER` | NR zone and child workshops |
| `zone_cr` | `Zone@123` | `ZONE_OFFICER` | CR zone and child workshops |
| `workshop_judw` | `Workshop@123` | `WORKSHOP_USER` | JUDW only |
| `workshop_asrw` | `Workshop@123` | `WORKSHOP_USER` | ASRW only |
| `workshop_prlw` | `Workshop@123` | `WORKSHOP_USER` | PRLW only |

## API Quick Test

Login:

```bash
curl -i -X POST http://localhost:5000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"rb_admin","password":"Admin@123"}'
```

Copy the `accessToken` from the response.

Get organizations:

```bash
curl http://localhost:5000/orgs \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

Get users as RB admin:

```bash
curl http://localhost:5000/users \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```


## Demo Reporting Data

Optional report/demo data is available in:

```txt
database/seeds/demo_templates_and_submissions.sql
```

Run it after migrations when you want sample templates and submissions for dashboard/report testing. Details are in `docs/demo-data.md`.

## AI Report Analytics

The Reports page can request chart suggestions from:

```txt
POST /api/reports/chart-suggestions
```

Configure `HUGGINGFACE_API_KEY` and optionally `HF_ANALYTICS_MODEL` in `backend/.env`. If the AI provider is unavailable, the backend returns scoped rule-based chart suggestions. Details are in `docs/ai-report-analytics.md`.

## API Documentation

See:

```txt
docs/api-contracts.md
```

## Common Local Errors

### PostgreSQL role does not exist

Use a local connection URL that matches your PostgreSQL installation. For a normal macOS setup:

```env
DATABASE_URL=postgres://localhost:5432/wise_survey
```

If your PostgreSQL requires credentials:

```env
DATABASE_URL=postgres://your_user:your_password@localhost:5432/wise_survey
```

### `database "wise_survey" does not exist`

Create it:

```bash
createdb wise_survey
```

### `nodemon: Permission denied`

The `dev` script runs nodemon through Node directly, so reinstall dependencies if the issue remains:

```bash
cd backend
rm -rf node_modules
npm install
npm run dev
```

## Development Commands

Backend:

```bash
cd backend
npm run migrate
npm run dev
npm test
```

Frontend:

```bash
cd frontend
npm install
```

## Team Responsibilities

| Role | Responsibility |
| --- | --- |
| Dev 1 | Database migrations and schema ownership |
| Dev 2 | Backend and DB integration |
| Dev 3 | Submissions and query flows |
| Dev 4 | Authentication and middleware |
| Dev 5 | Survey/template APIs |
| Dev 6 | Frontend components |
| Dev 7 | Frontend state management |
| Dev 8 | Testing and documentation |

## Git Workflow

Branches:

- `main`: production-ready branch
- `develop`: integration branch
- `feature/*`: feature branches

Commit prefixes:

- `feat:`
- `fix:`
- `refactor:`
- `docs:`
- `test:`
- `chore:`

Example:

```txt
feat: add survey submission api
```

## Next Work After Phase 2

Phase 3:

- Build full template CRUD.
- Add template fields and options in one transaction.
- Add template target assignment.
- Build submission create/list/detail APIs.
- Enforce one submission per template/org/month/year.

Phase 4:

- Dashboard summary API.
- Dashboard chart API.
- Audit log API.
- Scoped report queries.

Phase 5 onward:

- React auth context.
- Login screen.
- Private routes.
- App layout.
- Template builder UI.
- Form filler UI.
- Dashboard and report pages.

## License

Internal academic project.
