/**
 * cohort-store.js  v1.0
 * ────────────────────────────────────────────────────────────────────────────
 * Cohort criteria model + matching helpers + CRUD persistence. NO UI.
 * Powers BOTH employee-table filtering and the "Compare with" cohort overlays,
 * so the same criteria object means the same thing everywhere.
 *
 *   window.CohortStore.cohortMatches(emp, criteria)   → bool
 *   window.CohortStore.getCohortEmployees(emps, criteria) → emp[]
 *   window.CohortStore.list() / get(id) / save({id?,name,criteria}) / remove(id)
 *   window.CohortStore.suggestName(criteria)          → "Men L6", "Women in Engineering"
 *   window.CohortStore.distinctValues(emps, dimKey)   → sorted option values
 *
 * Criteria model:  { function:[], role:[], band:[], gender:[], location:[] }
 *   AND across dimensions · OR within a dimension · empty = matches all.
 * ────────────────────────────────────────────────────────────────────────────
 */
(function (global) {
  'use strict';

  /* Core-5 filter dimensions. `getVal` mirrors the page-level _empGroupKey mapping. */
  const DIMS = [
    { key: 'function', label: 'Department', getVal: e => e.function },
    { key: 'role',     label: 'Role',       getVal: e => e.role },
    { key: 'band',     label: 'Band',       getVal: e => e.band },
    { key: 'gender',   label: 'Gender',     getVal: e => e.gender, display: v => ({ M: 'Male', F: 'Female' }[v] || v) },
    { key: 'location', label: 'Location',   getVal: e => e.location },
  ];
  const DIM_KEYS = DIMS.map(d => d.key);
  const _dimByKey = {};
  DIMS.forEach(d => { _dimByKey[d.key] = d; });

  const LS_KEY = 'calibration.cohorts.v1';
  let _cache = null;

  function _load() {
    if (_cache) return _cache;
    let arr = [];
    try { arr = JSON.parse(global.localStorage.getItem(LS_KEY) || '[]'); } catch (_) { arr = []; }
    _cache = Array.isArray(arr) ? arr : [];
    return _cache;
  }
  function _persist() {
    try { global.localStorage.setItem(LS_KEY, JSON.stringify(_cache || [])); } catch (_) {}
  }
  function _uid() { return 'coh-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  function emptyCriteria() { const c = {}; DIM_KEYS.forEach(k => { c[k] = []; }); return c; }
  function _normalize(criteria) {
    const c = emptyCriteria();
    if (criteria) DIM_KEYS.forEach(k => { if (Array.isArray(criteria[k])) c[k] = criteria[k].slice(); });
    return c;
  }
  function hasCriteria(criteria) {
    return !!criteria && DIM_KEYS.some(k => Array.isArray(criteria[k]) && criteria[k].length > 0);
  }

  /* Band ordering: L4 < L5 < L6 < M2 < M3 …  */
  function bandRank(b) {
    const m = String(b == null ? '' : b).match(/^([A-Za-z]+)\s*(\d+)/);
    if (!m) return 999;
    const letter = m[1].toUpperCase(), num = +m[2];
    const base = letter === 'L' ? 0 : (letter === 'M' ? 100 : 200);
    return base + num;
  }

  /* ── Matching ── */
  function cohortMatches(emp, criteria) {
    if (!hasCriteria(criteria)) return true;
    for (let i = 0; i < DIMS.length; i++) {
      const d = DIMS[i];
      const sel = criteria[d.key];
      if (!sel || !sel.length) continue;            // dimension unconstrained
      if (sel.indexOf(d.getVal(emp)) === -1) return false; // AND across dims
    }
    return true;
  }
  function getCohortEmployees(emps, criteria) {
    if (!Array.isArray(emps)) return [];
    if (!hasCriteria(criteria)) return emps.slice();
    return emps.filter(e => cohortMatches(e, criteria));
  }

  /* ── Distinct option values for an accordion ── */
  function distinctValues(emps, key) {
    const dim = _dimByKey[key];
    const getVal = dim ? dim.getVal : (e => e[key]);
    const seen = new Set();
    (emps || []).forEach(e => { const v = getVal(e); if (v != null && v !== '') seen.add(v); });
    const arr = [...seen];
    if (key === 'band') arr.sort((a, b) => (bandRank(a) - bandRank(b)) || String(a).localeCompare(String(b)));
    else arr.sort((a, b) => String(a).localeCompare(String(b)));
    return arr;
  }

  /* ── CRUD ── */
  function _public(c) { return { id: c.id, name: c.name, criteria: _normalize(c.criteria), pinned: !!c.pinned }; }
  /* Pinned cohorts float to the top (kept in their existing relative order). */
  function list() {
    const arr = _load().map(_public);
    return arr.slice().sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
  }
  function get(id) { const c = _load().find(x => x.id === id); return c ? _public(c) : null; }
  function save(input) {
    const arr = _load();
    let rec = input && input.id ? arr.find(x => x.id === input.id) : null;
    if (rec) {
      rec.name = input.name; rec.criteria = _normalize(input.criteria);
      if (input.pinned != null) rec.pinned = !!input.pinned;
    } else {
      rec = { id: (input && input.id) || _uid(), name: input.name, criteria: _normalize(input.criteria), pinned: !!(input && input.pinned) };
      arr.push(rec);
    }
    _persist();
    return _public(rec);
  }
  function setPinned(id, pinned) {
    const rec = _load().find(x => x.id === id);
    if (rec) { rec.pinned = !!pinned; _persist(); }
    return rec ? _public(rec) : null;
  }
  function remove(id) { _cache = _load().filter(x => x.id !== id); _persist(); }

  /* ── Intuitive name from criteria ── e.g. "Men L6", "Women in Engineering", "Employees L4+" */
  function suggestName(criteria) {
    if (!hasCriteria(criteria)) return 'Custom view';
    const g = criteria.gender || [], bands = criteria.band || [], fn = criteria.function || [],
          loc = criteria.location || [], role = criteria.role || [];
    let head = g.length === 1 ? (g[0] === 'M' ? 'Men' : g[0] === 'F' ? 'Women' : g[0]) : 'Employees';
    if (bands.length) {
      const s = bands.slice().sort((a, b) => bandRank(a) - bandRank(b));
      head += ' ' + (bands.length === 1 ? s[0] : s[0] + '+');
    } else if (role.length === 1) {
      head += ' · ' + role[0];
    } else if (role.length > 1) {
      head += ' · ' + role.length + ' roles';
    }
    const inParts = [];
    if (fn.length === 1) inParts.push(fn[0]);
    else if (fn.length > 1) inParts.push(fn.length + ' depts');
    if (loc.length === 1) inParts.push(loc[0]);
    else if (loc.length > 1) inParts.push(loc.length + ' locations');
    let name = head;
    if (inParts.length) name += ' in ' + inParts.join(', ');
    return name.trim();
  }

  global.CohortStore = {
    DIMS: DIMS, DIM_KEYS: DIM_KEYS,
    emptyCriteria: emptyCriteria,
    hasCriteria: hasCriteria,
    cohortMatches: cohortMatches,
    getCohortEmployees: getCohortEmployees,
    distinctValues: distinctValues,
    list: list, get: get, save: save, remove: remove, setPinned: setPinned,
    suggestName: suggestName,
    bandRank: bandRank
  };
})(window);
