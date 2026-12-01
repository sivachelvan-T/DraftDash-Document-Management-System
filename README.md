# DraftDash – Document Management System

A full-stack document and workflow management application built with **Spring Boot** and **React**. It provides workspace-based document collaboration, review workflows, version tracking, user administration, and audit history.

## Tech stack

### Backend
- Java 17 and Spring Boot 3
- Spring Web, Spring Data JPA / Hibernate
- Spring Security and JWT authentication
- MySQL
- Springdoc OpenAPI / Swagger UI
- Maven

### Frontend
- React
- Redux Toolkit and React Redux
- React Router
- Axios

## Features

- User authentication and role-based access
- Workspace creation and membership/invitations
- Document creation, editing, and management
- Review cycles and review decisions
- Document version history and comparison
- Audit log and user management
- Profile and settings screens

## Project structure

```text
DraftDash-Document-Management-System/
├── backend/       # Spring Boot REST API
└── frontend/      # React application
```

## Prerequisites

- JDK 17
- Maven 3.8+ (or use the included Maven Wrapper)
- Node.js and npm
- MySQL 8+

## Backend setup

1. Create a MySQL database (or allow the JDBC URL to create it).
2. Configure the database environment variables. The defaults are intended only for local development.

   **Windows PowerShell:**
   ```powershell
   $env:DB_URL="jdbc:mysql://localhost:3306/draftdash_v3?createDatabaseIfNotExist=true"
   $env:DB_USERNAME="root"
   $env:DB_PASSWORD="your_mysql_password"
   ```

3. Start the backend from the `backend` directory:
   ```powershell
   .\mvnw.cmd spring-boot:run
   ```
   Or use `mvn spring-boot:run` if Maven is installed.

The API runs at `http://localhost:8081` by default. If enabled by the application configuration, Swagger UI is available at `http://localhost:8081/swagger-ui/index.html`.

## Frontend setup

From the `frontend` directory:

```bash
npm install
npm start
```

The React development server normally starts at `http://localhost:3000`. The API base URL defaults to `http://localhost:8081/api`. To override it for a different backend, set `REACT_APP_API_URL` before starting/building the frontend (for example, `http://localhost:8081`).

## Demo accounts

The backend includes a first-run data seeder that creates demo users when the user table is empty. The demo passwords are defined in `backend/src/main/java/com/example/demo/config/DataSeeder.java`. **Change or remove these demo credentials before deploying the application publicly.** Never use demo credentials in production.

## Configuration and security

- Database credentials are read from `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD`; do not commit real credentials.
- Set `REACT_APP_API_URL` to the backend origin when deploying the frontend separately.
- Use a strong, environment-provided JWT signing secret if the JWT implementation supports external configuration; do not publish production signing keys.
- Configure CORS, HTTPS, database permissions, and production secrets before deployment.

## Status

This repository contains the source code. Build and test commands should be run in your environment before treating a release as production-ready.
