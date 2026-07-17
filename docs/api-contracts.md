# API Contracts

All responses use JSON. Successful responses are wrapped as `{ "data": ... }`.
Errors are wrapped as `{ "error": { "code": "...", "message": "..." } }`.

## Auth

### POST `/auth/login`

Role access: public.

Request:

```json
{
  "username": "rb_admin",
  "password": "Admin@123"
}
```

Response:

```json
{
  "data": {
    "accessToken": "jwt",
    "user": {
      "userId": 1,
      "username": "rb_admin",
      "fullName": "Railway Board Admin",
      "roleName": "RB_ADMIN",
      "roleLevel": "RB",
      "orgId": 1,
      "orgCode": "RB",
      "orgType": "RB"
    }
  }
}
```

Sets an httpOnly `refreshToken` cookie.

### POST `/auth/refresh`

Role access: valid refresh cookie.

Response:

```json
{
  "data": {
    "accessToken": "jwt",
    "user": {}
  }
}
```

### POST `/auth/logout`

Role access: public.

Response:

```json
{
  "data": {
    "message": "Logged out successfully"
  }
}
```

## Organizations

### GET `/orgs`

Role access: authenticated users.

Scope:

- `RB_ADMIN`: all organizations.
- `ZONE_OFFICER`: own zone and child workshops.
- `WORKSHOP_USER`: own workshop only.

Response:

```json
{
  "data": {
    "tree": [],
    "list": []
  }
}
```

## Users

### GET `/users`

Role access: `RB_ADMIN`.

Response:

```json
{
  "data": [
    {
      "userId": 1,
      "username": "rb_admin",
      "fullName": "Railway Board Admin",
      "email": "rb.admin@example.test",
      "isActive": true,
      "roleId": 1,
      "roleName": "RB_ADMIN",
      "roleLevel": "RB",
      "orgId": 1,
      "orgCode": "RB",
      "orgDesc": "Railway Board"
    }
  ]
}
```

## Seeded Test Users

| Username | Password | Role |
| --- | --- | --- |
| `rb_admin` | `Admin@123` | `RB_ADMIN` |
| `zone_nr` | `Zone@123` | `ZONE_OFFICER` |
| `zone_cr` | `Zone@123` | `ZONE_OFFICER` |
| `workshop_judw` | `Workshop@123` | `WORKSHOP_USER` |
| `workshop_asrw` | `Workshop@123` | `WORKSHOP_USER` |
| `workshop_prlw` | `Workshop@123` | `WORKSHOP_USER` |
