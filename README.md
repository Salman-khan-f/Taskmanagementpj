# Task Management App

Full-stack task manager built with **Angular**, **Django REST Framework**, and **SQLite**.

## Features

- User registration and JWT authentication
- Create, edit, and delete tasks (title, description, status, priority, due date)
- Organize tasks into projects
- Filter by status, priority, and project; search by title or description
- Per-user data isolation (each user sees only their own tasks and projects)

## Project structure

```
Taskmanagementpj/
├── backend/     # Django API (port 8000)
├── frontend/    # Angular SPA (port 4200)
└── README.md
```

## Prerequisites

- Python 3.11+
- Node.js 20+
- npm

## Backend setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

API base URL: `http://localhost:8000/api`

**Swagger UI:** `http://localhost:8000/api/docs/` (OpenAPI schema at `/api/schema/`). Use **Authorize** with `Bearer <access_token>` from login.

### Demo data

Load sample projects and tasks for CRUD testing:

```powershell
python manage.py seed_demo_data
```

| Field | Value |
|-------|-------|
| Username | `demo` |
| Password | `demopass123` |

Re-seed from scratch: `python manage.py seed_demo_data --reset`

### Backend tests

```powershell
python manage.py test tasks
```

| Endpoint | Description |
|----------|-------------|
| `POST /api/auth/register/` | Register a new user |
| `POST /api/auth/token/` | Login (returns JWT access + refresh) |
| `POST /api/auth/token/refresh/` | Refresh access token |
| `GET/POST /api/projects/` | List or create projects |
| `GET/POST /api/tasks/` | List or create tasks |
| `GET/PATCH/DELETE /api/tasks/{id}/` | Task detail operations |

Optional: create a Django admin user:

```powershell
python manage.py createsuperuser
```

Admin panel: `http://localhost:8000/admin/`

## Frontend setup

Open a second terminal:

```powershell
cd frontend
npm install
npm start
```

App URL: `http://localhost:4200`

### Frontend tests

```powershell
npm test
```

Runs Vitest unit tests (services, login, app shell). Use `npm test -- --watch=false` for a single CI-style run.

## Development workflow

1. Start the Django server first (`python manage.py runserver` in `backend/`).
2. Start the Angular dev server (`npm start` in `frontend/`).
3. Log in with the demo account (`demo` / `demopass123`) or register at `/register`, then manage tasks at `/tasks`.

## Tech stack

| Layer | Technology |
|-------|------------|
| Frontend | Angular 21, standalone components, reactive forms |
| Backend | Django 6, Django REST Framework |
| Auth | JWT (`djangorestframework-simplejwt`) |
| Database | SQLite (default Django config) |
