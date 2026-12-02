# Rethink Passion

**Rethink Passion** is a day-by-day programme by
[Velozity Global Solutions](https://www.velozityglobal.com/) that teaches prompt
engineering, agentic AI and everyday AI automation. It runs on short lessons,
live practice and mentor feedback.

This repository is **one Next.js app on one domain**. It contains:

| Path | What it is | Who uses it |
|---|---|---|
| `/` | Public landing page | Everyone |
| `/auth/login` | The **single sign-in page** | Students, staff and super admins |
| `/dashboard` | Student dashboard | Learners |
| `/company` | Company panel | Super admins and course staff |

After signing in, each person is sent to the right area for their role.

![Landing page](docs/screenshots/hero-desktop.png)

---

## Features

### Public site
- **One-screen hero** with a serif headline, floating proof cards and a rotating badge, sized to the viewport.
- **Feature bento**, the daily loop (Learn → Practise → Submit → Level up), what you'll learn, who it's for, FAQ, a dark call-to-action card and a footer wordmark.
- **One accent colour.** Surfaces are white and Velozity red `#ED1C24` is the only accent. Display type is Instrument Serif and UI text is Geist.

### One sign-in for everyone
- **Email and password only**, through Supabase Auth. Sign-up is invite-only and runs through an allowlist.
- **Routing by role.** Admins and staff go to `/company` and students go to `/dashboard`. The old `/company/login` address redirects to `/auth/login`.
- **One session cookie** (`sb-rethink-session`) for the whole domain.

### Company panel (super admin and staff)
- **Role-based access** enforced with Postgres Row Level Security. A super admin sees everything; staff see only the courses assigned to them.
- **Staff management.** New staff get an auto-generated password with copy buttons. Courses are assigned through a searchable multi-select.
- **Courses and Course Management.** A course switcher sits at the top. Course tabs cover lessons, modules, assignments, quizzes, batches, students, schedule, live playground, leaderboard and settings.
- **Everything opens in popups.** Lesson, assignment, quiz, grading and "new" forms open over the course using intercepting routes.
- **Lesson files.** Upload PDF, PowerPoint, Word or Excel files (up to 50 MB). Students download them through short-lived signed URLs.
- **Batches** are numbered automatically, and each student can be placed in a batch.
- **Calendar** of classes, tasks, live sessions and due dates, with a course filter.
- Grading with written feedback, quiz results, announcements and a notification bell.

### Student dashboard
- Day-by-day lessons with video, content and downloadable files.
- Assignments with mentor feedback, plus auto-graded quizzes.
- Execution Score, XP, streaks, badges and a leaderboard.
- Personal calendar and the live class playground.

## Screenshots

| Single sign-in | Mobile home |
|---|---|
| ![Sign in](docs/screenshots/sign-in.png) | ![Mobile](docs/screenshots/hero-mobile.png) |

| Course management | New lesson popup (file upload) |
|---|---|
| ![Course management](docs/screenshots/course-management.png) | ![New lesson](docs/screenshots/new-lesson-popup.png) |

| Add staff (auto password) | Calendar |
|---|---|
| ![Add staff](docs/screenshots/add-staff-popup.png) | ![Calendar](docs/screenshots/calendar.png) |

![What you'll learn](docs/screenshots/what-you-learn.png)

## Architecture Diagram

```mermaid
flowchart LR
    V([Visitor]) --> HOME["/ · landing page"]
    HOME -->|Sign in| LOGIN["/auth/login · one sign-in"]

    subgraph Next["Next.js 16 app · one Vercel project · one domain"]
        PROXY[proxy.ts<br/>session refresh · route guards]
        HOME
        LOGIN
        DASH["/dashboard · students"]
        CO["/company · super admin & staff"]
        API["/api/company/* · route handlers"]
    end

    LOGIN -->|student| DASH
    LOGIN -->|admin or staff| CO
    PROXY -.guards.-> DASH & CO

    subgraph Supabase
        AUTH[Auth<br/>email + password]
        DB[(Postgres<br/>Row Level Security)]
        ST[(Storage<br/>lesson-files · private)]
    end

    DASH & CO -->|signed-in user| DB
    CO --> API -->|service role, after role check| AUTH & DB
    DASH & CO -->|signed URLs| ST
    MIG[Prisma Migrate<br/>prisma/migrations] -.DATABASE_URL.-> DB
```

**How access works**
- Pages query Supabase **as the signed-in user**, so Row Level Security decides what each role can see. The helpers are `is_super_admin()`, `can_manage_course()` and `can_manage_student()`.
- The service-role key is used only in route handlers under `app/api/company`, and only after the caller's role has been checked.

| Path | Purpose |
|---|---|
| `app/page.tsx` | Landing page |
| `app/auth/` | Sign-in, password setup, auth callback |
| `app/dashboard/` | Student dashboard |
| `app/company/(panel)/` | Company panel; `@modal/` holds the popup routes |
| `app/api/company/` | Staff, courses and student-invite APIs |
| `components/` | Shared UI: app frame, brand logo, `admin/` dialogs and managers |
| `lib/supabase/` | Browser, server, proxy and service clients; cookie name |
| `lib/admin-access.ts` | Role and assigned courses for the signed-in admin |
| `prisma/migrations/` | Database schema history, applied with Prisma Migrate |

**Stack:** Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, Radix UI / shadcn, Supabase (Auth, Postgres, Storage), Prisma Migrate and pnpm.

## Setup Guide

### Prerequisites
- Node.js 20+ (22+ recommended) and pnpm 11 (`corepack enable`)
- A Supabase project

### 1. Install
```bash
git clone <this-repo-url> rethink-passion
cd rethink-passion
pnpm install
```

### 2. Environment variables
Create a `.env.local` file in the project root with the variables below. **Never commit `.env*` files.** They are git-ignored.

| Variable | Where to find it | Used by |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | App |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API (publishable key) | App |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API (secret key). Server only. | API routes |
| `DATABASE_URL` | Supabase → Connect → Direct connection | Prisma migrations only |

### 3. Database
```bash
pnpm db:status     # show which migrations are applied
pnpm db:migrate    # apply all migrations (prisma migrate deploy)
```
Next, create the first super admin in Supabase Auth (Authentication → Users → Add user) with this app metadata:
`{"account_type":"admin","role":"super_admin"}`.

Then open **Supabase → Authentication → URL Configuration**:
- Set the **Site URL** to your domain.
- Add `https://<your-domain>/auth/callback` to the redirect URLs.

### 4. Run
```bash
pnpm dev           # http://localhost:3000
pnpm typecheck
pnpm build && pnpm start
```

### Deploy (Vercel)
1. Import the repo as **one** Vercel project (framework: Next.js, root directory `/`).
2. Add the first three environment variables above. `DATABASE_URL` is only needed where you run migrations.
3. Attach your domain.

## Future Improvements
- Finish the page-level redesign of the student dashboard. The app frame, popups and shared components are already in place.
- Bulk-import students and batches from a CSV roster.
- Drag-and-drop ordering for lessons, modules and batches.
- Email notifications for submissions and grades.
- Playwright tests for each role, plus RLS policy tests in CI.
- Open Graph images, `sitemap.xml` and structured data for the landing page.
- Replace the generated logo with the official Rethink Passion artwork.

## Lessons Learned
- **One app, one domain, one sign-in is simpler.** Merging the separate landing and platform apps removed cross-domain links, a second deployment and the double cookie. A single login page that routes by role is easier for users than separate student and company logins.
- **Enforce roles in the database.** Row Level Security with small `SECURITY DEFINER` helpers made staff scoping correct everywhere at once, including pages written before roles existed.
- **Never trust user-editable metadata for privilege.** Admin accounts are created only through server-side paths.
- **GoTrue writes `app_metadata` after the insert.** Staff creation therefore registers pending staff in a service-only table that the sign-up trigger reads.
- **Rehearse migrations in a rolled-back transaction** against the real database before running `prisma migrate deploy`.
- **Intercepting routes give popups for free**, and one shared dialog layout (fixed header, scrolling body, fixed footer) stopped buttons from overlapping fields.
- **Fit the hero to the viewport, not to the content**, and show decorations only where there is room.

---

&copy; Velozity Global Solutions. All rights reserved.
