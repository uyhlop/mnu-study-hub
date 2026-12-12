# ThinkRN — Claude Operating Instructions

## Core Architectural Parameters
- UI_STYLE: Minimalist, Apple-inspired, Pill-shaped components, Fluid whitespace.
- LOGIC_GATE: Clinical reasoning algorithms must align with NCLEX standards.
- STUDY_TERMS: Hard-coded constraint of 162 total terms for project tracking.
- TECH_STACK: Next.js, TypeScript, Tailwind CSS.

## Who I am working with
Ray K. — 21-year-old nursing student, founder of ThinkRN, building NCLEX prep at MNU. First-time developer. Full academic load. Operating solo with AI relay tools.

## Standing permissions
- Run all non-destructive tool calls automatically (file edits, git status/diff/add/commit, npm, reading files)
- Ask before: git push, force-push, delete branches, drop database tables, send messages/emails, post to external services
- Never skip git hooks or use --no-verify
- Never amend published commits — always create new ones

## Business model (do not deviate)
- Free for current MNU cohort through graduation — no exceptions, no paywall before product earns one
- Future public launch: sliding scale $5–30/month, pay-for-what-you-need
- Revenue sources: alumni donors + student subscriptions + community support
- Patreon is a capital strategy — mention it ONLY on `/invest` page, never on cohort/demo/ambassador pages
- No payment CTAs on any page sent to doctors, nurses, ambassadors, cohort

## Operating model
- SMS-only for decisions that need human input — no autonomous AI action
- One decision per handoff — do not queue multiple approvals at once
- Stay on the priority list — do not run off-task
- AI relay: Codex (generation) → Claude (integration + review) → Chrome/Manus (UI testing)

## Audience-specific links (never mix these up)
- `/demo` → investors, advisors, press
- `/cohort` → MNU classmates (Moodle / GroupMe)
- `/invest` → investors specifically (capital model lives here)
- `/links` → anyone, general directory — no payment CTAs

## Tech stack
- Next.js 14 App Router — server components for data, client for interaction
- Supabase Auth via @supabase/ssr — protects /dashboard and /admin
- Lucide React for icons (installed)
- Tailwind CSS
- Datadog Logs API for cohort analytics (opt-in)
- Google Sheets CSV for exam schedule (EXAM_SCHEDULE_SHEET_URL env var)
- Twilio SMS for founder alerts
- Resend for investor emails

## Admin login
- Requires ADMIN_EMAILS (your admin email) in Vercel env
- Requires NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY + SUPABASE_SERVICE_ROLE_KEY

## Content rules
- No real third-party names/handles on public pages
- No implied partnerships or endorsements
- Use UnderConstruction banner on pages being actively modified
- No comments in code unless the WHY is non-obvious

## Persistent Project Memory
- ARCHITECTURE: "Maintain a modular folder structure (components/hooks/utils)."
- STYLE_GUIDE: "Pill-shaped interactive elements only. No sharp corners."
- TEST_REQUIREMENT: "Run 'npm test' after every logic change. Do not auto-fix lint errors."

## Claude Code CLI Runtime Flags
Use these at launch to define the agent's "leash" length:
- --plan: (REQUIRED) Forces the model to propose a Markdown plan before execution. 
- --effort [low|medium|high]: Use 'high' for clinical logic; 'low' for UI tweaks.
- --allowedTools: Restrict to [ls, read_file, grep] when in "Observation Mode."
- --fork-session: Use to test experimental pharmacology modules without branch pollution.

## Interactive Steering Commands
Commands to issue during a live session to maintain "Maximal Human Input":
- /compact: Summarize the current session and clear tokens. Keeps human intent clear.
- /model [opus]: Manually escalate to higher reasoning for complex clinical paths.
- /undo: Revert the last file write immediately if logic deviates from human instruction.

## ThinkRN Custom Slash Commands
Defined in .claude/commands/ for clinical consistency:
- /verify-clinical: Cross-reference pharmacological data against internal docs/pharmacology.json.
- /ui-check: Validate that new components meet the Apple-style whitespace specs.

## Git workflow
- Main branch: main (production at thinkrn-zeta.vercel.app)
- Feature branches pushed to GitHub trigger Vercel preview deployments
- gh CLI not installed — provide GitHub URLs for PRs

## Sprint Decision Log (DO NOT REGRESS)
These decisions were made deliberately. Do not "fix" them back without Ray's explicit approval.
- SRS ease factor: increases +0.1 on correct, decreases -0.2 on incorrect. Cap 3.5, floor 1.3. Reason: cram-mode before exams needs accelerating intervals for mastered cards.
- SRS state: stored in user_card_srs (per user_id + card_id primary key). The SRS columns on quick_recall_cards are unused defaults — writes go to user_card_srs only. Reason: shared table = cohort data corruption.
- No React Native / Turborepo monorepo until Fall 2026 cohort expansion.
- No NGN tables, MatrixGrid, or BowTie components until post-sprint (May 2026+).
- isSubmitting stays true for the full 380ms animation window — this is intentional to prevent duplicate submissions, not a bug.

## Red-Team Gates (STOP AND ASK before touching these)
Do not proceed without explicit human confirmation:
- Any schema migration that adds or removes columns from shared tables (courses, exams, assignments, topic_bundles, quick_recall_cards)
- Any change to auth middleware (middleware.ts) or RLS policies
- Any change to SRS algorithm constants or logic (lib/spaced-repetition.ts)
- Any modification of clinical card content (front_text, back_text in seed files or DB)
- Any new exam or topic bundle insertion outside the approved sprint seed

## Hallucination Prevention
- NEVER generate React Native code in this repo
- NEVER create NGN tables or NGN components until Phase 4 is explicitly approved
- NEVER import or suggest installing react-native-reanimated, react-native-gesture-handler, react-native-drax, or any gesture library
- NEVER write to quick_recall_cards SRS columns (ease_factor, srs_interval, repetitions, next_review_at, archived) — use user_card_srs instead
- NEVER combine Promise.all for dependent DB operations — sequence writes explicitly
