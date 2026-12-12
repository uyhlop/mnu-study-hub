// Bone & Onyx token contrast check (WCAG 2.2). Run: node scripts/check-contrast.mjs [--md]
// Exits 1 if any required pair falls below its threshold.
export const tokens = {
  light: {
    bg: '#F5F2EB', surface: '#FFFEFA', surface2: '#EFEBE3', text: '#272521', text2: '#5F5A52',
    border: '#E6E1D8', borderStrong: '#8F887E', accent: '#716B62', accent2: '#A9A297', accent2Ui: '#857E73',
    onAccent: '#FFFEFA', hover: '#EDE9E0', selected: '#E8E3D9', focus: '#716B62', disabled: '#9C968C', disabledBg: '#EDE9E1',
    okBg: '#E7EEE5', ok: '#35603F', badBg: '#F5E5E1', bad: '#93372E', warnBg: '#F5ECD9', warn: '#7A4F10', infoBg: '#E5EBEF', info: '#36566F', markBg: '#ECE1C6', accentHover: '#5F5A52',
  },
  dark: {
    bg: '#111110', surface: '#232220', surface2: '#1A1A18', text: '#F2EEE7', text2: '#B3ACA1',
    border: '#403D38', borderStrong: '#7A746B', accent: '#C7BEB0', accent2: '#8F887E', accent2Ui: '#8F887E',
    onAccent: '#111110', hover: '#2C2B28', selected: '#33312D', focus: '#C7BEB0', disabled: '#77726A', disabledBg: '#1E1D1B',
    okBg: '#1B2A1F', ok: '#9DC6A5', badBg: '#33201C', bad: '#E7A398', warnBg: '#30281A', warn: '#E2C084', infoBg: '#1B2530', info: '#9FBAD0', markBg: '#4A3E24', accentHover: '#DDD5C8',
  },
}
const lum = (hex) => {
  const c = hex.replace('#', '').match(/../g).map((h) => parseInt(h, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}
export const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05) }
// [foreground, background, minimum, use]
const pairs = [
  ['text', 'bg', 4.5, 'Body text on page'], ['text', 'surface', 4.5, 'Body text on cards'], ['text', 'surface2', 4.5, 'Text on sunken panels'],
  ['text', 'hover', 4.5, 'Text on hovered row or option'], ['text', 'selected', 4.5, 'Text on selected option'],
  ['text2', 'bg', 4.5, 'Secondary text on page'], ['text2', 'surface', 4.5, 'Secondary text on cards'], ['text2', 'surface2', 4.5, 'Secondary text on sunken panels'],
  ['accent', 'bg', 4.5, 'Primary accent text and links on page'], ['accent', 'surface', 4.5, 'Primary accent text on cards'],
  ['onAccent', 'accent', 4.5, 'Label on primary action button'],
  ['accent2Ui', 'surface', 3, 'Secondary accent as UI (progress, icons)'], ['accent2Ui', 'bg', 3, 'Secondary accent as UI on page'],
  ['borderStrong', 'surface', 3, 'Control boundary (inputs, secondary buttons)'], ['borderStrong', 'bg', 3, 'Control boundary on page'],
  ['focus', 'bg', 3, 'Focus ring on page'], ['focus', 'surface', 3, 'Focus ring on cards'],
  ['ok', 'okBg', 4.5, 'Correct text on correct fill'], ['ok', 'surface', 4.5, 'Correct text on card'],
  ['bad', 'badBg', 4.5, 'Incorrect text on incorrect fill'], ['bad', 'surface', 4.5, 'Incorrect text on card'],
  ['warn', 'warnBg', 4.5, 'Warning text on warning fill'], ['warn', 'surface', 4.5, 'Warning text on card'],
  ['info', 'infoBg', 4.5, 'Info text on info fill'], ['info', 'surface', 4.5, 'Info text on card'],
  ['text', 'markBg', 4.5, 'High yield highlighted phrase'], ['onAccent', 'accentHover', 4.5, 'Label on hovered primary button'],
  ['ok', 'surface', 3, 'Correct border on card (UI)'], ['bad', 'surface', 3, 'Incorrect border on card (UI)'],
]
let fail = 0
const md = process.argv.includes('--md')
if (md) console.log('| Use | Light pair | Light ratio | Dark pair | Dark ratio | Min | Pass |\n|---|---|---|---|---|---|---|')
for (const [fg, bg, min, use] of pairs) {
  const l = ratio(tokens.light[fg], tokens.light[bg]); const d = ratio(tokens.dark[fg], tokens.dark[bg])
  const ok = l >= min && d >= min; if (!ok) fail++
  if (md) console.log(`| ${use} | ${tokens.light[fg]} on ${tokens.light[bg]} | ${l.toFixed(2)}:1 | ${tokens.dark[fg]} on ${tokens.dark[bg]} | ${d.toFixed(2)}:1 | ${min}:1 | ${ok ? 'Yes' : 'NO'} |`)
  else console.log(`${ok ? 'ok  ' : 'FAIL'} ${use.padEnd(44)} L ${l.toFixed(2)}  D ${d.toFixed(2)}  (min ${min})`)
}
if (!md) {
  console.log('\nBrief originals for reference:')
  for (const [n, a, b] of [['light accent2 #A9A297 on bg', '#A9A297', '#F5F2EB'], ['light border #E6E1D8 on surface', '#E6E1D8', '#FFFEFA'], ['light accent #716B62 on bg', '#716B62', '#F5F2EB'], ['dark accent2 #8F887E on bg', '#8F887E', '#111110'], ['dark border #403D38 on surface', '#403D38', '#232220']]) console.log(`  ${n}: ${ratio(a, b).toFixed(2)}`)
}
process.exitCode = fail ? 1 : 0
