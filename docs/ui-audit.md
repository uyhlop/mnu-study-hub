# MNU Study Hub UI audit (before Bone & Onyx)

Audited on branch `ui-bone-onyx`, cut from `mnu-study-hub` at 8942abc. This is a short audit, written before any visual change.

## Dependencies

- Runtime: next 15.5.29, react and react-dom 19.3, zod 4. Dev: TypeScript, ESLint (next config), tsx, cross-env.
- Static export (`output: 'export'`). `scripts/postbuild.mjs` adds a per-page CSP meta tag with sha256 hashes of inline scripts, writes `_headers`, and fails the build if demo strings leak.
- Fonts: Inter from Google Fonts, loaded with three `<link>` tags in every layout. This is an external request on every page and the only reason the CSP allows fonts.googleapis.com and fonts.gstatic.com.
- No UI library, no CSS framework. The redesign adds no npm dependency. The Geist woff2 files are vendored into `public/fonts` under the SIL Open Font License.

## Routes (93 static pages in the last production build)

| Route group | Path | Rendered by |
|---|---|---|
| (hub) | `/`, `/about/`, `/classes/[classSlug]/` | React server components plus the `Tracker` client component |
| (practice) | `/classes/[classSlug]/[examSlug]/practice/` | React ships an empty `#view` and the bank JSON. `public/players/practice.js` renders everything |
| (terms) | `/classes/[classSlug]/[examSlug]/terms/` | Same pattern, with `public/players/terms.js` |

Each group has its own root `<html>` layout. The structure is Course > Exam > {Practice, Terms}.

## Components

- `components/hub`: `ThemeScript` (inline pre-paint), `ThemeToggle`, `Tracker`, `PlayerPage` / `PlayerLayout`, `TestGate`.
- Player engines: `common.js` (569 lines, shared helpers and theme), `practice.js` (490), `terms.js` (594). They build their own header, nav and settings markup as strings.

## Styling inconsistencies

1. There are three separate token systems: `hub.css` (indigo #3447d6), `practice.css` (V3 indigo tokens, overridden by a V7.3 sky blue block), and `terms.css` (sky blue with different variable names: `--accent`, `--ink-2`, `--ok-*` against `--indigo`, `--muted`, `--correct-*`).
2. Hard-coded colors outside the tokens: #075985, #bae6fd, #7dd3fc, #0f172a, #111725, #fff, plus white-alpha flip labels.
3. The visual language goes against the brief: radial and linear gradients on the body, progress bars, flashcard fronts and brand marks; a glass header (`backdrop-filter: blur`); colored drop shadows; hover lift transforms; 24 to 32px radii; pill buttons everywhere.
4. Font sizes and weights are set three different ways (rem in practice, px in terms, mixed in hub). Numbers use the body font. Only the match clock uses tabular figures.
5. The theme toggle only offers light and dark. It ignores the OS setting and does not follow it.
6. Control borders (#e2e8f0 on white, about 1.2:1) fail the 3:1 non-text contrast check for inputs and secondary buttons.
7. The practice settings inputs are 40px tall, under the 44px touch target the rest of the app uses.

## Duplicated components

- Header, brand mark, nav pills and theme button exist three times (hub React, practice.js string, terms.js string).
- Feedback, rationale panel, high yield badge, `mark.hy`, source line and `.hub-notice` are styled twice, once in each player CSS file, with near-identical V7.4 blocks.
- Cards, buttons, progress bars and segmented controls have parallel definitions in each CSS file.

## Performance issues

- The render-blocking Google Fonts stylesheet adds a cross-origin round trip before first text paint on every page.
- `background-attachment: fixed` with a radial gradient causes repaint on scroll in the practice player.
- `backdrop-filter` blur on a sticky header is costly on low-end phones.
- The flashcard flip uses an overshoot cubic-bezier (`.34,1.56,.64,1`) for 600ms. That is distracting during study and not reduced in motion-tolerant mode beyond the global kill switch.
- Strengths to keep: flashcards already use `content-visibility: auto`, the players defer their scripts, and the bank is inlined, so there is no fetch waterfall.

## Behaviors that must keep working

- Question banks load from `#bank-inline`. ATI/NCLEX formatting covers MCQ, SATA exact-match scoring, matching, bowtie and written answer.
- Immediate feedback with rationales, per-option explanations, high yield marks and the source line.
- Space for next, previous and next, and the question navigator map (correct, incorrect, current).
- Missed Questions Review, Unseen Questions, Results, scoring, retakes, saved progress (localStorage per deck), export, import, reset, mastery settings.
- Flashcards: front and back, flip by button, tap and keyboard, focus mode, Term Quiz, Definition Quiz, search and chips, missed tags.
- Hub: exam dates sorted soonest first, Tackle first from real local scores, course organization, the `NOT_UPDATED_NOTICE`, the disclaimer.
- Demo data gated by `NEXT_PUBLIC_TEST_BUILD=1`, the TestGate passcode screen, and the postbuild leak check.
- Strict CSP: every inline script must stay hashable by postbuild, with no runtime `eval`, no inline event handlers and no third-party scripts.

## Plan

1. Use one shared token file (`public/theme/tokens.css`), loaded by all three layouts. It maps the legacy player variable names onto the Bone & Onyx semantic tokens, so the player JS stays untouched apart from the theme button.
2. Add one override layer per player (`public/theme/practice.css`, `public/theme/terms.css`) to remove gradients, blur, lift and hard-coded colors.
3. Rewrite the hub shell as a sidebar layout (concept 1 structure), with home, course and exam views fed by real catalog data and real local progress.
4. Add a Light / Dark / System theme with a pre-paint script (CSP hashed by postbuild), live OS following and cross-tab sync.
