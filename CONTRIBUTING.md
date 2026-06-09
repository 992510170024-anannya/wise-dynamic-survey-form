# Contributing

## Branches

- Use `feature/<short-name>` for feature work.
- Use `fix/<short-name>` for bug fixes.
- Keep schema work in a dedicated database branch and have the tech lead review it before merge.

## Pull Requests

- Keep PRs focused and near 300 changed lines when practical.
- Update `docs/api-contracts.md` before adding or changing any shared API route.
- Use squash merge for completed feature branches.

## Database Rules

- Treat committed migrations as immutable.
- Add a new migration for every schema change.
- Use foreign keys, indexes, and comments for new tables and important columns.

## Backend Rules

- Use parameterized SQL only.
- Return errors as `{ "error": { "code": "...", "message": "..." } }`.
- Add auth, RBAC, and audit logging for write routes.
