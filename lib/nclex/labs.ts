// Adult reference ranges for study. Each row links to the page it came from.
// Clinical reference content: a production build hides it until both sign-offs below are recorded.
export const labReview = { checkedAt:'2026-12-22', clinicalReviewer:null as string|null, editorialReviewer:null as string|null, reviewedAt:null as string|null }
export function labsApproved(r: typeof labReview) {
  const names = [r.clinicalReviewer,r.editorialReviewer].map(x => x?.trim().toLowerCase())
  return names.every(x => !!x && !/^(ai|none|pending|tbd|unknown|n\/a)$/.test(x)) && names[0]!==names[1] && !!r.reviewedAt && r.reviewedAt>=r.checkedAt
}
const page = (id: string) => id.startsWith('https') ? id : 'https://medlineplus.gov/ency/article/'+id+'.htm'
type Row = [name: string, range: string, source: string, note?: string]
const table: Record<string,Row[]> = {
  'Electrolytes': [
    ['Sodium', '135–145 mEq/L', '003481'],
    ['Potassium', '3.7–5.2 mEq/L', '003484'],
    ['Chloride', '98–107 mEq/L', '003485'],
    ['Calcium, total', '8.8–10.3 mg/dL', '003477'],
    ['Magnesium', '1.7–2.2 mg/dL', '003487'],
    ['Phosphorus', '2.8–4.5 mg/dL', '003478', 'Children 4.0–7.0 mg/dL.'],
    ['Carbon dioxide (CO2), total', '23–29 mEq/L', '003469'],
    ['Osmolality', '275–295 mOsm/kg', '003463'],
  ],
  'Kidney and urine': [
    ['BUN', '6–20 mg/dL', '003474'],
    ['Creatinine', 'Men 0.7–1.3, women 0.5–0.95 mg/dL', '003475'],
    ['GFR', '90–120 mL/min/1.73 m²', '007305', 'Falls with age.'],
    ['Uric acid', 'Men 4.0–8.6, women 3.0–7.1 mg/dL', '003476'],
    ['Urine specific gravity', '1.005–1.030', '003587'],
    ['Urine pH', '4.6–8.0', '003583'],
  ],
  'Blood count': [
    ['White blood cells (WBC)', '4,500–11,000 per mcL', '003643'],
    ['Red blood cells (RBC)', 'Men 4.2–5.7, women 3.8–5.1 million per mcL', '003644'],
    ['Hemoglobin', 'Men 13.8–17.2, women 12.1–15.1 g/dL', '003645', 'Newborn 14–24 g/dL.'],
    ['Hematocrit', 'Men 37–48%, women 34–43%', '003646', 'Newborn 45–61%.'],
    ['Platelets', '150,000–400,000 per mcL', '003647'],
    ['Neutrophils', '40–60% of WBC', '003657'],
    ['Bands (young neutrophils)', '0–3% of WBC', '003657'],
    ['Lymphocytes', '20–40% of WBC', '003657'],
    ['Eosinophils', '1–4% of WBC', '003657'],
    ['Ferritin', 'Men 30–400, women 13–150 ng/mL', '003490'],
  ],
  'Clotting': [
    ['PT', '11–13.5 seconds', '003652'],
    ['INR', '0.8–1.1', '003652', 'Often kept at 2.0–3.0 with warfarin.'],
    ['PTT', '25–35 seconds', '003653', 'Longer with heparin.'],
    ['Fibrinogen', '200–400 mg/dL', '003650'],
  ],
  'Glucose and hormones': [
    ['Glucose, fasting', '70–99 mg/dL', '003482'],
    ['Hemoglobin A1C', 'Below 5.7%', '003640', 'Prediabetes 5.7–6.4%. Diabetes 6.5% or higher.'],
    ['TSH', '0.4–4.8 µU/mL', '003684'],
    ['Free T4', '0.8–1.9 ng/dL', '003517'],
  ],
  'Liver, pancreas and protein': [
    ['Albumin', '3.4–5.4 g/dL', '003480'],
    ['Total protein', '6.5–8.1 g/dL', '003483'],
    ['Bilirubin, total', '0.1–1.2 mg/dL', '003479'],
    ['Bilirubin, direct', 'Below 0.3 mg/dL', '003479'],
    ['ALT', '4–36 U/L', '003473'],
    ['AST', '8–33 U/L', '003472'],
    ['ALP', '40–129 IU/L', '003470'],
    ['Ammonia', '15–45 mcg/dL', '003506'],
    ['Amylase', '40–140 U/L', '003464'],
    ['Lipase', '0–160 U/L', '003465'],
  ],
  'Arterial blood gases': [
    ['pH', '7.35–7.45', 'https://www.ncbi.nlm.nih.gov/books/n/openrnnf2e/ptxv/#ptxv.s5', 'MedlinePlus lists a narrower 7.38–7.42.'],
    ['PaCO2', '35–45 mm Hg', 'https://www.ncbi.nlm.nih.gov/books/n/openrnnf2e/ptxv/#ptxv.s5', 'MedlinePlus lists a narrower 38–42 mm Hg.'],
    ['HCO3', '22–26 mEq/L', 'https://www.ncbi.nlm.nih.gov/books/n/openrnnf2e/ptxv/#ptxv.s5'],
    ['PaO2', '75–100 mm Hg', '003855', 'Lower at high altitude.'],
    ['SaO2', '94–100%', '003855'],
    ['Lactic acid', '0.5–2.2 mmol/L', '003507'],
  ],
  'Heart, lipids and inflammation': [
    ['BNP', 'Below 100 pg/mL', '007509', 'Heart failure is unlikely below this level.'],
    ['Total cholesterol', 'Below 200 mg/dL', 'https://medlineplus.gov/cholesterollevelswhatyouneedtoknow.html', 'Adults 20 or older.'],
    ['LDL cholesterol', 'Below 100 mg/dL', 'https://medlineplus.gov/cholesterollevelswhatyouneedtoknow.html'],
    ['HDL cholesterol', '60 mg/dL or higher is best', 'https://medlineplus.gov/cholesterollevelswhatyouneedtoknow.html'],
    ['Triglycerides', 'Below 150 mg/dL', '003493'],
    ['CRP', 'Below 0.3 mg/dL', '003356'],
    ['ESR', 'Men under 50 below 15, women under 50 below 20 mm/hr', '003638', 'Over 50: men below 20, women below 30.'],
  ],
  'Drug levels': [
    ['Digoxin', '0.8–2.0 ng/mL', '003430'],
    ['Lithium', '0.5–1.2 mEq/L', '003430', 'Drawn 12 hours after a dose.'],
    ['Phenytoin, total', '10–20 mcg/mL', '003430'],
    ['Valproic acid', '50–100 mcg/mL', '003430'],
    ['Carbamazepine', '4–12 mcg/mL', '003430'],
    ['Phenobarbital', '15–40 mcg/mL', '003430'],
    ['Theophylline', '8–20 mcg/mL', '003430'],
    ['Gentamicin', 'Peak 5–10, trough 0.5–2 mcg/mL', '003430'],
    ['Tobramycin', 'Peak 5–10, trough 0–2 mcg/mL', '003430'],
  ],
}
export interface Lab { name: string, range: string, url: string, note: string|null, group: string }
export const labGroups = Object.keys(table)
export const labs: Lab[] = labGroups.flatMap(group => table[group].map(([name,range,source,note]) => ({ name, range, url:page(source), note:note ?? null, group })))
export function findLabs(query: string, group: string) {
  const words = query.trim().toLowerCase()
  return labs.filter(x => (!group || x.group===group) && (!words || x.name.toLowerCase().includes(words)))
}
