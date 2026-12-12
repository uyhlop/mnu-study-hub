# CodePen migration checklist

## Goal

Move the best public prototype content into the main ThinkRN codebase so it can be deployed, measured, and reused.

## Intake checklist for each CodePen asset

- Public title
- CodePen URL
- What the demo proves
- Who it is for
- Whether it is marketing only or product functionality
- Whether it should become a route, a component, or be archived

## Migration steps

### 1. Snapshot the prototype

Capture:

- HTML
- CSS
- JavaScript
- linked libraries
- embedded assets
- screenshots or recordings if helpful

### 2. Classify the prototype

Choose one:

- Marketing demo
- Landing page section
- Interactive quiz component
- Dashboard widget
- Referral or campaign tool
- Internal admin utility

### 3. Convert into app structure

- Move markup into React components
- Replace direct DOM manipulation with state and props
- Remove fragile CDN dependencies where possible
- Move reusable styles into Tailwind or local component structure
- Type the data shape when the component uses repeated records

### 4. Define deployment target

Each migrated asset must have:

- production route or component path
- owner
- status
- public link target
- analytics event plan

### 5. Add measurement

Track at least one metric per migrated asset:

- page visits
- clicks
- signups
- referral conversions
- time on tool
- funded seat conversions

## Recommended statuses

- idea
- prototype
- internal review
- public proof
- production
- archived

## Suggested first migrations for ThinkRN

- strongest landing page experiments
- interactive quiz or question bank widgets
- referral or ambassador onboarding blocks
- transparency dashboard cards
- creator partnership pages

## Folder discipline

When migrating, note the destination before starting the rewrite.

### Example destination map

- `app/proof/page.tsx` for public proof pages
- `app/initiative/page.tsx` for fundraising and support pages
- `components/` for reusable UI blocks
- `docs/` for process and operating notes

## Rule

Do not leave strong prototypes stranded in CodePen once they clearly support the public story.

Move the best ones into the repo, attach them to a route, and give them a measurable purpose.
