/* v3 terms flashcards + graded quiz, Neuro Mastery design language.
   MNU Study Hub port: header text comes from bank.hub, a hub link, a not-updated notice and the hub footer.
   Everything else is the OB Exam 3 terms engine as published. */
(function () {
  'use strict';
  const root=document.getElementById('view');
  let bank,state,byId,allQuiz;
  const App={};window.App=App;
  const screen=()=>document.getElementById('screen');
  const cur=()=>state.sessions[state.activeMode];
  const quizItems=()=>allQuiz.map(i=>i.id);

  function save(){const r=ME3.saveState(bank,state);if(!r.ok)banner(r.error,true);}
  let toastTimer;
  function banner(message, error = false) {
    const target = find(error ? 'storage-banner' : 'banner');
    if (find('settings-dialog').open) find('settings-status').textContent = message || '';
    target.textContent = message || '';
    target.hidden = !message;
    if (error && message) {
      target.textContent = state.recoveryAvailable ? 'Saved progress could not be read. You can export the backup in Settings.' : 'Progress storage is unavailable.';
      const retry = document.createElement('button');
      retry.textContent = 'Retry';
      retry.onclick = () => location.reload();
      target.append(' ', retry);
    }
    if (!error) {
      clearTimeout(toastTimer);
      if (message) toastTimer = setTimeout(() => { target.hidden = true; }, 4500);
    }
  }
  function calmFocus(el){if(!el)return;el.focus({preventScroll:true});const sc=screen();if(sc){const r=sc.getBoundingClientRect();if(r.top<0||r.top>window.innerHeight*0.6)window.scrollTo({top:window.scrollY+r.top-12,behavior:'auto'});}}
  function focusHeading(){const h=document.getElementById('qheading');if(h){h.setAttribute('tabindex','-1');h.focus();}}

  let cardMode = 'study';
  let search = '';
  const flipped = new Set();
  const escape = ME3.esc;
  const find = id => document.getElementById(id);
  const topics = () => [...new Set(bank.flashcards.map(card => card.topic).filter(Boolean))];
  const H = () => (bank && bank.hub) || {};
  const filters = [['all', 'All'], ['missed', 'Missed'], ['unseen', 'Unseen'], ['highYield', 'High yield']];

  function shell() {
    root.innerHTML = `
      <a class="skip" href="#screen">Skip to study content</a>
      <header class="hero">
        <a class="badge hub-badge" href="${escape(H().classHref || '/')}"><span aria-hidden="true">▤</span> ${escape(H().classTitle || 'Maternal Health')}</a>
        <h1>${escape(H().termsTitle || 'OB Exam 3 Terms')}</h1>
        <p>Review key terms with flashcards, then check your understanding with a quiz.</p>
        <p class="hub-links"><a href="${escape(H().homeHref || '/')}">Nursing Hub</a>${H().practiceHref ? ' · <a href="' + escape(H().practiceHref) + '">Practice exam</a>' : ''}</p>
        ${H().notice ? '<p class="hub-notice">' + escape(H().notice) + '</p>' : ''}
      </header>
      <nav class="segments" aria-label="Study views">
        <button id="nav-cards">Study</button><button id="nav-focus">Focus</button>
        <button id="nav-term">Term Quiz</button><button id="nav-def">Definition Quiz</button>
        <button id="nav-quiz">Quiz</button><button id="nav-results">Progress</button>
      </nav>
      <div class="toasts"><div role="alert"><div id="storage-banner" class="banner" hidden></div></div>
      <div role="status"><div id="banner" class="banner" hidden></div></div></div>
      <div class="quiz-modes btn-row" id="quiz-modes" hidden>
        <button id="quiz-start">Quiz</button><button id="nav-quizMissed"></button>
        <button id="nav-quizUnseen"></button><button id="quiz-results"></button>
      </div>
      <section id="screen" tabindex="-1"></section>
      <footer class="footnote">Independently prepared practice. Educational content is limited to the supplied course sources.
        <span class="hub-foot">Student-made study tool, not affiliated with or endorsed by MidAmerica Nazarene University.</span>
        <button class="quiet" id="settings-open" aria-haspopup="dialog">Settings</button>
      </footer>
      <dialog id="settings-dialog" aria-labelledby="settings-heading">
        <h2 id="settings-heading">Settings</h2>
        <div class="btn-row">
          <button id="theme-btn">Theme</button><button id="export">Export progress</button>
          <label for="import">Import progress</label><input type="file" id="import" accept="application/json,.json">
          <button id="reset" class="danger">Reset this deck</button>
          <button id="recover" ${state.recoveryAvailable ? '' : 'hidden'}>Export invalid backup</button>
        </div>
        <div class="settings">
          <label>Mastery correct ≥ <input id="minCorrect" type="number" min="1" max="9" value="${state.settings.mastery.minCorrect}"></label>
          <label>Consecutive ≥ <input id="consecutive" type="number" min="1" max="9" value="${state.settings.mastery.consecutive}"></label>
        </div>
        <details><summary>Scoring and attribution</summary><p>Flashcard self-ratings stay separate from the objectively scored quiz. SATA uses exact-match, this tool’s rule, not official NCLEX scoring. No ATI/NCLEX endorsement. Browser-local only.</p></details>
        <div id="settings-status" role="status"></div>
        <form method="dialog"><button autofocus>Close settings</button></form>
      </dialog>`;
    const dialog = find('settings-dialog');
    find('settings-open').onclick = () => dialog.showModal();
    dialog.addEventListener('close', () => find('settings-open').focus());
    find('nav-cards').onclick = () => openCards('study');
    find('nav-focus').onclick = () => openCards('focus');
    find('nav-quiz').hidden = allQuiz.length === 0;
    find('nav-quiz').onclick = () => setMode('quiz');
    find('nav-term').onclick = () => openCardQuiz('term');
    find('nav-def').onclick = () => openCardQuiz('def');
    find('quiz-start').onclick = () => setMode('quiz');
    find('nav-results').onclick = () => setMode('results');
    find('quiz-results').onclick = () => setMode('results');
    find('nav-quizMissed').onclick = () => setMode('quizMissed');
    find('nav-quizUnseen').onclick = () => setMode('quizUnseen');
    find('export').onclick = doExport;
    find('import').onchange = doImport;
    ME3.bindDeckReset(find('reset'), 'This clears flashcard and quiz progress for this deck. Other decks are unaffected.', doReset);
    find('recover').onclick = exportBackup;
    for (const field of ['minCorrect', 'consecutive']) {
      find(field).onchange = event => {
        state.settings.mastery[field] = Math.min(9, Math.max(1, Math.trunc(+event.target.value) || 1));
        event.target.value = state.settings.mastery[field];
        save();
      };
    }
    ME3.initTheme();
    refreshNav();
    if (state.storageError) banner(state.storageError, true);
  }
  function refreshNav() {
    const mode = state.activeMode;
    const quiz = mode.startsWith('quiz');
    const selected = extraMode || (mode === 'cards' ? (cardMode === 'study' ? 'cards' : 'focus') : (quiz ? 'quiz' : 'results'));
    for (const name of ['cards', 'focus', 'term', 'def', 'quiz', 'results']) {
      const button = find('nav-' + name);
      button.classList.toggle('active', name === selected);
      button.setAttribute('aria-current', name === selected ? 'page' : 'false');
    }
    find('quiz-modes').hidden = !allQuiz.length || !!extraMode || (!quiz && mode !== 'results');
    find('nav-quizMissed').textContent = 'Quiz missed (' + state.quizActiveMissed.length + ')';
    find('nav-quizUnseen').textContent = 'Quiz unseen (' + ME3.unseenIds(bank, state, quizItems()).length + ')';
    find('quiz-results').textContent = 'Results (' + state.history.length + ')';
  }
  function openCards(mode, id) {
    extraMode = null;
    ensureFlash();
    cardMode = mode;
    if (id) {
      state.flash.index = state.flash.order.indexOf(id);
      state.flash.flipped = flipped.has(id);
    }
    setMode('cards');
    if (mode === 'focus') calmFocus(find('flip'));
  }
  function ensureFlash() {
    if (!state.flash) state.flash = {order:bank.flashcards.map(c=>c.id),index:0,filter:'all',topic:'all',flipped:false,ratings:{},seen:{}};
  }
  function progressHTML() {
    const {ratings, seen} = state.flash;
    const got = Object.values(ratings).filter(v => v === 'got').length;
    const missed = Object.values(ratings).filter(v => v === 'missed').length;
    const viewed = bank.flashcards.filter(card => seen[card.id]).length;
    const total = bank.flashcards.length;
    return '<div class="study-counts"><span><strong>'+viewed+'</strong> viewed</span><span><strong>'+got+'</strong> got</span><span><strong>'+missed+'</strong> missed</span></div>'+
      '<div class="progress" role="progressbar" aria-label="Cards viewed" aria-valuenow="'+viewed+'" aria-valuemax="'+total+'"><div class="progress-fill" style="width:'+viewed/total*100+'%"></div></div>';
  }
  function updateCounts() {
    const viewed = bank.flashcards.filter(card => state.flash.seen[card.id]).length;
    const panel = find('study-progress');
    const progress = panel.querySelector('.progress');
    if (progress) {
      panel.querySelector('.study-counts strong').textContent = viewed;
      progress.setAttribute('aria-valuenow', viewed);
      progress.querySelector('.progress-fill').style.width = viewed / bank.flashcards.length * 100 + '%';
    } else panel.innerHTML = progressHTML();
    find('viewed-count').textContent = viewed;
  }
  function flipHTML(card, isBack, focus) {
    const top = escape(card.objective) + ' · ' + escape(card.topic);
    const missed = state.flash.ratings[card.id] === 'missed';
    const id = escape(card.id);
    return '<div class="flip-card'+(isBack?' is-flipped':'')+(card.highYield?' is-hy':'')+'"><div class="flip-inner">'+
      '<div class="face front" aria-hidden="'+isBack+'">'+ME3.hyBadge(card)+'<span class="micro">'+top+'</span><p class="face-question">'+escape(card.front)+'</p>'+
      (missed?'<span class="missed-tag"><span aria-hidden="true">×</span> Missed</span>':'')+'</div>'+
      '<div class="face back" data-back '+(isBack?'':'inert')+'><div class="back-copy" tabindex="0" role="region" aria-label="Card answer">'+
      ME3.hyBadge(card)+'<p>'+ME3.keyMarkup(card.back, card.hy)+'</p>'+(card.rationale?'<div>'+ME3.rationaleHTML(card.rationale)+'</div>':'')+
      '<details><summary>Hint</summary><p>'+escape(card.hint)+'</p>'+ME3.sourceLine()+'</details></div></div></div>'+
      '<button class="flip-control" id="'+(focus?'flip':'flip-'+id)+'" aria-pressed="'+isBack+'" data-flip="'+id+'">'+
      '<span class="flip-label">'+(isBack?'Show front':'Flip')+'</span><span class="sr-only">: '+escape(card.front)+'</span></button>'+
      (focus?'':'<button class="focus-card-button" data-focus-card="'+id+'">Focus<span class="sr-only">: '+escape(card.front)+'</span></button>')+'</div>';
  }
  function toggleCard(button, id, focus) {
    const element = button.closest('.flip-card');
    const back = element.classList.toggle('is-flipped');
    element.querySelector('.back').inert = !back;
    element.querySelector('.front').setAttribute('aria-hidden', String(back));
    button.setAttribute('aria-pressed', String(back));
    button.querySelector('.flip-label').textContent = back ? 'Show front' : 'Flip';
    if (focus) state.flash.flipped = back;
    else if (back) flipped.add(id);
    else flipped.delete(id);
    state.flash.seen[id] = true;
    save();
    if (!focus) updateCounts();
  }
  function bindCardClick(container, focus) {
    container.querySelectorAll('.flip-card').forEach(cardEl => {
      cardEl.classList.add('tap-flip');
      cardEl.addEventListener('click', e => {
        if (e.target.closest('button, a, summary, details, input, label')) return;
        const sel = window.getSelection && String(window.getSelection());
        if (sel && sel.trim()) return;
        const btn = cardEl.querySelector('[data-flip]');
        if (btn) btn.click();
      });
    });
  }
  function renderGrid() {
    const f = state.flash;
    const query = search.toLocaleLowerCase().trim();
    const cards = f.order.map(id => byId[id]).filter(c =>
      (f.topic === 'all' || c.topic === f.topic) &&
      (f.filter === 'all' ? true : f.filter === 'missed' ? f.ratings[c.id] === 'missed' : f.filter === 'highYield' ? !!c.highYield : !f.ratings[c.id]) &&
      (!query || [c.front,c.back,c.topic,c.objective].some(s => s.toLocaleLowerCase().includes(query))));
    find('grid').innerHTML = cards.length ? cards.map(c => flipHTML(c, flipped.has(c.id), false)).join('') :
      '<div class="card empty"><span aria-hidden="true">⌕</span><p>No cards match these filters.</p><button id="clear-filters">Clear filters</button></div>';
    for (const button of find('grid').querySelectorAll('[data-flip]')) {
      button.onclick = () => toggleCard(button, button.dataset.flip, false);
    }
    bindCardClick(find('grid'), false);
    for (const button of find('grid').querySelectorAll('[data-focus-card]')) {
      button.onclick = () => openCards('focus', button.dataset.focusCard);
    }
    const clear = find('clear-filters');
    if (clear) clear.onclick = () => {
      clearFilters();
      find('card-search').focus();
    };
  }
  function clearFilters() {
    state.flash.topic = 'all';
    state.flash.filter = 'all';
    search = '';
    save();
    renderStudy();
  }
  function renderStudy() {
    const f = state.flash;
    const chips = (entries, field) => entries.map(([value,label],i) =>
      '<button class="chip" id="'+field+'-'+i+'" data-'+field+'="'+escape(value)+'" aria-pressed="'+(f[field]===value)+'">'+escape(label)+'</button>').join('');
    screen().innerHTML =
      '<div id="study-progress" class="card study-progress"></div>'+
      '<div class="chips" role="group" aria-label="Topics">'+chips([['all','All cards'], ...topics().map(t=>[t,t])],'topic')+'</div>'+
      '<div class="chips secondary" role="group" aria-label="Card status">'+chips(filters,'filter')+'</div>'+
      '<div class="search-row"><label class="search"><span aria-hidden="true">⌕</span><span class="sr-only">Search terms</span>'+
      '<input id="card-search" type="search" autocomplete="off" placeholder="Search terms"></label>'+
      '<button id="shuffle">Shuffle</button><button id="clear-study">Reset</button></div>'+
      '<div class="flash-grid" id="grid"></div><div class="counter">Cards viewed <strong id="viewed-count"></strong> / '+bank.flashcards.length+'</div>';
    const input = find('card-search');
    input.value = search;
    input.oninput = () => { search = input.value; renderGrid(); };
    for (const field of ['topic','filter']) {
      screen().querySelectorAll('[data-'+field+']').forEach(button => {
        button.onclick = () => {
          f[field] = button.dataset[field];
          save();
          screen().querySelectorAll('[data-'+field+']').forEach(b => b.setAttribute('aria-pressed', String(b===button)));
          renderGrid();
        };
      });
    }
    find('shuffle').onclick = () => {
      const current = f.order[f.index];
      f.order = ME3.shuffle(f.order);
      f.index = Math.max(0, f.order.indexOf(current));
      save();
      renderGrid();
      banner('Cards shuffled.');
    };
    find('clear-study').onclick = () => { clearFilters(); find('clear-study').focus(); };
    updateCounts();
    renderGrid();
  }
  function renderFocus(focusId) {
    const f = state.flash;
    if (!f.order[f.index]) f.index = 0;
    const card = byId[f.order[f.index]];
    f.seen[card.id] = true;
    save();
    screen().innerHTML = '<div class="focus-mode"><div class="focus-meta"><span>Card '+(f.index+1)+' of '+f.order.length+' in view</span>'+
      '<span class="qtopic">'+escape(card.objective)+'</span></div>'+flipHTML(card, f.flipped, true)+
      '<div class="btn-row"><button id="miss" class="danger">Missed it</button><button id="got" class="success">Got it</button>'+
      '<button id="cprev">Previous</button><button id="cnext" class="primary">Next</button></div>'+
      '<p class="kbd">Space flips, 1 marks missed, 2 marks got it. Ratings stay separate from quiz scores.</p></div>';
    find('flip').onclick = () => toggleCard(find('flip'), card.id, true);
    bindCardClick(screen(), true);
    find('miss').onclick = () => rate('missed');
    find('got').onclick = () => rate('got');
    find('cprev').onclick = () => move(-1, 'cprev');
    find('cnext').onclick = () => move(1, 'cnext');
    if (focusId) calmFocus(find(focusId) || find('flip'));
  }
  function renderCards() {
    ensureFlash();
    if (cardMode === 'focus') renderFocus();
    else renderStudy();
  }
  function move(delta, focusId) {
    const f = state.flash;
    f.index = (f.index + delta + f.order.length) % f.order.length;
    f.flipped = false;
    renderFocus(focusId);
  }
  function rate(value) {
    const f = state.flash;
    f.ratings[f.order[f.index]] = value;
    move(1, 'flip');
  }
  App.onCardsKey = function (event) {
    if (!state || extraMode || state.activeMode !== 'cards' || cardMode !== 'focus' ||
        event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return false;
    if (event.code === 'Space' || event.key === ' ') find('flip').click();
    else if (event.key === '1') rate('missed');
    else if (event.key === '2') rate('got');
    else return false;
    return true;
  };
  document.addEventListener('keydown', event => {
    if (!state || extraMode || state.activeMode !== 'cards' || cardMode !== 'focus' ||
        event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey ||
        event.target.closest?.('input, textarea, select, summary, [contenteditable], .back') ||
        document.querySelector('dialog[open]')) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1, 'flip');
    }
  });

  function studyHead(title,score){return '<div class="study-head"><h2 id="qheading" tabindex="-1">'+ME3.esc(title)+'</h2><span class="score-pill">'+ME3.esc(score)+'</span></div>';}
  function showEmpty(t,x,btn){
    screen().innerHTML=studyHead(t,'')+'<div class="card"><p>'+ME3.esc(x)+'</p>'+(btn?'<div class="btn-row"><button class="primary" id="empty-action">'+ME3.esc(btn)+'</button></div>':'')+'</div>';
    const a=document.getElementById('empty-action');if(a)a.onclick=()=>setMode('cards');
  }
  function setMode(mode){
    extraMode=null;state.activeMode=mode;save();refreshNav();
    if(mode==='results'){renderResults();return;}
    if(mode==='cards'){renderCards();return;}
    if(mode==='quiz'){startOrResume('quiz',()=>ME3.shuffle(quizItems()));return;}
    if(mode==='quizMissed'){
      if(!state.quizActiveMissed.length){showEmpty('Quiz Missed Review','No active quiz misses. Correct an item twice in this mode to clear it from the active queue.');return;}
      startOrResume('quizMissed',()=>state.quizActiveMissed.slice());return;
    }
    if(mode==='quizUnseen'){
      const ids=ME3.unseenIds(bank,state,quizItems());
      if(!ids.length){showEmpty('Quiz Unseen','No unseen quiz items remain.');return;}
      startOrResume('quizUnseen',()=>ids);return;
    }
  }
  function startOrResume(mode,orderFn){
    const ex=state.sessions[mode];
    if(ex&&!ex.finished){state.activeMode=mode;renderQuestion();return;}
    const order=orderFn();
    if(!order.length){state.sessions[mode]=null;showEmpty('No items available','There are no items for this review mode right now.');return;}
    state.sessions[mode]=ME3.newSession(mode,order);state.activeMode=mode;save();renderQuestion();
  }

  // ---------- V7.4 Term Quiz and Definition Quiz (built from the flashcards) ----------
  let extraMode = null;          // null | 'term' | 'def'
  const CQ_INFO = {
    term: { title: 'Term Quiz', short: 'See a term, pick its definition.',
      body: 'You see a term. Pick the definition that matches it. This checks that you can explain what a term means, the way you would on a flashcard.' },
    def: { title: 'Definition Quiz', short: 'See a definition, pick the term.',
      body: 'You see a definition or description. Pick the term it describes. This is the harder direction and closer to NCLEX and ATI, which describe what is happening and expect you to name it.' }
  };
  const STOP = new Set('the and for with from that this into after before over under than then they them their what when where which while your have has had are was were been being about first versus between early late signs sign expected routine initial'.split(' '));
  function maskedBack(card) {
    const aliases = { 'FC-040': ['Erb'] };
    const words = (card.front.match(/[A-Z]{2,}[a-z]?|[A-Za-z][A-Za-z']{3,}/g) || []).concat(aliases[card.id] || []).filter(w => !STOP.has(w.toLowerCase()));
    let text = card.back;
    for (const w of words) {
      const re = new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'gi');
      const others = bank.flashcards.filter(c => c.id !== card.id && re.test(c.back)).length;
      re.lastIndex = 0;
      if (others <= 3 || /^[A-Z]{2,}/.test(w)) text = text.replace(re, '_____');
    }
    return text;
  }
  function pickDistractors(card, kind) {
    const len = c => (kind === 'term' ? c.back : c.front).length;
    const target = len(card);
    const others = bank.flashcards.filter(c => c.id !== card.id)
      .sort((a, b) => Math.abs(len(a) - target) - Math.abs(len(b) - target));
    const near = others.slice(0, 10);
    const same = ME3.shuffle(near.filter(c => c.topic === card.topic));
    const rest = ME3.shuffle(near.filter(c => c.topic !== card.topic));
    return same.concat(rest).slice(0, 3).map(c => c.id);
  }
  function newCardQuiz(kind, ids) {
    const order = ME3.shuffle(ids);
    const options = {};
    order.forEach(id => { options[id] = ME3.shuffle([id].concat(pickDistractors(byId[id], kind))); });
    state.cardQuizzes[kind] = { kind, order, index: 0, options, answers: {} };
    save();
  }
  function openCardQuiz(kind) {
    extraMode = kind;
    refreshNav();
    renderCardQuiz();
  }
  function cqIntro(kind) {
    const other = kind === 'term' ? 'def' : 'term';
    const hy = bank.flashcards.filter(c => c.highYield).length;
    screen().innerHTML = studyHead(CQ_INFO[kind].title, bank.flashcards.length + ' cards') +
      '<div class="card cq-intro"><p class="cq-lead">' + escape(CQ_INFO[kind].body) + '</p>' +
      '<div class="cq-compare"><div class="cq-col' + (kind === 'term' ? ' on' : '') + '"><h3>Term Quiz</h3><p>' + escape(CQ_INFO.term.short) + '</p></div>' +
      '<div class="cq-col' + (kind === 'def' ? ' on' : '') + '"><h3>Definition Quiz</h3><p>' + escape(CQ_INFO.def.short) + '</p></div></div>' +
      '<div class="btn-row"><button class="primary" id="cq-10">Start 10 cards</button><button id="cq-hy">High yield (' + hy + ')</button><button id="cq-all">All ' + bank.flashcards.length + ' cards</button></div>' +
      '<p class="kbd">Feedback shows right away. Press Space for the next card. Want the other direction? <button class="linklike" id="cq-other">Open the ' + CQ_INFO[other].title + '</button></p></div>';
    const all = bank.flashcards.map(c => c.id);
    find('cq-10').onclick = () => { newCardQuiz(kind, ME3.shuffle(all).slice(0, 10)); renderCardQuiz(); };
    find('cq-hy').onclick = () => { newCardQuiz(kind, bank.flashcards.filter(c => c.highYield).map(c => c.id)); renderCardQuiz(); };
    find('cq-all').onclick = () => { newCardQuiz(kind, all); renderCardQuiz(); };
    find('cq-other').onclick = () => openCardQuiz(other);
  }
  function renderCardQuiz() {
    const kind = extraMode, q = state.cardQuizzes[kind];
    if (!q) { cqIntro(kind); return; }
    if (q.index >= q.order.length) { cqDone(q); return; }
    const id = q.order[q.index], card = byId[id], ans = q.answers[id];
    const correctN = Object.values(q.answers).filter(a => a.ok).length;
    const prompt = kind === 'term' ? '<p class="cq-k">Term</p><p class="cq-term">' + escape(card.front) + '</p>'
      : '<p class="cq-k">Definition</p><p class="cq-def">' + escape(maskedBack(card)) + '</p>';
    const opts = q.options[id].map((oid, i) => {
      const o = byId[oid], label = kind === 'term' ? o.back : o.front;
      let cls = 'cq-opt';
      if (ans) { if (oid === id) cls += ' right'; else if (oid === ans.picked) cls += ' wrong'; else cls += ' dim'; }
      return '<button class="' + cls + '" data-cq="' + escape(oid) + '"' + (ans ? ' disabled' : '') + '><span class="opt-letter">' + 'ABCD'[i] + '</span><span class="cq-text">' + escape(label) + '</span></button>';
    }).join('');
    screen().innerHTML = studyHead(CQ_INFO[kind].title, correctN + ' correct / ' + Object.keys(q.answers).length + ' answered') +
      '<div class="progress"><div class="progress-fill" style="width:' + Math.round((q.index + 1) / q.order.length * 100) + '%"></div></div>' +
      '<div class="card cq-card"><div class="cq-meta"><span class="qtopic">' + escape(card.topic) + '</span>' + ME3.hyBadge(card) + '<span class="qcount">Card ' + (q.index + 1) + ' of ' + q.order.length + '</span></div>' +
      prompt + '<p class="qhint">' + (kind === 'term' ? 'Pick the matching definition.' : 'Pick the term this describes.') + '</p>' +
      '<div class="cq-options">' + opts + '</div><div id="cq-fb"></div>' +
      '<div class="btn-row"><button id="cq-prev"' + (q.index === 0 ? ' disabled' : '') + '>← Previous</button>' +
      (ans ? '<button id="cq-next" class="primary">' + (q.index === q.order.length - 1 ? 'Finish' : 'Next card →') + '</button>' : '') +
      '<button id="cq-quit" class="quiet">End quiz</button></div>' +
      '<p class="kbd">' + (ans ? 'Press Space for the next card.' : 'Choose one answer.') + '</p></div>';
    if (ans) showCqFeedback(card, ans.ok);
    screen().querySelectorAll('[data-cq]').forEach(b => b.onclick = () => {
      if (q.answers[id]) return;
      q.answers[id] = { picked: b.dataset.cq, ok: b.dataset.cq === id };
      save();
      renderCardQuiz();
      const n = find('cq-next'); if (n) n.focus({ preventScroll: true });
    });
    find('cq-prev').onclick = () => { if (q.index > 0) { q.index--; save(); renderCardQuiz(); } };
    const next = find('cq-next'); if (next) next.onclick = cqAdvance;
    find('cq-quit').onclick = () => { q.index = q.order.length; save(); renderCardQuiz(); };
  }
  function showCqFeedback(card, ok) {
    find('cq-fb').innerHTML = '<div class="feedback ' + (ok ? 'ok' : 'bad') + '" role="status" aria-live="polite"><div class="fb-head"><h3>' + (ok ? 'Correct' : 'Not correct') + '</h3>' + ME3.hyBadge(card) + '</div>' +
      '<div class="fb-rationale"><span class="fb-rat-k">' + escape(card.front) + '</span><p>' + ME3.keyMarkup(card.back, card.hy) + '</p></div>' + ME3.sourceLine() + '</div>';
  }
  function cqAdvance() { const q = state.cardQuizzes[extraMode]; if (!q) return; q.index++; save(); renderCardQuiz(); }
  function cqDone(q) {
    const answered = Object.keys(q.answers).length, right = Object.values(q.answers).filter(a => a.ok).length;
    const missed = q.order.filter(id => q.answers[id] && !q.answers[id].ok);
    screen().innerHTML = studyHead(CQ_INFO[q.kind].title + ' complete', right + '/' + answered) +
      '<div class="score-grid"><div class="metric"><span class="big">' + right + '/' + answered + '</span><span class="lbl">correct</span></div>' +
      '<div class="metric"><span class="big">' + (answered ? Math.round(right / answered * 100) + '%' : '—') + '</span><span class="lbl">accuracy</span></div>' +
      '<div class="metric"><span class="big">' + missed.length + '</span><span class="lbl">missed</span></div></div>' +
      (missed.length ? '<div class="card"><h3>Missed cards</h3><ul class="cq-missed">' + missed.map(id => '<li><strong>' + escape(byId[id].front) + '</strong></li>').join('') + '</ul></div>' : '') +
      '<div class="btn-row">' + (missed.length ? '<button class="primary" id="cq-redo">Retry missed (' + missed.length + ')</button>' : '') +
      '<button id="cq-new"' + (missed.length ? '' : ' class="primary"') + '>New quiz</button><button id="cq-switch">Try the ' + CQ_INFO[q.kind === 'term' ? 'def' : 'term'].title + '</button></div>';
    const redo = find('cq-redo'); if (redo) redo.onclick = () => { newCardQuiz(q.kind, missed); renderCardQuiz(); };
    find('cq-new').onclick = () => { state.cardQuizzes[q.kind] = null; save(); renderCardQuiz(); };
    find('cq-switch').onclick = () => openCardQuiz(q.kind === 'term' ? 'def' : 'term');
    focusHeading();
  }
  App.onCardQuizSpace = function () {
    if (!extraMode || !state.cardQuizzes[extraMode]) return false;
    const q = state.cardQuizzes[extraMode], id = q.order[q.index];
    if (!id || !q.answers[id]) return false;
    cqAdvance(); return true;
  };
  App.cqReady = function () { if (!extraMode || !state.cardQuizzes[extraMode]) return false; const q = state.cardQuizzes[extraMode], id = q.order[q.index]; return !!(id && q.answers[id] && screen().querySelector('.cq-card')); };

  // ---------- Quiz ----------
  function mapHTML(c){
    return '<div class="qmap" role="group" aria-label="Question map">'+c.order.map((id,i)=>{
      const status=c.graded[id]?(c.outcomes[id]?'correct':'incorrect'):'unattempted';
      const cls='qmap-btn'+(c.graded[id]?(c.outcomes[id]?' q-ok':' q-bad'):'')+(i===c.index?' q-now':'');
      return '<button class="'+cls+'" data-jump="'+i+'" aria-label="Question '+(i+1)+', '+status+(i===c.index?', current':'')+'"'+(i===c.index?' aria-current="step"':'')+'>'+(i+1)+'</button>';
    }).join('')+'</div>';
  }
  function renderQuestion(){
    const c=cur();if(!c){startOrResume('quiz',()=>ME3.shuffle(quizItems()));return;}
    const item=byId[c.order[c.index]];if(!item){showEmpty('Session unavailable','This item is no longer available.');return;}
    const isSata=item.type==='SATA',selected=c.responses[item.id]||[],graded=!!c.graded[item.id];
    const score=ME3.scoreSession(state,c.mode);
    const opts=item.options.map(o=>'<label class="opt'+(selected.includes(o.id)?' picked':'')+(graded?' locked':'')+'">'+
      '<input type="'+(isSata?'checkbox':'radio')+'" name="ans" value="'+ME3.esc(o.id)+'"'+(selected.includes(o.id)?' checked':'')+(graded?' disabled':'')+'>'+
      '<span class="opt-letter">'+ME3.esc(o.letter||'')+'</span><span class="opt-text">'+ME3.esc(o.text)+'</span></label>').join('');
    screen().innerHTML=studyHead(c.mode==='quiz'?'Terms Quiz':(c.mode==='quizMissed'?'Quiz Missed Review':'Quiz Unseen'),score.correct+' correct / '+score.graded+' submitted')+
      '<div class="progress"><div class="progress-fill" style="width:'+Math.round((c.index+1)/c.order.length*100)+'%"></div></div>'+
      '<div class="study-grid"><div class="question-panel"><span class="qtopic">'+ME3.esc(item.objective)+' · '+(isSata?'Select all that apply':'Single best answer')+'</span>'+ME3.hyBadge(item)+
      '<span class="qcount">Question '+(c.index+1)+' of '+c.order.length+'</span><p class="stem">'+ME3.esc(item.stem)+'</p>'+
      (item.hint&&!graded?'<details class="hint"><summary>Study hint</summary><p>'+ME3.esc(item.hint)+'</p></details>':'')+
      '<p class="qhint">'+(isSata?'Select every supported option, then submit.':'Select one answer, then submit.')+'</p>'+
      '<div class="options" id="options">'+opts+'</div><div id="feedback"></div>'+
      '<div class="btn-row"><button id="check" class="primary"'+(graded?' hidden':'')+'>Submit Answer</button>'+
      '<button id="prev" class="ghost"'+(c.index===0?' disabled':'')+'>← Previous</button>'+
      (graded?'<button id="next" class="ghost">'+(c.index===c.order.length-1?'Finish':'Next Question')+'</button>':'')+'</div>'+
      '<p class="kbd" id="kbd">'+(graded?'Press Space to '+(c.index===c.order.length-1?'finish':'advance')+'.':'Submit before continuing. Use the navigator to visit any question.')+'</p></div>'+
      '<aside class="navigator" aria-label="Question navigator"><h3>Question navigator</h3><p class="legend">✓ correct · ✕ incorrect · ○ unanswered<br>Outline = current</p>'+mapHTML(c)+
      '<p class="nav-note">Answers lock after submission. Navigation never reveals an unanswered question’s key.</p></aside></div>';
    if(graded)document.getElementById('feedback').innerHTML=ME3.feedbackHTML(item,c.outcomes[item.id],selected);
    root.querySelectorAll('#options input').forEach(inp=>inp.onchange=()=>{
      if(graded)return;const v=inp.value;
      if(isSata){const s=new Set(c.responses[item.id]||[]);inp.checked?s.add(v):s.delete(v);c.responses[item.id]=Array.from(s);}
      else c.responses[item.id]=[v];
      root.querySelectorAll('#options .opt').forEach(l=>l.classList.toggle('picked',l.querySelector('input').checked));save();
    });
    const check=document.getElementById('check');
    if(check)check.onclick=()=>{
      const r=ME3.commit(state,item,c.responses[item.id]||[],'quizActiveMissed');
      if(!r.ok){banner(r.reason);return;}banner('');save();
      root.querySelectorAll('#options input').forEach(i=>i.disabled=true);
      root.querySelectorAll('#options .opt').forEach(l=>l.classList.add('locked'));
      document.getElementById('feedback').innerHTML=ME3.feedbackHTML(item,r.outcome,c.responses[item.id]);
      check.hidden=true;
      const nb=document.createElement('button');nb.id='next';nb.className='ghost';nb.textContent=c.index===c.order.length-1?'Finish quiz →':'Next Question →';
      document.getElementById('prev').after(nb);nb.onclick=advance;nb.focus({preventScroll:true});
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
  function advance(){const c=cur();if(c.index<c.order.length-1){c.index++;save();renderQuestion();focusHeading();}else finish();}
  function questionReady(){
    if (!state || extraMode) return false;
    const c=cur();
    return !!(c && !c.finished && c.graded[c.order[c.index]] && screen().querySelector('.question-panel'));
  }
  App.onSpace=function(){if(!questionReady())return false;advance();return true;};
  function finish(){
    const c=cur(),score=ME3.scoreSession(state,c.mode);
    c.finished=true;ME3.recordHistory(state,score);save();refreshNav();
    screen().innerHTML=studyHead('Quiz complete',score.correct+'/'+score.graded)+
      '<div class="score-grid"><div class="metric"><span class="big">'+score.correct+'/'+score.graded+'</span><span class="lbl">correct / graded</span></div>'+
      '<div class="metric"><span class="big">'+(score.pctGraded==null?'—':score.pctGraded+'%')+'</span><span class="lbl">graded accuracy</span></div>'+
      '<div class="metric"><span class="big">'+score.unanswered+'</span><span class="lbl">unanswered</span></div></div>'+
      '<p class="denom">'+ME3.esc(score.denominatorNote)+'</p><div class="card"><p>Mastery rule: ≥'+state.settings.mastery.minCorrect+' correct including ≥'+state.settings.mastery.consecutive+' consecutive; a later miss resets the streak. A visible heuristic, not exam readiness.</p>'+
      '<div class="btn-row"><button id="again" class="primary">Retake new attempt</button><button id="toResults" class="ghost">All results</button></div></div>';
    document.getElementById('again').onclick=()=>retake(c.mode);
    document.getElementById('toResults').onclick=()=>setMode('results');focusHeading();
  }
  function retake(mode){let fn;if(mode==='quiz')fn=()=>ME3.shuffle(quizItems());else if(mode==='quizMissed')fn=()=>state.quizActiveMissed.slice();else fn=()=>ME3.unseenIds(bank,state,quizItems());state.sessions[mode]=null;startOrResume(mode,fn);}
  function renderResults(){
    const h=state.history.map(x=>'<tr>'+
      '<td data-label="When"><span class="v">'+new Date(x.date).toLocaleString()+'</span></td>'+
      '<td data-label="Correct" class="num"><span class="v">'+x.correct+'/'+x.graded+'</span></td>'+
      '<td data-label="Accuracy" class="num"><span class="v">'+(x.pctGraded==null?'—':x.pctGraded+'%')+'</span></td>'+
      '<td data-label="Unanswered" class="num"><span class="v">'+x.unanswered+'</span></td></tr>').join('');
    screen().innerHTML=studyHead('Quiz results',state.history.length+(state.history.length===1?' attempt':' attempts'))+'<div class="card">'+
      (h?'<div class="table-wrap" tabindex="0" role="region" aria-label="Quiz results table"><table class="results-table"><thead><tr><th>When</th><th class="num">Correct</th><th class="num">Accuracy</th><th class="num">Unanswered</th></tr></thead><tbody>'+h+'</tbody></table></div>':'<p>No attempts yet.</p>')+'</div>';
  }
  function doExport(){const b=new Blob([ME3.exportState(bank,state)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=(bank.deckId||'terms')+'-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
  function exportBackup(){let raw='';try{raw=localStorage.getItem(bank.storageKey+'-invalid-backup')||'';}catch(e){}const b=new Blob([raw||'No backup available.'],{type:'text/plain'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=(bank.deckId||'terms')+'-invalid-backup.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
  function doImport(e){const f=e.target.files[0];if(!f)return;const r=new FileReader();
    r.onload=()=>{let next;try{next=ME3.importState(bank,r.result);}catch(err){banner('Import failed, nothing changed: '+err.message);e.target.value='';return;}
      state=next; extraMode=null; flipped.clear(); search=''; cardMode='study'; shell(); save(); find('settings-open').focus();
      if(state.activeMode==='cards')renderCards();
      else if(state.sessions[state.activeMode]&&!state.sessions[state.activeMode].finished)renderQuestion();
      else if(state.activeMode==='results')renderResults();else { state.activeMode='cards'; refreshNav(); renderCards(); }
      banner('Progress imported.');e.target.value='';};r.readAsText(f);}
  function doReset(){
    try{localStorage.removeItem(bank.storageKey);}catch(e){}
    state=ME3.freshState(bank); extraMode=null; flipped.clear(); search=''; cardMode='study'; shell(); save(); renderCards(); find('settings-open').focus(); banner('Deck reset. Flashcards are ready.');}

  ME3.guardSpace(e=>App.onCardQuizSpace()||App.onCardsKey(e)||App.onSpace(),()=>questionReady()||App.cqReady());
  ME3.guardDigit(e=>App.onCardsKey(e));
  requestAnimationFrame(() => requestAnimationFrame(() => ME3.getBank().then(b=>{
    bank=b;state=ME3.loadState(bank);byId=ME3.indexById(bank);allQuiz=ME3.flatten(bank);ME3.addKeyTerms(bank.flashcards.map(c=>c.front.split(':')[0]).filter(t=>t.length<=32));shell();
    const m=state.activeMode;
    if(m==='cards')renderCards();
    else if(state.sessions[m]&&!state.sessions[m].finished)renderQuestion();
    else if(m==='results')renderResults();else { state.activeMode='cards'; refreshNav(); renderCards(); }
  }).catch(() => {
    root.innerHTML = '<section class="card" role="alert"><h1>Study cards unavailable</h1><p>The study bank could not be loaded.</p><button id="retry-bank">Retry</button></section>';
    find('retry-bank').onclick = () => location.reload();
  })));
})();
