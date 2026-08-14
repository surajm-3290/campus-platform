# Campus — Smart Campus Management Platform

A full-stack implementation of the platform described in the SRS: attendance, assignments, events (QR check-in), clubs, placements, notices, notifications, and an admin console — built on Next.js 16, PostgreSQL, Prisma, and Auth.js.

This is a working implementation with real, functioning routes and UI for every module in the specification.

---

## Stack

| Layer | Choice |
|---|---|
| Frontend + Backend | Next.js 16 (App Router) + TypeScript |
| Database | PostgreSQL |
| ORM | Prisma 6.x |
| Auth | Auth.js (NextAuth) v5 — Google OAuth + email/password, JWT sessions |
| File storage | S3-compatible bucket (AWS S3 or Cloudflare R2) |
| Email | Resend |
| Rate limiting | Upstash Redis |

---

## Architecture Decisions

1. **Real-time notifications:** Polling-based (`GET /api/notifications`) for simplicity — can upgrade to WebSocket later
2. **Department model:** Students belong to one department; faculty/coordinators act across all
3. **Grading:** Numeric grade (0-100) + text feedback
4. **Access control:** Role-based with JWT sessions — role checked server-side from signed token
4. **Placement eligibility:** `Placement.eligibilityCriteria` is free text.
   A structured rule engine (CGPA ≥ X, department in [...], backlog = 0)
   would be a schema change (a `PlacementCriteria` model) plus an
   evaluation function — not built here.

---

## What's implemented

- **Auth:** register (student self-signup only — see below), email
  verification, password reset, Google OAuth, credentials login. Sessions
  are JWT-based and carry `role` + `departmentId`.
- **RBAC:** every API route is wrapped in `requireRole`/`requireAuth`
  (`src/lib/rbac.ts`), which reads the role from the signed server-side
  session — never from anything the client sends. Route access is never
  gated by hiding a button.
- **Attendance:** faculty create sessions and bulk-mark a roster; students
  see their own history and computed attendance percentage.
- **Assignments:** faculty create assignments (PDF/ZIP/GitHub-link,
  configurable per assignment) with server-side file-type and size
  validation; students submit and can resubmit before the deadline; faculty
  review and grade.
- **Events:** coordinators create events with capacity; students register
  and get a signed, HMAC-based QR ticket (rendered as an actual QR image)
  that can't be forged by guessing a registration ID; coordinators scan to
  check in, with capacity enforced inside a transaction to avoid a
  race-condition overbook.
- **Clubs:** coordinators create clubs; students request membership;
  coordinators approve/reject.
- **Placements:** coordinators post openings; students apply; coordinators
  move applicants through Applied → Shortlisted/Rejected/Selected.
- **Notices:** role- and department-targeted announcements.
- **Notifications:** polling endpoint with unread count and mark-as-read.
- **Admin:** headline analytics (user counts, attendance rate, open
  placements, etc.), user search, and role/department reassignment — every
  admin mutation writes an `ActivityLog` row in the same transaction, so a
  role change can't succeed without being audited.
- **Cross-cutting:** rate limiting on auth and file-upload routes, audit
  logging, server-side file validation, a `Role` lookup table (not an enum)
  so an admin can add roles without a migration.

---

## Known Gaps

- **No `CourseEnrollment` model** — students in a course are approximated by department
- **No automated tests** — add unit/integration tests before production
- **File uploads require S3 credentials** — won't work in dev without real credentials
- **UI is functional** — not fully polished with animations, skeletons, etc.

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Set up environment variables
cp .env.example .env.local
# Fill in: DATABASE_URL, AUTH_SECRET, QR_SIGNING_SECRET

# 3. Create database schema
npm run db:migrate

# 4. Seed database with sample data
npm run db:seed

# 5. Start development server
npm run dev
```

Visit `http://localhost:3000` and log in with the seeded admin account (see `.env.example` for credentials).

### Available Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Run production build |
| `npm run db:migrate` | Create/apply migrations |
| `npm run db:seed` | Seed database |
| `npm run db:studio` | Open Prisma Studio |
| `npm run lint` | Run ESLint |

---

## Project structure

```
prisma/
  schema.prisma        # full data model
  seed.ts               # roles, departments, sample courses, admin user
src/
  app/
    api/                # every route from the API surface, grouped by module
    login/ register/ forgot-password/   # auth pages
    dashboard/           # role-aware shell + one page per module
  components/
    attendance/ assignments/   # richer client components for those modules
    shared/api.ts        # small fetch helper
    Nav.tsx               # role-aware sidebar
  lib/
    auth.ts               # Auth.js config
    rbac.ts                # requireRole / requireAuth wrappers
    audit.ts                # ActivityLog helper
    prisma.ts                # PrismaClient singleton
    storage.ts                 # S3 upload + server-side file validation
    mail.ts                     # Resend wrapper w/ dev console fallback
    ratelimit.ts                  # Upstash wrapper w/ in-memory fallback
    qr.ts                          # signed QR token sign/verify
  middleware.ts            # coarse route protection + redirects
  types/next-auth.d.ts       # session typing (role, departmentId)
```

---

## Deployment

Matches the original plan: **Vercel** for the app, **Railway or Neon** for
Postgres, **R2 or S3** for file storage. Set every variable from
`.env.example` in your hosting provider's environment settings, run
`npm run db:deploy` against the production database as part of your deploy
step, and run `npm run db:seed` once to create the first admin account.

---

## Phased build order (for finishing the gaps above)

Carried over from the original plan — Phase 0–1 (foundation, identity/admin)
and most of Phase 2–5 (academic, engagement, placements, notifications) are
scaffolded here. What's left:

- **Course enrollment model** — needed to make attendance/assignment
  rosters accurate instead of department-approximated.
- **Phase 6 — Hardening:** security headers, accessibility pass, load
  testing on attendance/analytics queries, CI + staging + prod pipeline,
  automated tests.
