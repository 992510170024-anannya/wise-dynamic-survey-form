# Demo Data Seed

This project includes an optional SQL seed for report/demo testing:

```txt
database/seeds/demo_templates_and_submissions.sql
```

It creates six published templates and monthly 2026 submissions for real seeded workshop organizations:

- Monthly Workshop Production Report
- Safety Inspection Report
- Staff Attendance Report
- Machine Maintenance Report
- Inventory Consumption Report
- Energy Usage Report

The script is idempotent. It upserts templates, fields, options, targets, submissions, and submission values using existing schema constraints. It does not change backend code or database structure.

## Run Locally

Preferred backend command:

```bash
cd backend
npm run seed:demo
```

After migrations are complete, run:

```bash
psql "$DATABASE_URL" -f database/seeds/demo_templates_and_submissions.sql
```

On Windows PowerShell with a local database name:

```powershell
psql postgres://localhost:5432/wise_survey -f database/seeds/demo_templates_and_submissions.sql
```

## How It Feeds the UI

1. Templates are inserted into `dynamic_template` with `PUBLISHED` status.
2. Fields are inserted into `template_field`; select/radio options go into `field_option`.
3. Workshop assignments are inserted into `template_target`.
4. Monthly submissions are inserted into `form_submission`.
5. Field responses are inserted into `submission_value`.

The existing Reports page reads this data through the current `/api/reports/*` APIs. No React page uses hardcoded demo rows.