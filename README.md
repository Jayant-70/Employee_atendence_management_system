# Employee Attendance Management System

A full-stack attendance system built with React, Node.js, Express, and MongoDB.

## Included features

- Secure admin login with a JWT-protected API
- Change-admin-password screen
- Employee creation and employee-ID lookup API
- Present/absent attendance with date and automatic check-in time
- Database-level prevention of duplicate attendance on a given employee/date
- Admin dashboard with employee, present, and absent totals
- Attendance table with employee/name search, date, and status filters
- Client and server-side validation and friendly error handling

## Run locally

1. Install and run MongoDB locally, or create a MongoDB Atlas database.
2. In `server`, copy `.env.example` to `.env`, setting `MONGODB_URI` and a strong `JWT_SECRET`.
3. From the project root, run `npm install`, then `npm run install:all`.
4. Seed the first administrator: `npm run install:all`.
   If the administrator login is ever unavailable during local development, run `npm run install:all` to restore `admin / Admin@123`.
5. Start both applications: `npm run dev`.
6. Open the Vite URL shown in the terminal (normally `http://localhost:5173`).

## First administrator credentials

- Admin ID: `admin`
- Password: `Admin@123`

Sign in and change this password straight away in **Security**. Do not use these starter credentials for a public deployment.

## API endpoints

- `POST /api/auth/login`
- `PUT /api/auth/password`
- `GET, POST /api/employees`
- `GET /api/employees/:employeeId`
- `GET, POST /api/attendance`
- `GET /api/dashboard`
