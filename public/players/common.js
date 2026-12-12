/* Shared runtime, v2. Atomic state validation/recovery, per-mode sessions, stable IDs.
   MNU Study Hub port of the OB Exam 3 runtime. Hub changes: bank-driven key terms and source line,
   bowtie items in the exam pool, and a progress bridge (ME3.hubTouch) for the hub date tracker. */
(function () {
  'use strict';
  const W = window;
  W.ME3 = {};

  ME3.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

  // V7.2 high yield: escape the text, then wrap the listed key phrases in <mark>.
  // Phrases are matched case-insensitively and never inside an escaped entity.
  ME3.hyMarkup = function (text, phrases) {
    const raw = String(text == null ? '' : text);
    const list = (phrases || []).filter(p => typeof p === 'string' && p.trim()).slice()
      .sort((a, b) => b.length - a.length);
    if (!list.length) return ME3.esc(raw);
    const lower = raw.toLowerCase();
    let ranges = [];
    for (const phrase of list) {
      const needle = phrase.toLowerCase();
      let at = lower.indexOf(needle);
      while (at !== -1) { ranges.push([at, at + needle.length]); at = lower.indexOf(needle, at + needle.length); }
    }
    if (!ranges.length) return ME3.esc(raw);
    ranges.sort((a, b) => a[0] - b[0]);
    const merged = [];
    for (const range of ranges) {
      const last = merged[merged.length - 1];
      if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
      else merged.push(range.slice());
    }
    let out = '', pos = 0;
    for (const [start, end] of merged) {
      out += ME3.esc(raw.slice(pos, start)) + '<mark class="hy">' + ME3.esc(raw.slice(start, end)) + '</mark>';
      pos = end;
    }
    return out + ME3.esc(raw.slice(pos));
  };
  ME3.hyBadge = function (item, extra) {
    if (!item || !item.highYield) return '';
    return '<span class="hy-badge">' + (extra ? ME3.esc(extra) + ' ' : '') + 'High yield</span>';
  };


  // V7.4: one plain source line instead of file references.
  ME3.SOURCE_TEXT = 'Class slides and Jeopardy';
  ME3.sourceLine = () => '<p class="src-line"><span class="src-k">Source</span> ' + ME3.SOURCE_TEXT + '</p>';

  // V7.4: key topic markup for rationales. High yield phrases get a highlight,
  // key terms, acronyms and numbers with units get bold.
  ME3.keyTerms = ['postpartum hemorrhage','uterine atony','fundal massage','fundus','oxytocin','hypovolemia','preeclampsia',
    'magnesium sulfate','RhoGAM','Rh immune globulin','hypoglycemia','hyperbilirubinemia','jaundice','surfactant','phototherapy',
    'lochia rubra','lochia serosa','lochia alba','boggy','baby blues','postpartum depression','postpartum psychosis',
    'conduction','convection','radiation','evaporation','brown adipose tissue','caput succedaneum','cephalohematoma',
    'vitamin K','erythromycin','Apgar','retained placenta','endometritis','mastitis','thrombophlebitis','REEDA','BUBBLEEE'];
  ME3.addKeyTerms = function (list) {
    const seen = new Set(ME3.keyTerms.map(t => t.toLowerCase()));
    (list || []).forEach(t => { t = String(t || '').trim(); if (t.length >= 3 && t.length <= 40 && !seen.has(t.toLowerCase())) { seen.add(t.toLowerCase()); ME3.keyTerms.push(t); } });
  };
  ME3.keyMarkup = function (text, phrases) {
    const raw = String(text == null ? '' : text);
    const lower = raw.toLowerCase();
    const ranges = [];
    const add = (a, b, kind) => { if (b > a) ranges.push([a, b, kind]); };
    (phrases || []).filter(p => typeof p === 'string' && p.trim()).forEach(p => {
      const n = p.toLowerCase(); let at = lower.indexOf(n);
      while (at !== -1) { add(at, at + n.length, 2); at = lower.indexOf(n, at + n.length); }
    });
    const wordAt = (a, b) => (a === 0 || !/[a-z0-9]/i.test(raw[a - 1])) && (b >= raw.length || !/[a-z0-9]/i.test(raw[b]));
    ME3.keyTerms.forEach(t => {
      const n = t.toLowerCase(); let at = lower.indexOf(n);
      while (at !== -1) { if (wordAt(at, at + n.length)) add(at, at + n.length, 1); at = lower.indexOf(n, at + n.length); }
    });
    const res = [
      /\b\d+(?:\.\d+)?(?:\s?(?:to|and|or)\s?\d+(?:\.\d+)?)?\s?(?:mL|L|hours?|hrs?|days?|weeks?|months?|minutes?|min|seconds?|percent|%|mg|mcg|g|kg|lb|beats|bpm|breaths|mm\s?Hg|°F|°C|units?)(?![a-z])/gi,
      /\b(?:days?|weeks?|months?|hours?)\s\d+(?:\s?(?:to|and)\s?\d+)?\b/gi,
      /\b[A-Z][A-Z0-9]{1,}(?:'s)?\b/g
    ];
    res.forEach(re => { let m; while ((m = re.exec(raw))) add(m.index, m.index + m[0].length, 1); });
    if (!ranges.length) return ME3.esc(raw);
    ranges.sort((a, b) => b[2] - a[2] || a[0] - b[0] || (b[1] - b[0]) - (a[1] - a[0]));
    const kept = [];
    for (const r of ranges) if (!kept.some(k => r[0] < k[1] && k[0] < r[1])) kept.push(r);
    kept.sort((a, b) => a[0] - b[0]);
    let out = '', pos = 0;
    for (const [a, b, kind] of kept) {
      out += ME3.esc(raw.slice(pos, a)) + (kind === 2 ? '<mark class="hy">' : '<strong class="key">') + ME3.esc(raw.slice(a, b)) + (kind === 2 ? '</mark>' : '</strong>');
      pos = b;
    }
    return out + ME3.esc(raw.slice(pos));
  };

  // Light / Dark / System. The pre-paint script in the page head owns storage and OS tracking
  // (window.__mnuTheme); this only wires the player's theme button to it.
  ME3.initTheme = function () {
    const doc=W.document, T=W.__mnuTheme, ORDER=['system','light','dark'], NAME={system:'System',light:'Light',dark:'Dark'};
    const pref=()=>{ if(T)return T.pref(); try{ const t=W.localStorage.getItem('me3-theme'); return t==='light'||t==='dark'?t:'system'; }catch(e){ return 'system'; } };
    const set=p=>{ if(T)return T.set(p); try{W.localStorage.setItem('me3-theme',p);}catch(e){}
      const dark=p==='dark'||(p==='system'&&W.matchMedia&&W.matchMedia('(prefers-color-scheme: dark)').matches);
      doc.documentElement.setAttribute('data-theme',dark?'dark':'light'); };
    const b=doc.getElementById('theme-btn'); if(!b)return;
    const label=()=>{ const p=pref(), next=ORDER[(ORDER.indexOf(p)+1)%3];
      b.textContent=b.classList.contains('theme-btn')?NAME[p]:'Theme: '+NAME[p];
      b.setAttribute('aria-label','Theme: '+NAME[p]+'. Switch to '+NAME[next]); b.dataset.pref=p; };
    b.onclick=()=>{ const p=pref(); set(ORDER[(ORDER.indexOf(p)+1)%3]); label(); };
    if(!ME3._themeSync){ ME3._themeSync=true; doc.addEventListener('mnu-theme',()=>{ const x=doc.getElementById('theme-btn'); if(x&&x===b)label(); else if(x)ME3.initTheme(); }); }
    label();
  };

  ME3.getBank = async function () {
    const inline = document.getElementById('bank-inline');
    if (inline && inline.textContent.trim()) return ME3.hubPrepare(JSON.parse(inline.textContent));
    try { const r = await fetch('data/bank.json', { cache:'no-store' }); if (!r.ok) throw new Error('HTTP '+r.status); return await r.json(); }
    catch (e) { throw new Error('Could not load bank data. '+e.message); }
  };

  ME3.flatten = bank => (bank.exam ? (bank.exam.mcq||[]).concat(bank.exam.sata||[], bank.exam.bowtie||[], bank.exam.match||[], bank.exam.fill||[], bank.exam.numeric||[]) : (bank.quiz.mcq||[]).concat(bank.quiz.sata||[]));

  // Hub bridge. The hub home page reads 'mnu-hub-progress' for last studied and best score.
  ME3.HUB_KEY = 'mnu-hub-progress';
  ME3.hubPrepare = function (bank) {
    for (const item of ME3.flatten(bank)) {
      item.objective ||= item.topic || (Array.isArray(item.objectives) ? item.objectives.join(', ') : '') || '';
      if (item.type !== 'BOWTIE' || !item.parts?.length) continue;
      item.groups = item.parts.map(part => ({
        key: part.id, label: part.label, prompt: part.prompt, pick: part.correctOptionIds.length
      }));
      item.options = item.parts.flatMap(part => part.options.map(option => ({ ...option, group: part.id })));
      item.correctOptionIds = item.parts.flatMap(part => part.correctOptionIds);
    }
    ME3.hubBank = bank;
    const hub = bank.hub || {};
    if (Array.isArray(bank.keyTerms)) ME3.keyTerms = bank.keyTerms.slice();
    else if (hub.classSlug && hub.classSlug !== 'maternal-health') ME3.keyTerms = [];
    ME3.SOURCE_TEXT = bank.sourceText || hub.sourceText || ME3.SOURCE_TEXT;
    return bank;
  };
  ME3.hubTouch = function (score) {
    const bank = ME3.hubBank; if (!bank || !bank.hub || !bank.hub.id) return;
    try {
      const all = JSON.parse(W.localStorage.getItem(ME3.HUB_KEY) || '{}') || {};
      const e = all[bank.hub.id] || {};
      e.lastStudied = new Date().toISOString();
      if (score) {
        const kind = bank.exam ? 'practiceBest' : 'termsBest';
        const pct = score.mode === 'exam' ? score.pctFull : (score.mode === 'quiz' ? score.pctGraded : null);
        if (typeof pct === 'number' && (typeof e[kind] !== 'number' || pct > e[kind])) e[kind] = pct;
      }
      all[bank.hub.id] = e;
      W.localStorage.setItem(ME3.HUB_KEY, JSON.stringify(all));
    } catch (err) {}
  };
  ME3.indexById = function (bank) {
    const m = {};
    ME3.flatten(bank).forEach(i => m[i.id]=i);
    (bank.matching?bank.matching.pairs:[]).forEach(i => m[i.id]=i);
    (bank.flashcards||[]).forEach(i => m[i.id]=i);
    return m;
  };

  const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
  const isInt = x => Number.isInteger(x);
  const isBool = x => typeof x === 'boolean';

  ME3.validateState = function (bank, s) {
    const errors = [];
    const byId = ME3.indexById(bank);
    const quizIds = new Set(ME3.flatten(bank).map(i=>i.id));
    const cardIds = new Set((bank.flashcards||[]).map(c=>c.id));
    const pairIds = new Set((bank.matching?bank.matching.pairs:[]).map(p=>p.id));
    const sessionModes = bank.exam ? ['exam','missed','unseen','matching'] : ['quiz','quizMissed','quizUnseen'];
    const allowedModes = sessionModes.concat(['cards','results','home']);
    const fail = msg => errors.push(msg);

    if (!isObj(s)) return { ok:false, errors:['state is not an object'] };
    const REQUIRED=['schema','deckId','settings','history','performance','activeMissed','historicalMisses','quizActiveMissed','quizHistoricalMisses','sessions','activeMode'];
    if(bank.flashcards)REQUIRED.push('flash');
    REQUIRED.forEach(k=>{ if(!(k in s)) fail('missing mandatory field '+k); });
    if (s.schema !== 4) fail('schema mismatch');
    if (s.deckId !== bank.deckId) fail('deckId mismatch');
    if (!isObj(s.settings)) fail('settings missing');
    else {
      if (!isObj(s.settings.mastery) || !isInt(s.settings.mastery.minCorrect) || s.settings.mastery.minCorrect<1 || s.settings.mastery.minCorrect>9) fail('invalid mastery.minCorrect');
      if (!isObj(s.settings.mastery) || !isInt(s.settings.mastery.consecutive) || s.settings.mastery.consecutive<1 || s.settings.mastery.consecutive>9) fail('invalid mastery.consecutive');
      if (!isBool(s.settings.twoCorrectRemoval)) fail('invalid twoCorrectRemoval');
    }
    if (!Array.isArray(s.history)) fail('history not array');
    else {
      const ids = new Set();
      s.history.forEach((h,i) => {
        if (!isObj(h) || typeof h.id!=='string' || !h.id) fail('history['+i+'] invalid id');
        else if (ids.has(h.id)) fail('duplicate attempt id'); else ids.add(h.id);
        if (!isObj(h) || isNaN(Date.parse(h.date))) fail('history['+i+'] invalid date');
        ['sessionSize','graded','correct','unanswered','pctFull'].forEach(k => { if (!isObj(h)||!isInt(h[k])||h[k]<0) fail('history['+i+'].'+k); });
        if (isObj(h)) {
          if(h.graded>h.sessionSize) fail('history['+i+'] graded exceeds sessionSize');
          if(h.correct>h.graded) fail('history['+i+'] correct exceeds graded');
          if(h.unanswered!==h.sessionSize-h.graded) fail('history['+i+'] unanswered inconsistent');
          if(h.pctFull>100) fail('history['+i+'] pctFull out of range');
        }
        if (!isObj(h) || !(h.pctGraded===null || (isInt(h.pctGraded)&&h.pctGraded>=0&&h.pctGraded<=100))) fail('history['+i+'].pctGraded');
        if (!isObj(h) || !sessionModes.includes(h.mode)) fail('history['+i+'].mode');
      });
    }
    if (!isObj(s.performance)) fail('performance not object');
    else Object.keys(s.performance).forEach(id => {
      if (!quizIds.has(id)) { fail('performance unknown id '+id); return; }
      const p = s.performance[id];
      if (!isObj(p) || !isInt(p.attempts) || p.attempts<0) fail('performance '+id+' attempts');
      else if (!isInt(p.correct) || p.correct<0 || p.correct>p.attempts) fail('performance '+id+' correct');
      if (!isObj(p) || !isInt(p.streak) || p.streak<0 || p.streak>p.attempts) fail('performance '+id+' streak exceeds attempts');
      if (!isObj(p) || !Array.isArray(p.lastResults) || p.lastResults.length>9 || !p.lastResults.every(isBool)) fail('performance '+id+' lastResults');
    });
    ['activeMissed','historicalMisses','quizActiveMissed','quizHistoricalMisses'].forEach(k => {
      if (s[k] !== undefined) {
        if (!Array.isArray(s[k])) fail(k+' not array');
        else {
          const seen = new Set();
          s[k].forEach(id => { if (!quizIds.has(id)) fail(k+' unknown id '+id); if (seen.has(id)) fail(k+' duplicate '+id); seen.add(id); });
        }
      }
    });
    if (!isObj(s.sessions)) fail('sessions not object');
    else {
      Object.keys(s.sessions).forEach(mode => {
        if (!sessionModes.includes(mode)) { fail('unknown session mode '+mode); return; }
        const c = s.sessions[mode];
        if (c === null) return;
        if (!isObj(c)) { fail('session '+mode+' invalid'); return; }
        if (c.mode !== mode) fail('session '+mode+' mode mismatch');
        const idPool = mode==='matching' ? pairIds : quizIds;
        if (!Array.isArray(c.order) || c.order.length===0) fail('session '+mode+' has empty order');
        else {
          const seen = new Set();
          c.order.forEach(id => { if (!idPool.has(id)) fail('session '+mode+' unknown id '+id); if (seen.has(id)) fail('session '+mode+' duplicate id'); seen.add(id); });
          if (!isInt(c.index) || c.index<0 || c.index>=c.order.length) fail('session '+mode+' index out of range');
        }
        ['responses','graded','outcomes','viewed'].forEach(k => {
          if (!isObj(c[k])) { fail('session '+mode+'.'+k+' not object'); return; }
          Object.keys(c[k]).forEach(id => {
            if (!c.order.includes(id)) fail('session '+mode+'.'+k+' foreign id '+id);
            if (k==='responses') { if (!ME3.validResponse(byId[id], c[k][id], !c.graded?.[id])) fail('session '+mode+' bad option id'); }
            else if (!isBool(c[k][id])) fail('session '+mode+'.'+k+' not boolean');
          });
        });
        if (!isBool(c.finished)) fail('session '+mode+' finished flag');
        if (mode==='matching') {
          if (!isObj(c.matched) || !Object.keys(c.matched).every(id=>pairIds.has(id))) fail('matching matched ids');
          if (!isInt(c.tries) || c.tries<0 || !isInt(c.wrong) || c.wrong<0) fail('matching counters');
          if (![null].concat(Array.from(pairIds)).includes(c.selT) || ![null].concat(Array.from(pairIds)).includes(c.selD)) fail('matching selection');
        }
      });
      if (!allowedModes.includes(s.activeMode)) fail('invalid activeMode');
      else if (sessionModes.includes(s.activeMode) && !isObj(s.sessions)) fail('invalid sessions');
    }
    if (bank.flashcards) {
      const f = s.flash;
      if (!isObj(f)) fail('flash missing');
      else {
        if (!Array.isArray(f.order) || f.order.length===0 || !f.order.every(id=>cardIds.has(id)) || new Set(f.order).size!==f.order.length) fail('flash order');
        else if (!isInt(f.index) || f.index<0 || f.index>=f.order.length) fail('flash index');
        if (!['all','missed','unseen','highYield'].includes(f.filter)) fail('flash filter');
        if (typeof f.topic!=='string') fail('flash topic');
        if (!isBool(f.flipped)) fail('flash flipped');
        if (!isObj(f.ratings) || !Object.keys(f.ratings).every(id=>cardIds.has(id)&&['got','missed'].includes(f.ratings[id]))) fail('flash ratings');
        if (!isObj(f.seen) || !Object.keys(f.seen).every(id=>cardIds.has(id)&&isBool(f.seen[id]))) fail('flash seen');
      }
    }
    // V3-02: cross-field relational consistency.Derived outcomes, performance counters and
    // review queues must all agree with the stored session responses.
    const derived={};
    const missQueue = bank.exam ? 'activeMissed' : 'quizActiveMissed';
    Object.keys(isObj(s.sessions)?s.sessions:{}).forEach(mode=>{
      const c=s.sessions[mode];
      if(!c||mode==='matching')return;
      c.order.forEach(id=>{
        if(!c.graded[id])return;
        const it=byId[id]; if(!it)return;
        const outcome = ME3.grade(it, c.responses[id] || []);
        if(c.outcomes[id]!==outcome)fail('outcome inconsistent with response for '+id);
        derived[id]=derived[id]||{attempts:0,correct:0};
        derived[id].attempts++;
        if(outcome)derived[id].correct++;
        else if(!s[missQueue].includes(id)){
          // V5 DELTA-01: old session misses remain valid after commit clears remediation.
          const p=s.performance[id];
          const removalThreshold=s.settings.twoCorrectRemoval?2:1;
          if(!p || !isInt(p.streak) || p.streak<removalThreshold)fail('miss queue missing graded miss '+id);
        }
      });
    });
    Object.keys(derived).forEach(id=>{
      const p=s.performance[id];
      if(!p){fail('performance missing for graded item '+id);return;}
      if(p.attempts<derived[id].attempts)fail('performance attempts below graded count '+id);
      if(p.correct<derived[id].correct)fail('performance correct below graded correct '+id);
      let trailing=0;
      for(let i=p.lastResults.length-1;i>=0&&p.lastResults[i];i--)trailing++;
    });
    Object.keys(isObj(s.performance)?s.performance:{}).forEach(id=>{
      const p=s.performance[id];
      if(!isObj(p)||!Array.isArray(p.lastResults))return;
      let trailing=0;
      for(let i=p.lastResults.length-1;i>=0&&p.lastResults[i];i--)trailing++;
      if(p.lastResults.length>=p.attempts && p.streak!==trailing)fail('streak inconsistent with lastResults '+id);
    });
    return { ok:errors.length===0, errors };
  };

  ME3.migrate = function (bank, raw) {
    if (!isObj(raw)) return raw;
    if (!raw.sessions && raw.current) {
      const mode = raw.current.mode;
      raw.sessions = {};
      const allowed = bank.exam ? ['exam','missed','unseen','matching'] : ['quiz','quizMissed','quizUnseen'];
      allowed.forEach(m => raw.sessions[m] = null);
      if (allowed.includes(mode)) { raw.sessions[mode] = raw.current; raw.activeMode = mode; }
      delete raw.current;
    }
    if (!raw.sessions) raw.sessions = {};
    if (!allowedFor(bank).includes(raw.activeMode)) raw.activeMode = allowedFor(bank)[0];
    if (!raw.quizActiveMissed) raw.quizActiveMissed = [];
    if (!raw.quizHistoricalMisses) raw.quizHistoricalMisses = [];
    return raw;
  };
  function allowedFor(bank) { return bank.exam ? ['exam','missed','unseen','matching'] : ['cards','quiz','quizMissed','quizUnseen','results']; }

  // An obsolete card quiz should not invalidate the rest of a deck's progress.
  function restoreCardQuiz(saved, kind, cardIds) {
    if (!isObj(saved) || saved.kind !== kind || !Array.isArray(saved.order) ||
        !isInt(saved.index) || saved.index < 0 || saved.index > saved.order.length ||
        new Set(saved.order).size !== saved.order.length ||
        !isObj(saved.options) || !isObj(saved.answers)) return null;
    const options = Object.create(null), answers = Object.create(null);
    for (const id of saved.order) {
      if (!cardIds.has(id)) return null;
      const choices = saved.options[id];
      if (!Array.isArray(choices) || choices.length > 4 || !choices.includes(id) ||
          new Set(choices).size !== choices.length || !choices.every(choice => cardIds.has(choice))) return null;
      options[id] = choices.slice();
      if (!Object.hasOwn(saved.answers, id)) continue;
      const answer = saved.answers[id];
      if (!isObj(answer) || !choices.includes(answer.picked)) return null;
      answers[id] = { picked: answer.picked, ok: answer.picked === id };
    }
    return { kind, order: saved.order.slice(), index: saved.index, options, answers };
  }

  // Recompute derived fields so the exact object used by shell/render is internally consistent.
  ME3.normalizeState = function (bank, s) {
    const byId = ME3.indexById(bank);
    if (bank.flashcards) {
      const cardIds = new Set(bank.flashcards.map(card => card.id));
      s.cardQuizzes = {
        term: restoreCardQuiz(s.cardQuizzes?.term, 'term', cardIds),
        def: restoreCardQuiz(s.cardQuizzes?.def, 'def', cardIds)
      };
    }
    Object.keys(s.sessions || {}).forEach(mode => {
      const c = s.sessions[mode]; if (!c) return;
      Object.keys(c.graded || {}).forEach(id => {
        const it = byId[id]; if (!it) return;
        c.outcomes[id] = ME3.grade(it, c.responses[id] || []);
      });
    });
    Object.keys(s.performance || {}).forEach(id => {
      const p = s.performance[id];
      p.correct = Math.min(p.correct, p.attempts);
      // V3-05: keep the full validated streak.A shortened lastResults ledger never erases
      // a legitimate consecutive run that the strict validator already confirmed.
      p.streak = Math.min(p.streak, p.attempts);
    });
    (s.history || []).forEach(h => {
      h.graded = Math.min(h.graded, h.sessionSize);
      h.correct = Math.min(h.correct, h.graded);
      h.unanswered = h.sessionSize - h.graded;
      h.pctFull = h.sessionSize ? Math.round(h.correct / h.sessionSize * 100) : 0;
      h.pctGraded = h.graded ? Math.round(h.correct / h.graded * 100) : null;
    });
    return s;
  };

  ME3.freshState = function (bank) {
    const s = { schema:4, deckId:bank.deckId,
      settings:{ twoCorrectRemoval:true, mastery:{ minCorrect:3, consecutive:2 } },
      history:[], performance:{}, activeMissed:[], historicalMisses:[],
      quizActiveMissed:[], quizHistoricalMisses:[], sessions:{}, activeMode: bank.exam?'exam':'cards' };
    (bank.exam?['exam','missed','unseen','matching']:['quiz','quizMissed','quizUnseen']).forEach(m=>s.sessions[m]=null);
    if (bank.flashcards) {
      s.flash={ order:bank.flashcards.map(c=>c.id), index:0, filter:'all', topic:'all', flipped:false, ratings:{}, seen:{} };
      s.cardQuizzes={ term:null, def:null };
    }
    return s;
  };

  ME3.loadState = function (bank) {
    const fresh = ME3.freshState(bank);
    let raw;
    try { raw = W.localStorage.getItem(bank.storageKey); }
    catch (e) { fresh.storageError='localStorage unavailable: '+e.message; return fresh; }
    if (!raw) return fresh;
    try {
      const parsed = ME3.migrate(bank, JSON.parse(raw));
      const pre = ME3.validateState(bank, parsed);
      if (!pre.ok) throw new Error(pre.errors.slice(0,3).join('; '));
      ME3.normalizeState(bank, parsed);
      const v = ME3.validateState(bank, parsed);
      if (!v.ok) throw new Error(v.errors.slice(0,3).join('; '));
      return parsed;
    } catch (e) {
      try { W.localStorage.setItem(bank.storageKey+'-invalid-backup', raw); } catch (e2) {}
      fresh.storageError='Saved state was invalid and was ignored. A backup was kept. Details: '+e.message;
      fresh.recoveryAvailable=true;
      return fresh;
    }
  };

  ME3.saveState = function (bank, state) {
    const v = ME3.validateState(bank, state);
    if (!v.ok) return { ok:false, error:'Refusing to save invalid state: '+v.errors.slice(0,2).join('; ') };
    try { W.localStorage.setItem(bank.storageKey, JSON.stringify(state)); return { ok:true }; }
    catch (e) { return { ok:false, error:'Could not save progress: '+e.message }; }
  };

  ME3.exportState = (bank,state) => JSON.stringify({ format:'maternal-exam3-progress', version:4, deckId:bank.deckId, exportedAt:new Date().toISOString(), state }, null, 2);

  ME3.importState = function (bank, text) {
    let data;
    try { data = JSON.parse(text); } catch (e) { throw new Error('File is not valid JSON.'); }
    if (!data || data.format!=='maternal-exam3-progress') throw new Error('Not a maternal-exam3 progress file.');
    if (data.version!==4) throw new Error('Unsupported progress version. This deck requires version 4.');
    if (data.deckId!==bank.deckId) throw new Error('Wrong deck: this file belongs to "'+data.deckId+'".');
    const migrated = ME3.migrate(bank, data.state);
    const pre = ME3.validateState(bank, migrated);
    if (!pre.ok) throw new Error('Invalid progress structure; nothing was changed. ' + pre.errors.slice(0,4).join('; '));
    const state = ME3.normalizeState(bank, migrated);
    const v = ME3.validateState(bank, state);
    if (!v.ok) throw new Error('Invalid progress structure; nothing was changed. '+v.errors.slice(0,4).join('; '));
    return state;
  };

  ME3.newSession = function (mode, order) {
    if (!Array.isArray(order) || order.length===0) return null;
    return { mode, order:order.slice(), index:0, responses:{}, graded:{}, outcomes:{}, viewed:{},
      startedAt:new Date().toISOString(), finished:false,
      ...(mode==='matching'?{ matched:{}, tries:0, wrong:0, selT:null, selD:null }:{}) };
  };
  ME3.setViewed = (state,id) => { const c=state.sessions[state.activeMode]; if(c) c.viewed[id]=true; };
  ME3.isGraded = (state,id) => { const c=state.sessions[state.activeMode]; return !!(c&&c.graded[id]); };

  ME3.isWritten = item => item.type === 'FILL' || item.type === 'NUMERIC';
  ME3.validResponse = function (item, values, allowDraft = false) {
    if (!item || !Array.isArray(values)) return false;
    if (ME3.isWritten(item)) return values.length === 1 && typeof values[0] === 'string' && values[0].length <= 500;
    if (item.type === 'MATCH' && values.length !== item.premises.length) return false;
    return values.every(id => (allowDraft && item.type === 'MATCH' && id === '') ||
      item.options?.some(option => option.id === id));
  };

  ME3.matchChoiceOrder = function (session, item) {
    const ids = item.options.map(option => option.id);
    if (!isObj(session.matchChoices)) session.matchChoices = {};
    const saved = session.matchChoices[item.id];
    const isDiagonal = order => item.premises.every((premise, index) => premise.correctOptionId === order[index]);
    if (Array.isArray(saved) && saved.length === ids.length && new Set(saved).size === ids.length &&
        saved.every(id => ids.includes(id)) && (ids.length < 2 || !isDiagonal(saved))) return saved;
    const order = ME3.shuffle(ids);
    if (order.length > 1 && isDiagonal(order)) {
      const first = order.shift();
      order.push(first);
    }
    session.matchChoices[item.id] = order;
    return order;
  };

  const normalizeAnswer = answer => answer.trim().replace(/\s+/g, ' ').toLowerCase();
  ME3.grade = function (item, values) {
    const answer = values[0]?.trim() || '';
    if (item.type === 'FILL') return item.acceptedAnswers.some(value => normalizeAnswer(value) === normalizeAnswer(answer));
    if (item.type === 'NUMERIC') return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(answer) && Number(answer) === item.answer;
    if (item.type === 'MATCH') return item.premises.every((premise, index) => premise.correctOptionId === values[index]);
    const correct = (item.correctOptionIds || [item.correctOptionId]).slice().sort();
    const picked = values.slice().sort();
    return correct.length === picked.length && correct.every((value, index) => value === picked[index]);
  };

  ME3.commit = function (state, item, selectedIds, queueName) {
    const c = state.sessions[state.activeMode];
    if (!c || c.graded[item.id]) return { ok:false, reason:'Already graded' };
    if (!selectedIds || !selectedIds.length) return { ok:false, reason:'Select an answer first' };
    if (!ME3.validResponse(item, selectedIds)) return { ok:false, reason:'Complete every answer before submitting.' };
    const outcome = ME3.grade(item, selectedIds);
    c.responses[item.id]=selectedIds.slice(); c.graded[item.id]=true; c.outcomes[item.id]=outcome;
    const p = state.performance[item.id] || { attempts:0, correct:0, streak:0, lastResults:[] };
    p.attempts++; p.lastResults.push(outcome); if(p.lastResults.length>9)p.lastResults.shift();
    if(outcome){p.correct++;p.streak=(p.streak||0)+1;} else {p.streak=0;}
    state.performance[item.id]=p;
    const missQ=queueName||'activeMissed', histQ=queueName==='quizActiveMissed'?'quizHistoricalMisses':'historicalMisses';
    if(!outcome){ if(!state[histQ].includes(item.id)) state[histQ].push(item.id); if(!state[missQ].includes(item.id)) state[missQ].push(item.id); }
    else if(state[missQ].includes(item.id) && p.streak >= (state.settings.twoCorrectRemoval?2:1)) state[missQ]=state[missQ].filter(x=>x!==item.id);
    ME3.hubTouch(null);
    return { ok:true, outcome };
  };

  ME3.scoreSession = function (state, mode) {
    const c=state.sessions[mode]; if(!c) return null;
    let graded=0,correct=0,unanswered=0;
    c.order.forEach(id=>{ if(c.graded[id]){graded++;if(c.outcomes[id])correct++;} else unanswered++; });
    const full = mode==='exam';
    const roundLabel = c.roundType==='quick' ? 'Quick Practice' : 'Full exam';
    return { mode, sessionSize:c.order.length, graded, correct, unanswered,
      pctGraded: graded?Math.round(correct/graded*100):null, pctFull:Math.round(correct/c.order.length*100),
      denominatorNote: full ? roundLabel+': all '+c.order.length+' items count; unanswered items count incorrect.'
        : 'Practice: only graded items count; unanswered items are not attempts.' };
  };
  ME3.recordHistory = function (state, score) {
    state.history.unshift({ id:'ATT-'+Date.now()+'-'+Math.random().toString(36).slice(2,7), date:new Date().toISOString(), mode:score.mode,
      sessionSize:score.sessionSize, graded:score.graded, correct:score.correct, unanswered:score.unanswered, pctGraded:score.pctGraded, pctFull:score.pctFull });
    if(state.history.length>30)state.history.length=30;
    ME3.hubTouch(score);
  };
  ME3.unseenIds = function (bank, state, ids) {
    const pool = ids || ME3.flatten(bank).map(i=>i.id);
    return pool.filter(id=>!state.performance[id]||state.performance[id].attempts===0);
  };
  ME3.topicStats = function (bank, state) {
    const groups={};
    ME3.flatten(bank).forEach(i=>{
      const g=i.objective; groups[g]=groups[g]||{objective:g,total:0,attempted:0,mastered:0}; groups[g].total++;
      const p=state.performance[i.id];
      if(p&&p.attempts>0){ groups[g].attempted++;
        const m=state.settings.mastery;
        if(p.correct>=m.minCorrect&&p.streak>=m.consecutive&&p.lastResults.slice(-m.consecutive).every(Boolean))groups[g].mastered++; }
    });
    return Object.values(groups);
  };

  ME3.sourceChips = () => ME3.sourceLine();

  // Source markup is escaped except for these exact, attribute-free formatting tags.
  ME3.rationaleHTML = (rationale, phrases) => String(rationale ?? '').split(/(<\/?(?:b|strong|i|em|ul|ol|li|p|sub|sup)>|<br\s*\/?>)/gi)
    .map((part, index) => index % 2 ? part : ME3.keyMarkup(part, phrases)).join('');

  ME3.feedbackHTML = function (item, outcome, selected) {
    const correct=item.correctOptionIds||[item.correctOptionId];
    const answerLine = (answer, picked) => '<div class="fb-opt"><strong>Correct answer</strong><div>' +
      ME3.esc(answer) + '</div><strong>Your answer</strong><div>' + ME3.esc(picked) + '</div></div>';
    const opts = ME3.isWritten(item)
      ? answerLine(item.type === 'NUMERIC' ? item.answer + ' ' + item.unit : item.acceptedAnswers.join(' / '), selected[0])
      : item.type === 'MATCH'
        ? item.premises.map((premise, index) => '<p>' + ME3.esc(premise.text) + '</p>' + answerLine(
          item.options.find(option => option.id === premise.correctOptionId)?.text,
          item.options.find(option => option.id === selected[index])?.text)).join('')
        : item.options.map(o=>{
      const isC=correct.includes(o.id), isP=(selected||[]).includes(o.id);
      const status = isC ? "Correct answer" : "Incorrect option";
      const cls = isC ? 'correct' : 'wrong';
      return '<div class="fb-opt '+cls+'"><div class="fb-tags"><strong class="fb-tag">'+status+'</strong>'+
        (isP?'<span class="fb-picked">Your answer</span>':'')+'</div>'+
        '<div>'+ME3.esc(o.letter?o.letter+'. ':'')+ME3.esc(o.text)+'</div>'+
        '<div class="fb-why">'+ME3.rationaleHTML(o.why)+'</div></div>';
    }).join('');
    return '<div class="feedback '+(outcome?'ok':'bad')+'" role="status" aria-live="polite">'+
      '<div class="fb-head"><h3>'+(outcome?'Correct':'Not correct')+'</h3>'+ME3.hyBadge(item)+'</div>'+
      (item.rationale ? '<div class="fb-rationale"><span class="fb-rat-k">Rationale</span><div>'+ME3.rationaleHTML(item.rationale, item.hy)+'</div></div>' : '')+
      '<div class="fb-options">'+opts+'</div><p class="fb-meta">Cognitive demand: '+ME3.esc(item.cognitiveDemand||'n/a')+' · Objective '+ME3.esc(item.objective)+'</p>'+
      ME3.sourceLine()+'</div>';
  };
  ME3.shuffle = a => { const x=a.slice(); for(let i=x.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]];} return x; };

  ME3.bindDeckReset = function (trigger, description, reset) {
    const dialog = trigger.ownerDocument.createElement('dialog');
    dialog.className = 'deck-reset-dialog';
    dialog.setAttribute('aria-labelledby', 'deck-reset-heading');
    dialog.setAttribute('aria-describedby', 'deck-reset-description');
    dialog.innerHTML = '<h2 id="deck-reset-heading">Reset this deck?</h2>' +
      '<p id="deck-reset-description">' + ME3.esc(description) + '</p>' +
      '<div class="btn-row"><button type="button" autofocus>Cancel</button>' +
      '<button type="button" class="ghost danger">Reset this deck</button></div>';
    trigger.setAttribute('aria-haspopup', 'dialog');
    const [cancel, confirm] = dialog.querySelectorAll('button');
    cancel.onclick = () => dialog.close();
    confirm.onclick = () => { dialog.close(); reset(); };
    dialog.addEventListener('close', () => { if (trigger.isConnected) trigger.focus(); });
    trigger.onclick = () => dialog.showModal();
    trigger.closest('#view').append(dialog);
  };

  ME3.guardSpace = function (handler, questionReady) {
    let consumed = false;
    const isSpace = e => e.code === 'Space' || e.key === ' ';
    W.addEventListener('blur', () => { consumed = false; });
    W.document.addEventListener('keyup', e => { if (isSpace(e)) consumed = false; });
    W.document.addEventListener('keydown', e => {
      if (!isSpace(e)) return;
      if (e.repeat && consumed) { e.preventDefault(); return; }
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const t = e.target;
      if (t && (t.isContentEditable || t.closest?.('input, textarea, select, summary, a, [role="textbox"]'))) return;
      if (W.document.querySelector('dialog[open], .modal-open')) return;
      if (questionReady()) {
        consumed = true;
        e.preventDefault();
        if (!e.repeat) handler(e);
        return;
      }
      if (e.repeat || t?.closest?.('button, a, summary')) return;
      if (handler(e) === true) { consumed = true; e.preventDefault(); }
    });
  };
  ME3.guardDigit = function (handler) {
    W.document.addEventListener('keydown', e => {
      if (!['1','2'].includes(e.key)) return;
      if (e.repeat) return;
      const t=e.target;
      if (t && (['INPUT','TEXTAREA','SELECT','SUMMARY'].includes(t.tagName)||t.isContentEditable)) return;
      if (W.document.querySelector('dialog[open], .modal-open')) return;
      if (handler(e)===true) e.preventDefault();
    });
  };
})();


