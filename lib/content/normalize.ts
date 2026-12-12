/**
 * Deterministic category-label normalization.
 *
 * The `category` field on exam questions and deck cards is rendered verbatim as
 * a topic pill AND used as the `?category=` filter key (see app/exam/page.tsx and
 * app/exam/[exam]/page.tsx). Historically it was authored inconsistently: lowercase
 * slugs (`fundamentals`), snake_case (`gi_renal`), kebab-case (`nursing-process`),
 * and free text (`Vital Signs`) all coexisted, sometimes within a single file, so
 * the same topic could surface as two separate pills.
 *
 * This module converts any of those forms to a single human-readable Title Case
 * label. It is intentionally MECHANICAL: it fixes casing and separators only. It
 * never merges semantically-related-but-differently-worded labels (e.g. `Cardiac`
 * vs `Cardiology`), because that is an editorial judgement, not a formatting one.
 */

// Domain acronyms that must stay fully uppercase after title-casing.
const ACRONYMS = new Set([
  'GI', 'GU', 'IV', 'IM', 'ID', 'CNS', 'ANS', 'PNS', 'ABG', 'ABGS',
  'TB', 'COPD', 'ARDS', 'OCD', 'PE', 'ICU', 'NG', 'OSA', 'HIPAA', 'HR',
  'MI', 'CHF', 'BP', 'CBC', 'IVF', 'PPE', 'ADHD', 'PTSD', 'ENT', 'UTI',
  'CAD', 'NGN', 'SATA', 'DKA', 'HHS', 'SLE', 'RA', 'MS', 'ALS', 'CP',
  'SCI', 'DVT', 'MRI', 'CT', 'EKG', 'ECG', 'IUD', 'STI', 'STD', 'HIV',
  'AIDS', 'TPN', 'NPO', 'RBC', 'WBC', 'EOL', 'CF', 'GERD', 'IBS', 'BPH',
  'ADH', 'SIADH', 'ACE', 'NSAID', 'NSAIDS', 'PRN', 'IO',
])

// Lowercased when interior (never the first token).
const SMALL_WORDS = new Set([
  'of', 'and', 'the', 'in', 'for', 'to', 'with', 'a', 'an', 'or', 'on',
  'at', 'by', 'vs', 'per', 'de',
])

const SLASH = '/'

// A pure slug is all-lowercase alphanumerics joined by _ or - (e.g. "gi_renal",
// "mental-health"). For these, hyphens are separators. For anything containing an
// uppercase letter or a space (e.g. "Anti-Infective", "Trauma-Informed Care") the
// hyphen is an intentional part of the phrase and is preserved.
function isPureSlug(raw: string): boolean {
  return /^[a-z0-9]+([_-][a-z0-9]+)*$/.test(raw)
}

function titleCaseWord(word: string, isFirst: boolean): string {
  if (word.length === 0) return word

  const upper = word.toUpperCase()
  if (ACRONYMS.has(upper)) return upper

  // Bare chapter/number tokens ("16", "10") pass through untouched.
  if (/^[0-9]+$/.test(word)) return word

  // Course codes like "hr1" -> "HR1".
  if (/^[a-z][a-z]?[a-z]?[0-9]+$/i.test(word)) return upper

  const lower = word.toLowerCase()
  if (!isFirst && SMALL_WORDS.has(lower)) return lower

  return lower.charAt(0).toUpperCase() + lower.slice(1)
}

function normalizeToken(token: string, isFirst: boolean): string {
  // Preserve intra-token separators (slash, hyphen) by recursing on the parts.
  for (const sep of [SLASH, '-']) {
    if (token.length > 1 && token.indexOf(sep) !== -1) {
      return token
        .split(sep)
        .map((part, i) => normalizeToken(part, isFirst && i === 0))
        .join(sep)
    }
  }
  if (token === '&') return token
  return titleCaseWord(token, isFirst)
}

/**
 * Normalize a raw category string to its canonical display label.
 * Idempotent: normalizeCategory(normalizeCategory(x)) === normalizeCategory(x).
 */
export function normalizeCategory(raw: string): string {
  if (raw == null) return ''
  const trimmed = raw.trim()
  if (trimmed.length === 0) return ''

  // Underscores are always separators. Hyphens are separators only in pure slugs.
  const separated = isPureSlug(trimmed)
    ? trimmed.replace(/[_-]+/g, ' ')
    : trimmed.replace(/_+/g, ' ')

  const collapsed = separated.replace(/\s+/g, ' ').trim()
  if (collapsed.length === 0) return ''

  const tokens = collapsed.split(' ')
  const out: string[] = []
  let wordIndex = 0
  for (const tok of tokens) {
    if (tok === '&') {
      out.push('&')
      continue
    }
    out.push(normalizeToken(tok, wordIndex === 0))
    wordIndex += 1
  }
  return out.join(' ')
}

/**
 * A stable key for detecting when two raw categories are the "same" topic modulo
 * casing/format. Used to surface within-file collisions.
 */
export function categoryKey(raw: string): string {
  return normalizeCategory(raw).toLowerCase()
}
