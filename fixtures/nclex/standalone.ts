import { demo, topic, one, g, row, low, treat, glucagon, stroke, maternal, sleep, falls, noro, listen, teach, sbar } from './demo'

const sugar = topic('low-glucose','Endocrine','Adult','Home',[low,treat,glucagon])
sugar('recovery','comfort','order','Recovery sequence','An alert adult can swallow, has glucose of 63 mg/dL and is two hours from lunch. Arrange the steps. The first recheck will be 84 mg/dL.',[
  g('Choose in order',[1,2,0],[
    ['Eat a snack with carbohydrate and protein','After recovery, a balanced snack helps bridge the gap to lunch.'],
    ['Take 15 g of fast carbohydrate','The low needs rapid treatment before a slower snack.'],
    ['Recheck glucose after 15 minutes','Verify recovery before switching to the follow-up snack.']])
],'First correct the low with fast carbohydrate. Verify the response, then use the balanced snack to sustain recovery until lunch.','What follows a confirmed recovery from low glucose when the next meal is hours away?','Follow rapid correction with a balanced snack containing carbohydrate and protein.')
sugar('rescue','medication','bowtie','Glucagon rescue','An adult on insulin is unconscious but breathing. Glucose is 42 mg/dL. A trained partner has prescribed injectable glucagon and another person is calling 911. Complete the care plan.',[
  g('Most likely condition',[1],[['High blood glucose','The measured glucose is severely low.'],['Severe hypoglycemia','The low reading and loss of consciousness require help.'],['Mild hunger','Loss of consciousness is incompatible with isolated mild hunger.']],1),
  g('Two actions',[0,2],[['Use prescribed rescue glucagon as trained','An unconscious client cannot take oral carbohydrate safely.'],['Pour juice into the mouth','Oral fluids pose an aspiration risk while unconscious.'],['Position on the side after injection','This reduces choking risk if vomiting occurs.'],['Wait for a meal before treating','Severe hypoglycemia requires immediate rescue.']],2),
  g('Two observations for recovery and oral safety',[1,3],[['Most recent A1C','This reflects longer-term control rather than immediate recovery.'],['Return of consciousness','Awakening is a key sign of response.'],['Usual exercise schedule','This may help later prevention but cannot establish immediate recovery.'],['Ability to swallow safely','Confirm this before any oral intake.']],2)
],'Loss of consciousness with a severe low requires emergency help and prescribed rescue therapy. Watch for awakening and safe swallowing before offering food.','What must return before oral carbohydrate after glucagon rescue?','Confirm the client is awake and able to swallow. Emergency evaluation is still needed.',4)
sugar('after-injection','medication','single','Position after glucagon','A caregiver gives prescribed injectable glucagon to an unconscious, breathing adult. EMS is responding. Why turn the person onto their side?',[
  one(1,['To accelerate drug absorption','Positioning is not the mechanism for raising glucose.'],['To reduce choking if vomiting occurs','Side positioning helps protect the airway if vomiting follows rescue.'],['To make it safe to drink while unconscious','Positioning alone does not restore a safe swallow.'])
],'Vomiting can occur after glucagon. Side positioning reduces the choking hazard while waiting for emergency care.','Why position an unconscious, breathing person on their side after glucagon?','Reduce choking risk if vomiting occurs after the injection.')
sugar('insulin-log','medication','multiple','Recurrent lows','An adult using insulin reports repeated glucose readings below 70 mg/dL after afternoon walks. Which information should the client collect for the prescribing team?',[
  g('Select all that apply',[0,2,3],[['Timing and amount of insulin','Medication timing can help identify a pattern.'],['Only the highest reading this month','A single high value obscures the recurrent lows.'],['Food and activity around each episode','Both food intake and activity can affect glucose.'],['Glucose readings with times','Time-stamped results help connect symptoms and exposures.']])
],'A log linking insulin, meals, activity and readings helps the team review recurring lows. Avoid independent medication changes.','What should a client record when lows recur?','Connect glucose values with medication, food and activity timing.')

const neuro = topic('stroke-signs','Neurology','Adult','Community',[stroke])
neuro('first-call','management','single','Community response','At a community screening an adult suddenly speaks unclearly and cannot lift the right arm normally. What should the nurse initiate first?',[
  one(2,['Ask a friend to drive to urgent care','Private transport delays assessment by EMS.'],['Wait ten minutes and repeat the screen','Waiting sacrifices time when stroke is possible.'],['Activate 911 for emergency stroke evaluation','New focal symptoms require emergency transport.'],['Arrange a same-day office visit','An office visit is too slow for suspected stroke.'])
],'Sudden weakness and speech change warrant emergency evaluation. A responder can record onset while emergency services are being activated.','What is the first community response to suspected stroke?','Call 911 immediately and note symptom onset.',4)
neuro('fast','risk','match','Stroke screen','Match the bedside prompt to the part of the FAST screen it checks.',[
  g('Ask for a smile',[1],[['Speech','A spoken phrase is used to check speech.'],['Face','A smile can reveal facial asymmetry.'],['Arms','A smile does not test arm drift.']]),
  g('Ask for a repeated phrase',[0],[['Speech','The phrase can reveal slurring or unusual speech.'],['Face','This prompt primarily tests speech rather than a symmetric smile.'],['Arms','This does not evaluate limb drift.']]),
  g('Ask the client to raise both upper limbs',[2],[['Speech','Speech is checked with a phrase.'],['Face','A smile is used for facial asymmetry.'],['Arms','Watch for one arm drifting downward.']])
],'FAST checks the face, arms and speech. Any warning sign calls for immediate action. A normal brief screen cannot exclude every stroke.','What are the three bedside observations in FAST?','Check facial symmetry, arm drift and speech. Time matters.')

const ob = topic('maternal-warnings','Maternal health','Postpartum','Home',[maternal])
ob('bleeding','adaptation','single','Postpartum bleeding','Which report from a client five days after birth warrants immediate medical evaluation?',[
  one(0,['I soaked through an entire pad in the last hour.','This meets the CDC heavy bleeding warning threshold.'],['I changed a lightly spotted pad for comfort.','Changing for comfort does not describe heavy bleeding.'],['I have a small stain that is getting lighter each day.','The report lacks the heavy or worsening bleeding cue.'])
],'Soaking at least one pad in an hour after pregnancy is an urgent warning sign. The reason for changing a pad matters when assessing blood loss.','Which pad history signals urgent postpartum bleeding?','Soaking one or more pads in an hour warrants immediate evaluation.',0)
ob('vision','health','multiple','Discharge teaching','Which changes should a postpartum client report for immediate care even after going home?',[
  g('Select all that apply',[0,2],[['A headache that worsens despite treatment','A persistent worsening headache is an urgent warning.'],['A routine question about future appointments','Scheduling alone does not suggest a complication.'],['New double vision','A sudden visual disturbance warrants immediate evaluation.'],['A request for another copy of discharge instructions','Provide the information, but this is not a clinical warning sign.']])
],'Headache that worsens despite treatment and new visual disturbance require prompt evaluation, including after discharge.','Which new visual change should a postpartum client act on?','New double or blurred vision warrants immediate medical attention.')

const comm = topic('handoff','Communication','Adult','Acute care',[sbar])
comm('request','management','single','Making a request','A nurse has described a client’s new weakness, relevant history and current assessment. Which statement completes SBAR with a recommendation?',[
  one(3,['The weakness began this afternoon.','This adds timing to the situation.'],['The client had surgery yesterday.','This is background information.'],['I’m concerned about the change.','This expresses the nurse’s assessment.'],['Please come assess this client now.','This names the action needed and its urgency.'])
],'The final element specifies the request. A concern alone leaves the next action unclear to the receiver.','How can the nurse make the recommendation in SBAR actionable?','State the specific next action and how soon it is needed.')
comm('background','management','matrix','Organizing a report','The nurse is calling about a new change in condition. Which statements belong to background rather than a request?',[
  row('Admitted yesterday after surgery',true,'Prior events provide context for the current problem.',['Background','Request']),
  row('Please review the results now',false,'This specifies what the receiver should do.',['Background','Request']),
  row('Has a history of diabetes',true,'Relevant chronic conditions provide context.',['Background','Request'])
],'Background describes the circumstances that help explain the change. A request makes the next action explicit.','Where does a relevant past diagnosis fit in SBAR?','Use the background section for relevant medical history.')

const education = topic('teach-back','Communication','Adult','Discharge',[teach])
education('own-words','management','single','Confirming understanding','A client nods during teaching about a new home medication. Which question best checks whether the nurse explained the schedule clearly?',[
  one(1,['Do you understand everything?','Agreement may hide a misunderstanding.'],['How will you take this medication tomorrow, in your own words?','The client must apply the instructions to a specific day.'],['Would you like another handout?','A handout provides information without verifying understanding.'],['Can you repeat my exact sentence?','Verbatim repetition may reflect memory without understanding.'])
],'Teach-back asks for a description in the client’s own words. It tests the clarity of the explanation and identifies gaps to revisit.','How does teach-back differ from asking whether someone understands?','Ask the client to describe or demonstrate the plan in their own words.')

const infection = topic('norovirus','Infection prevention','Adult','Long-term care',[noro])
infection('soap','safety','single','Hand hygiene','After removing gloves following care for a resident with norovirus diarrhea, which hand hygiene method should the nurse use?',[
  one(2,['Apply sanitizer alone until dry','Sanitizer alone does not work well against norovirus.'],['Rinse briefly with water alone','A brief rinse omits soap and sufficient washing time.'],['Wash with soap and water for at least 20 seconds','Thorough washing is recommended for norovirus.'],['Put on clean gloves without washing','Gloves do not replace handwashing.'])
],'Norovirus spreads easily. Hand sanitizer alone is unreliable against it, so use soap and water after glove removal.','What hand hygiene is preferred after norovirus care?','Wash with soap and water for at least 20 seconds.')
infection('return','safety','single','Return to food handling','A care-home food worker’s vomiting and diarrhea from norovirus stopped Monday at noon. Under CDC minimum guidance, when is the earliest return to preparing food if symptoms stay absent and local rules add no restrictions?',[
  one(3,['Monday evening','Only several symptom-free hours have passed.'],['Tuesday at noon','Twenty-four hours is short of the minimum.'],['Wednesday morning at 08:00','Only 44 hours have elapsed.'],['Wednesday at noon','The full 48 symptom-free hours have elapsed.'])
],'Wait at least 48 hours after symptoms stop before preparing food or caring for others. Follow any stricter local policy.','When does the norovirus exclusion clock start?','Count at least 48 hours from the end of symptoms.')

const baby = topic('infant-sleep','Pediatrics','Infant','Home',[sleep])
baby('crib','health','multiple','Infant sleep','Parents are setting up a crib for a healthy newborn. Which choices support safer sleep?',[
  g('Select all that apply',[0,1,3],[['Firm, flat crib mattress','A flat firm surface reduces sleep-related hazards.'],['Fitted sheet only on the mattress','A fitted sheet avoids loose bedding.'],['Positioning wedge under the infant','An incline is inconsistent with a flat sleep surface.'],['Back position for each sleep','Supine positioning is recommended for naps and nighttime.'],['Soft bumper pads','Soft objects should be kept outside the sleep area.']])
],'Place a healthy infant on the back on a firm, level surface with a fitted sheet and no loose bedding or soft objects.','How should a healthy newborn be placed for naps?','Use the back position on a firm flat surface for every sleep.')

const safety = topic('fall-prevention','Mobility','Older adult','Home',[falls])
safety('path','comfort','matrix','Safer movement at home','An older adult with poor vision walks from the bedroom to the bathroom overnight. Classify each proposed change.',[
  row('Place motion-activated lights along the path',true,'Good lighting makes obstacles easier to see.',['Safer','Needs revision']),
  row('Add loose throw rugs beside the bed',false,'Loose rugs can slide or catch a foot.',['Safer','Needs revision']),
  row('Install grab bars by the shower',true,'A stable handhold helps during transfers.',['Safer','Needs revision'])
],'Improve visibility, remove tripping hazards and provide stable support during movement. Prioritize the route the person actually uses.','Which home changes reduce nighttime fall risk?','Light the path, remove loose rugs and provide stable handholds.')

const support = topic('therapeutic-listening','Mental health','Adult','Clinic',[listen])
support('ask','psychosocial','single','Direct assessment','A client says, “Sometimes I wish I would not wake up.” Which initial response most directly clarifies immediate safety concerns?',[
  one(1,['What went well for you today?','This changes the subject before assessing safety.'],['Are you thinking about suicide right now?','A direct question gives the client a clear opportunity to disclose suicidal thoughts.'],['You would never act on that, right?','A leading question can discourage an honest response.'],['Let’s leave that for your next visit.','Deferring the assessment leaves possible risk unexplored.'])
],'Ask directly and without judgment. Asking about suicide does not increase suicidal thoughts. Continue the safety assessment and follow the clinical safety pathway.','How should the nurse clarify a possible suicidal statement?','Ask clearly and nonjudgmentally about current thoughts of suicide.')
support('listen','psychosocial','single','Therapeutic presence','A client discloses suicidal thoughts. The safety response is in progress and another clinician is present. What reply best supports continued disclosure?',[
  one(2,['Other people have worse problems.','Comparison minimizes the client’s distress.'],['You just need to stay positive.','Advice can shut down discussion of painful feelings.'],['Thank you for telling me. What has felt hardest today?','Acknowledgment and an open question invite the client to speak.'],['We can keep this between us.','Promising secrecy can interfere with necessary safety support.'])
],'Listening without judgment helps the client describe distress while the team continues safety measures. Avoid dismissing the disclosure or promising secrecy.','What response helps a distressed client keep talking?','Acknowledge the disclosure and invite the client to describe their experience.')

export default demo
