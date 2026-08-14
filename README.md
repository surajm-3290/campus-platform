# Campus — Smart Campus Management Platform

A full-stack implementation of the platform described in the SRS: attendance,
assignments, events (QR check-in), clubs, placements, notices, notifications,
and an admin console — built on Next.js 16 (App Router), PostgreSQL, Prisma,
and Auth.js.

This is a working scaffold with real, functioning routes and UI for every
module in the plan, not a mockup — but it's a starting point, not a finished
production deploy. See **Known gaps** below before you show it to real users.

---

## Stack

| Layer | Choice |
|---|---|
| Frontend + Backend | Next.js 16 (App Router) + TypeScript |
| Database | PostgreSQL |
| ORM | Prisma **6.x** (see note below) |
| Auth | Auth.js (NextAuth) v5 — Google OAuth + email/password, JWT sessions |
| File storage | S3-compatible bucket (AWS S3 or Cloudflare R2) |
| Email | Resend (falls back to console logging in dev) |
| Rate limiting | Upstash Redis (falls back to in-memory in dev) |
| Real-time | Polling (see **Decisions made for you** below) |

**Why Prisma 6, not 7:** `create-next-app`/`npm install` pulled Prisma 7 by
default, which is a very recent major version with breaking changes
(ESM-only output, connection config moved out of `schema.prisma` into a new
`prisma.config.ts`, a changed seeding workflow). Those changes are still
actively shifting and under-documented, so this project is pinned to Prisma
6 — a stable, well-trodden path — to keep the setup below reliable. You can
upgrade later once you've read Prisma's official v7 migration guide.

---

## Decisions made for you (confirm these before relying on them)

The original plan flagged four open questions. I picked defaults so the
project could be scaffolded; **flip any of these before you build on top:**

1. **Real-time:** implemented as client-side polling (`GET
   /api/notifications?since=<timestamp>`) rather than a WebSocket/Pusher
   channel. No extra service to run. Swapping to true push later doesn't
   require a data-model change — just a different delivery mechanism.
2. **Departments:** a student belongs to exactly one department
   (`User.departmentId`). Faculty/Coordinator/Admin aren't department-scoped
   in the current route logic (they can act across all departments).
3. **Grading:** `Submission` has an optional numeric `grade` (0–100) plus a
   `feedback` text field — no rubric system.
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

## Known gaps (read before you build further)

- **No `CourseEnrollment` model.** The SRS didn't specify one, so
  "which students are in this course" is approximated by department
  (`GET /api/students?departmentId=...`). This is a real limitation for
  attendance/assignments in a department with multiple course sections —
  add a proper enrollment join table before this goes further.
- **Prisma Client isn't generated in this environment.** The sandbox this
  was built in can't reach `binaries.prisma.sh` (network restricted to
  package registries), so `prisma generate` couldn't be run or verified
  here. Run `npm install` (triggers `postinstall: prisma generate`)
  somewhere with normal internet access before first use.
- **No automated tests.** Nothing here has a test suite yet — Phase 6 in
  the original plan (hardening) includes load testing and QA, and unit/
  integration tests should be added before that phase, not after.
- **File uploads need real S3 credentials** to test end-to-end — without
  them, `POST /api/assignments/:id/submit` will fail at the upload step
  with a clear error rather than silently no-op.
- **In-memory rate limiter and dev email logging are not production-safe**
  — see `.env.example` for what to configure before deploying.
- **UI is functional, not fully polished.** Every module has a working
  page, but things like optimistic UI updates, loading skeletons, and
  empty-state illustrations are minimal.

---

## Getting started

```bash
# 1. Install dependencies (also runs `prisma generate` via postinstall)
npm install

# 2. Copy env template and fill in real values
cp .env.example .env
# at minimum: DATABASE_URL, AUTH_SECRET, QR_SIGNING_SECRET

# 3. Create the database schema
npm run db:migrate

# 4. Seed roles, departments, sample courses, and an admin account
npm run db:seed
# prints the seeded admin email/password (defaults to admin@campus.edu /
# ChangeMe123! unless SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD are set)

# 5. Run the dev server
npm run dev
```

Then visit `http://localhost:3000`, sign in as the seeded admin, and use
the Admin panel to promote other accounts to FACULTY/COORDINATOR as needed
(self-registration only ever creates STUDENT accounts — see
`src/app/api/auth/register/route.ts` for why).

### Useful scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` / `npm run start` | Production build / serve |
| `npm run db:migrate` | Create/apply a migration (dev) |
| `npm run db:deploy` | Apply migrations (CI/prod) |
| `npm run db:seed` | Run `prisma/seed.ts` |
| `npm run db:studio` | Open Prisma Studio (visual DB browser) |
| `npm run lint` | ESLint |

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
