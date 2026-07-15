# Task Manager

A small to-do task management application: an ASP.NET Core (.NET 10) API with a React + TypeScript frontend, backed by SQLite.

Each user registers an account and manages their own task list — create, edit, complete, and delete tasks with optional due dates, descriptions, and priorities.

## Repository layout

```
backend/
  TodoApi/          ASP.NET Core Web API (controllers, EF Core + SQLite, JWT auth)
  TodoApi.Tests/    Integration tests (xUnit + WebApplicationFactory)
frontend/           React 19 + TypeScript (Vite)
```

## Prerequisites

- [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0)
- [Node.js](https://nodejs.org/) 20+

## Running the application

**1. Start the API** (from the repo root):

```bash
cd backend/TodoApi
dotnet run --launch-profile http
```

The API listens on `http://localhost:5064`. On first run it creates `todo.db` (SQLite) next to the project and applies the EF Core migrations automatically — no separate database setup.

**2. Start the frontend** (in a second terminal):

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`, create an account, and start adding tasks.

> The frontend assumes the API is on port 5064. If you run the API elsewhere, set `VITE_API_URL` (e.g. in `frontend/.env.local`).

## Running the tests

```bash
# Backend — integration tests through the full HTTP pipeline
cd backend
dotnet test

# Frontend — unit tests for the due-date/timezone logic
cd frontend
npm test
```

## What I built

- **Auth**: register + login with JWT bearer tokens. Passwords hashed with ASP.NET Identity's `PasswordHasher` (PBKDF2). Login failures return the same generic 401 whether the email exists or not, so the endpoint doesn't leak which emails are registered.
- **Ownership enforcement**: every task query is scoped to the authenticated user. A task belonging to someone else is indistinguishable from a task that doesn't exist (404 in both cases, so IDs can't be probed). This is covered by explicit tests — user A attempting to read, update, or delete user B's task.
- **Task CRUD, end to end**: create form, inline edit form (pre-populated), delete with confirmation, completion toggle, and All/Active/Completed filters. The list updates immediately after every action, no refresh needed. Errors surface to the user, and forms keep your input when submission fails.
- **Validation on both sides**: the API rejects empty or whitespace-only titles, over-length fields, malformed dates, and unknown priorities (field-level errors via RFC 9457 problem details). The frontend validates before submitting and renders the API's field errors when they occur.
- **Due dates that respect timezones**: due dates are calendar dates (`DateOnly` / `yyyy-MM-dd`) end to end — never converted through UTC timestamps, so "due July 20" means July 20 in the user's timezone. Overdue/due-today highlighting compares against the local calendar day, with unit tests around the edge cases.
- **Persistence**: SQLite file database. Data survives API restarts.

## Key decisions and trade-offs

- **One backend project, no extra layers.** Controllers talk to the `DbContext` directly. For one entity and seven endpoints, a repository layer or CQRS would be abstraction without a second use — EF Core's `DbContext` already is the data-access abstraction, and `WebApplicationFactory` tests swap the database without any extra indirection.
- **SQLite over EF Core in-memory.** The assignment allowed either; I chose SQLite because a task manager that forgets your tasks on restart isn't finished software. It also keeps setup at zero (no server to install), while the tests run on SQLite in-memory connections to stay fast — same provider, so SQL behavior matches.
- **404 instead of 403 for other users' tasks.** Returning 403 would confirm the task exists. Scoping every query by user makes "not yours" and "not there" the same case in code, which means ownership can't be forgotten on a new endpoint by accident.
- **`DateOnly` for due dates.** A due date has no meaningful time-of-day. Storing it as a timestamp invites the classic off-by-one-day bug for anyone west of UTC; a calendar date can't shift. Past due dates are allowed on purpose — a task you're recording can already be overdue.
- **JWT in `localStorage`.** Simple and sufficient here. The trade-off (XSS can read it) is real; in production I'd move to httpOnly cookies with refresh tokens — see below.
- **PUT sends the full task.** With five editable fields, full replacement is simpler and more predictable than PATCH semantics, and it keeps the edit form honest: what you see is exactly what gets saved.

## What I deliberately left out (and why)

- **Refresh tokens / logout on the server.** Tokens expire after 8 hours and logout just clears the client. Real session management (short-lived access + rotating refresh tokens, revocation) is the first thing I'd add for production, but it roughly doubles the auth surface of a take-home.
- **Pagination.** A personal task list rarely exceeds a few hundred items, and the UI filters client-side. The list endpoint would grow `?page=&pageSize=` before any multi-tenant deployment.
- **Docker / CI / deployment config.** Explicitly out of scope for this exercise; the app runs with two commands.
- **Password reset / email verification.** Needs an email provider; out of scope.
- **Frontend component test suite.** I tested the one piece of frontend logic with real risk (date/timezone handling) and left component rendering tests out; the backend integration tests cover the contract the UI depends on.

## With another day, I would

1. Move auth to httpOnly cookies + refresh token rotation, and add rate limiting on the auth endpoints.
2. Store the JWT signing key in a proper secret store (it currently lives in `appsettings.Development.json`, which is fine for dev only) and add environment-specific configs.
3. Add optimistic concurrency (a row version on tasks) so two tabs editing the same task don't silently overwrite each other.
4. Add a Playwright end-to-end test for the main flow (register → create → complete → delete).
5. Swap SQLite for PostgreSQL behind the same EF Core model for real concurrency, and add pagination + server-side filtering to the list endpoint.
