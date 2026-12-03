# Campus Lost & Found Management System

A full-stack web app where students report lost and found items, search and filter listings, and recover belongings through a verified claim workflow. Built with React, Express, MongoDB and JWT cookie authentication.

**Live demo:** _add your Render URL here after deploying (see [docs/GITHUB_AND_DEPLOY.md](docs/GITHUB_AND_DEPLOY.md))_
**API docs (Swagger):** `<your-url>/api/docs`

## Problem statement

Lost belongings on a campus usually get lost twice: once by the owner and once in group chats and notice boards. This app gives a college one searchable place to post items, with privacy-conscious verification so that items reach their real owners.

## Features

- Register, log in and log out. bcrypt-hashed passwords and JWT in an httpOnly cookie.
- Student and admin roles, enforced on the server (the admin account comes from a seed script, never from the public API).
- Report lost and found items with up to 4 photos (Cloudinary in production, local disk fallback in development).
- Browse with debounced text search, filters (type, category, location, date range, status), sorting, pagination, grid/list layouts. Filters live in the URL so links are shareable.
- Claim workflow: submit, approve, reject, mark returned, with a status history and a strict state machine.
- Private details: found-item identifying details are hidden from the public; contact details appear only after a claim is approved.
- Database-backed notifications (bell, unread count, mark read / all).
- Report-a-listing moderation, admin dashboard with live statistics, user suspension.
- Swagger API docs, health check, rate limiting, Helmet, CSRF header guard, upload validation.

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 19, Vite, React Router, Axios, Tailwind CSS v4, React Hook Form, Zod |
| Backend | Node.js, Express 5, Mongoose, Zod, JWT, bcryptjs, Helmet, express-rate-limit, Multer |
| Database | MongoDB (Atlas in production) |
| Images | Cloudinary (production), local `/uploads` (development) |
| Testing | Jest + Supertest (API), Vitest + React Testing Library (UI) |
| Tooling | ESLint, Prettier, GitHub Actions CI |

> bcryptjs (pure JavaScript) is used instead of native `bcrypt` so installs never fail on a missing compiler. The API is identical.

## Architecture

```mermaid
flowchart LR
  B[Browser: React SPA] -->|Axios + httpOnly cookie| API[Express API]
  API --> MW[Middleware: helmet, CORS, rate limit, CSRF guard, auth, Zod validation]
  MW --> C[Controllers] --> S[Services: business rules] --> DB[(MongoDB)]
  S --> N[Notification service] --> DB
  C --> U[Upload service]
  U -->|production| CL[Cloudinary]
  U -->|development| D[Local /uploads]
```

Request path: `route -> validate (Zod) -> controller -> service -> model`. Controllers only translate HTTP; business rules (ownership, claim transitions, privacy) live in services so they are testable and reusable.

### Item and claim state machine

```mermaid
stateDiagram-v2
  direction LR
  state "Claim" as C {
    [*] --> pending
    pending --> approved
    pending --> rejected
    approved --> completed
    approved --> rejected
  }
  state "Listing" as L {
    [*] --> active
    active --> claimed: a claim is approved
    claimed --> active: approved claim cancelled
    claimed --> returned: handover completed
    active --> closed
    closed --> active
    active --> returned
    active --> removed: admin
  }
```

Rules: no claiming your own listing; only one active claim per user per item (partial unique index, race-safe); only active listings accept claims; approving one claim auto-rejects the rest; closing or returning a listing settles its open claims.

## Folder structure

```
campus-lost-found/
├── backend/
│   ├── src/
│   │   ├── app.js, server.js
│   │   ├── config/        env, db, constants, swagger
│   │   ├── models/        User, Item, Claim, Notification, Report
│   │   ├── routes/        auth, items, claims, notifications, reports, admin
│   │   ├── controllers/
│   │   ├── services/      itemService, claimService, notificationService, uploadService
│   │   ├── middleware/    auth, validate, security, upload, errorHandler
│   │   ├── validators/    Zod schemas
│   │   ├── utils/         ApiError, asyncHandler, response helpers
│   │   └── seed/seed.js
│   └── tests/             auth, items, claims, admin (Jest + Supertest)
├── frontend/
│   └── src/
│       ├── pages/ (+ admin/), components/, layouts/, routes/ (guards)
│       ├── context/ (Auth, Toast), hooks/, services/ (axios + API modules)
│       ├── schemas/ (Zod), constants/, utils/, test/
├── docs/                  GITHUB_AND_DEPLOY.md, INTERVIEW_GUIDE.md
├── render.yaml            one-click Render blueprint
└── .github/workflows/ci.yml
```

## Database schema overview

| Model | Key fields | Indexes |
|---|---|---|
| User | name, email, password (`select:false`), role, isActive, profile | unique email; text(name,email) |
| Item | title, description, category, itemType, location, eventDate, images[], additionalDetails, handoverLocation, contactNote, owner, listingStatus | weighted text(title,category,location,description); {itemType,listingStatus,createdAt}; {owner,createdAt} |
| Claim | item, claimant, listingOwner, kind, message, verificationDetails, claimStatus, isActive, statusHistory[] | partial unique {item,claimant} where isActive; {claimant,createdAt}; {listingOwner,claimStatus} |
| Notification | recipient, notificationType, message, relatedItem, relatedClaim, readStatus | {recipient,readStatus,createdAt} |
| Report | reporter, reportedItem, reason, description, status | unique {reporter,reportedItem}; {status,createdAt} |

Lost items use the same Claim model with `kind: "found_response"`: a finder responds, the owner approves, and contact details are exchanged.

## API endpoints

All responses are `{ success, message, data }` (errors: `{ success:false, message, errors? }`). Interactive docs at `/api/docs`.

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register` · `login` · `logout` · `GET /me` · `PATCH /profile` · `PATCH /change-password` |
| Items | `GET /api/items` (q, itemType, category, location, status, dateFrom, dateTo, sort, page, limit) · `POST /api/items` · `GET /my-listings` · `GET /:id` · `PATCH /:id` · `PATCH /:id/status` · `DELETE /:id` |
| Claims | `POST /api/claims` · `GET /my-claims` · `GET /item/:itemId` · `GET /:claimId` · `PATCH /:claimId/status` |
| Notifications | `GET /api/notifications` · `PATCH /:id/read` · `PATCH /read-all` |
| Reports | `POST /api/reports` |
| Admin | `GET /api/admin/dashboard` · `users` · `items` · `claims` · `reports` · `PATCH users/:id/status` · `PATCH reports/:id` |
| Extra | `GET /api/dashboard` (student dashboard data) · `GET /api/health` |

## Run locally

You need Node 18+ (20 recommended), Git, and a MongoDB database (free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster, or a local install).

```bash
# 1. From the project root
npm run install:all

# 2. Backend config
cd backend
cp .env.example .env        # then edit MONGODB_URI and JWT_SECRET

# 3. Fill the database with demo data
npm run seed

# 4. Start the API (terminal 1, in backend/)
npm run dev                 # http://localhost:5000  (docs: /api/docs)

# 5. Start the web app (terminal 2, in frontend/)
cd ../frontend && npm run dev   # http://localhost:5173
```

In development Vite proxies `/api` and `/uploads` to port 5000, so no frontend `.env` is needed.

### Environment variables (backend/.env)

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | Database connection string |
| `JWT_SECRET` | 32+ random characters (required in production) |
| `CLIENT_URL` | Allowed browser origin(s) for CORS, comma-separated |
| `COOKIE_SAMESITE` | `lax` (same origin, default) or `none` (frontend on another domain) |
| `ALLOWED_EMAIL_DOMAIN` | Optional, e.g. `college.edu`, to restrict registration |
| `SERVE_FRONTEND` | `true` to serve `frontend/dist` from the API (single-service deploy) |
| `CLOUDINARY_*` | Cloud name, API key, API secret. Leave empty in dev to use local `/uploads` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Used by the seed script for the admin account |

### Cloudinary setup (production images)

1. Create a free account at cloudinary.com.
2. On the dashboard copy **Cloud name**, **API Key**, **API Secret**.
3. Put them in `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`. Uploads switch to Cloudinary automatically. Hosts such as Render have ephemeral disks, so Cloudinary is required for images to persist in production.

## Demo credentials (after `npm run seed`)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@campus.edu` | `Admin@12345` |
| Student | `aarav@campus.edu`, `meera@campus.edu`, `rohan@campus.edu`, `priya@campus.edu`, `kabir@campus.edu` | `Student@123` |

The seed creates 12 listings, pending/approved/completed/rejected claims, notifications and a report. **Change or remove these before using real data.** The login page shows "demo account" buttons; hide them with `VITE_SHOW_DEMO=false` at build time.

## Tests

```bash
# Backend: needs a MongoDB. Either set TEST_MONGODB_URI, or let mongodb-memory-server download one.
cd backend
TEST_MONGODB_URI=mongodb://127.0.0.1:27017 npm test

# Frontend
cd frontend && npm test
```

Backend (48 tests): registration, login, duplicate emails, validation, sessions, forged tokens, role checks, item creation with uploads, search, filters, sorting, pagination, NoSQL-injection input, privacy of found items, ownership checks, the whole claim workflow (including concurrent duplicate claims and concurrent approvals), notifications, admin dashboard, suspension, moderation.
Frontend (23 tests): login and register forms, validation, route guards, debounced search, filters, empty and error states, pagination, image uploader, claim form, item form.

## Deployment

See **[docs/GITHUB_AND_DEPLOY.md](docs/GITHUB_AND_DEPLOY.md)** for a click-by-click guide: GitHub upload, MongoDB Atlas, Cloudinary, and a free Render web service that serves the API and the frontend from one URL.

An alternative split deploy (frontend on Vercel, API on Render) is supported: set `VITE_API_URL` on Vercel, `CLIENT_URL` and `COOKIE_SAMESITE=none` on Render. `frontend/vercel.json` already contains the SPA rewrite.

## Known limitations

- Text search matches whole words (and stems), not partial words. `lap` will not find `laptop`. A regex or Atlas Search index would fix this.
- Claim approval uses guarded atomic updates rather than multi-document transactions (so it works on a standalone MongoDB). A crash between the item update and the claim update could leave them out of step until the next action.
- No email or push delivery: notifications are in-app and refreshed every 60 seconds.
- No in-app chat: after approval, contact details are exchanged.
- Local image storage is for development only.
- Registration does not verify email ownership.
- The frontend bundle is a single chunk (about 160 kB gzipped); routes are not code-split.
- The UI was built and tested with automated tests, but has not been manually checked across real devices and browsers in this environment.

## Future improvements

Email notifications and verification, real-time updates (WebSockets), in-app messaging, Atlas Search with typo tolerance, image moderation, code-splitting, end-to-end tests (Playwright), audit log for admin actions, and an optional campus-SSO login.
