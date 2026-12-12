// Builds content/hub/objective-map sidecars. Reads course objective files from the local MNU storage folder and objx docx extracts, so it only runs on the build machine. Run: node build-objective-map.cjs --write (from the task workspace).
const fs=require("fs"),path=require("path");
const W=__dirname, R=path.join(W,"review-checkout"), S="C:/Users/Rayko/OneDrive/Desktop/Nursing files/MNU Practice exam storage";
const X=f=>path.join(W,"objx",f);
const C={hr1:S+"/NURS-3068-51955-202650 - Health Restoration I",hr2:S+"/NURS-3177-22530-202720 - Health Restoration II",mat:S+"/NURS-4113-22340-202720 - Maternal & Women's Health Nsg"};
const ot=(c,e)=>({file:`${C[c]}/${e}/Objectives/objectives.txt`,label:`${path.basename(C[c])}/${e}/Objectives/objectives.txt`});
const dx=f=>({file:X(f),label:"objective docx: "+f.replace(/\.txt$/,"")});
const PLAN={
 "health-restoration-1/exam-1":[ot("hr1","Exam 1 - Fluid Electrolytes and Pain")],
 "health-restoration-1/exam-2":[ot("hr1","Exam 2 - Perioperative and GI")],
 "health-restoration-1/exam-3":[ot("hr1","Exam 3 - Cancer End of Life and Pulmonary")],
 "health-restoration-2/exam-1":[ot("hr2","Exam 1 - Endocrine and Integumentary")],
 "health-restoration-2/exam-2":[ot("hr2","Exam 2 - Cardiovascular and Hematology")],
 "health-restoration-2/exam-3":[ot("hr2","Exam 3 - Neurological")],
 "maternal-health/exam-1":[ot("mat","Exam 1 - Reproduction and Pregnancy")],
 "mental-health/exam-1":[dx("Learning Objectives - TBSN Week 2.docx.txt"),dx("Week 4 Study Guide.odt.docx.txt")],
 "mental-health/exam-2":[dx("Week Six Study Guide - TBSN.docx.txt"),dx("Learning Objectives (TBSN) Week Seven.docx.txt"),dx("Learning Objectives - TBSN Week Nine (1).docx.txt"),dx("Week Ten Study Guide - TBSN.odt.txt")],
 "mental-health/exam-3":[dx("Week Eleven Study Guide (TBSN).docx.txt"),{provisional:[
   "Trauma, crisis and disaster: assessment, crisis intervention and nursing care (schedule topic, no instructor objective text found)",
   "Abuse and violence: family, intimate partner, child and elder abuse, sexual assault, screening and reporting (schedule topic, no instructor objective text found)",
   "Personality disorders: clusters, borderline and antisocial personality disorder, nursing care (schedule topic, no instructor objective text found)",
   "Substance use disorders: alcohol and drug intoxication, withdrawal, detox and treatment (schedule topic, no instructor objective text found)"]}],
 "pharmacology/exam-1":[dx("Wk 1 Objectives.2024.docx.txt"),dx("Week Two Objectives.2025.docx.txt")],
 "pharmacology/exam-2":[dx("Week Three Objectives.docx.txt"),dx("Learning Objectives.docx.txt")],
 "pharmacology/exam-3":[dx("Respiratory Objectives.docx.txt"),dx("Cardiac Objectives.docx.txt")],
 "pharmacology/exam-4":[dx("Neurology Learning Objectives  Study Guide.2025.docx.txt")],
 "pharmacology/exam-5":[dx("Endocrine Study Guide.docx.txt")],
};
const PREFIX={"health-restoration-1":"HR1","health-restoration-2":"HR2","maternal-health":"MAT","mental-health":"MH","pharmacology":"PH"};
const JUNK=/Required in order|Skip to main|^Dashboard$|^My courses$|^My Media$|^More$|MyMNU|Academic Success|Mabee Library|Turnitin|NetTutor|Self-Service|Pre-Professional|Review Board|Degree Works|International Login|^Contacts$|Requests 0|^NURS-\d|Notifications|unread conversations|Learning Objectives$|^Week \w+( Study Guide)?$|^LEARNING OBJECTIVES|^Chapters? [\d\- ;,]+$/i;
function loadObjectives(key){
  const out=[];const seen=new Set();let heading=null;
  for(const src of PLAN[key]){
    if(src.provisional){src.provisional.forEach(t=>out.push({text:t,source:"MNU course schedule topic (provisional, no instructor objective text)",provisional:true}));continue}
    const lines=fs.readFileSync(src.file,"utf8").split(/\r?\n/).map(l=>l.replace(/^\uFEFF/,"").replace(/^\d+\.\d+\s+/,"").replace(/^[·•\-\u2022\s]+/,"").replace(/&amp;/g,"&").trim()).filter(Boolean);
    for(const l of lines){
      if(JUNK.test(l))continue;
      const words=l.split(/\s+/).length;
      const prev=out[out.length-1];
      const attach=()=>{prev.detail=(prev.detail?prev.detail+"; ":"")+l};
      if(words<5||l.length<28){ if(prev&&!prev.provisional&&prev.source===src.label&&/[:,]/.test(l))attach(); continue}
      const VERB=/^(Describe|Identify|Discuss|Explain|Compare|Understand|Recognize|Analyze|Evaluate|Examine|Apply|Teach|Provide|Prioritize|Plan|Assess|Monitor|Develop|Differentiate|Determine|Be |Know|List|Define|Coordinate|Perform|Outline|Educate|Interpret|Summarize|Review|Name|State|Calculate|Demonstrate|Recall|Use|Select|Implement|Relate|Distinguish|Contrast|Utilize|Manage|Recall|Therapeutic|Care|Collaborate|Identif|Complete|Learn|Integrate|Promote|Verbalize|Formulate|Construct|Create|Recognise|Investigate|Prepare|Incorporate|Discriminate|Classify|Detail)/i;
      if((words<8||/Chapters? d/.test(l))&&!VERB.test(l)&&!/[.]$/.test(l)){heading=l.replace(/:.*$/,"");continue}
      const n=l.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
      if(seen.has(n))continue;seen.add(n);
      if(/^[A-Za-z /()&-]{2,40}:\s+\S/.test(l)&&words<12&&prev&&prev.source===src.label){attach();continue}
      out.push({text:l,source:src.label,...(heading?{heading}:{})});
    }
  }
  return out;
}
const SYN={hf:"heart failure",mi:"myocardial infarction",acs:"acute coronary syndrome",dm:"diabetes mellitus",dka:"diabetic ketoacidosis",hhs:"hyperglycemic hyperosmolar",iicp:"increased intracranial pressure",icp:"intracranial pressure",sci:"spinal cord injury",cva:"stroke cerebrovascular",copd:"chronic obstructive pulmonary disease",tb:"tuberculosis",pud:"peptic ulcer disease",gerd:"gastroesophageal reflux",crc:"colorectal cancer",ckd:"chronic kidney disease",aki:"acute kidney injury",ecg:"electrocardiogram",ekg:"electrocardiogram",vte:"venous thromboembolism",dvt:"deep vein thrombosis venous thromboembolism",pe:"pulmonary embolism",pad:"peripheral artery disease",bp:"blood pressure",htn:"hypertension",ace:"angiotensin converting enzyme",arb:"angiotensin receptor blocker",ccb:"calcium channel blocker",nsaid:"nonsteroidal anti inflammatory",nsaids:"nonsteroidal anti inflammatory",ssri:"selective serotonin reuptake inhibitor antidepressant",ssris:"selective serotonin reuptake inhibitor antidepressant",maoi:"monoamine oxidase inhibitor antidepressant",tca:"tricyclic antidepressant",ocd:"obsessive compulsive",ptsd:"posttraumatic stress trauma",gad:"generalized anxiety",ect:"electroconvulsive",sti:"sexually transmitted infection",std:"sexually transmitted infection",pph:"postpartum hemorrhage",rds:"respiratory distress syndrome",hiv:"human immunodeficiency virus",pca:"patient controlled analgesia",iv:"intravenous",abg:"arterial blood gas acid base",tpn:"parenteral nutrition",ms:"multiple sclerosis",mg:"myasthenia gravis",gbs:"guillain barre",tia:"transient ischemic attack stroke",sle:"lupus",ra:"rheumatoid arthritis",oa:"osteoarthritis",bph:"benign prostatic hyperplasia",uti:"urinary tract infection",lmwh:"low molecular weight heparin anticoagulant",inr:"international normalized ratio warfarin",ptt:"partial thromboplastin heparin",ards:"acute respiratory distress",lithium:"lithium bipolar mania mood stabilizer",buspirone:"buspirone anxiety anxiolytic",benzodiazepine:"benzodiazepine anxiety anxiolytic",benzodiazepines:"benzodiazepine anxiety anxiolytic",benzos:"benzodiazepine anxiety anxiolytic",tamponade:"cardiac tamponade pericarditis emergency",beck:"cardiac tamponade",anticholinergic:"anticholinergic antidepressant antipsychotic",opioid:"opioid analgesic pain",opioids:"opioid analgesic pain",naloxone:"opioid reversal",warfarin:"warfarin anticoagulant",heparin:"heparin anticoagulant",insulin:"insulin diabetes",metformin:"metformin diabetes",levothyroxine:"levothyroxine thyroid",clozapine:"antipsychotic schizophrenia",haloperidol:"antipsychotic schizophrenia",risperidone:"antipsychotic schizophrenia",sertraline:"ssri antidepressant",fluoxetine:"ssri antidepressant",propofol:"propofol general anesthetic"};
const STOP=new Set("a an the and or of to in for on with by as at from is are be was were this that these those it its which who what when how why patient patients client clients nurse nursing care identify describe discuss explain understand understanding including include related use used using each other such into their his her than then also can will should would may must not no yes all any both between about common following plan provide teach educate recognize compare contrast analyze evaluate examine apply demonstrate differentiate determine list state define know be able appropriate management manage interventions intervention assess assessment priority one two three four five level levels type types effect effects finding findings sign signs".split(" "));
const stem=w=>w.replace(/(ations|ation|ings|ing|ies|es|s)$/,m=>m==="ies"?"y":"").replace(/(.{4,})ed$/,"$1");
function toks(t){t=String(t||"").replace(/<[^>]+>/g," ").toLowerCase();t=t.replace(/\b([a-z]{2,15})\b/g,m=>SYN[m]?m+" "+SYN[m]:m);return t.split(/[^a-z0-9]+/).filter(w=>w.length>2&&!STOP.has(w)&&!/^\d+$/.test(w)).map(stem).filter(w=>w.length>2&&!STOP.has(w))}
function itemText(x){
  const parts=[x.stem,x.front,x.back,x.term,x.definition,x.topic,x.subtopic,x.model,x.scenario,x.query];
  for(const o of x.options||[])parts.push(o.text);
  for(const p of x.premises||[])parts.push(p.text);
  for(const p of x.parts||[]){parts.push(p.prompt,p.label);for(const o of p.options||[])parts.push(o.text)}
  if(x.acceptedAnswers)parts.push(x.acceptedAnswers.join(" "));
  return parts.filter(v=>typeof v==="string").join(" \n ")}
function buildIndex(objs){
  const docs=objs.map(o=>toks(o.text+" "+(o.detail||"")+" "+(o.heading||"")));const df={};docs.forEach(d=>new Set(d).forEach(w=>df[w]=(df[w]||0)+1));
  const N=docs.length;const idf=w=>Math.log((N+1)/((df[w]||0)+0.5));
  const vec=t=>{const tf={};t.forEach(w=>tf[w]=(tf[w]||0)+1);const v={};let n=0;for(const w in tf){if(!df[w])continue;v[w]=(1+Math.log(tf[w]))*idf(w);n+=v[w]*v[w]}n=Math.sqrt(n)||1;for(const w in v)v[w]/=n;return v};
  const ov=docs.map(vec);
  return t=>{const v=vec(toks(t));return ov.map((o,i)=>{let s=0;for(const w in v)if(o[w])s+=v[w]*o[w];return[i,s]}).sort((a,b)=>b[1]-a[1])}}
const items=b=>[...Object.entries(b.exam||{}).flatMap(([k,a])=>Array.isArray(a)?a.map(x=>({x,kind:"exam-"+k})):[]),...((b.matching&&b.matching.pairs)||[]).map(x=>({x,kind:"matching-pair"})),...(b.flashcards||[]).map(x=>({x,kind:"flashcard"})),...Object.entries(b.quiz||{}).flatMap(([k,a])=>Array.isArray(a)?a.map(x=>({x,kind:"term-quiz-"+k})):[])].filter(r=>r.x&&r.x.id);
const TH=+process.env.TH||0.18;
const cat=JSON.parse(fs.readFileSync(path.join(R,"content/hub/catalog.json"),"utf8"));
const cov=JSON.parse(fs.readFileSync(path.join(R,"content/hub/maternal-exam-3-coverage.json"),"utf8"));
const intake=fs.readFileSync(path.join(W,"maternal-exam3-intake.md"),"utf8").split(/\r?\n/).map(l=>l.match(/^(PP|PC|NA|NC)(\d\d) (.+)$/)).filter(Boolean).map(m=>({code:m[1]+m[2],text:m[3].trim(),source:"Maternal Exam 3 pasted course objectives (pilot intake)"}));
const summary=[];const write=process.argv.includes("--write");
for(const e of cat){
  const key=e.classSlug+"/"+e.examSlug;let objs=[],method,note="";
  if(PLAN[key]){objs=loadObjectives(key).map((o,i)=>({code:`${PREFIX[e.classSlug]}-${e.examSlug.replace("exam-","E")}-O${String(i+1).padStart(2,"0")}`,...o}));method="automated-lexical"}
  else if(key==="maternal-health/exam-3"){objs=intake;method="coverage-crosswalk";note="Uses maternal-exam-3-coverage.json. The published OB Exam 3 bank was not changed."}
  else if(key==="maternal-health/exam-2"){method="existing-provisional-tags";note="Official Labor and Delivery objective text is missing from the course export. Existing provisional L01-L09 and C01-C16 tags are kept as they are."}
  else {method="none";note="No current course objectives (not-updated course). All items are unmapped by design."}
  const idx=objs.length&&method==="automated-lexical"?buildIndex(objs):null;
  const covMap={};if(method==="coverage-crosswalk")for(const o of cov.objectives)for(const k of ["practice","terms","matching"])for(const r of o[k]||[])(covMap[r.id]=covMap[r.id]||[]).push(o.id);
  if(method==="existing-provisional-tags"){const codes=new Set();for(const f of Object.values(e.files||{})){const b=JSON.parse(fs.readFileSync(path.join(R,f),"utf8"));items(b).forEach(r=>(r.x.objectives||[]).forEach(c=>codes.add(c)))}objs=[...codes].sort().map(c=>({code:c,text:null,source:"provisional tag already in bank; official objective text missing",provisional:true}))}
  for(const [fk,f] of Object.entries(e.files||{})){
    const b=JSON.parse(fs.readFileSync(path.join(R,f),"utf8"));const rows=[];
    for(const {x,kind} of items(b)){
      let objectives=[],score=null;
      if(idx){const r=idx(itemText(x));if(r[0][1]>=TH){objectives=[objs[r[0][0]].code];for(const [i,s] of r.slice(1,3))if(s>=TH&&s>=0.75*r[0][1])objectives.push(objs[i].code)}score=+r[0][1].toFixed(3)}
      else if(method==="coverage-crosswalk"){objectives=[...new Set(covMap[x.id]||x.objectives||[])]}
      else if(method==="existing-provisional-tags"){objectives=x.objectives||[]}
      const row={id:x.id,kind,objectives,method:objectives.length?method:"unmapped"};if(score!==null){row.score=score;if(objectives.length)row.confidence=score>=0.45?"high":score>=0.3?"medium":"low"}
      if(Array.isArray(x.objectives)&&x.objectives.length&&method==="automated-lexical")row.legacyTags=x.objectives;
      rows.push(row)}
    const s={course:e.class,classSlug:e.classSlug,exam:e.exam,examSlug:e.examSlug,file:fk,status:e.status,method,items:rows.length,mapped:rows.filter(r=>r.objectives.length).length};s.unmapped=s.items-s.mapped;
    summary.push({...s,rows,objs,note});
  }
}
const byExam={};for(const s of summary){const k=s.classSlug+"/"+s.examSlug;(byExam[k]=byExam[k]||[]).push(s)}
const out=[];
for(const [k,ss] of Object.entries(byExam)){const objs=ss[0].objs;
  const covCount={};ss.forEach(s=>s.rows.forEach(r=>r.objectives.forEach(c=>covCount[c]=(covCount[c]||0)+1)));
  const doc={schema:"mnu-hub-objective-map/1",classSlug:ss[0].classSlug,examSlug:ss[0].examSlug,course:ss[0].course,exam:ss[0].exam,status:ss[0].status,method:ss[0].method,
   methodNote:ss[0].method==="automated-lexical"?`Automated lexical match (TF-IDF cosine with nursing abbreviation expansion) against the course objective text. Primary objective is the best match scoring ${TH} or higher; up to 2 more are listed when within 75% of the best. Confidence: high 0.45 or more, medium 0.30 to 0.44, low under 0.30. Not human verified. legacyTags shows older provisional tags already in the bank.`:ss[0].note,
   generated:"2026-11-23",objectives:objs.map(o=>({...o,itemCount:covCount[o.code]||0})),
   uncoveredObjectives:objs.filter(o=>!covCount[o.code]).map(o=>o.code),
   files:Object.fromEntries(ss.map(s=>[s.file,{items:s.items,mapped:s.mapped,unmapped:s.unmapped,unmappedIds:s.rows.filter(r=>!r.objectives.length).map(r=>r.id),map:s.rows}]))};
  out.push(doc);
  if(write){const d=path.join(R,"content/hub/objective-map",doc.classSlug);fs.mkdirSync(d,{recursive:true});fs.writeFileSync(path.join(d,doc.examSlug+".map.json"),JSON.stringify(doc,null,1)+"\n")}
}
fs.writeFileSync(path.join(W,"objmap-summary.json"),JSON.stringify(out.map(d=>({k:d.classSlug+"/"+d.examSlug,course:d.course,exam:d.exam,status:d.status,method:d.method,objectives:d.objectives.length,uncovered:d.uncoveredObjectives.map(c=>{const o=d.objectives.find(x=>x.code===c);return c+": "+(o.text||"(text missing)")}),files:Object.fromEntries(Object.entries(d.files).map(([f,v])=>[f,{items:v.items,mapped:v.mapped,unmapped:v.unmapped}]))})),null,1));
for(const d of out){if(d.method==="none")continue;console.log(d.classSlug+"/"+d.examSlug,"obj",d.objectives.length,"uncov",d.uncoveredObjectives.length,Object.entries(d.files).map(([f,v])=>`${f} ${v.mapped}/${v.items}`).join(" | "))}
