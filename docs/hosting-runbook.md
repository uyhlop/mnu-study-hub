# Live hosting: Vercel Hobby (current, 2026-11-25)

The hub went live on 2026-11-25 with Ray's approval. This section supersedes the Cloudflare plan below,
which is kept for reference only.

- Project: mnu-study-hub on the uyhlops-projects team (Vercel Hobby, free). Repo uyhlop/thinkrn.
- Production URL: https://mnu-study-hub.vercel.app (public, real course content).
- Previews: protected by Vercel Authentication (ssoProtection deploymentType "preview"), demo data only.
- One codebase, one commit: the project build command is `npm run build:vercel`
  (scripts/vercel-build.mjs). VERCEL_ENV=production runs `npm run build`; anything else runs
  `npm run build:test` (demo dataset, robots disallow-all).
- Git pushes do not auto-deploy (gitProviderOptions.createDeployments "disabled"). Deploy by calling
  POST /v13/deployments with gitSource {type github, repoId 1211794465, ref, sha}; add
  target "production" only for main, and only after Ray approves the change.
- Security headers (CSP, frame-ancestors none, nosniff, HSTS and more) come from vercel.json; the
  build also writes a per-page CSP meta tag.
- Before any production deploy: `npm run content:validate`, `npm test`, `npm audit`, both builds, and a
  secret scan of out/ must pass.

## Exam dates and the month queue

Exam dates live in content/hub/catalog.json (examDate, examDateSource) and come from each course's
01 Exam schedule or syllabus. The home page asks the student which month they are in (saved in
localStorage key mnu-hub-month) and queues exams by syllabus month: this month, next month, later this
term, then folded lists for earlier this term, other terms and undated (review anytime). Terms are
Spring Jan to May, Summer Jun to Jul, Fall Aug to Dec. Logic: monthQueue in lib/hub/tracker.ts.

# Hosting runbook: private preview and production (Cloudflare Pages + Access)

Status: prepared, nothing deployed. The private deploy waits until the redesign is merged into the release
candidate and Ray approves. Production waits for Ray's launch approval. Never deploy from main's old
thinkrn Vercel project, and never touch the live Netlify sites.

## What is the same and what differs

One repo, one release commit, the same components and the same `next build` + `scripts/postbuild.mjs`.
Only environment variables differ:

| | Private preview | Production |
|---|---|---|
| Command | `npm run build:test` | `npm run build` |
| Env | `NEXT_PUBLIC_TEST_BUILD=1 TEST_GATE=off TEST_DATASET=demo` | none |
| Data | Demo Course > Demo Exam (25 questions) and 25 Demo Terms only | real content/hub only |
| Access | Cloudflare Access, email one-time PIN, Ray's email only | Access too until launch, then public |
| Indexing | `X-Robots-Tag: noindex`, robots meta, disallow-all robots.txt | indexable after launch |
| Build checks | fails if any real course page is in out/ | fails if any demo or test-gate text is in out/ |
| Cloudflare branch | `preview` -> https://preview.mnu-study-hub.pages.dev | `main` -> https://mnu-study-hub.pages.dev |

Both builds write out/build-info.json with mode, dataset, gate and commit. The deploy script refuses to
upload if the commit is not pushed, the tree is dirty, or build-info does not match the target.

Other test build options:
- `TEST_DATASET=full` adds all real hub content next to the demo, for a full-content check.
- `npm run build:test:passcode` keeps the old browser-side passcode screen (needs `TEST_PASSCODE`). It is
  only a fallback for hosts with no real login, and it is not access control.

The project name `mnu-study-hub` is the default. If Cloudflare says it is taken, set
`CF_PAGES_PROJECT=<name>` and the URLs change to match.

## Steps that need Ray (one time)

1. Create a free Cloudflare account at https://dash.cloudflare.com/sign-up with his own email, and verify
   the email.
2. In the dashboard open Zero Trust, pick a team name, choose the **Free** plan. Cloudflare asks for payment
   details even on Free and says he will not be charged. If he does not want to add a card, stop here and
   use the Vercel Hobby fallback in docs/hosting-comparison.md.
3. On his Windows PC, in a clean checkout of the release commit, run `npx --yes wrangler@4 login` and approve
   the browser consent page. A bot can run everything after this.
4. Approve the preview upload once the redesign is merged into the release candidate.
5. Later, approve production launch, which removes the production Access app.

## Steps a bot can do after step 3

1. Create the project:
   `npx --yes wrangler@4 pages project create mnu-study-hub --production-branch=main`
2. Dry run both targets from the same commit and keep the logs:
   `npm run deploy:preview` and `npm run deploy:production` (both build and check, upload nothing).
3. After Ray's approval, upload the preview: `node scripts/deploy-cloudflare.mjs preview --confirm`
4. In the dashboard, Workers & Pages > mnu-study-hub > Settings > General > Enable access policy. Then in
   Zero Trust > Access > Applications, edit that policy: Action Allow, Include > Emails > Ray's email. Keep
   One-time PIN as the login method. (A bot can click through this only if Ray signs in to the dashboard for it.)
5. Lock the production URL before anything is uploaded to it: follow the Cloudflare Pages Known issues steps
   for protecting the `*.pages.dev` production domain with Access, with the same email-only policy.
6. Verify, signed out, in a private window: https://preview.mnu-study-hub.pages.dev and
   https://mnu-study-hub.pages.dev both redirect to the Cloudflare Access login. Then sign in with the
   one-time PIN on the laptop and on the phone and check the demo exam, terms and theme.
7. Check headers on the preview: `curl -sI https://preview.mnu-study-hub.pages.dev` returns the Access
   redirect without a cookie. After sign-in, the page carries the CSP, X-Frame-Options and noindex headers.

## Production plan

1. After the redesign merges, cut one release commit on the release branch and push it.
2. Preview from that commit (above). Ray tests and logs bugs. Fixes land as new commits, and both targets
   are rebuilt from the new commit.
3. Upload production from the same commit with `node scripts/deploy-cloudflare.mjs production --confirm`,
   while the production URL is still behind Access. Compare build-info.json on both URLs: same commit,
   different mode and dataset.
4. Launch only on Ray's explicit approval: delete the production Access app, check the site loads signed
   out, check the headers, and keep the preview locked.
5. Rollback: Cloudflare keeps earlier deployments. Roll back from the project's Deployments list, or
   redeploy an earlier commit with the same script.
