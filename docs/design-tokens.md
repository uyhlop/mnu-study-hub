# Bone & Onyx design tokens

The shared stylesheet is `public/theme/tokens.css`. All three layouts load it before their app-specific overrides. Geist and Geist Mono are self-hosted under the SIL Open Font License.

Use strong borders for control boundaries and subtle borders for decoration. Use the secondary accent UI variant for progress and icons. Focus uses a visible outline. Correct and incorrect states pair a label or icon with color. Disabled controls use muted text on a dedicated background.

The table covers the specified text and control pairs. Run `node scripts/check-contrast.mjs` to verify these ratios. Text uses a 4.5:1 minimum and meaningful UI boundaries use 3:1.

| Use | Light pair | Light ratio | Dark pair | Dark ratio | Min | Pass |
|---|---|---|---|---|---|---|
| Body text on page | #272521 on #F5F2EB | 13.68:1 | #F2EEE7 on #111110 | 16.34:1 | 4.5:1 | Yes |
| Body text on cards | #272521 on #FFFEFA | 15.16:1 | #F2EEE7 on #232220 | 13.75:1 | 4.5:1 | Yes |
| Text on sunken panels | #272521 on #EFEBE3 | 12.87:1 | #F2EEE7 on #1A1A18 | 15.07:1 | 4.5:1 | Yes |
| Text on hovered row or option | #272521 on #EDE9E0 | 12.63:1 | #F2EEE7 on #2C2B28 | 12.24:1 | 4.5:1 | Yes |
| Text on selected option | #272521 on #E8E3D9 | 11.96:1 | #F2EEE7 on #33312D | 11.22:1 | 4.5:1 | Yes |
| Secondary text on page | #5F5A52 on #F5F2EB | 6.12:1 | #B3ACA1 on #111110 | 8.40:1 | 4.5:1 | Yes |
| Secondary text on cards | #5F5A52 on #FFFEFA | 6.78:1 | #B3ACA1 on #232220 | 7.06:1 | 4.5:1 | Yes |
| Secondary text on sunken panels | #5F5A52 on #EFEBE3 | 5.75:1 | #B3ACA1 on #1A1A18 | 7.75:1 | 4.5:1 | Yes |
| Primary accent text and links on page | #716B62 on #F5F2EB | 4.72:1 | #C7BEB0 on #111110 | 10.28:1 | 4.5:1 | Yes |
| Primary accent text on cards | #716B62 on #FFFEFA | 5.23:1 | #C7BEB0 on #232220 | 8.64:1 | 4.5:1 | Yes |
| Label on primary action button | #FFFEFA on #716B62 | 5.23:1 | #111110 on #C7BEB0 | 10.28:1 | 4.5:1 | Yes |
| Secondary accent as UI (progress, icons) | #857E73 on #FFFEFA | 3.98:1 | #8F887E on #232220 | 4.53:1 | 3:1 | Yes |
| Secondary accent as UI on page | #857E73 on #F5F2EB | 3.59:1 | #8F887E on #111110 | 5.39:1 | 3:1 | Yes |
| Control boundary (inputs, secondary buttons) | #8F887E on #FFFEFA | 3.47:1 | #7A746B on #232220 | 3.43:1 | 3:1 | Yes |
| Control boundary on page | #8F887E on #F5F2EB | 3.14:1 | #7A746B on #111110 | 4.08:1 | 3:1 | Yes |
| Focus ring on page | #716B62 on #F5F2EB | 4.72:1 | #C7BEB0 on #111110 | 10.28:1 | 3:1 | Yes |
| Focus ring on cards | #716B62 on #FFFEFA | 5.23:1 | #C7BEB0 on #232220 | 8.64:1 | 3:1 | Yes |
| Correct text on correct fill | #35603F on #E7EEE5 | 6.13:1 | #9DC6A5 on #1B2A1F | 7.91:1 | 4.5:1 | Yes |
| Correct text on card | #35603F on #FFFEFA | 7.18:1 | #9DC6A5 on #232220 | 8.37:1 | 4.5:1 | Yes |
| Incorrect text on incorrect fill | #93372E on #F5E5E1 | 6.08:1 | #E7A398 on #33201C | 7.40:1 | 4.5:1 | Yes |
| Incorrect text on card | #93372E on #FFFEFA | 7.36:1 | #E7A398 on #232220 | 7.64:1 | 4.5:1 | Yes |
| Warning text on warning fill | #7A4F10 on #F5ECD9 | 6.05:1 | #E2C084 on #30281A | 8.38:1 | 4.5:1 | Yes |
| Warning text on card | #7A4F10 on #FFFEFA | 7.05:1 | #E2C084 on #232220 | 9.16:1 | 4.5:1 | Yes |
| Info text on info fill | #36566F on #E5EBEF | 6.43:1 | #9FBAD0 on #1B2530 | 7.69:1 | 4.5:1 | Yes |
| Info text on card | #36566F on #FFFEFA | 7.66:1 | #9FBAD0 on #232220 | 7.88:1 | 4.5:1 | Yes |
| High yield highlighted phrase | #272521 on #ECE1C6 | 11.77:1 | #F2EEE7 on #4A3E24 | 9.05:1 | 4.5:1 | Yes |
| Label on hovered primary button | #FFFEFA on #5F5A52 | 6.78:1 | #111110 on #DDD5C8 | 12.98:1 | 4.5:1 | Yes |
| Correct border on card (UI) | #35603F on #FFFEFA | 7.18:1 | #9DC6A5 on #232220 | 8.37:1 | 3:1 | Yes |
| Incorrect border on card (UI) | #93372E on #FFFEFA | 7.36:1 | #E7A398 on #232220 | 7.64:1 | 3:1 | Yes |
