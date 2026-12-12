# ThinkRN — Agent Operating Guide

This document is the single source of truth for AI coding agents working on the ThinkRN repository. Read it before making any code change. If this file conflicts with informal instructions elsewhere, this file wins unless the user explicitly overrides it in conversation.

---

## Project Overview

ThinkRN is an NCLEX exam-prep platform built for nursing students. It provides original practice exams, quick-recall flashcards with spaced repetition, and study tools. The first cohort is free through graduation. The public site serves investors, advisors, press, and prospective students; the protected dashboard serves enrolled cohort members.

Production URL: `https://thinkrn-zeta.vercel.app`

---

## Technology Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript 5 |
| UI Library | React 18 |
| Styling | Tailwind CSS 3 |
| Icons | Lucide React |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth via `@supabase/ssr` |
| API | tRPC v11 (`@trpc/server`) + Next.js Route Handlers |
| Validation | Zod |
| Email | Resend |
| AI / Planning | xAI (Grok) via custom SuperGrok provider |
| Hosting | Vercel |
| Source Control | GitHub (main branch = production) |

---

## Build and Development Commands

```bash
# Install dependencies
npm install

# Local development server
npm run dev

# Production build
npm run build

# Start production server
npm run start

# Lint (ESLint only — Next.js core-web-vitals preset)
npm run lint
```

> **Note:** There is no test runner configured in `package.json`. The project currently relies on linting and manual verification. If you add tests, wire them into `package.json` scripts and update this section.

---

## Project Structure

```
ThinkRN/
├── app/                    # Next.js App Router routes
│   ├── (public)/           # Landing, marketing, and info pages
│   │   ├── page.tsx        # Root landing page (/)
│   │   ├── about/
│   │   ├── demo/           # Investor/advisor walkthrough
│   │   ├── proof/          # Proof-of-concept & transparency
│   │   ├── initiative/     # Access and support page
│   │   ├── invest/         # Capital model (Patreon mention ONLY here)
│   │   ├── links/          # General directory — no payment CTAs
│   │   ├── apply/          # Ambassador application form
│   │   ├── login/          # Sentinel operator access
│   │   ├── signup/
│   │   ├── exam/           # Public practice exams
│   │   ├── study/          # Study decks & drug guides
│   │   └── ...             # privacy, terms, support, etc.
│   ├── dashboard/          # Protected student dashboard
│   │   ├── page.tsx
│   │   ├── academics/
│   │   └── think-os/
│   ├── admin/              # Protected admin panel
│   └── api/                # Route handlers
│       ├── apply/route.ts
│       ├── cron/summary/route.ts
│       ├── admin/ops/supergrok-summary/route.ts
│       └── ...
├── components/             # Shared React components
│   ├── academics/          # Dashboard-specific components
│   ├── ThemeToggle.tsx
│   └── UnderConstruction.tsx
├── lib/                    # Business logic & utilities
│   ├── supabase/           # Browser + server Supabase clients
│   ├── auth/               # Admin email verification
│   ├── academics/          # Seed data helpers
│   ├── ai/                 # AI provider registry & SuperGrok client
│   ├── content/            # Content type schemas
│   ├── exam-schedule.ts    # Google Sheets CSV parser
│   ├── spaced-repetition.ts# SRS algorithm
│   └── verification.ts
├── server/                 # tRPC setup
│   ├── trpc.ts             # Context, router factory, auth procedures
│   └── routers.ts          # App router (academics domain)
├── content/                # Static JSON content
│   ├── decks/              # Study deck JSON files
│   └── exams/              # Exam JSON files
├── supabase/
│   ├── migrations/         # Ordered SQL migration files
│   ├── seeds/              # TypeScript seed scripts
│   └── schema.sql          # Legacy/applications schema baseline
├── docs/                   # Project documentation & memory
├── public/                 # Static assets
├── middleware.ts           # Auth guards for /dashboard and /admin
├── next.config.mjs         # Redirects + Next.js config
├── tailwind.config.ts      # Design tokens & custom theme
└── vercel.json             # Cron schedule definitions
```

---

## Code Style Guidelines

### UI Philosophy
- **Minimalist, Apple-inspired aesthetic.**
- **Pill-shaped interactive elements only.** No sharp corners on buttons, inputs, or cards.
- **Fluid whitespace.** Generous padding and breathing room between elements.
- **Theme-aware tokens** defined in `globals.css` and mapped through `tailwind.config.ts`:
  - `page`, `card`, `tag`, `muted`, `ink`, `ink-2`, `ink-3`, `brown`, `brown-hover`, `brown-soft`, `line`, `line-hover`.
- Dark mode uses **espresso browns, not grays**.
- Transitions: `150ms` (fast) / `200ms` (base), easing `cubic-bezier(0.25, 0.1, 0.25, 1)`.

### TypeScript Conventions
- Strict mode enabled.
- Path alias `@/*` maps to the repo root.
- Prefer explicit types for database row shapes (see `server/routers.ts` for examples).
- Use Zod for all external input validation.

### Comments
- **No comments unless the WHY is non-obvious.** Clean, self-documenting code is preferred.

### File Organization
- Keep routes in `app/` flat and grouped by audience (public vs. protected).
- Reusable components go in `components/` with sub-folders by domain.
- Business logic that is not React-specific goes in `lib/`.
- Database queries that need to be type-safe and reused go in `server/routers.ts` under the tRPC academics router.

---

## Authentication & Authorization

### Supabase SSR
- Browser client: `lib/supabase/client.ts` (`createBrowserClient`)
- Server client: `lib/supabase/server.ts` (`createServerClient` with cookie handling)
- Middleware (`middleware.ts`) refreshes sessions and enforces route guards.

### Protected Routes
| Route | Requirement |
|-------|-------------|
| `/dashboard/*` | Any authenticated user |
| `/admin/*` | Authenticated + admin email |
| `/login`, `/signup` | Redirect authenticated users to `/dashboard` |

### Admin Access
- `ADMIN_EMAILS` env var: comma-separated allow-list.
- `ADMIN_EMAIL_DOMAIN` env var: domain-level allow-list (e.g., `mnu.edu`).
- Checked in `lib/auth/admin.ts` and in middleware.

---

## Database

### Migrations
Migration files live in `supabase/migrations/` with `YYYYMMDD_description.sql` naming. Run them in the Supabase SQL Editor in chronological order.

### Key Tables
- `applications` — Ambassador program applications (RLS locked; service-role writes only)
- `courses`, `exams`, `assignments`, `topic_bundles` — Academic course tree
- `quick_recall_cards` — Shared flashcard content
- `user_card_srs` — **Per-user SRS state** (`user_id` + `card_id` PK)
- `srs_reviews` — Audit log of every card review gesture
- `marketing_log`, `outreach_tracker` — Ops & growth tracking

### Critical SRS Rule
- **Never write SRS columns** (`ease_factor`, `srs_interval`, `repetitions`, `next_review_at`, `archived`) directly to `quick_recall_cards`.
- All SRS state changes must target `user_card_srs` with `onConflict: 'user_id,card_id'`.
- The default columns on `quick_recall_cards` are unused legacy defaults.

---

## API Layer

### tRPC (`server/routers.ts`)
- Single `academicsRouter` with protected procedures.
- Key queries/mutations:
  - `upcomingExams` — Exams with linked prep assignments
  - `courseTree` — Full course → exam → topic bundle hierarchy
  - `assignmentsByExam` / `assignmentsByCourse`
  - `sprintExams` — Exams within the current sprint window
  - `quickRecallSession` — Cards for a topic bundle
  - `submitCardReview` — Processes gesture and updates SRS state

### REST Route Handlers (`app/api/...`)
- `/api/apply` — Public ambassador application submission (service role)
- `/api/cron/summary` — Daily digest (Twilio SMS, Resend email, Slack, Telegram)
- `/api/admin/ops/supergrok-summary` — On-demand AI planning summaries
- `/api/track/session` — Anonymous cohort analytics
- `/api/verify` — Email verification helpers

---

## AI Integrations

### SuperGrok (xAI / Grok)
- Provider: `lib/ai/providers/supergrok.ts`
- Tasks: `growth-summary`, `ops-summary`, `lead-ranking`
- Environment variables:
  - `XAI_API_KEY`
  - `SUPERGROK_MODEL` (default: `grok-4-fast-non-reasoning`)
  - `SUPERGROK_MAX_OUTPUT_TOKENS` (default: `500`)
  - `SUPERGROK_TIMEOUT_MS` (default: `20000`)
- **Safety rule:** SuperGrok is forbidden from generating nursing facts, medication claims, or patient-care advice. It is restricted to non-clinical planning, growth, and operations.

---

## Testing Strategy

- **No automated test suite is currently configured.**
- Verification is manual + linting.
- If you introduce logic changes:
  1. Run `npm run lint`.
  2. Verify the affected route or component locally with `npm run dev`.
  3. Check for TypeScript errors during `npm run build`.

---

## Deployment

### Platform
- Vercel (`thinkrn-zeta.vercel.app`)
- Production branch: `main`
- Feature branches pushed to GitHub trigger Vercel preview deployments.

### Cron Jobs
Defined in `vercel.json`:
- `/api/cron/summary` — daily at 12:00 UTC

### Required Environment Variables (Production)
| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key (public) |
| `SUPABASE_SERVICE_ROLE_KEY` | Bypasses RLS for server routes |
| `ADMIN_EMAILS` | Comma-separated admin allow-list |
| `ADMIN_EMAIL_DOMAIN` | Optional domain allow-list |
| `NEXT_PUBLIC_APP_URL` | Canonical app URL for metadata |
| `RESEND_API_KEY` | Email delivery |
| `XAI_API_KEY` | AI planning summaries |
| `CRON_SECRET` | Secures `/api/cron/*` routes |
| `EXAM_SCHEDULE_SHEET_URL` | Google Sheet CSV for exam schedule |

Optional: `TWILIO_*`, `SLACK_WEBHOOK_URL`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `DATADOG_API_KEY`, `DATADOG_SITE`, `VERCEL_ANALYTICS_URL`.

---

## Security Considerations

1. **Service role key** is used in server-side API routes only. Never expose it to the client.
2. **RLS** is enabled on `applications`. Direct client access is denied; all writes go through authenticated API routes.
3. **Middleware** enforces auth guards before route handlers execute.
4. **Cron routes** validate `Authorization: Bearer <CRON_SECRET>`.
5. **Admin verification** uses env-based allow-lists, not hard-coded strings.
6. **No real third-party names/handles** on public pages.
7. **No implied partnerships or endorsements** in any copy.

---

## Red-Team Gates — STOP and Ask Before Proceeding

Do not make these changes without explicit human confirmation:

1. **Schema migrations** that add or remove columns from shared tables: `courses`, `exams`, `assignments`, `topic_bundles`, `quick_recall_cards`.
2. **Auth middleware** (`middleware.ts`) or RLS policy changes.
3. **SRS algorithm constants or logic** (`lib/spaced-repetition.ts`).
4. **Clinical card content** (`front_text`, `back_text` in seed files or DB).
5. **New exams or topic bundles** inserted outside the approved sprint seed.
6. **Git mutations** (push, reset, rebase) — always ask for confirmation.

---

## Hallucination Prevention Checklist

- **Never** generate React Native code in this repo.
- **Never** create NGN (Next Generation NCLEX) tables or components until Phase 4 is explicitly approved.
- **Never** import or suggest installing `react-native-reanimated`, `react-native-gesture-handler`, `react-native-drax`, or any gesture library.
- **Never** write SRS state to `quick_recall_cards` — use `user_card_srs`.
- **Never** combine `Promise.all` for dependent DB operations — sequence writes explicitly.
- **Never** add payment CTAs to `/cohort`, `/demo`, or `/ambassador` pages.
- Patreon is mentioned **only** on `/invest`.

---

## Key Architectural Decisions (Do Not Regress)

| Decision | Rationale |
|----------|-----------|
| SRS ease factor `+0.1` correct, `-0.2` incorrect | Cram-mode before exams needs accelerating intervals for mastered cards |
| SRS caps: floor `1.3`, ceiling `3.5` | Prevents intervals from collapsing or ballooning unrealistically |
| `isSubmitting` stays `true` for full `380ms` animation window | Intentional duplicate-submission guard, not a bug |
| No React Native / Turborepo until Fall 2026 | Founder is solo; scope must stay web-only until expansion |
| No NGN components until May 2026+ | Sprint priorities are core stability and cohort retention first |
| Free for current MNU cohort through graduation | No exceptions, no paywall before product earns one |

---

## Audience-Specific Routes

| Route | Audience | Rules |
|-------|----------|-------|
| `/demo` | Investors, advisors, press | Product walkthrough |
| `/cohort` | MNU classmates | Moodle / GroupMe share |
| `/invest` | Investors specifically | Capital model lives here only |
| `/links` | Anyone | General directory — no payment CTAs |

---

## Contact & Context

- **Founder:** Ray K. — nursing student at MNU, first-time developer, operating solo with AI relay tools.
- **AI relay workflow:** Codex (generation) → Claude (integration + review) → Chrome/Manus (UI testing)
- **Decision channel:** SMS-only for human input. One decision per handoff.

If you are unsure whether a change fits the project scope or business model, stop and ask rather than guessing.
