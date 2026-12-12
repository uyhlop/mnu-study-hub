# Hosting comparison for the MNU Study Hub (free tiers)

> Update 2026-11-25: the hub is live on Vercel Hobby. See the Live hosting section of docs/hosting-runbook.md.

Checked 2026-11-23 against each provider's own docs (links below). "Not stated" means the docs page did not
say, so treat it as unverified. Requirement: a static Next.js export (out/), HTTPS on a free subdomain, a
private preview with real login (not a browser-side passcode), and a production site from the same commit,
with no paid features and nothing billable.

## Summary

| Provider | Real private access on free | Free limits that matter | Card needed | Verdict |
|---|---|---|---|---|
| Cloudflare Pages + Cloudflare Access | Yes. Access login (email one-time PIN) in front of preview URLs, and of the production pages.dev URL by a documented extra step | 500 builds/month, 1 build at a time, 20,000 files, 25 MiB per file. No bandwidth cap listed. Preview deploys get `X-Robots-Tag: noindex` automatically | Pages: no. Zero Trust signup: payment details required even on the Free plan, "you will not be charged" | **Recommended** |
| Vercel Hobby | Yes. Vercel Authentication (viewer must be signed in to Vercel). "All Deployments" scope is on all plans, so production can be locked too | 100 GB fast data transfer, 10 GB origin transfer, 45 min per build, 100 deploys/day | Not stated (believed no) | Good fallback if no card is wanted. Login needs a Vercel account, not just an email |
| Netlify Free (credit-based) | Yes, a "private project" seen only by the Team Owner signed in to Netlify. Password and basic auth are paid | 300 credits/month: production deploy 15 credits, bandwidth 20 credits/GB | No | Works for the preview, but credits are too tight for a public production site |
| GitHub Pages | No. Private Pages needs GitHub Enterprise Cloud | 1 GB site, 100 GB/month soft bandwidth, 10 builds/hour soft. Custom headers not documented | No | Not suitable |
| Firebase Hosting (Spark) | No. Preview channels are "difficult to guess" but "public" | 10 GB storage, transfer 360 MB/day (pricing page) or 10 GB/month (quota page). Custom headers supported | No | Not suitable for the private preview |
| Render static sites | No access protection found | Free static sites, custom headers supported, bandwidth shared with the workspace | Not checked | Not suitable for the private preview |

## Details and caveats

### Cloudflare Pages + Access (recommended)
- Static export works as is: upload out/ by Direct Upload (`wrangler pages deploy`), no Git link needed.
  Once a project uses the Git integration it cannot switch to Direct Upload, so start with Direct Upload.
- out/_headers (written by scripts/postbuild.mjs) uses the format Cloudflare Pages reads, so the CSP,
  X-Frame-Options, Referrer-Policy and other headers carry over unchanged. The per-page CSP meta tags are in
  the HTML itself.
- Preview protection: Workers & Pages > project > Settings > General > "Enable access policy". Cloudflare
  says this protects preview deployments only, "not your `*.pages.dev` domain".
- Production protection (to keep production unlaunched): the Pages Known issues page gives the steps to
  extend Access to the production pages.dev domain. Remove it at launch.
- Login: Access policy with Include > Emails > Ray's address. Login method: One-time PIN to that email. Works in
  any browser on Windows or phone. Do not use an Include rule of "Login Methods: One-time PIN", which lets any
  email in.
- Not found in the docs: the Zero Trust Free seat count, and an explicit plan note for One-time PIN. One
  user (Ray) is all this needs.
- Sources: developers.cloudflare.com/pages/platform/limits, /pages/configuration/preview-deployments,
  /pages/platform/known-issues, /pages/configuration/headers, /cloudflare-one/setup,
  /cloudflare-one/policies/access, /cloudflare-one/identity/one-time-pin,
  /workers/static-assets/billing-and-limitations

### Vercel Hobby
- Hobby includes Vercel Authentication "for preview and production deployments". Standard Protection
  covers everything except production domains. All Deployments covers production too and is "available on
  all plans". Password Protection is Pro only ($20 per month per protected project).
- Vercel does not read out/_headers. Headers would need a vercel.json, which this branch does not add,
  because the old thinkrn Vercel project builds main and a vercel.json could change it once merged.
- Commercial-use terms were not checked (they live in Vercel's Terms of Service).
- Sources: vercel.com/docs/deployment-protection, /docs/plans/hobby, /docs/limits,
  /docs/deployment-protection/methods-to-protect-deployments/password-protection

### Netlify Free
- "Private projects are enforced with Netlify login". On Free, "private projects can only be seen by the
  Team Owner". It covers production and previews. Teams created before July 28, 2026 default to Public for
  new projects, so set it per project.
- Password protection "isn't available on Credit-based Free and Personal plans". Basic auth is Pro and
  Enterprise only.
- Whether Ray's existing team is on the credit-based Free plan or an older free plan is not verified.
- Sources: netlify.com/pricing, docs.netlify.com/manage/security/secure-access-to-sites/project-visibility,
  /password-protection, /basic-authentication-with-custom-http-headers

### GitHub Pages, Firebase, Render
- GitHub: "To publish a GitHub Pages site privately, your organization must use GitHub Enterprise Cloud."
- Firebase: "although preview URLs are difficult to guess ... they are public." Spark needs no payment method.
  Firebase overwrites Strict-Transport-Security on *.web.app.
- Render: free static sites with custom headers. No access control found in the docs read.
