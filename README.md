# WISE Dynamic Survey Form

## Project Overview

WISE Dynamic Survey Form is a full-stack web application for creating, managing, and submitting dynamic surveys.

## Tech Stack

### Frontend

* React
* Vite
* Context API
* Axios

### Backend

* Node.js
* Express.js
* PostgreSQL
* JWT Authentication

### DevOps

* Docker
* Docker Compose

---

## Team Structure

| Role  | Responsibility            |
| ----- | ------------------------- |
| Dev 1 | Database Lead             |
| Dev 2 | Backend & DB Integration  |
| Dev 3 | Submissions & Queries     |
| Dev 4 | Authentication            |
| Dev 5 | Survey APIs               |
| Dev 6 | Frontend Components       |
| Dev 7 | Frontend State Management |
| Dev 8 | Testing & Documentation   |

---

## Local Setup

### Clone Repository

git clone <repository-url>

### Start Containers

docker compose up --build

### Backend

cd backend

npm install

npm run dev

### Frontend

cd frontend

npm install

npm run dev

---

## Environment Variables

Copy:

backend/.env.example

to:

backend/.env

and fill in required values.

---

## Branch Strategy

main → Production

develop → Integration

feature/* → Individual Features

---

## Commit Convention

feat:

fix:

refactor:

docs:

test:

chore:

Example:

feat: add survey submission api

---

## API Documentation

Refer to docs/api-contracts.md

---

## License

Internal Academic Project
