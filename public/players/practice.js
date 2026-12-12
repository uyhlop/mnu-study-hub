/* v3 practice exam + matching. Neuro Mastery design language.
   MNU Study Hub port: header text comes from bank.hub, a hub link, a not-updated notice, bowtie items,
   and matching hidden when a bank has no pairs. Everything else is the OB Exam 3 engine as published. */
(function () {
  'use strict';
  const root=document.getElementById('view');
  let bank,state,byId;
  const App={};window.App=App;
  const screen=()=>document.getElementById('screen');
  const cur=()=>state.sessions[state.activeMode];
  const items=()=>ME3.flatten(bank);
  const H=()=>bank.hub||{};
  const hasPairs=()=>!!(bank.matching&&bank.matching.pairs&&bank.matching.pairs.length);
  const idList=a=>a.map(i=>i.id);

  function save(){const r=ME3.saveState(bank,state);if(!r.ok)banner(r.error,true);}
  function banner(msg,error=false){const b=document.getElementById(error?'storage-banner':'banner');const other=document.getElementById(error?'banner':'storage-banner');other.textContent='';other.hidden=true;if(msg){b.hidden=false;b.textContent=msg;}else{b.textContent='';b.hidden=true;}}
  function focusHeading(){const h=document.getElementById('qheading');if(h){h.setAttribute('tabindex','-1');h.focus();}}

  function header(){
    const nav=[['home','Home'],['exam','Practice']].concat(hasPairs()?[['matching','Match']]:[],[['missed','Missed'],['unseen','Unseen'],['results','Results']]);
    return '<div class="app-header"><div class="header-inner">'+
      '<a class="brand hub-brand" href="'+ME3.esc(H().classHref||'/')+'" aria-label="Back to '+ME3.esc(H().classTitle||'class')+' in the study hub"><div class="brand-mark">'+ME3.esc(H().brandMark||'M3')+'</div><div><div class="brand-title">'+ME3.esc(H().classTitle||'Maternal Health')+'</div><div class="brand-sub">'+ME3.esc(H().brandSub||'Maternal · Exam 3')+'</div></div></a>'+
      '<div class="header-nav">'+nav.map(([m,l])=>'<button class="nav-pill" id="nav-'+m+'">'+l+'</button>').join('')+
      '<a class="nav-pill hub-link" href="'+ME3.esc(H().homeHref||'/')+'">Nursing Hub</a>'+
      '<button id="theme-btn" class="theme-btn" aria-label="Theme">System</button></div></div></div>';
  }
  function shell(){
    root.innerHTML='<a class="skip" href="#screen">Skip to main content</a>'+header()+
      (H().notice?'<p class="hub-notice">'+ME3.esc(H().notice)+'</p>':'')+'<div role="alert"><div id="storage-banner" class="banner" hidden></div></div><div role="status"><div id="banner" class="banner" hidden></div></div><div id="screen" tabindex="-1"></div>'+
      '<details class="admin" id="admin"><summary>Tools, export/import, reset and mastery settings</summary><div class="admin-body">'+
        '<button id="export" class="ghost">Export progress</button>'+
        '<label class="ghost file-btn">Import progress<input type="file" id="import" accept="application/json,.json"></label>'+
        '<button id="reset" class="ghost danger">Reset this deck</button>'+
        (state.recoveryAvailable?'<button id="recover" class="ghost">Export invalid backup</button>':'')+
        '<div class="settings"><label for="minCorrect">Mastery correct ≥</label><input id="minCorrect" type="number" min="1" max="9" value="'+state.settings.mastery.minCorrect+'">'+
        '<label for="consecutive">consecutive ≥</label><input id="consecutive" type="number" min="1" max="9" value="'+state.settings.mastery.consecutive+'"></div>'+
      '</div><details class="notice"><summary>Scoring and attribution</summary><p>One point per item; SATA uses exact-match (all correct and no incorrect), this tool’s rule, not official NCLEX scoring. No ATI/NCLEX endorsement or measured difficulty claim. Browser-local progress only.</p></details></details>'+
      '<p class="footnote">Independently prepared practice. Educational content is limited to the supplied course sources.</p>'+
      '<p class="footnote hub-foot">Student-made study tool, not affiliated with or endorsed by MidAmerica Nazarene University.</p>';
    if(state.storageError)banner(state.storageError,true);
    ['home','exam','matching','missed','unseen','results'].forEach(m=>{const b=document.getElementById('nav-'+m);if(b)b.onclick=()=>setMode(m);});
    document.getElementById('export').onclick=doExport;
    document.getElementById('import').onchange=doImport;
    ME3.bindDeckReset(document.getElementById('reset'), 'This clears practice and matching progress for this deck. Other decks are unaffected.', doReset);
    document.getElementById('minCorrect').onchange=e=>{state.settings.mastery.minCorrect=Math.max(1,+e.target.value||1);save();};
    document.getElementById('consecutive').onchange=e=>{state.settings.mastery.consecutive=Math.max(1,+e.target.value||1);save();};
    const rec=document.getElementById('recover');if(rec)rec.onclick=exportBackup;
    ME3.initTheme();refreshNav();
  }
  function refreshNav(){
    const map={home:'Home',exam:'Practice',matching:'Match',missed:'Missed ('+state.activeMissed.length+')',unseen:'Unseen ('+ME3.unseenIds(bank,state,idList(items())).length+')',results:'Results ('+state.history.length+')'};
    Object.keys(map).forEach(m=>{const b=document.getElementById('nav-'+m);if(b){b.textContent=map[m];b.classList.toggle('active',state.activeMode===m);b.setAttribute('aria-current',state.activeMode===m?'page':'false');}});
  }
  function showEmpty(t,x,action){
    screen().innerHTML='<section class="card"><h2>'+ME3.esc(t)+'</h2><p>'+ME3.esc(x)+'</p>'+(action?'<div class="btn-row">'+action+'</div>':'')+'</section>';
    if(action){const b=screen().querySelector('button');if(b)b.onclick=()=>setMode('exam');}
  }
  function home(){
    const attempted=Object.keys(state.performance).filter(id=>items().some(i=>i.id===id)).length;
    const correct=Object.values(state.performance).reduce((a,p)=>a+p.correct,0);
    const totalAttempts=Object.values(state.performance).reduce((a,p)=>a+p.attempts,0);
    const unseen=ME3.unseenIds(bank,state,idList(items())).length;
    const topics=Array.from(new Set(items().map(i=>i.objective).filter(Boolean))).sort();
    screen().innerHTML=
      '<div class="hero hero-solo"><div>'+
        '<h1 class="eyebrow">'+ME3.esc(H().eyebrow||'Maternal · Exam 3 / Practice')+'</h1>'+
        '<span class="meta-pill">'+items().length+' questions · '+topics.length+' objectives · Your pace</span></div>'+
      '</div>'+
      '<div class="tiles">'+
        '<button class="tile" id="tile-quick"><span class="tile-no">10</span><h2>Quick Practice</h2><p>10 questions. Unanswered first, then active misses.</p><span class="go">Start quick round →</span></button>'+
        '<button class="tile" id="tile-full"><span class="tile-no">'+items().length+'</span><h2>Full Exam</h2><p>Every question. Navigate freely, see immediate feedback, and resume anytime.</p><span class="go">Start full exam →</span></button>'+
        '<button class="tile" id="tile-missed"><span class="tile-no">↺</span><h2>Missed Review</h2><p>Revisit concepts that need another look. Two consecutive correct attempts clear a miss.</p><span class="go">'+state.activeMissed.length+' active missed questions →</span></button>'+
      '</div>'+
      '<div class="topic-row"><div><h2>Focus on one objective</h2><p class="kbd">Build confidence in a specific area.</p></div>'+
        '<div><select id="topic-select" aria-label="Choose objective"><option value="all">All objectives</option>'+topics.map(t=>'<option value="'+ME3.esc(t)+'">'+ME3.esc(t)+'</option>').join('')+'</select> <button class="primary" id="start-topic">Start topic</button></div></div>'+
      '<div class="metrics">'+
        '<div class="metric"><span class="big">'+attempted+'/'+items().length+'</span><span class="lbl">Unique questions attempted</span></div>'+
        '<div class="metric"><span class="big">'+(totalAttempts?Math.round(correct/totalAttempts*100)+'%':'—')+'</span><span class="lbl">All attempt accuracy</span></div>'+
        '<div class="metric"><span class="big">'+Object.values(state.performance).filter(p=>p.correct>=state.settings.mastery.minCorrect&&p.streak>=state.settings.mastery.consecutive).length+'</span><span class="lbl">Items meeting mastery heuristic</span></div>'+
        '<div class="metric"><span class="big">'+unseen+'</span><span class="lbl">Still to discover</span></div>'+
      '</div>';
    document.getElementById('tile-quick').onclick=startQuick;
    document.getElementById('tile-full').onclick=()=>{state.sessions.exam=ME3.newSession('exam',ME3.shuffle(idList(items())));state.activeMode='exam';save();refreshNav();renderQuestion();};
    document.getElementById('tile-missed').onclick=()=>setMode('missed');
    document.getElementById('start-topic').onclick=()=>{const t=document.getElementById('topic-select').value;
      const pool=items().filter(i=>t==='all'||i.objective===t).map(i=>i.id);
      if(!pool.length){showEmpty('No items','No items for that objective.');return;}
      state.sessions.exam=ME3.newSession('exam',ME3.shuffle(pool));state.activeMode='exam';save();refreshNav();renderQuestion();};
  }

  function quickOrder(existing=[]){
    const available=idList(items()).filter(id=>!existing.includes(id));
    const unseen=ME3.unseenIds(bank,state,available);
    const missed=available.filter(id=>!unseen.includes(id)&&state.activeMissed.includes(id));
    const other=available.filter(id=>!unseen.includes(id)&&!missed.includes(id));
    return existing.concat(ME3.shuffle(unseen),ME3.shuffle(missed),ME3.shuffle(other)).slice(0,10);
  }

  function startQuick(){
    const session=ME3.newSession('exam',quickOrder());
    session.roundType='quick';
    state.sessions.exam=session;
    state.activeMode='exam';
    save();refreshNav();renderQuestion();focusHeading();
  }

  function setMode(mode){
    {const ms=state.sessions.matching;if(clockTimer&&ms&&!ms.finished){ms.elapsedMs=Math.round(elapsed());}stopClock();}
    if(mode==='home'){state.activeMode='home';save();refreshNav();home();return;}
    state.activeMode=mode;save();refreshNav();
    if(mode==='results'){renderResults();return;}
    if(mode==='matching'){renderMatching();return;}
    if(mode==='exam'){startOrResume('exam',()=>ME3.shuffle(idList(items())));return;}
    if(mode==='missed'){
      if(!state.activeMissed.length){showEmpty('Missed Questions Review','No active missed items. Items leave this queue after two consecutive correct attempts. Historical misses remain in Results.');return;}
      startOrResume('missed',()=>state.activeMissed.slice());return;
    }
    if(mode==='unseen'){
      const ids=ME3.unseenIds(bank,state,idList(items()));
      if(!ids.length){showEmpty('Unseen Questions','No unseen items remain. Unseen means zero graded attempts; viewing or skipping keeps an item unseen.');return;}
      startOrResume('unseen',()=>ids);return;
    }
  }
  function startOrResume(mode,orderFn){
    const ex=state.sessions[mode];
    if(ex&&!ex.finished){state.activeMode=mode;renderQuestion();return;}
    const order=orderFn();
    if(!order.length){state.sessions[mode]=null;showEmpty('No items available','There are no items for this mode right now.');return;}
    state.sessions[mode]=ME3.newSession(mode,order);state.activeMode=mode;save();renderQuestion();
  }

  function mapHTML(c){
    return '<div class="qmap" role="group" aria-label="Question map">'+c.order.map((id,i)=>{
      const status=c.graded[id]?(c.outcomes[id]?'correct':'incorrect'):'unattempted';
      const cls='qmap-btn'+(c.graded[id]?(c.outcomes[id]?' q-ok':' q-bad'):'')+(i===c.index?' q-now':'');
      return '<button class="'+cls+'" data-jump="'+i+'" aria-label="Question '+(i+1)+', '+status+(i===c.index?', current':'')+'"'+(i===c.index?' aria-current="step"':'')+'>'+(i+1)+'</button>';
    }).join('')+'</div>';
  }
  function studyHead(title,scoreText){return '<div class="study-head"><h1 id="qheading" tabindex="-1">'+ME3.esc(title)+'</h1><span class="score-pill">'+ME3.esc(scoreText)+'</span></div>';}

  function answerFields(item, selected, graded, session) {
    const disabled = graded ? ' disabled' : '';
    if (ME3.isWritten(item)) {
      return '<label class="opt written-answer">Your answer <input id="written-answer" type="text" maxlength="500"' +
        (item.type === 'NUMERIC' ? ' inputmode="decimal"' : '') +
        ' value="' + ME3.esc(selected[0]) + '"' + disabled + '>' +
        (item.unit ? '<span>' + ME3.esc(item.unit) + '</span>' : '') + '</label>';
    }
    const options = new Map(item.options.map(option => [option.id, option]));
    const choices = ME3.matchChoiceOrder(session, item).map(id => options.get(id));
    return item.premises.map((premise, index) => '<label class="opt written-answer">' + ME3.esc(premise.text) +
      '<select' + disabled + '><option value="">Select an answer</option>' +
      choices.map(option => '<option value="' + ME3.esc(option.id) + '"' +
        (selected[index] === option.id ? ' selected' : '') + '>' + ME3.esc(option.text) + '</option>').join('') +
      '</select></label>').join('');
  }

  function renderQuestion(){
    const c=cur();if(!c){home();return;}
    if(c.roundType==='quick' && c.order.length<10)c.order=quickOrder(c.order);
    const item=byId[c.order[c.index]];if(!item){showEmpty('Session unavailable','This item is no longer available.');return;}
    const isSata=item.type==='SATA',isBow=item.type==='BOWTIE',selected=c.responses[item.id]||[],graded=!!c.graded[item.id];
    const isWritten = ME3.isWritten(item), isMatch = item.type === 'MATCH';
    const usesFields = isWritten || isMatch;
    const g=ME3.scoreSession(state,c.mode);
    const optHTML=o=>'<label class="opt'+(selected.includes(o.id)?' picked':'')+(graded?' locked':'')+'" data-opt="'+ME3.esc(o.id)+'">'+
      '<input type="'+(isSata||isBow?'checkbox':'radio')+'" name="ans" value="'+ME3.esc(o.id)+'"'+(selected.includes(o.id)?' checked':'')+(graded?' disabled':'')+'>'+
      '<span class="opt-letter">'+ME3.esc(o.letter||'')+'</span><span class="opt-text">'+ME3.esc(o.text)+'</span></label>';
    const groups=isBow?bowGroups(item):null;
    const opts=usesFields?answerFields(item,selected,graded,c):isBow?'<div class="bowtie">'+groups.map(g=>'<fieldset class="bow-col bow-'+ME3.esc(g.key)+'"><legend>'+ME3.esc(g.label)+' <span class="bow-pick">choose '+g.pick+'</span></legend>'+
      (g.prompt?'<p>'+ME3.esc(g.prompt)+'</p>':'')+item.options.filter(o=>o.group===g.key).map(optHTML).join('')+'</fieldset>').join('')+'</div>':item.options.map(optHTML).join('');
    const modeLabel=c.roundType==='quick'?'Quick Practice':(c.mode==='exam'?'Full Exam':(c.mode==='missed'?'Missed Review':'Unseen Questions'));
    screen().innerHTML=studyHead(modeLabel,g.correct+' correct / '+g.graded+' submitted')+
      '<div class="progress"><div class="progress-fill" style="width:'+Math.round((c.index+1)/c.order.length*100)+'%"></div></div>'+
      '<div class="study-grid"><div class="question-panel">'+
        '<span class="qtopic">'+ME3.esc(item.objective)+' · '+(isMatch?'Matching':item.type==='FILL'?'Fill in the blank':item.type==='NUMERIC'?'Dosage calculation':isBow?'Bowtie':isSata?'Select all that apply':'Single best answer')+'</span>'+ME3.hyBadge(item)+'<span class="qcount">Question '+(c.index+1)+' of '+c.order.length+'</span>'+
        (item.scenario?'<p class="stem">'+ME3.esc(item.scenario)+'</p>':'')+
        '<h2 class="stem">'+ME3.esc(item.stem)+'</h2>'+
        (item.query?'<p>'+ME3.esc(item.query)+'</p>':'')+
        (item.hint&&!graded?'<details class="hint"><summary>Study hint</summary><p>'+ME3.esc(item.hint)+'</p></details>':'')+
        '<p class="qhint">'+(isWritten?ME3.esc(item.rounding||'Type your answer, then submit.'):isMatch?'Select an answer for each row.':isBow?'Fill every part of the bowtie, then submit.':isSata?'Select every supported option, then submit.':'Priority / next action · select one answer')+'</p>'+
        '<div class="options" id="options">'+opts+'</div><div id="feedback"></div>'+
        '<div class="btn-row"><button id="check" class="primary"'+(graded?' hidden':'')+'>Submit Answer</button>'+
        '<button id="prev" class="ghost"'+(c.index===0?' disabled':'')+'>← Previous</button>'+
        (graded?'<button id="next" class="ghost">'+(c.index===c.order.length-1?'Finish':'Next Question')+'</button>':'')+'</div>'+
        '<p class="kbd" id="kbd">'+(graded?'Press Space to '+(c.index===c.order.length-1?'finish':'advance')+'.':'Submit before continuing. Use the navigator to visit any question.')+'</p>'+
      '</div><aside class="navigator" aria-label="Question navigator"><h2>Question navigator</h2>'+
        '<p class="legend">✓ correct · ✕ incorrect · ○ unanswered<br>Outline = current</p>'+mapHTML(c)+
        '<p class="nav-note">Answers lock after submission. Navigation never reveals an unanswered question’s key.</p></aside></div>';
    if(graded)document.getElementById('feedback').innerHTML=ME3.feedbackHTML(item,c.outcomes[item.id],selected);
    root.querySelectorAll('#options input[type=radio], #options input[type=checkbox]').forEach(inp=>inp.onchange=()=>{
      if(graded)return;const v=inp.value;
      if(isBow){const o=item.options.find(x=>x.id===v),g=groups.find(x=>x.key===(o&&o.group));
        let s=(c.responses[item.id]||[]).filter(id=>id!==v);
        if(inp.checked&&g){const same=s.filter(id=>{const x=item.options.find(y=>y.id===id);return x&&x.group===g.key;});
          if(same.length>=g.pick){const drop=same[0];s=s.filter(id=>id!==drop);const di=Array.from(root.querySelectorAll('#options input')).find(input=>input.value===drop);if(di)di.checked=false;}
          s.push(v);}
        c.responses[item.id]=s;}
      else if(isSata){const s=new Set(c.responses[item.id]||[]);inp.checked?s.add(v):s.delete(v);c.responses[item.id]=Array.from(s);}
      else c.responses[item.id]=[v];
      root.querySelectorAll('#options .opt').forEach(l=>l.classList.toggle('picked',l.querySelector('input').checked));save();
    });
    const written = document.getElementById('written-answer');
    const selects = Array.from(root.querySelectorAll('#options select'));
    const matchingResponse = () => selects.map(select => select.value);
    const saveDraft = response => { c.responses[item.id] = response; save(); };
    if (!graded && written) written.oninput = () => saveDraft([written.value]);
    if (!graded) selects.forEach(select => select.onchange = () => saveDraft(matchingResponse()));
    const check=document.getElementById('check');
    if(check)check.onclick=()=>{
      if(isBow){const sel=c.responses[item.id]||[];const short=groups.find(g=>sel.filter(id=>{const x=item.options.find(y=>y.id===id);return x&&x.group===g.key;}).length!==g.pick);
        if(short){banner('Choose '+short.pick+' for '+short.label.toLowerCase()+'.');return;}}
      let response = c.responses[item.id] || [];
      if (isWritten) {
        const value = written.value.trim();
        if (!value) { banner('Enter an answer first.'); return; }
        if (item.type === 'NUMERIC' && !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) {
          banner('Enter a number in decimal form.'); return;
        }
        response = [value];
      } else if (isMatch) {
        response = matchingResponse();
      }
      const r=ME3.commit(state,item,response);
      if(!r.ok){banner(r.reason);return;}banner('');save();
      root.querySelectorAll('#options input, #options select').forEach(i=>i.disabled=true);
      root.querySelectorAll('#options .opt').forEach(l=>l.classList.add('locked'));
      document.getElementById('feedback').innerHTML=ME3.feedbackHTML(item,r.outcome,c.responses[item.id]);
      check.hidden=true;
      const nb=document.createElement('button');nb.id='next';nb.className='ghost';nb.textContent=c.index===c.order.length-1?'Finish exam →':'Next Question →';
      document.getElementById('prev').after(nb);nb.onclick=advance;nb.focus({preventScroll:true});
      // V2-10: update counts and current map semantics immediately, in place.
      refreshNav();
      const liveScore=ME3.scoreSession(state,c.mode);
      const pill=screen().querySelector('.score-pill');
      if(pill)pill.textContent=liveScore.correct+' correct / '+liveScore.graded+' submitted';
      const now=screen().querySelector('[data-jump="'+c.index+'"]');
      if(now){now.className='qmap-btn'+(r.outcome?' q-ok':' q-bad')+' q-now';now.setAttribute('aria-label','Question '+(c.index+1)+', '+(r.outcome?'correct':'incorrect')+', current');}
      document.getElementById('kbd').textContent='Press Space to '+(c.index===c.order.length-1?'finish':'advance')+'.';
    };
    document.getElementById('prev').onclick=()=>{if(c.index>0){c.index--;save();renderQuestion();focusHeading();}};
    const next=document.getElementById('next');if(next)next.onclick=advance;
    root.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{c.index=+b.dataset.jump;save();renderQuestion();focusHeading();});
    ME3.setViewed(state,item.id);save();
  }
  function bowGroups(item){
    const def={condition:['Condition most likely',1],action:['Actions to take',2],parameter:['Parameters to monitor',2]};
    if(Array.isArray(item.groups)&&item.groups.length)return item.groups.map(g=>({key:g.key,prompt:g.prompt,label:g.label||(def[g.key]||[g.key])[0],pick:g.pick||(def[g.key]||[0,1])[1]}));
    const keys=['action','condition','parameter'].filter(k=>item.options.some(o=>o.group===k));
    return keys.map(k=>({key:k,label:def[k][0],pick:item.options.filter(o=>o.group===k&&(item.correctOptionIds||[]).includes(o.id)).length||def[k][1]}));
  }
  function advance(){const c=cur();if(c.index<c.order.length-1){c.index++;save();renderQuestion();focusHeading();}else finish();}
  function questionReady(){
    const c=cur();
    return !!(c && !c.finished && c.graded[c.order[c.index]] && screen().querySelector('.question-panel'));
  }
  App.onSpace=function(){if(!questionReady())return false;advance();return true;};

  function finish(){
    const c=cur(),score=ME3.scoreSession(state,c.mode);
    c.finished=true;ME3.recordHistory(state,score);save();refreshNav();
    const rows=ME3.topicStats(bank,state).map(t=>'<tr><td>'+ME3.esc(t.objective)+'</td><td>'+t.total+'</td><td>'+t.attempted+'</td><td>'+(t.attempted===0?'Not assessed':(t.mastered===t.total?'Mastered (heuristic)':'In progress'))+'</td></tr>').join('');
    screen().innerHTML=studyHead('Session complete',score.correct+'/'+score.graded)+
      '<div class="score-grid"><div class="metric"><span class="big">'+score.correct+'/'+score.graded+'</span><span class="lbl">correct / graded</span></div>'+
      '<div class="metric"><span class="big">'+(score.pctGraded==null?'—':score.pctGraded+'%')+'</span><span class="lbl">graded accuracy</span></div>'+
      '<div class="metric"><span class="big">'+score.pctFull+'%</span><span class="lbl">full-session score</span></div>'+
      '<div class="metric"><span class="big">'+score.unanswered+'</span><span class="lbl">unanswered</span></div></div>'+
      '<p class="denom">'+ME3.esc(score.denominatorNote)+'</p>'+
      '<div class="card"><h2>Objective breakdown (heuristic, not exam readiness)</h2><div class="table-wrap"><table><thead><tr><th>Objective</th><th>Items</th><th>Attempted</th><th>Status</th></tr></thead><tbody>'+rows+'</tbody></table></div></div>'+
      '<div class="btn-row"><button id="again" class="primary">Retake new attempt</button><button id="toResults" class="ghost">All results</button></div>';
    document.getElementById('again').onclick=()=>c.roundType==='quick'?startQuick():retake(c.mode);
    document.getElementById('toResults').onclick=()=>setMode('results');focusHeading();
  }
  function retake(mode){
    let fn;
    if(mode==='exam')fn=()=>ME3.shuffle(idList(items()));
    else if(mode==='missed')fn=()=>state.activeMissed.slice();
    else fn=()=>ME3.unseenIds(bank,state,idList(items()));
    state.sessions[mode]=null;startOrResume(mode,fn);
  }
  function renderResults(){
    const h=state.history.map(x=>'<tr><td>'+new Date(x.date).toLocaleString()+'</td><td>'+ME3.esc(x.mode)+'</td><td>'+x.correct+'/'+x.graded+'</td><td>'+(x.pctGraded==null?'—':x.pctGraded+'%')+'</td><td>'+x.pctFull+'%</td><td>'+x.unanswered+'</td></tr>').join('');
    const misses=state.historicalMisses.map(id=>{const i=byId[id];return i?'<li>'+ME3.esc(i.objective)+' — '+ME3.esc(i.stem.slice(0,100))+'…</li>':'';}).join('');
    screen().innerHTML=studyHead('Results & history',state.history.length+' attempts')+
      '<div class="card"><p>Active missed: <b>'+state.activeMissed.length+'</b>. Historical misses: <b>'+state.historicalMisses.length+'</b>.</p>'+
      (h?'<div class="table-wrap"><table><thead><tr><th>When</th><th>Mode</th><th>Correct</th><th>Graded %</th><th>Full %</th><th>Unanswered</th></tr></thead><tbody>'+h+'</tbody></table></div>':'<p>No attempts yet.</p>')+
      '<h2>Historical misses (retained)</h2>'+(misses?'<ul>'+misses+'</ul>':'<p>None.</p>')+'</div>';
  }

  // ---------- V7.4 Match: scattered tile board, drag or tap to pair ----------
  let clock = null, clockTimer = null, suppressClick = false, selTile = null, relayoutTimer = null;
  const BEST_KEY = () => bank.storageKey + '-match-best';
  function bestTimes() { try { return JSON.parse(localStorage.getItem(BEST_KEY()) || '{}') || {}; } catch (e) { return {}; } }
  function saveBest(size, ms) { const b = bestTimes(); if (!b[size] || ms < b[size]) { b[size] = ms; try { localStorage.setItem(BEST_KEY(), JSON.stringify(b)); } catch (e) {} return true; } return false; }
  function fmt(ms) { const t = Math.max(0, Math.round(ms / 100)); const m = Math.floor(t / 600), s = Math.floor(t / 10) % 60, d = t % 10; return m + ':' + String(s).padStart(2, '0') + '.' + d; }
  function elapsed() { return clock ? clock.base + (performance.now() - clock.start) : 0; }
  function stopClock() { if (clockTimer) clearInterval(clockTimer); clockTimer = null; }
  function startClock(c) {
    stopClock(); clock = { base: c.elapsedMs || 0, start: performance.now() };
    clockTimer = setInterval(() => { const el = document.getElementById('mclock'); if (!el) { stopClock(); return; } el.textContent = fmt(elapsed()); }, 100);
  }

  function startMatching(size) {
    const seenT = new Set(), seenD = new Set(), order = [];
    for (const id of ME3.shuffle(idList(bank.matching.pairs))) {
      if (order.length >= size) break;
      const p = byId[id], t = String(p.term).trim().toLowerCase(), d = String(p.definition).trim().toLowerCase();
      if (seenT.has(t) || seenD.has(d)) continue;
      seenT.add(t); seenD.add(d); order.push(id);
    }
    const session = ME3.newSession('matching', order);
    session.tiles = ME3.shuffle(order.map(id => 't:' + id).concat(order.map(id => 'd:' + id)));
    session.elapsedMs = 0;
    state.sessions.matching = session;
    save(); renderMatching('board');
  }

  function matchIntro(c) {
    return '<div class="card match-intro"><h2>Match terms to definitions</h2>' +
      '<p>Terms and definitions are scattered on the board. Drag either one onto its pair, or tap one and then the other. Matched pairs disappear. A wrong match adds 1 second.</p>' +
      '<div class="btn-row"><button id="match-six" class="primary">Play 6 pairs</button><button id="match-twelve" class="ghost">Play 12 pairs</button></div>' +
      (c && c.finished ? '' : '') + '</div>';
  }
  function bindStart() {
    const a = document.getElementById('match-six'), b = document.getElementById('match-twelve');
    if (a) a.onclick = () => startMatching(6);
    if (b) b.onclick = () => startMatching(12);
  }

  function renderMatching(focus) {
    const c = cur();
    stopClock(); selTile = null;
    if (!c) {
      screen().innerHTML = studyHead('Match', 'Choose a round') + matchIntro(null) + ME3.sourceLine();
      bindStart(); focusHeading(); return;
    }
    if (!Array.isArray(c.tiles) || c.tiles.length !== c.order.length * 2) c.tiles = ME3.shuffle(c.order.map(id => 't:' + id).concat(c.order.map(id => 'd:' + id)));
    const done = Object.keys(c.matched).length;
    if (c.finished || done === c.order.length) { renderMatchDone(c); return; }
    const tiles = c.tiles.map(key => {
      const side = key[0], id = key.slice(2), p = byId[id], gone = !!c.matched[id];
      const label = side === 't' ? ME3.esc(p.term) : ME3.esc(p.definition);
      return '<button class="mtile ' + (side === 't' ? 'm-term' : 'm-def') + (gone ? ' gone' : '') + '" data-key="' + key + '"' + (gone ? ' disabled aria-hidden="true" tabindex="-1"' : '') +
        ' aria-label="' + (side === 't' ? 'Term: ' : 'Definition: ') + label + '">' + label + '</button>';
    }).join('');
    screen().innerHTML = studyHead('Match', 'Matched ' + done + ' / ' + c.order.length) +
      '<div class="match-bar"><span class="mclock" id="mclock" aria-label="Time">' + fmt(c.elapsedMs || 0) + '</span>' +
      '<span class="mmiss" id="mmiss">Misses ' + c.wrong + '</span><span class="match-bar-gap"></span>' +
      '<button id="match-six" class="ghost">New 6 pairs</button><button id="match-twelve" class="ghost">New 12 pairs</button></div>' +
      '<p class="kbd match-help">Drag a term onto its definition or a definition onto its term, or tap one and then the other. Drag near the top or bottom edge to scroll.</p>' +
      '<div class="mboard" id="mboard">' + tiles + '</div>' +
      '<div id="match-fb" class="match-fb" aria-live="polite"></div>' + ME3.sourceLine();
    bindStart();
    layoutBoard(true);
    screen().querySelectorAll('.mtile:not(.gone)').forEach(bindTile);
    startClock(c);
    if (focus === 'board') screen().querySelector('.mtile:not(.gone)')?.focus({ preventScroll: true });
  }

  function layoutBoard(fresh) {
    const board = document.getElementById('mboard'); if (!board) return;
    const W = board.clientWidth, gap = 12;
    const cols = W >= 1000 ? 4 : W >= 700 ? 3 : W >= 330 ? 2 : 1;
    const cellW = Math.floor((W - gap * (cols - 1)) / cols);
    const tileW = Math.max(120, Math.min(cellW, Math.round(cellW * (cols === 1 ? 1 : 0.86))));
    const tiles = Array.from(board.querySelectorAll('.mtile'));
    tiles.forEach(t => { t.style.width = tileW + 'px'; t.style.transform = ''; });
    let top = 0, maxBottom = 0;
    for (let r = 0; r * cols < tiles.length; r++) {
      const row = tiles.slice(r * cols, r * cols + cols);
      const rowH = Math.max(...row.map(t => t.offsetHeight)) + 18;
      row.forEach((t, i) => {
        if (fresh || !t.dataset.jx) { t.dataset.jx = Math.random().toFixed(3); t.dataset.jy = Math.random().toFixed(3); }
        const x = i * (cellW + gap) + Math.round((cellW - tileW) * +t.dataset.jx);
        const y = top + Math.round((rowH - 18 - t.offsetHeight + 14) * +t.dataset.jy);
        t.style.left = x + 'px'; t.style.top = y + 'px';
        maxBottom = Math.max(maxBottom, y + t.offsetHeight);
      });
      top += rowH + gap;
    }
    board.style.height = (maxBottom + 8) + 'px';
  }
  window.addEventListener('resize', () => { clearTimeout(relayoutTimer); relayoutTimer = setTimeout(() => layoutBoard(false), 120); });

  function dropTargetAt(tile, x, y) {
    const live = el => el !== tile && el.classList && el.classList.contains('mtile') && !el.classList.contains('gone') && !el.classList.contains('matched') && el.dataset.key[0] !== tile.dataset.key[0];
    const hit = document.elementsFromPoint(x, y).find(live);
    if (hit) return hit;
    const r = tile.getBoundingClientRect();
    let best = null, bestArea = 0;
    screen().querySelectorAll('.mtile').forEach(el => {
      if (!live(el)) return;
      const o = el.getBoundingClientRect();
      const w = Math.min(r.right, o.right) - Math.max(r.left, o.left), h = Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top);
      if (w > 0 && h > 0 && w * h > bestArea) { bestArea = w * h; best = el; }
    });
    return bestArea > Math.min(r.width * r.height, 2400) * 0.25 ? best : null;
  }
  function bindTile(tile) {
    let sx = 0, sy = 0, ssx = 0, ssy = 0, lx = 0, ly = 0, dragging = false, over = null, pid = null, raf = 0;
    const EDGE = 80, MAX = 18;
    const place = () => {
      const dx = lx - sx + (window.scrollX - ssx), dy = ly - sy + (window.scrollY - ssy);
      tile.style.transform = 'translate(' + dx + 'px,' + dy + 'px) rotate(1.5deg)';
      const target = dropTargetAt(tile, lx, ly);
      if (over && over !== target) over.classList.remove('drop-over');
      over = target || null; if (over) over.classList.add('drop-over');
    };
    const tick = () => {
      raf = 0; if (!dragging) return;
      const h = window.innerHeight; let v = 0;
      if (ly > h - EDGE) v = Math.ceil(MAX * Math.min(1, (ly - (h - EDGE)) / EDGE));
      else if (ly < EDGE) v = -Math.ceil(MAX * Math.min(1, (EDGE - ly) / EDGE));
      const board = document.getElementById('mboard');
      if (v > 0 && board && board.getBoundingClientRect().bottom <= h - 16) v = 0;
      if (v) { const before = window.scrollY; window.scrollBy(0, v); if (window.scrollY !== before) place(); }
      raf = requestAnimationFrame(tick);
    };
    const stopScroll = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
    tile.addEventListener('pointerdown', e => {
      if (e.button !== 0 || tile.classList.contains('gone')) return;
      sx = lx = e.clientX; sy = ly = e.clientY; ssx = window.scrollX; ssy = window.scrollY; dragging = false; pid = e.pointerId;
      try { tile.setPointerCapture(pid); } catch (err) {}
    });
    tile.addEventListener('pointermove', e => {
      if (pid !== e.pointerId) return;
      lx = e.clientX; ly = e.clientY;
      if (!dragging && Math.hypot(lx - sx, ly - sy) > 6) { dragging = true; tile.classList.add('dragging'); clearSel(); if (!raf) raf = requestAnimationFrame(tick); }
      if (!dragging) return;
      place();
    });
    const end = e => {
      if (pid !== e.pointerId) return; pid = null;
      stopScroll();
      if (!dragging) return;
      suppressClick = true; setTimeout(() => { suppressClick = false; }, 0);
      tile.classList.remove('dragging');
      const target = over; if (over) over.classList.remove('drop-over'); over = null;
      dragging = false;
      if (target && e.type === 'pointerup') attempt(tile, target, true);
      else { tile.classList.add('snap'); tile.style.transform = ''; setTimeout(() => tile.classList.remove('snap'), 220); }
    };
    tile.addEventListener('pointerup', end);
    tile.addEventListener('pointercancel', end);
    tile.addEventListener('lostpointercapture', e => { if (pid === e.pointerId) end(e); });
    tile.addEventListener('click', () => {
      if (suppressClick) { suppressClick = false; return; }
      tapSelect(tile);
    });
  }
  function clearSel() { if (selTile) selTile.classList.remove('sel'); selTile = null; }
  function tapSelect(tile) {
    if (tile.classList.contains('gone')) return;
    if (!selTile) { selTile = tile; tile.classList.add('sel'); return; }
    if (selTile === tile) { clearSel(); return; }
    if (selTile.dataset.key[0] === tile.dataset.key[0]) { selTile.classList.remove('sel'); selTile = tile; tile.classList.add('sel'); return; }
    const a = selTile; clearSel(); attempt(a, tile, false);
  }
  function attempt(a, b, dragged) {
    const c = cur(); if (!c) return;
    c.tries++;
    const idA = a.dataset.key.slice(2), idB = b.dataset.key.slice(2);
    const fb = document.getElementById('match-fb');
    if (idA === idB) {
      c.matched[idA] = true;
      [a, b].forEach(t => { t.classList.add('matched'); t.disabled = true; t.setAttribute('aria-hidden', 'true'); });
      if (dragged) a.style.transform = '';
      setTimeout(() => [a, b].forEach(t => { t.classList.remove('matched'); t.classList.add('gone'); t.tabIndex = -1; }), 320);
      const p = byId[idA];
      fb.innerHTML = '<div class="mfb ok"><strong>' + ME3.esc(p.term) + '</strong> ' + ME3.keyMarkup(p.definition, p.hy) + '</div>';
    } else {
      c.wrong++;
      if (clock) clock.base += 1000;
      [a, b].forEach(t => { t.classList.remove('wrong'); void t.offsetWidth; t.classList.add('wrong'); });
      setTimeout(() => [a, b].forEach(t => t.classList.remove('wrong')), 520);
      if (dragged) { a.classList.add('snap'); a.style.transform = ''; setTimeout(() => a.classList.remove('snap'), 220); }
      fb.innerHTML = '<div class="mfb bad">Not a match, +1 second.</div>';
    }
    c.elapsedMs = Math.round(elapsed());
    const done = Object.keys(c.matched).length;
    const pill = screen().querySelector('.score-pill'); if (pill) pill.textContent = 'Matched ' + done + ' / ' + c.order.length;
    const miss = document.getElementById('mmiss'); if (miss) miss.textContent = 'Misses ' + c.wrong;
    if (done === c.order.length) {
      stopClock(); c.finished = true; save();
      setTimeout(() => renderMatchDone(c), 420);
      return;
    }
    save();
    const next = screen().querySelector('.mtile:not(.gone):not(.matched)'); if (!dragged && next && document.activeElement && document.activeElement.disabled) next.focus({ preventScroll: true });
  }
  function renderMatchDone(c) {
    stopClock();
    const ms = c.elapsedMs || 0, size = c.order.length;
    const isBest = saveBest(size, ms), best = bestTimes()[size];
    screen().innerHTML = studyHead('Match', 'Matched ' + size + ' / ' + size) +
      '<div class="card match-done"><h2>All matched</h2>' +
      '<div class="score-grid"><div class="metric"><span class="big">' + fmt(ms) + '</span><span class="lbl">your time' + (isBest ? ', new best' : '') + '</span></div>' +
      '<div class="metric"><span class="big">' + c.wrong + '</span><span class="lbl">misses</span></div>' +
      '<div class="metric"><span class="big">' + (best ? fmt(best) : '—') + '</span><span class="lbl">best for ' + size + ' pairs</span></div></div>' +
      '<div class="btn-row"><button id="match-again" class="primary">Play again</button><button id="match-six" class="ghost">6 pairs</button><button id="match-twelve" class="ghost">12 pairs</button></div></div>' + ME3.sourceLine();
    bindStart();
    document.getElementById('match-again').onclick = () => startMatching(size);
    focusHeading();
  }

  function doExport(){const b=new Blob([ME3.exportState(bank,state)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=(bank.deckId||'practice')+'-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
  function exportBackup(){let raw='';try{raw=localStorage.getItem(bank.storageKey+'-invalid-backup')||'';}catch(e){}const b=new Blob([raw||'No backup available.'],{type:'text/plain'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=(bank.deckId||'practice')+'-invalid-backup.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
  function doImport(e){const f=e.target.files[0];if(!f)return;const r=new FileReader();
    r.onload=()=>{let next;try{next=ME3.importState(bank,r.result);}catch(err){banner('Import failed, nothing changed: '+err.message);e.target.value='';return;}
      state=next;save();refreshNav();shell();
      if(state.activeMode==='matching')renderMatching(true);
      else if(state.sessions[state.activeMode]&&!state.sessions[state.activeMode].finished)renderQuestion();
      else if(state.activeMode==='results')renderResults();else home();
      banner('Progress imported.');e.target.value='';};r.readAsText(f);}
  function doReset(){
    try{localStorage.removeItem(bank.storageKey);}catch(e){}
    state=ME3.freshState(bank);save();shell();home();document.querySelector('#admin > summary').focus();banner('Deck reset. Ready to study.');}

  ME3.guardSpace(App.onSpace,questionReady);
  ME3.getBank().then(b=>{
    bank=b;state=ME3.loadState(bank);byId=ME3.indexById(bank);ME3.addKeyTerms(hasPairs()?bank.matching.pairs.map(p=>p.term):[]);shell();
    const m=state.activeMode;
    if(m==='matching'&&hasPairs())renderMatching(true);
    else if(m!=='matching'&&state.sessions[m]&&!state.sessions[m].finished)renderQuestion();
    else if(m==='results')renderResults();else home();
  }).catch(e=>{root.innerHTML='<section class="card"><h2>Bank failed to load</h2><p>'+ME3.esc(e.message)+'</p></section>';});
})();
