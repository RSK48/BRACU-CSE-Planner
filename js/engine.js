/* Planner engine: prerequisite rules and plan state. No DOM access, so it can be unit-tested in Node.
 *
 * State shape:   { semesters: string[][] (length = semesterCount), selected: string[] }
 *   - semesters[i] = course ids assigned to semester i (0-based)
 *   - selected     = Programme-elective / COD courses moved into the Course Section
 *
 * Prerequisite kinds (kept strictly separate):
 *   hard  - must be assigned to a semester before the course unlocks (blocks)
 *   soft  - advisory only (BRACU "SP"); never blocks
 *   coreq - corequisites (same or earlier semester). The field exists in the data; no official page lists any yet.
 */
(function (root) {
  'use strict';
  const Engine = {};

  Engine.buildIndex = function (db) {
    const byId = Object.create(null);
    db.courses.forEach(c => { byId[c.id] = c; });
    return { byId, db };
  };

  /** Prerequisite lists for a course in the given mode ('official' | 'sheet'). */
  Engine.reqs = function (course, mode) {
    const p = course.prerequisites || {};
    const off = p.official || { hard: [], soft: [], listed: false };
    let used = 'official', hard = off.hard || [], soft = off.soft || [];
    if (mode === 'sheet' && p.sheet) { hard = p.sheet.hard || []; soft = []; used = 'sheet'; }
    return {
      hard: hard.slice(), soft: soft.slice(), coreq: (course.corequisites || []).slice(),
      listed: used === 'sheet' ? true : off.listed !== false,
      note: used === 'official' ? (off.note || '') : '',
      source: used === 'sheet' ? 'sheet' : (off.source || 'official'), used,
      // what the *other* source says (for transparency in tooltips)
      other: mode === 'sheet'
        ? { label: 'official', hard: off.hard || [], soft: off.soft || [] }
        : (p.sheet ? { label: 'your spreadsheet', hard: p.sheet.hard || [], soft: [] } : null)
    };
  };

  Engine.placementMap = function (state) {
    const m = Object.create(null);
    state.semesters.forEach((list, i) => list.forEach(id => { m[id] = i; }));
    return m;
  };

  /** Is the course part of the Course Section (mandatory pools, or a selected elective/COD)? */
  Engine.inCourseSection = function (idx, state, id) {
    const c = idx.byId[id]; if (!c) return false;
    const cat = idx.db.categories[c.category];
    return cat.inCourseSection || state.selected.indexOf(id) !== -1;
  };

  /** Full prerequisite analysis of one course. */
  Engine.analyze = function (idx, state, mode, id, pm) {
    pm = pm || Engine.placementMap(state);
    const c = idx.byId[id], r = Engine.reqs(c, mode);
    const sem = pm[id] === undefined ? -1 : pm[id];
    const placed = sem >= 0;
    const rel = pid => {
      const s = pm[pid] === undefined ? -1 : pm[pid];
      return { id: pid, placed: s >= 0, sem: s, before: s >= 0 && placed ? s < sem : s >= 0 };
    };
    const hard = r.hard.map(rel), soft = r.soft.map(rel), coreq = r.coreq.map(rel);
    const missingHard = hard.filter(x => !x.placed).map(x => x.id);
    const orderHard = placed ? hard.filter(x => x.placed && x.sem >= sem).map(x => x.id) : [];
    const missingSoft = soft.filter(x => !x.placed).map(x => x.id);
    const orderSoft = placed ? soft.filter(x => x.placed && x.sem > sem).map(x => x.id) : [];
    const coreqIssues = placed ? coreq.filter(x => !x.placed || x.sem > sem).map(x => x.id) : coreq.filter(x => !x.placed).map(x => x.id);
    return {
      id, placed, sem, req: r, hard, soft, coreq,
      locked: missingHard.length > 0 || (!placed && coreq.some(x => !x.placed)),
      missingHard, orderHard, missingSoft, orderSoft, coreqIssues,
      hasWarning: placed && (missingHard.length > 0 || orderHard.length > 0 || coreqIssues.length > 0),
      hasAdvice: missingSoft.length > 0 || orderSoft.length > 0
    };
  };

  /** Why can't this course be placed now? Returns {ok:true} or {ok:false, reason}. */
  Engine.canPlace = function (idx, state, mode, id) {
    const c = idx.byId[id];
    if (!c) return { ok: false, reason: 'Unknown course.' };
    if (!Engine.inCourseSection(idx, state, id)) return { ok: false, reason: id + ' is not in the Course Tree yet. Select it from its elective/COD tab first.' };
    const pm = Engine.placementMap(state);
    if (pm[id] !== undefined) return { ok: true, moving: true };           // already placed: moving is always allowed
    const a = Engine.analyze(idx, state, mode, id, pm);
    if (a.missingHard.length) return { ok: false, reason: 'Locked: assign ' + a.missingHard.join(', ') + ' to a semester first.' };
    if (a.coreqIssues.length) return { ok: false, reason: 'Corequisite(s) needed: ' + a.coreqIssues.join(', ') + '.' };
    return { ok: true };
  };

  /** Courses (in the current mode) that list `id` as a hard / soft prerequisite. */
  Engine.dependents = function (idx, mode, id) {
    const hard = [], soft = [];
    idx.db.courses.forEach(c => {
      const r = Engine.reqs(c, mode);
      if (r.hard.indexOf(id) !== -1) hard.push(c.id);
      else if (r.soft.indexOf(id) !== -1) soft.push(c.id);
    });
    return { hard, soft };
  };

  /** Placed courses whose hard prerequisites are missing or out of order. */
  Engine.warnings = function (idx, state, mode) {
    const pm = Engine.placementMap(state), out = [];
    Object.keys(pm).forEach(id => { const a = Engine.analyze(idx, state, mode, id, pm); if (a.hasWarning) out.push(a); });
    return out;
  };

  // ---------- immutable state operations ----------
  const clone = s => ({ semesters: s.semesters.map(l => l.slice()), selected: s.selected.slice() });
  Engine.clone = clone;

  Engine.place = function (state, id, semIdx) {
    const s = clone(state);
    s.semesters.forEach(l => { const k = l.indexOf(id); if (k !== -1) l.splice(k, 1); });
    s.semesters[semIdx].push(id);
    return s;
  };
  Engine.unplace = function (state, id) {
    const s = clone(state);
    s.semesters.forEach(l => { const k = l.indexOf(id); if (k !== -1) l.splice(k, 1); });
    return s;
  };
  Engine.select = function (state, id) {
    const s = clone(state); if (s.selected.indexOf(id) === -1) s.selected.push(id); return s;
  };
  /** Return an elective/COD to its tab (also removes it from any semester). */
  Engine.unselect = function (state, id) {
    const s = Engine.unplace(state, id); const k = s.selected.indexOf(id); if (k !== -1) s.selected.splice(k, 1); return s;
  };

  /** Make an arbitrary saved/imported object safe to use. Unknown ids are dropped, duplicates removed. */
  Engine.normalize = function (idx, raw, semesterCount) {
    const s = { semesters: [], selected: [] }, seen = Object.create(null);
    for (let i = 0; i < semesterCount; i++) {
      const src = raw && Array.isArray(raw.semesters) && Array.isArray(raw.semesters[i]) ? raw.semesters[i] : [];
      s.semesters.push(src.filter(id => typeof id === 'string' && idx.byId[id] && !seen[id] && (seen[id] = true)));
    }
    const sel = raw && Array.isArray(raw.selected) ? raw.selected : [];
    const seenSel = Object.create(null);
    sel.forEach(id => {
      const c = idx.byId[id];
      if (c && !seenSel[id] && !idx.db.categories[c.category].inCourseSection) { seenSel[id] = true; s.selected.push(id); }
    });
    // an elective/COD that is placed must also be selected
    s.semesters.forEach(l => l.forEach(id => {
      const c = idx.byId[id];
      if (!idx.db.categories[c.category].inCourseSection && !seenSel[id]) { seenSel[id] = true; s.selected.push(id); }
    }));
    return s;
  };

  Engine.credits = function (idx, ids) { return ids.reduce((n, id) => n + (idx.byId[id] ? idx.byId[id].credits : 0), 0); };

  Engine.ordinal = function (n) {
    const v = n % 100, s = ['th', 'st', 'nd', 'rd'];
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  };

  /** Layered dependency graph around a course: ancestors (hard) to the left, dependents to the right. */
  Engine.graphAround = function (idx, mode, id) {
    const level = {}; level[id] = 0;
    const edges = [];   // {from: prereq, to: dependent, kind}
    const up = (cid, depth, seen) => {
      const r = Engine.reqs(idx.byId[cid], mode);
      r.hard.concat(r.soft).forEach(pid => {
        const kind = r.hard.indexOf(pid) !== -1 ? 'hard' : 'soft';
        edges.push({ from: pid, to: cid, kind });
        if (seen[pid]) return;
        level[pid] = Math.min(level[pid] === undefined ? 0 : level[pid], -depth - 1);
        const s2 = Object.assign({}, seen); s2[pid] = true; up(pid, depth + 1, s2);
      });
    };
    up(id, 0, { [id]: true });
    const down = (cid, depth, seen) => {
      const d = Engine.dependents(idx, mode, cid);
      d.hard.concat(d.soft).forEach(did => {
        const kind = d.hard.indexOf(did) !== -1 ? 'hard' : 'soft';
        edges.push({ from: cid, to: did, kind });
        if (seen[did]) return;
        level[did] = Math.max(level[did] === undefined ? 0 : level[did], depth + 1);
        const s2 = Object.assign({}, seen); s2[did] = true; down(did, depth + 1, s2);
      });
    };
    down(id, 0, { [id]: true });
    const uniq = {}, e2 = [];
    edges.forEach(e => { const k = e.from + '>' + e.to; if (!uniq[k]) { uniq[k] = 1; e2.push(e); } });
    return { level, edges: e2 };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Engine; else root.Engine = Engine;
})(typeof window !== 'undefined' ? window : globalThis);
