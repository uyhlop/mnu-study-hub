import type { Bank, Chart, Group, Item, Video } from '../../lib/nclex/schema'
import { steps, type Domain, type Format } from '../../lib/nclex/blueprint'

const stamp = '2026-12-11'
const draft = {
  status: 'draft', author: 'AI-assisted educational demo', clinicalReviewer: null, editorialReviewer: null,
  lastClinicalReviewAt: null, reviewDue: '2027-03-01', createdAt: stamp, updatedAt: stamp, retiredAt: null,
} as const
const source = (label: string, url: string, publishedAt: string | null = null) => ({ label, url, publishedAt, checkedAt: stamp })
const low = source('CDC · Low blood sugar','https://www.cdc.gov/diabetes/about/low-blood-sugar-hypoglycemia.html','2024-05-16')
const treat = source('CDC · Treating low blood sugar','https://www.cdc.gov/diabetes/treatment/treatment-low-blood-sugar-hypoglycemia.html','2024-05-14')
const glucagon = source('MedlinePlus · Glucagon injection','https://medlineplus.gov/druginfo/meds/a682480.html')
const stroke = source('CDC · Stroke signs and symptoms','https://www.cdc.gov/stroke/signs-symptoms/','2026-05-19')
const maternal = source('CDC · Urgent maternal warning signs','https://www.cdc.gov/hearher/maternal-warning-signs/index.html','2024-05-15')
const sleep = source('CDC · Safe infant sleep','https://www.cdc.gov/sudden-infant-death/sleep-safely/','2024-09-17')
const falls = source('CDC · Vision and fall prevention','https://www.cdc.gov/vision-health/prevention/older-adult-falls.html','2024-05-15')
const noro = source('CDC · Norovirus prevention','https://www.cdc.gov/norovirus/prevention/index.html','2025-01-13')
const listen = source('NIMH · Supporting someone with suicidal thoughts','https://www.nimh.nih.gov/health/publications/5-action-steps-to-help-someone-having-thoughts-of-suicide')
const teach = source('AHRQ · Teach-back','https://www.ahrq.gov/teamstepps-program/curriculum/communication/tools/teachback.html')
const sbar = source('AHRQ · SBAR','https://www.ahrq.gov/teamstepps-program/curriculum/communication/tools/sbar.html')

type Choice = [string,string]
function g(prompt: string, key: number[], choices: Choice[], count?: number): Group {
  return { prompt, key, options: choices.map(([text,why]) => ({ text,why })), ...(count ? { count } : {}) }
}
const one = (key: number, ...choices: Choice[]) => g('Choose one response',[key],choices)
const row = (prompt: string, yes: boolean, why: string, labels = ['Supports','Does not support']) =>
  g(prompt,[yes ? 0 : 1],labels.map(x => [x,why]))
const items: Item[] = []
function topic(concept: string, system: string, population: string, setting: string, sources: Item['sources'], caseId: string | null = null) {
  return (slug: string, domain: Domain, type: Format, title: string, stem: string, groups: Group[], rationale: string, recall: string, pearl: string,
    step: number | null = null, policy: Item['policy'] = ['multiple','highlight'].includes(type) ? 'plus-minus' :
      type === 'bowtie' ? 'rationale' : ['matrix','match','cloze'].includes(type) ? 'zero-one' : 'exact') => {
    items.push({ ...draft, id: 'sample-'+slug, version: 1, title, domain, subcategory: title,
      step: step === null ? null : steps[step], caseId, system, population, setting,
      cognitiveLevel: step === 5 ? 'Evaluate' : [1,2].includes(step ?? -1) ? 'Analyze' : 'Apply',
      type, stem, groups, policy, rationale, pearl, recall, concept, sources, difficulty: null, tags: [concept,system] })
  }
}
const charts: Chart[] = []
function chart(id: string, title: string, rows: [number,string,Chart['entries'][number]['kind'],string][]) {
  charts.push({ id,title,entries: rows.map(([step,time,kind,text]) => ({ step,time,kind,text })) })
}

chart('morning','Morning clinic visit',[
  [0,'08:35','History','An adult with type 1 diabetes is waiting for a routine visit. Breakfast was delayed.'],
  [0,'08:40','MAR','The client reports taking the usual rapid-acting insulin before leaving home.'],
  [0,'08:50','Assessment','Sudden trembling and sweating. Alert, answering clearly and able to swallow.'],
  [1,'08:51','Labs','Finger-stick glucose 62 mg/dL. Clinic low-glucose threshold 70 mg/dL.'],
  [2,'08:51','Vitals','Pulse 102/min, respirations 16/min. No change in alertness.'],
  [3,'08:52','Orders','Standing protocol for an alert adult who can swallow permits rapid oral carbohydrate and repeat testing.'],
  [4,'08:52','Notes','Juice, diet cola and chocolate are available. The juice label lists 15 g carbohydrate per 4 fl oz.'],
  [5,'09:07','Labs','Fifteen minutes after 15 g of fast carbohydrate, glucose is 66 mg/dL. Tremor has improved. Swallowing remains safe.'],
])
const a = topic('low-glucose','Endocrine','Adult','Clinic',[low,treat],'morning')
a('early-signs','risk','highlight','Early symptoms','Highlight the two new physical findings that most directly suggest falling glucose.',[
  g('Select findings in the note',[0,2],[
    ['Sudden trembling','Shaking is a common warning of low glucose.'],['Answers clearly','Preserved alertness helps choose the route of treatment.'],
    ['Sweating','Sweating can accompany the early stress response.'],['Swallows safely','This helps assess oral safety, not the cause of the episode.']])
],'Shaking and sweating after insulin with a delayed meal warrant an immediate glucose check. Alertness does not exclude a low.','Which two early symptoms can accompany low glucose?','New shaking and sweating can precede confusion.',0)
a('interpret-low','risk','matrix','Interpreting a glucose check','Classify each finding by whether it supports hypoglycemia as the explanation.',[
  row('Glucose 62 mg/dL',true,'The reading is below 70 mg/dL.'),
  row('Insulin taken without the expected meal',true,'Carbohydrate intake did not match insulin exposure.'),
  row('Clear speech in clinic',false,'Clear speech neither establishes nor rules out low glucose.')
],'The meter confirms a low value. Taking insulin without the planned food helps explain why it fell.','Why does delaying food after mealtime insulin matter?','Insulin can lower glucose before meal carbohydrate becomes available.',1)
a('priority-low','adaptation','single','Immediate priority','Which problem should drive the nurse’s immediate response?',[
  one(1,['Anxiety before a visit','Anxiety can cause sweating but cannot explain away the measured low.'],['Symptomatic low blood glucose','The current glucose and symptoms agree and require prompt treatment.'],['Long-term meal planning','Meal timing needs review after the acute low is treated.'],['Possible future hyperglycemia','A possible later high does not take priority over a measured low.'])
],'Address the confirmed symptomatic low before reviewing the longer-term insulin and meal routine.','What comes before education when symptoms and a low reading agree?','Treat a confirmed low promptly and verify recovery.',2)
a('plan-low','management','multiple','Planning reassessment','Which actions belong in the immediate plan for this alert adult? Select all that apply.',[
  g('Select all that apply',[1,2],[
    ['Wait for the usual meal in an hour','An hour leaves the current low untreated.'],['Provide 15 g of fast carbohydrate','The client can safely swallow and the clinic protocol permits oral treatment.'],
    ['Arrange a glucose recheck in 15 minutes','A measured response determines whether to repeat treatment.'],['End monitoring once shaking improves','Symptoms can ease before the glucose reaches the threshold.']])
],'Fast carbohydrate addresses the current low. A scheduled check closes the loop and identifies persistent hypoglycemia.','What two numbers guide initial oral treatment of a low in an alert adult?','Give 15 g of fast carbohydrate and recheck in 15 minutes.',3)
a('juice','comfort','cloze','Carbohydrate selection','Complete the nurse’s plan using the available products and the juice label.',[
  g('Give',[2],[['Diet cola','A sugar-free drink cannot provide the needed rapid carbohydrate.'],['Chocolate','The fat can delay sugar absorption.'],['4 fl oz of juice','This portion supplies the specified 15 g of carbohydrate.']]),
  g('Repeat the glucose check at',[0],[['09:07','This is 15 minutes after treatment at 08:52.'],['09:52','An hour is too long to wait for the first response check.']])
],'The juice delivers the intended carbohydrate without chocolate’s fat-related delay. Check the response 15 minutes later.','Why is juice preferred over chocolate for an acute low?','Fat slows absorption. Choose a measured fast carbohydrate.',4)
a('persistent-low','adaptation','trend','Response to treatment','Compare the two glucose readings. Which response is indicated now?',[
  one(2,['Stop because the tremor improved','Symptoms alone do not confirm correction.'],['Wait until the next routine check','The current value is still below the clinic threshold.'],['Repeat 15 g of fast carbohydrate and recheck in 15 minutes','Glucose remains below 70 mg/dL and oral intake is still safe.'],['Switch to a sugar-free beverage','This would not supply carbohydrate to treat the persistent low.'])
],'A rise from 62 to 66 mg/dL shows improvement without resolution. Continue the protocol while oral intake remains safe.','What if glucose is still below 70 mg/dL after 15 minutes?','Repeat the fast carbohydrate and timed check if the adult can still swallow safely.',5)

chart('workshop','Community workshop',[
  [0,'13:50','History','An older adult is speaking normally with a partner at a community class. Wears glasses and uses a cane for chronic knee pain.'],
  [0,'13:55','Notes','While speaking, the client suddenly develops slurred speech and an uneven smile. The partner calls 911 immediately.'],
  [1,'13:56','Assessment','Left arm drifts down when both arms are raised. The partner confirms that this is new.'],
  [2,'13:56','History','No prior facial asymmetry. The knee pain is unchanged from baseline.'],
  [3,'13:57','Notes','The dispatcher asks the nurse to describe what was witnessed.'],
  [4,'13:59','Assessment','Speech is clearer now. EMS is en route. A friend offers to drive instead.'],
  [5,'14:03','Notes','EMS arrives. Smile is now even, both arms stay up, and speech sounds normal.'],
])
const b = topic('stroke-signs','Neurology','Older adult','Community',[stroke,sbar],'workshop')
b('speech','risk','multiple','New neurologic cues','Which observations prompted the emergency call? Select all that apply.',[
  g('New warning signs',[0,3],[['Abrupt slurring','Sudden speech changes can signal stroke.'],['Longstanding knee pain','This is chronic and unchanged.'],['Usual need for glasses','No new visual change is described.'],['New uneven smile','Sudden facial asymmetry is a warning sign.']])
],'The change from normal conversation to sudden speech and facial changes is time sensitive. Chronic mobility aids do not explain it.','Which changes in face and speech should trigger a stroke response?','Look for sudden facial droop and new slurring or abnormal speech.',0)
b('arm-drift','adaptation','single','Interpreting arm drift','How does the arm finding change the nurse’s interpretation?',[
  one(2,['It supports the usual knee problem','Chronic knee pain does not explain sudden arm drift.'],['It proves the exact stroke subtype','A field screen cannot distinguish bleeding from a blocked vessel.'],['It adds a focal warning sign to the speech and facial changes','New one-sided weakness strengthens concern for a stroke.'])
],'One arm drifting down is an additional stroke warning sign. The screen supports rapid escalation without establishing a subtype.','What does one arm drifting down add to a stroke screen?','It suggests focal weakness and strengthens the need for emergency assessment.',1)
b('brain-priority','adaptation','single','Prioritizing sudden deficits','Which concern best accounts for the new cluster and needs urgent evaluation?',[
  one(0,['An acute stroke or related vascular event','The sudden focal deficits warrant emergency stroke evaluation.'],['Progression of chronic joint disease','This would not account for sudden changes in speech and smile.'],['Gradual age-related vision loss','No gradual visual change would explain the arm drift and slurring.'])
],'An abrupt focal change warrants a stroke response even before the cause is known. Avoid assigning a subtype from bedside signs.','Should emergency evaluation wait for certainty about the stroke subtype?','Activate emergency care for sudden focal deficits without waiting for diagnostic certainty.',2)
b('witness','management','matrix','EMS communication','Which details directly describe the onset or evolution of this neurologic event?',[
  row('Sudden speech change at 13:55',true,'The onset was witnessed and is time sensitive.'),
  row('Usual use of reading glasses',false,'This does not describe a new neurologic sign.'),
  row('Left arm drift first observed at 13:56',true,'This adds a specific finding and its observation time.')
],'Lead with the witnessed onset and evolving deficits. Distinguish chronic baseline information from what changed.','What should a witness record for a suspected stroke?','Record when symptoms began and which functions suddenly changed.',3)
b('transport','management','single','Emergency transport','What should the nurse tell the friend now?',[
  one(1,['Drive if the client can walk','Walking does not rule out a serious neurologic event.'],['Keep EMS coming and report the change in speech','EMS can evaluate and start care during transport.'],['Cancel if the smile improves too','Transient deficits still require urgent assessment.'])
],'The improvement does not cancel the emergency. Keep EMS activated and update them about the evolving findings.','Why keep EMS coming when stroke symptoms improve?','Transient symptoms can still signal an urgent vascular event.',4)
b('handoff','risk','trend','Transient symptoms','Which update most accurately communicates the course of symptoms to EMS?',[
  one(2,['Normal now, with no neurologic event to report','This omits the main emergency and its course.'],['Stroke confirmed at 14:03','The screen cannot confirm a diagnosis and that is the arrival time.'],['Signs began at 13:55, arm drift followed, and all have now resolved','This preserves the observed timeline without overdiagnosing.'])
],'Resolved symptoms may represent a transient ischemic attack. Report the original deficits and onset even when the current screen is normal.','What information still matters after a focal deficit resolves?','Report the first symptom time, original findings and resolution.',5)

chart('call','Postpartum follow-up',[
  [0,'10:00','History','A client calls eight days after delivery. They report a headache worsening since dawn despite fluids and pain medication.'],
  [0,'10:01','Assessment','They now see blurred outlines and report that their rings suddenly feel too tight. Their partner is present.'],
  [1,'10:01','Notes','The nurse has arranged immediate emergency evaluation. The client asks whether symptoms still matter after delivery.'],
  [2,'10:02','History','No recent eye prescription changes. The client slept poorly overnight.'],
  [3,'10:03','Notes','Emergency help is on the way. The nurse prepares the handoff while the partner stays with the client.'],
  [4,'10:04','Notes','The receiving clinician asks for a concise description of the current problem.'],
  [5,'10:06','Assessment','The client says, “I’ll tell them when I gave birth, even though I’m no longer pregnant.”'],
])
const c = topic('maternal-warnings','Maternal health','Postpartum','Telephone triage',[maternal,sbar,teach],'call')
c('headache','risk','highlight','Maternal warning signs','Highlight the changes that require immediate evaluation.',[
  g('Select warning signs',[0,2,3],[['Worsening headache despite treatment','A worsening persistent headache is a maternal warning sign.'],['Partner present','Support is useful but is not a physical warning sign.'],['New blurred vision','New visual changes are urgent in the postpartum period.'],['Sudden hand swelling affecting rings','Abrupt marked hand swelling warrants attention.']])
],'The persistent headache, vision change and marked hand swelling require immediate attention after delivery.','What combination of head and visual symptoms is urgent postpartum?','A worsening headache with new blurred vision needs immediate evaluation.',0)
c('year','health','single','Postpartum time window','Which explanation best answers the client’s question?',[
  one(2,['The risk ends when the placenta is delivered','Pregnancy-related complications can occur after birth.'],['Only newborn concerns require care after discharge','The parent remains at risk for urgent complications.'],['Pregnancy-related problems can occur during the year after birth','This explains why the timing is clinically relevant.'])
],'Urgent maternal warning signs can occur after discharge and throughout the year after pregnancy. Eight days is well within this window.','For how long after pregnancy should maternal warning signs be taken seriously?','Watch for urgent maternal warning signs throughout the year after pregnancy.',1)
c('red-flag','adaptation','single','Urgency despite fatigue','What is the safest working interpretation while help is on the way?',[
  one(1,['Expected sleep loss fully explains the symptoms','Poor sleep cannot safely explain away the warning signs.'],['A serious postpartum complication must be evaluated urgently','The cluster warrants escalation without a definitive telephone diagnosis.'],['An outdated lens prescription is most likely','The vision change is sudden and accompanies a persistent headache.'])
],'Poor sleep may coexist with serious illness. The urgent headache and visual changes take priority over a convenient benign explanation.','Can sleep loss rule out a postpartum complication?','A plausible benign explanation does not clear a maternal warning sign.',2)
c('report','management','multiple','Preparing the handoff','What belongs in the first handoff about the current concern? Select all that apply.',[
  g('Select the essentials',[0,1,3],[['Delivery eight days ago','Recent delivery changes the context of the warning signs.'],['Headache worsening since dawn despite treatment','Duration, progression and response convey urgency.'],['A confirmed neurologic diagnosis','No diagnostic conclusion has been established.'],['New blurred vision and hand swelling','These associated signs help the team assess urgency.']])
],'Share the timing of delivery, evolving symptoms and treatment response. Avoid inserting a diagnosis that has not been established.','How should a postpartum handoff connect timing and symptoms?','Give the delivery date and the onset and course of the warning signs.',3)
c('situation','management','cloze','SBAR in context','Complete the situation and recommendation for the receiving clinician.',[
  g('Situation',[1],[['A client is tired after a difficult night','This minimizes the acute problem.'],['Eight days postpartum with worsening headache and blurred vision','This identifies the current concern and relevant context.']]),
  g('Recommendation',[0],[['Evaluate immediately for a serious postpartum complication','This states the needed action.'],['Reassess at the routine visit','This delays evaluation of urgent symptoms.']])
],'A useful SBAR report identifies the urgent change and asks explicitly for timely evaluation. Background alone is insufficient.','What does the R in SBAR add to a report?','State the action or decision you need from the receiving clinician.',4,'rationale')
c('understood','health','single','Checking understanding','Which response by the nurse reinforces the client’s understanding?',[
  one(0,['Yes. Tell the team when you delivered and describe each new symptom.','This reinforces sharing recent pregnancy and the specific warning signs.'],['Only mention the birth if they ask.','The delivery history may be missed if it is not volunteered.'],['Since you understand, the emergency visit is optional.','Knowledge of symptoms does not resolve the emergency.'])
],'The client correctly connects recent pregnancy with current symptoms. Reinforce that message without interrupting emergency care.','What pregnancy history should a client share during urgent evaluation?','Tell the team about pregnancy or delivery within the last year.',5)

export { items, charts, draft, topic, one, g, row, low, treat, glucagon, stroke, maternal, sleep, falls, noro, listen, teach, sbar }
export const videos: Video[] = [
  { ...draft, id:'NXd0uSeIV6c', title:'Diabetes Complications: Hypoglycemia, DKA, HHS', creator:'Level Up RN', publishedAt:'2020-09-23', concept:'low-glucose', domain:'risk', step:steps[0], seconds:50, note:'Pause at the first symptom list. Recall two clues to a low before checking the CDC reference.' },
  { ...draft, id:'xPDtaEXHuiM', title:'Stroke & Cerebrovascular Accident (CVA)', creator:'Level Up RN', publishedAt:'2021-11-09', concept:'stroke-signs', domain:'adaptation', step:steps[0], seconds:103, note:'Focus on new focal changes. Practice reporting what changed and when it began.' },
  { ...draft, id:'1B17eRAQ0lM', title:'Complications: Preeclampsia, HELLP Syndrome, Amniotic Fluid Abnormalities', creator:'Level Up RN', publishedAt:'2021-09-13', concept:'maternal-warnings', domain:'risk', step:steps[0], seconds:156, note:'Use the warning-sign chapter to rehearse what warrants immediate evaluation. Check current guidance below.' },
]
export const demo: Bank = { version: 1, items, cases: charts, videos }
