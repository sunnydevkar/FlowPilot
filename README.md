# FlowPilot

FlowPilot is a full-stack workflow automation and approval management system built with Django REST Framework and Next.js. It provides role-based workflow management, employee request submission, manager approvals, analytics, and asynchronous email notifications.

## Features

- User registration and JWT authentication
- Role-based access control (Employee, Manager, Admin)
- Workflow creation and management
- Employee workflow request submission
- Manager approval and rejection with review comments
- Request history and audit trail
- Role-based dashboards and analytics
- Profile and account settings
- Password change and logout
- Asynchronous email notifications using Celery and Redis
- API documentation with Swagger and ReDoc
- Automated backend tests, including concurrent review testing

## Tech Stack

**Backend**
- Python
- Django
- Django REST Framework
- PostgreSQL
- Simple JWT
- Celery
- Redis
- drf-spectacular
- Gunicorn

**Frontend**
- Next.js
- React
- TypeScript
- Tailwind CSS

**Development Tools**
- Docker
- Git and GitHub

## Project Structure

```text
FlowPilot/
├── backend/
│   ├── accounts/
│   ├── workflows/
│   ├── config/
│   ├── Dockerfile
│   └── manage.py
├── frontend/
│   ├── app/
│   ├── components/
│   └── lib/
├── docker-compose.yml
├── requirements.txt
├── .env.example
└── README.md
```

## Prerequisites

- Python 3.12+ (use a version supported by the project dependencies)
- Node.js and npm
- PostgreSQL
- Docker Desktop
- Git

## Setup Instructions

### 1. Clone the repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd FlowPilot
```

### 2. Backend setup

Create and activate a virtual environment:

```bash
python -m venv venv
```

Install dependencies:

```bash
python -m pip install -r requirements.txt
```

Copy the environment example:

```bash
copy .env.example .env
```

Configure your database, Django secret key, email credentials, and other environment variables in `.env`.

Create the PostgreSQL database specified in your environment configuration.

Run migrations:

```bash
cd backend
python manage.py migrate
```

Start the backend server:

```bash
python manage.py runserver
```

Backend: `http://127.0.0.1:8000`

### 3. Frontend setup

Open another terminal:

```bash
cd frontend
npm install
```

Create `.env.local` using `.env.example` as a reference and configure `NEXT_PUBLIC_API_URL`.

Start the development server:

```bash
npm run dev
```

Frontend: `http://localhost:3000`

### 4. Redis and Celery

Configure Docker and the environment variables required by the Celery service.

From the project root, start Redis and Celery:

```bash
docker compose up -d --build redis celery
```

Check service status:

```bash
docker compose ps
```

## API Documentation

- Swagger: `http://127.0.0.1:8000/api/docs/`
- ReDoc: `http://127.0.0.1:8000/api/redoc/`

## Testing

Run backend tests from the backend directory:

```bash
python manage.py test
```

The backend test suite currently contains 46 tests.

## Production Build

Frontend production build:

```bash
cd frontend
npm run build
```

Backend Docker image can be built from the project root:

```bash
docker compose build celery
```

## Project Status

Core backend and frontend development, API integration, authentication, role-based access control, workflow operations, analytics, and email processing are implemented.

Production deployment configuration is still pending.
