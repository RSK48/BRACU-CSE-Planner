/* BRACU CSE Course Planner - UI layer. Rules live in engine.js; data lives in data/courses.json.
 * Layout mirrors the spreadsheet: semesters down the left (column B), course columns on the right (G-Q). */
(function () {
  'use strict';
  const E = window.Engine, I = window.Icons;
  const LS_KEY = 'bracu-cse-planner:v1';
  const POOL_ORDER = ['core', 'pe', 'math', 'cod', 'tarc', 'physics', 'english', 'sta', 'fydp'];   // = sheet columns G, I, K, L, M, N, O, P, Q
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  let db, idx, SEMS = 12;
  let state, past = [], future = [];
  let prefs = { mode: 'official', open: {}, tab: 'tree' };
  const ui = { search: '', armed: null, pop: {} };
  let prevPm = null, prevSel = null;
  const THEME_KEY = 'bracu-cse-planner:theme';
  let pm = {}, cache = {};

  const A = id => cache[id] || (cache[id] = E.analyze(idx, state, prefs.mode, id, pm));
  const semLabel = i => E.ordinal(i + 1) + ' Semester';
  const catOf = c => db.categories[c.category];
  const inCS = id => E.inCourseSection(idx, state, id);
  const isPlaced = id => pm[id] !== undefined;
  const srcLabel = k => (db.meta.sources[k] && db.meta.sources[k].label) || k;
  const modeName = m => db.meta.prerequisiteModes[m];
  const canHover = () => !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);

  /* ------------------------------------------------------------------ persistence */
  function save() { try { localStorage.setItem(LS_KEY, JSON.stringify({ v: 1, dataVersion: db.meta.version, state, prefs })); } catch (e) { /* storage unavailable */ } }
  function loadSaved() { try { const o = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); return o && o.v === 1 ? o : null; } catch (e) { return null; } }

  /* ------------------------------------------------------------------ history */
  function commit(ns, msg, opts) {
    opts = opts || {};
    if (JSON.stringify(ns) === JSON.stringify(state)) return;
    const before = E.warnings(idx, state, prefs.mode).length;
    past.push(state); if (past.length > 200) past.shift();
    future = []; state = ns; save();
    if (opts.disarm !== false) ui.armed = null;
    render();
    const after = E.warnings(idx, state, prefs.mode).length;
    let m = msg || '';
    if (after > before) m += (m ? ' ' : '') + (after - before) + ' placed course(s) now have prerequisite issues.';
    if (m) toast(m, { undo: true });
  }
  function undo() { if (!past.length) return; future.push(state); state = past.pop(); save(); render(); toast('Undone.'); }
  function redo() { if (!future.length) return; past.push(state); state = future.pop(); save(); render(); toast('Redone.'); }

  /* ------------------------------------------------------------------ toast / dialogs */
  function toast(msg, o) {
    o = o || {};
    const host = $('#toasts'); while (host.children.length > 2) host.removeChild(host.firstChild);
    const t = document.createElement('div'); t.className = 'toast' + (o.err ? ' err' : '');
    t.innerHTML = '<span>' + esc(msg) + '</span>' + (o.undo ? '<button type="button" data-act="toastUndo">Undo</button>' : '');
    host.appendChild(t);
    const life = o.undo ? 6000 : 4000;
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 260); }, life);
  }
  const openDlg = d => { if (d.showModal) { if (!d.open) d.showModal(); } else d.setAttribute('open', ''); };
  const closeDlg = d => { if (d.close) { if (d.open) d.close(); } else d.removeAttribute('open'); };
  let cfResolve = null;
  function confirmDlg(title, html, yes) {
    $('#cfTitle').textContent = title; $('#cfBody').innerHTML = html; $('#cfYes').textContent = yes || 'Confirm';
    openDlg($('#dlgConfirm')); return new Promise(res => { cfResolve = res; });
  }
  function settleConfirm(v) { const r = cfResolve; cfResolve = null; closeDlg($('#dlgConfirm')); if (r) r(v); }

  /* ------------------------------------------------------------------ course info card (hover / touch sheet) */
  const sameList = (a, b) => JSON.stringify(a.slice().sort()) === JSON.stringify(b.slice().sort());
  function reqItem(p, a, soft) {
    const t = idx.byId[p.id]; let mark, cls, txt;
    if (!p.placed) { mark = soft ? '-' : 'x'; cls = soft ? 'mid' : 'bad'; txt = soft ? 'not placed yet (advice only)' : 'not in any semester yet'; }
    else if (!soft && a.placed && p.sem >= a.sem) { mark = '!'; cls = 'mid'; txt = 'is in the ' + semLabel(p.sem).toLowerCase() + ', must be earlier'; }
    else { mark = '+'; cls = 'ok'; txt = 'placed in the ' + semLabel(p.sem).toLowerCase(); }
    return '<li><span class="' + cls + '">[' + mark + ']</span><span><b>' + esc(t.code) + '</b> ' + esc(t.title) + ' <span class="muted">- ' + txt + '</span></span></li>';
  }
  function info(id, compact) {
    const c = idx.byId[id], a = A(id), r = a.req, cat = catOf(c);
    let h = '<div class="info"><div class="hd"><span class="code">' + esc(c.code) + '</span><span class="ttl">' + esc(c.title) + '</span></div>';
    h += '<div class="meta">' + esc(cat.label) + ' &middot; ' + c.credits + ' credit' + (c.credits === 1 ? '' : 's') + (c.group ? ' &middot; ' + esc(c.group.replace(/^GenEd /, '')) : '') + '</div>';
    let st = '', scls = '';
    if (a.placed) { if (a.hasWarning) { st = 'In the ' + semLabel(a.sem) + '. Prerequisite issue below.'; scls = 'warn'; } else st = 'Placed in the ' + semLabel(a.sem) + '.'; }
    else if (!inCS(id)) { st = 'Not selected yet.' + (a.locked ? ' It would start locked.' : ''); scls = a.locked ? 'locked' : ''; }
    else if (a.locked) { st = 'Locked: needs ' + a.missingHard.join(', ') + ' first.'; scls = 'locked'; }
    else if (!compact) st = 'Available.';
    if (st) h += '<div class="status ' + scls + '">' + (scls === 'locked' ? I.svg('lock', { size: 12 }) : scls === 'warn' ? I.svg('warn', { size: 12 }) : I.svg('check', { size: 12 })) + '<span>' + esc(st) + '</span></div>';
    h += '<h5>Prerequisites</h5>';
    h += a.hard.length ? '<ul>' + a.hard.map(p => reqItem(p, a)).join('') + '</ul>'
      : '<p class="muted">' + (r.listed ? 'None.' : 'Not listed on the official pages checked.') + '</p>';
    if (r.soft.length) h += '<h5>Soft prerequisite (advice)</h5><ul>' + a.soft.map(p => reqItem(p, a, true)).join('') + '</ul>';
    h += '<h5>Corequisites</h5>' + (a.coreq.length ? '<ul>' + a.coreq.map(p => reqItem(p, a)).join('') + '</ul>' : '<p class="muted">None documented.</p>');
    if (r.note) h += '<p class="muted">' + esc(r.note) + '</p>';
    if (r.other && (!sameList(r.other.hard, r.hard) || !sameList(r.other.soft, r.soft))) {
      const o = r.other; h += '<p class="muted">Differs: ' + esc(o.label) + ' lists ' + esc((o.hard.join(', ') || 'none') + (o.soft.length ? ' + soft ' + o.soft.join(', ') : '')) + '.</p>';
    }
    let topics = c.topics || 'No description published on the pages checked.';
    if (compact && topics.length > 250) topics = topics.slice(0, 247).replace(/\s+\S*$/, '') + '...';
    h += '<h5>Topics</h5><p>' + esc(topics) + '</p>';
    if (c.officialTitle && c.officialTitle !== c.title) h += '<p class="muted">Official title: ' + esc(c.officialTitle) + '</p>';
    if (c.flags.length) {
      if (compact) h += '<p class="muted">' + c.flags.length + ' data note' + (c.flags.length > 1 ? 's' : '') + '</p>';
      else h += '<h5>Data notes</h5>' + c.flags.map(f => '<div class="flag ' + f.type + '">' + esc(f.text) + '</div>').join('');
    }
    h += '<div class="src">Prerequisite source: ' + esc(r.used === 'sheet' ? srcLabel('sheet') : srcLabel(r.source)) + '</div>';
    return h + '</div>';
  }

  /* ------------------------------------------------------------------ chips (code only) */
  // kind: 'pool' (course section) | 'sem' (placed in semester) | 'ghost' (placed, shown dim in its column) | 'pick' (elective/COD waiting)
  function chipHTML(id, kind) {
    const c = idx.byId[id], a = A(id), locked = kind === 'pool' && a.locked;
    const cls = ['chip'];
    if (locked) cls.push('locked');
    if (kind === 'ghost') cls.push('ghost');
    if (kind === 'pick') cls.push('pick');
    if (kind === 'sem' && a.hasWarning) cls.push('warn');
    if (a.hasAdvice && (kind === 'pool' || kind === 'sem')) cls.push('advice');
    if (ui.armed === id) cls.push('armed');
    if (ui.pop[id] && (kind === 'sem' || kind === 'pool')) cls.push('pop');
    const drag = (kind === 'pool' && !locked) || kind === 'sem';
    let ic = '';
    if (locked) ic = I.svg('lock', { size: 11 }); else if (kind === 'sem' && a.hasWarning) ic = I.svg('warn', { size: 11 });
    let x = '';
    if (kind === 'sem') x = '<button type="button" class="x" data-act="unplace" data-id="' + id + '" title="Back to the Course Tree" aria-label="Remove ' + esc(c.code) + ' from semester">' + I.svg('close', { size: 7 }) + '</button>';
    else if (kind === 'pool' && !catOf(c).inCourseSection) x = '<button type="button" class="x" data-act="unselect" data-id="' + id + '" title="Return to the ' + esc(catOf(c).label) + ' list" aria-label="Return ' + esc(c.code) + ' to its list">' + I.svg('close', { size: 7 }) + '</button>';
    return '<div class="' + cls.join(' ') + '" style="--cat:' + catOf(c).color + '" data-id="' + id + '" data-kind="' + kind + '" role="button" tabindex="0" draggable="' + drag +
      '" aria-label="' + esc(c.code + ' ' + c.title) + '"><span class="code">' + esc(c.code) + '</span>' + (ic ? '<span class="ic">' + ic + '</span>' : '') + x + '</div>';
  }
  function passes(c) {
    const q = ui.search.trim().toLowerCase();
    return !q || c.id.toLowerCase().includes(q) || c.code.toLowerCase().includes(q) || c.title.toLowerCase().includes(q);
  }

  /* ------------------------------------------------------------------ render */
  function renderTop() {
    const placed = Object.keys(pm), target = db.meta.programCredits, credits = E.credits(idx, placed);
    const total = db.courses.filter(c => inCS(c.id)).length;
    $('#stCredits').textContent = credits + ' / ' + target + ' cr';
    $('#stBar').style.width = Math.min(100, credits / target * 100) + '%';
    $('#stPlaced').textContent = placed.length + '/' + total + ' placed';
    const w = E.warnings(idx, state, prefs.mode), b = $('#stWarn');
    b.hidden = !w.length;
    if (w.length) {
      b.textContent = '! ' + w.length + ' prereq issue' + (w.length > 1 ? 's' : '');
      b.title = w.map(x => idx.byId[x.id].code + ': ' + (x.missingHard.length ? 'needs ' + x.missingHard.join(', ') : x.orderHard.join(', ') + ' must be in an earlier semester')).join('\n');
    }
    $('#btnUndo').disabled = !past.length; $('#btnRedo').disabled = !future.length;
    $('#modeOfficial').setAttribute('aria-pressed', prefs.mode === 'official');
    $('#modeSheet').setAttribute('aria-pressed', prefs.mode === 'sheet');
    const hint = $('#hint'), on = !!ui.armed && canHover();
    hint.hidden = !on; document.body.classList.toggle('hint-on', on);
    if (on) hint.textContent = idx.byId[ui.armed].code + ' selected: click a semester to ' + (isPlaced(ui.armed) ? 'move it there' : 'place it') + '. Esc cancels.';
  }
  function renderSemesters() {
    const chk = ui.armed ? E.canPlace(idx, state, prefs.mode, ui.armed) : null;
    $('#semesters').innerHTML = state.semesters.map((list, i) => {
      const no = ui.armed && (!chk.ok || pm[ui.armed] === i);
      return '<article class="sem' + (no ? ' no' : '') + '" data-sem="' + i + '"><h3>' + semLabel(i) + '<span>' + E.credits(idx, list) + ' cr</span></h3><div class="body">' +
        (list.length ? list.map(id => chipHTML(id, 'sem')).join('') : '<div class="empty">drop here</div>') + '</div></article>';
    }).join('');
  }
  function renderCourses() {
    let leftTotal = 0;
    $('#cols').innerHTML = POOL_ORDER.map(cat => {
      const cd = db.categories[cat];
      const all = db.courses.filter(c => c.category === cat && inCS(c.id)), left = all.filter(c => !isPlaced(c.id)).length; leftTotal += left;
      const items = all.filter(passes).map(c => chipHTML(c.id, isPlaced(c.id) ? 'ghost' : 'pool')).join('');
      const empty = !all.length ? '<div class="none">' + (cat === 'pe' || cat === 'cod' ? 'pick in tab' : '-') + '</div>' : (!items ? '<div class="none">no match</div>' : '');
      return '<div class="col" style="--cat:' + cd.color + '"><h4>' + esc(cd.label) + (all.length ? '<span>' + left + '</span>' : '') + '</h4><div class="list">' + items + empty + '</div></div>';
    }).join('');
    $('#cntTree').textContent = leftTotal;
  }
  function renderPools() {
    const q = !!ui.search.trim(), badge = (el, shown, total) => { el.textContent = q ? shown + '/' + total : total; };
    const pe = db.courses.filter(c => c.category === 'pe' && !inCS(c.id)), peS = pe.filter(passes);
    const dual = db.courses.filter(c => (c.alsoListedAs || []).indexOf('pe') !== -1).map(c => c.code).join(', ');
    $('#bodyPE').innerHTML = '<div class="hintline">Click a course to move it into the Programme elective column of the Course Tree. Click its x there to send it back. ' + esc(dual) + ' are also on the official elective list but sit in Program core, as in your sheet.</div>' +
      (peS.length ? '<div class="wrap">' + peS.map(c => chipHTML(c.id, 'pick')).join('') + '</div>' : '<div class="empty-msg">' + (pe.length ? 'No match.' : 'All selected.') + '</div>');
    badge($('#cntPE'), peS.length, pe.length);
    const cod = db.courses.filter(c => c.category === 'cod' && !inCS(c.id)), codS = cod.filter(passes), groups = [];
    codS.forEach(c => { let g = groups.find(x => x.n === c.group); if (!g) groups.push(g = { n: c.group, items: [] }); g.items.push(c); });
    $('#bodyCOD').innerHTML = '<div class="hintline">Click a course to move it into the COD column of the Course Tree. Eligibility is inferred from the GenEd and EEE pages; confirm with your advisor.</div>' +
      (groups.length ? groups.map(g => '<div class="grp">' + esc(g.n) + '</div><div class="wrap">' + g.items.map(c => chipHTML(c.id, 'pick')).join('') + '</div>').join('') : '<div class="empty-msg">' + (cod.length ? 'No match.' : 'All selected.') + '</div>');
    badge($('#cntCOD'), codS.length, cod.length);
  }
  function setTab(t, silent) {
    if (['tree', 'pe', 'cod'].indexOf(t) === -1) t = 'tree';
    prefs.tab = t; if (!silent) save();
    [['tree', 'Tree'], ['pe', 'PE'], ['cod', 'COD']].forEach(x => {
      const on = x[0] === t, b = $('#tab' + x[1]), p = $('#tp' + x[1]);
      b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; p.hidden = !on;
    });
  }
  function renderInspector() {           // touch devices only: bottom sheet with the same info + assign buttons
    const el = $('#inspector');
    if (!ui.armed || canHover()) { el.hidden = true; el.innerHTML = ''; return; }
    const id = ui.armed, c = idx.byId[id], a = A(id), cat = catOf(c), picker = !cat.inCourseSection, chk = E.canPlace(idx, state, prefs.mode, id);
    let sb = '';
    for (let i = 0; i < SEMS; i++) sb += '<button type="button" data-act="assign" data-sem="' + i + '"' + (a.placed && a.sem === i ? ' class="cur"' : '') + (chk.ok ? '' : ' disabled') + '>' + (i + 1) + '</button>';
    let acts = '';
    if (a.placed) acts += '<button type="button" class="btn sm" data-act="unplace" data-id="' + id + '">Remove from semester</button>';
    if (picker && inCS(id)) acts += '<button type="button" class="btn sm" data-act="unselect" data-id="' + id + '">Return to ' + esc(cat.label) + ' list</button>';
    if (picker && !inCS(id)) acts += '<button type="button" class="btn sm" data-act="select" data-id="' + id + '">Select (add to Course Tree)</button>';
    acts += '<button type="button" class="btn sm" data-act="map" data-id="' + id + '">Prerequisite map</button>';
    el.style.setProperty('--cat', cat.color);
    el.innerHTML = '<div class="insp-head"><span>' + esc(c.code) + '</span><button type="button" class="ibtn" data-act="inspClose" aria-label="Close">' + I.svg('close', { size: 10 }) + '</button></div>' +
      '<div class="insp-body">' + info(id, false) + '</div><div class="insp-actions"><div class="muted">' + (a.placed ? 'Move to semester' : 'Assign to semester') + '</div><div class="semsel">' + sb + '</div>' +
      (chk.ok ? '' : '<div class="muted">' + esc(chk.reason) + '</div>') + '<div class="row">' + acts + '</div></div>';
    el.hidden = false;
  }
  function render() {
    pm = E.placementMap(state); cache = {}; hideTip();
    ui.pop = {};                                           // chips that just moved get a little pop animation
    if (prevPm) {
      Object.keys(pm).forEach(id => { if (prevPm[id] !== pm[id]) ui.pop[id] = 1; });
      state.selected.forEach(id => { if (prevSel.indexOf(id) === -1) ui.pop[id] = 1; });
    }
    prevPm = pm; prevSel = state.selected.slice();
    if (ui.armed && !idx.byId[ui.armed]) ui.armed = null;
    document.body.classList.toggle('armed', !!ui.armed);
    renderTop(); renderSemesters(); renderCourses(); renderPools(); renderInspector();
    ui.pop = {};
    if ($('#dlgMap').open) { renderMap(); requestAnimationFrame(drawEdges); }
  }

  /* ------------------------------------------------------------------ actions */
  function doPlace(id, sem, fromDrag) {
    const chk = E.canPlace(idx, state, prefs.mode, id);
    if (!chk.ok) { toast(chk.reason, { err: true }); return; }
    if (pm[id] === sem) return;
    const msg = (isPlaced(id) ? 'Moved ' : 'Placed ') + idx.byId[id].code + ' in the ' + semLabel(sem) + '.';
    commit(E.place(state, id, sem), msg, { disarm: !fromDrag });
    const a = E.analyze(idx, state, prefs.mode, id);
    if (a.orderHard.length) toast(idx.byId[id].code + ' needs ' + a.orderHard.join(', ') + ' in an EARLIER semester.', { err: true });
    else if (a.missingHard.length) toast(idx.byId[id].code + ' is missing: ' + a.missingHard.join(', ') + '.', { err: true });
  }
  function focusPlaced(id) {
    const el = $('#semesters .chip[data-id="' + id + '"]'); if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1800);
  }
  function onChipClick(chip) {
    const id = chip.dataset.id, kind = chip.dataset.kind; hideTip();
    if (!canHover()) { ui.armed = ui.armed === id ? null : id; render(); return; }       // touch: open the sheet
    if (kind === 'pick') { commit(E.select(state, id), idx.byId[id].code + ' added to the Course Tree.', { disarm: false }); return; }
    if (kind === 'ghost') { focusPlaced(id); return; }
    if (kind === 'pool' && A(id).locked) { toast(idx.byId[id].code + ' is locked: place ' + A(id).missingHard.join(', ') + ' first.', { err: true }); return; }
    ui.armed = ui.armed === id ? null : id; render();
  }
  function handleAct(btn, e) {
    const act = btn.dataset.act, id = btn.dataset.id; e.stopPropagation();
    switch (act) {
      case 'unplace': commit(E.unplace(state, id), 'Returned ' + idx.byId[id].code + ' to the Course Tree.', { disarm: ui.armed === id }); break;
      case 'unselect': commit(E.unselect(state, id), 'Returned ' + idx.byId[id].code + ' to the ' + catOf(idx.byId[id]).label + ' list.', { disarm: ui.armed === id }); break;
      case 'select': commit(E.select(state, id), idx.byId[id].code + ' added to the Course Tree.', { disarm: false }); break;
      case 'assign': if (ui.armed) doPlace(ui.armed, +btn.dataset.sem); break;
      case 'inspClose': ui.armed = null; render(); break;
      case 'map': openMap(id); break;
      case 'tab': setTab(btn.dataset.tab); break;
      case 'theme': toggleTheme(); break;
      case 'toastUndo': undo(); btn.closest('.toast').remove(); break;
    }
  }

  /* ------------------------------------------------------------------ hover card */
  let tipTimer = null, tipFor = null;
  function showTip(el) {
    const id = el.dataset.id; if (!id || !idx.byId[id]) return;
    const tip = $('#tooltip'); tip.innerHTML = info(id, true); tipFor = el;
    tip.style.visibility = 'hidden'; tip.classList.add('show');
    const r = el.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight, m = 10;
    let x = r.right + m, y = r.top;
    if (x + tw > innerWidth - m) x = r.left - tw - m;
    if (x < m) { x = Math.min(Math.max(m, r.left), innerWidth - tw - m); y = r.bottom + 6; }
    if (y + th > innerHeight - m) y = Math.max(m, innerHeight - th - m);
    tip.style.left = x + 'px'; tip.style.top = y + 'px'; tip.style.visibility = 'visible';
  }
  function hideTip() { clearTimeout(tipTimer); tipFor = null; const t = $('#tooltip'); if (t) t.classList.remove('show'); }

  /* ------------------------------------------------------------------ drag and drop (native HTML5) */
  let dragId = null;
  function clearDrag() {
    dragId = null; $$('.dragged').forEach(n => n.classList.remove('dragged')); $$('.drag-over').forEach(n => n.classList.remove('drag-over'));
    $('#courses').classList.remove('drop-ok');
  }
  function wireDnD() {
    document.addEventListener('dragstart', e => {
      const chip = e.target instanceof Element ? e.target.closest('.chip[draggable="true"]') : null; if (!chip) return;
      dragId = chip.dataset.id; hideTip();
      try { e.dataTransfer.setData('text/plain', dragId); e.dataTransfer.effectAllowed = 'move'; } catch (er) { /* */ }
      chip.classList.add('dragged'); if (isPlaced(dragId)) $('#courses').classList.add('drop-ok');
    });
    document.addEventListener('dragend', clearDrag);
    document.addEventListener('dragover', e => {
      if (!dragId || !(e.target instanceof Element)) return;
      const sem = e.target.closest('.sem'), zone = e.target.closest('#courses');
      $$('.drag-over').forEach(n => { if (n !== sem) n.classList.remove('drag-over'); });
      if (sem) { e.preventDefault(); sem.classList.add('drag-over'); try { e.dataTransfer.dropEffect = 'move'; } catch (er) { /* */ } }
      else if (zone && isPlaced(dragId)) e.preventDefault();
    });
    document.addEventListener('drop', e => {
      if (!dragId || !(e.target instanceof Element)) return;
      const sem = e.target.closest('.sem'), zone = e.target.closest('#courses'), id = dragId;
      e.preventDefault(); clearDrag();
      if (sem) doPlace(id, +sem.dataset.sem, true);
      else if (zone && isPlaced(id)) commit(E.unplace(state, id), 'Returned ' + idx.byId[id].code + ' to the Course Tree.', { disarm: false });
    });
  }

  /* ------------------------------------------------------------------ prerequisite map */
  let mapFocus = null;
  function openMap(id) { mapFocus = id || ui.armed || 'CSE420'; renderMap(); openDlg($('#dlgMap')); requestAnimationFrame(drawEdges); }
  function renderMap() {
    if (!mapFocus) return;
    const g = E.graphAround(idx, prefs.mode, mapFocus), levels = {};
    Object.keys(g.level).forEach(id => { (levels[g.level[id]] = levels[g.level[id]] || []).push(id); });
    const keys = Object.keys(levels).map(Number).sort((a, b) => a - b);
    const opts = POOL_ORDER.map(cat => '<optgroup label="' + esc(db.categories[cat].label) + '">' + db.courses.filter(c => c.category === cat).map(c =>
      '<option value="' + c.id + '"' + (c.id === mapFocus ? ' selected' : '') + '>' + esc(c.code + ' - ' + c.title) + '</option>').join('') + '</optgroup>').join('');
    const cols = keys.map(k => '<div class="mapcol">' + levels[k].sort().map(id => {
      const c = idx.byId[id], a = A(id), s = a.placed ? 's-placed' : (a.locked ? 's-locked' : '');
      return '<div class="mapnode ' + s + (id === mapFocus ? ' focus' : '') + '" data-id="' + id + '" data-mapnode="1" style="--cat:' + catOf(c).color + '" role="button" tabindex="0" title="' + esc(c.title) + '"><b>' + esc(c.code) + '</b>' +
        (a.placed ? I.svg('check', { size: 11 }) : (a.locked ? I.svg('lock', { size: 11 }) : '')) + '</div>';
    }).join('') + '</div>').join('');
    $('#mapBody').innerHTML = '<div class="mapbar"><label>Course <select id="mapSel">' + opts + '</select></label><span class="muted">Rules: ' + esc(modeName(prefs.mode)) + '. Click a node to re-centre.</span></div>' +
      '<div class="mapcanvas"><div class="mapcols" id="mapCols"><svg class="mapsvg" id="mapSvg"></svg>' + cols + '</div></div>' +
      '<div class="maplegend"><span>Left = earlier course, right = later course</span><span>Solid = hard prerequisite</span><span>Dashed = soft (advice)</span><span>Check = placed, lock = locked</span></div>';
    $('#mapSel').addEventListener('change', ev => { mapFocus = ev.target.value; renderMap(); requestAnimationFrame(drawEdges); });
    window._mapEdges = g.edges;
  }
  function drawEdges() {
    const host = $('#mapCols'), svg = $('#mapSvg'); if (!host || !svg) return;
    svg.setAttribute('width', host.scrollWidth); svg.setAttribute('height', host.scrollHeight);
    const pos = id => { const n = host.querySelector('.mapnode[data-id="' + id + '"]'); return n && { l: n.offsetLeft, r: n.offsetLeft + n.offsetWidth, y: n.offsetTop + n.offsetHeight / 2 }; };
    let d = '';
    (window._mapEdges || []).forEach(e => {
      const a = pos(e.from), b = pos(e.to); if (!a || !b) return;
      const dx = Math.max(24, Math.abs(b.l - a.r) / 2);
      d += '<path class="' + e.kind + '" d="M' + a.r + ' ' + a.y + ' C' + (a.r + dx) + ' ' + a.y + ' ' + (b.l - dx) + ' ' + b.y + ' ' + b.l + ' ' + b.y + '"/>';
    });
    svg.innerHTML = d;
  }

  /* ------------------------------------------------------------------ data notes */
  function renderNotes() {
    const m = db.meta;
    let h = '<h4>How the data was built</h4><ul>' + m.notes.map(n => '<li>' + esc(n) + '</li>').join('') + '</ul>';
    h += '<h4>Sources</h4><ul>' + Object.keys(m.sources).map(k => { const s = m.sources[k]; return '<li>' + (s.url ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.label) + '</a>' : esc(s.label)) + '</li>'; }).join('') + '</ul>';
    const rows = db.courses.filter(c => c.prerequisites.sheet && (!sameList(c.prerequisites.sheet.hard, c.prerequisites.official.hard) || c.prerequisites.official.soft.length));
    h += '<h4>Prerequisites that differ: official vs your spreadsheet</h4><table class="cmp"><tr><th>Course</th><th>Official (hard + soft)</th><th>Your spreadsheet</th></tr>' + rows.map(c => {
      const o = c.prerequisites.official;
      return '<tr><td>' + esc(c.code) + '</td><td>' + esc((o.hard.join(', ') || 'none') + (o.soft.length ? ' + soft: ' + o.soft.join(', ') : '')) + '</td><td>' + esc(c.prerequisites.sheet.hard.join(', ') || 'none') + '</td></tr>';
    }).join('') + '</table>';
    ['unverified', 'conflict'].forEach(t => {
      const list = []; db.courses.forEach(c => c.flags.forEach(f => { if (f.type === t) list.push([c, f]); }));
      if (t === 'unverified') {
        const noTitle = list.filter(x => x[0].title.indexOf('(title not listed') === 0), rest = list.filter(x => noTitle.indexOf(x) === -1);
        h += '<h4>Unverified or missing information</h4><ul>' + rest.map(x => '<li><b>' + esc(x[0].code) + '</b>: ' + esc(x[1].text) + '</li>').join('') +
          (noTitle.length ? '<li><b>' + noTitle.map(x => esc(x[0].code)).join(', ') + '</b>: suggested COD courses named on the EEE page; no title or details are published on the pages checked.</li>' : '') + '</ul>';
      } else h += '<h4>Source conflicts</h4><ul>' + list.map(x => '<li><b>' + esc(x[0].code) + '</b>: ' + esc(x[1].text) + '</li>').join('') + '</ul>';
    });
    $('#notesBody').innerHTML = h;
  }

  /* ------------------------------------------------------------------ export / import / reset */
  function exportPlan() {
    const blob = new Blob([JSON.stringify({ app: 'bracu-cse-planner', version: 1, dataVersion: db.meta.version, mode: prefs.mode, state }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'bracu-cse-plan.json';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); toast('Plan downloaded.');
  }
  function importPlan(file) {
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const o = JSON.parse(rd.result);
        if (!o || o.app !== 'bracu-cse-planner' || !o.state || !Array.isArray(o.state.semesters)) throw new Error('bad file');
        const ns = E.normalize(idx, o.state, SEMS), skipped = o.state.semesters.flat().length - ns.semesters.flat().length;
        if (o.mode === 'official' || o.mode === 'sheet') prefs.mode = o.mode;
        commit(ns, 'Plan imported' + (skipped > 0 ? ' (' + skipped + ' unknown or duplicate skipped)' : '') + '.'); save(); render();
      } catch (err) { toast('Could not import: not a valid planner file.', { err: true }); }
    };
    rd.readAsText(file);
  }
    async function clearSemesters() {
    if (!Object.keys(pm).length) { toast('The semesters are already empty.'); return; }
    const ok = await confirmDlg('Clear all semesters?', '<p>Every course goes back to the Course Tree. Your elective and COD picks stay. You can still press Undo afterwards.</p>', 'Clear');
    if (ok) { ui.armed = null; commit({ semesters: state.semesters.map(() => []), selected: state.selected.slice() }, 'All semesters cleared.'); }
  }
  async function resetPlan() {
    const ok = await confirmDlg('Reset planner?', '<p>Every course goes back to the starting plan (only CSE110 placed). You can still press Undo afterwards.</p>', 'Reset');
    if (ok) { ui.armed = null; commit(E.normalize(idx, db.defaultPlan, SEMS), 'Planner reset.'); }
  }

  /* ------------------------------------------------------------------ theme (dark by default) */
  const curTheme = () => document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  function applyTheme(t, persist) {
    document.documentElement.setAttribute('data-theme', t);
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', t === 'dark' ? '#13132B' : '#EDE7D3');
    const b = $('#btnTheme');
    if (b) { b.innerHTML = I.svg(t === 'dark' ? 'sun' : 'moon', { size: 15 }); const next = t === 'dark' ? 'light' : 'dark'; b.title = 'Switch to ' + next + ' mode'; b.setAttribute('aria-label', b.title); }
    if (persist) { try { localStorage.setItem(THEME_KEY, t); } catch (e) { /* storage unavailable */ } }
  }
  function toggleTheme() { applyTheme(curTheme() === 'dark' ? 'light' : 'dark', true); }

  /* ------------------------------------------------------------------ boot */
  function showLoadError(err) {
    const file = location.protocol === 'file:';
    document.querySelector('main').outerHTML = '<div class="err-box"><h3>Could not load course data</h3><p>' + esc(String(err)) + '</p><p>' +
      (file ? 'Browsers block <code>fetch()</code> for files opened from disk. Run <code>python -m http.server 8000</code> in this folder and open <code>http://localhost:8000</code>. On GitHub Pages this works automatically.'
        : 'Check that <code>data/courses.json</code> sits next to <code>index.html</code>.') + '</p></div>';
  }
  function buildStaticUI() {
    $('#logo').innerHTML = I.svg('grad', { size: 22 });
    $('#btnUndo').innerHTML = I.svg('undo', { size: 14 }); $('#btnRedo').innerHTML = I.svg('undo', { size: 14, flip: true });
    $('#menuIcon').innerHTML = I.svg('menu', { size: 14 }); $('#searchIcon').innerHTML = I.svg('search', { size: 13 });
    $$('[data-close]').forEach(b => { b.innerHTML = I.svg('close', { size: 10 }); });
    setTab(prefs.tab, true);
  }
  function wireEvents() {
    document.addEventListener('click', e => {
      const t = e.target instanceof Element ? e.target : null; if (!t) return;
      if (!t.closest('#menu')) $('#menu').removeAttribute('open');
      const act = t.closest('[data-act]'); if (act) { handleAct(act, e); return; }
      const node = t.closest('[data-mapnode]'); if (node) { mapFocus = node.dataset.id; renderMap(); requestAnimationFrame(drawEdges); return; }
      const chip = t.closest('.chip'); if (chip) { onChipClick(chip); return; }
      const sem = t.closest('.sem');
      if (sem && ui.armed && !sem.classList.contains('no')) { doPlace(ui.armed, +sem.dataset.sem); return; }
      const cl = t.closest('[data-close]'); if (cl) closeDlg($('#' + cl.dataset.close));
    });
    document.addEventListener('keydown', e => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.chip, .mapnode')) { e.preventDefault(); e.target.click(); return; }
      if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && e.target.matches && e.target.matches('.tab')) {
        const order = ['tree', 'pe', 'cod'], n = (order.indexOf(prefs.tab) + (e.key === 'ArrowRight' ? 1 : 2)) % 3; setTab(order[n]); $('#tab' + ['Tree', 'PE', 'COD'][n]).focus(); return;
      }
      if (e.key === 'Escape') { hideTip(); $('#menu').removeAttribute('open'); if (!$$('dialog[open]').length && ui.armed) { ui.armed = null; render(); } return; }
      if (typing) return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
      else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); redo(); }
    });
    document.addEventListener('mouseover', e => {
      if (!canHover() || !(e.target instanceof Element) || dragId) return;
      const el = e.target.closest('.chip'); if (!el || el === tipFor) return;
      clearTimeout(tipTimer); tipTimer = setTimeout(() => showTip(el), 140);
    });
    document.addEventListener('mouseout', e => {
      const el = e.target instanceof Element ? e.target.closest('.chip') : null; if (!el) return;
      if (e.relatedTarget instanceof Element && el.contains(e.relatedTarget)) return; hideTip();
    });
    document.addEventListener('focusin', e => { const el = e.target instanceof Element && e.target.closest('.chip'); if (el && canHover()) showTip(el); });
    document.addEventListener('focusout', hideTip);
    window.addEventListener('scroll', hideTip, true);
    wireDnD();

    $('#search').addEventListener('input', e => { ui.search = e.target.value; renderCourses(); renderPools(); });
    $('#btnUndo').addEventListener('click', undo); $('#btnRedo').addEventListener('click', redo);
    const setMode = m => {
      if (prefs.mode === m) return; prefs.mode = m; save(); render();
      const w = E.warnings(idx, state, m).length;
      toast('Prerequisites now follow: ' + modeName(m) + '. ' + (w ? w + ' placed course(s) have issues.' : 'No issues in your plan.'));
    };
    $('#modeOfficial').addEventListener('click', () => setMode('official')); $('#modeSheet').addEventListener('click', () => setMode('sheet'));
    const menuDo = fn => () => { $('#menu').removeAttribute('open'); fn(); };
    $('#btnMap').addEventListener('click', menuDo(() => openMap(ui.armed || 'CSE420')));
    $('#btnNotes').addEventListener('click', menuDo(() => { renderNotes(); openDlg($('#dlgNotes')); }));
    $('#btnExport').addEventListener('click', menuDo(exportPlan));
    $('#btnImport').addEventListener('click', menuDo(() => $('#fileImport').click()));
    $('#btnReset').addEventListener('click', menuDo(resetPlan));
    $('#btnClear').addEventListener('click', menuDo(clearSemesters));
    $('#fileImport').addEventListener('change', e => { if (e.target.files[0]) importPlan(e.target.files[0]); e.target.value = ''; });
    $('#cfYes').addEventListener('click', () => settleConfirm(true)); $('#cfNo').addEventListener('click', () => settleConfirm(false));
    $('#dlgConfirm').addEventListener('close', () => { if (cfResolve) { const r = cfResolve; cfResolve = null; r(false); } });
    $$('dialog').forEach(d => d.addEventListener('click', ev => { if (ev.target === d) closeDlg(d); }));
    window.addEventListener('resize', () => { if ($('#dlgMap').open) drawEdges(); });
  }
  async function init() {
    applyTheme(curTheme(), false);
    try { const res = await fetch('data/courses.json', { cache: 'no-cache' }); if (!res.ok) throw new Error('HTTP ' + res.status); db = await res.json(); }
    catch (err) { showLoadError(err); return; }
    idx = E.buildIndex(db); SEMS = db.meta.semesterCount || 12;
    const saved = loadSaved();
    if (saved && saved.prefs) { prefs.mode = saved.prefs.mode; prefs.open = saved.prefs.open || {}; prefs.tab = saved.prefs.tab || 'tree'; }
    if (prefs.mode !== 'official' && prefs.mode !== 'sheet') prefs.mode = 'official';
    state = E.normalize(idx, saved ? saved.state : db.defaultPlan, SEMS);
    buildStaticUI(); wireEvents(); render();
    window.__planner = { get state() { return state; }, get prefs() { return prefs; }, get ui() { return ui; }, undo, redo };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
