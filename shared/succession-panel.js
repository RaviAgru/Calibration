/* ============================================================================
 * SuccessionPanel — "Manage Succession" side panel
 *
 * Opened from an employee row's kebab ("Manage succession"). A 480px SDS side
 * panel with two underline tabs:
 *   • Successor      — the employee's own succession picture, split into two
 *                      segmented groups:
 *                        – Successors      (this employee's ranked Succession Plan)
 *                        – Role Successors (the Succession Pool for their role)
 *   • Successor To   — built in a later pass (empty state for now)
 *
 * Successor tab features (per spec):
 *   1. One card per successor, ordered by rank, matching the Succession Plan
 *      card: avatar + rank badge, name, employee ID, designation, department,
 *      9-box indicator, Tagged Learnings count, Readiness chip.
 *   2. "Add Successor ▾" CTA → Add successors / Add via search / Add via transfer.
 *   3. Segmented groups (Successors | Role Successors).
 *   4. Search within each group.
 *   5. Selecting a card opens a slide-over detail with a back control +
 *      "View Talent Profile" deep-link.
 *   6. Actions: Rank (reorder mode), Edit readiness, Remove (confirm → ranks
 *      shift up), Transfer, View History (dated change log drawer).
 *
 * Demo data is generated deterministically from the employee id + the global
 * `employees` pool, and all actions mutate in-memory state + log to history.
 *
 * Self-contained: scoped CSS (`scn-` prefix), single global window.SuccessionPanel.
 * ========================================================================== */
(function (global) {
  'use strict';

  /* ── Icons ─────────────────────────────────────────────────────────────── */
  const I = {
    close:   `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    filter:  `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>`,
    search:  `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
    plus:    `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
    chevD:   `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`,
    check:   `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    back:    `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`,
    groupBy: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="5" rx="1"/><path d="M7 13h14M7 18h14M3 13h.01M3 18h.01"/></svg>`,
    kebab:   `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/></svg>`,
    reorder: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4v16M6 7l3-3 3 3M15 20V4M18 17l-3 3-3-3"/></svg>`,
    history: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4.5A6 6 0 1 1 2.2 8"/><path d="M1 2.5v3h3"/><line x1="8" y1="5" x2="8" y2="8.5"/><line x1="8" y1="8.5" x2="10.5" y2="10"/></svg>`,
    readiness:`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
    transfer:`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7h11M18 7l-3-3M18 7l-3 3"/><path d="M17 17H6M6 17l3-3M6 17l3 3"/></svg>`,
    del:     `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/></svg>`,
    del:     `<svg width="16" height="16" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 3.5h12"/><path d="M2.5 3.5h9v9a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-9z"/><path d="M4.5 3.5V3a2.5 2.5 0 0 1 5 0v.5"/><path d="M5.5 6.5v4"/><path d="M8.5 6.5v4"/></svg>`,
    exclF:   `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M12 7v6" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="16.5" r="1.2" fill="#fff"/></svg>`,
    trash:   `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>`,
    up:      `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="6 11 12 5 18 11"/></svg>`,
    down:    `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="6 13 12 19 18 13"/></svg>`,
    grip:    `<svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor"><circle cx="4" cy="2.5" r="1"/><circle cx="8" cy="2.5" r="1"/><circle cx="4" cy="6" r="1"/><circle cx="8" cy="6" r="1"/><circle cx="4" cy="9.5" r="1"/><circle cx="8" cy="9.5" r="1"/></svg>`,
    extLink: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`,
    book:    `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
    sparkle: `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="m12 3 1.9 5.6L19.5 10 14.7 13.4l1.5 5.6L12 15.8 7.8 19l1.5-5.6L4.5 10l5.6-1.4Z"/></svg>`,
    graduate:`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 9 12 4 2 9l10 5 10-5Z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/><path d="M22 9v6"/></svg>`,
    edit:    `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
    details: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 7.5v.01"/></svg>`,
    chevL:   `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`,
    chevR:   `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`,
    sort:    `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path class="scn-sort-up" d="M8 20V4M4 8l4-4 4 4"/><path class="scn-sort-dn" d="M16 4v16M12 16l4 4 4-4"/></svg>`,
    cal:     `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>`,
    errCircle:`<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm3.5 12.1-1.4 1.4L12 13.4l-2.1 2.1-1.4-1.4 2.1-2.1-2.1-2.1 1.4-1.4 2.1 2.1 2.1-2.1 1.4 1.4-2.1 2.1 2.1 2.1Z"/></svg>`,
    position:`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/></svg>`,
    empty:   `<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="16" y="16" width="6" height="6" rx="1"/><path d="M12 8v4M5 16v-2h14v2"/></svg>`
  };

  /* ── Readiness taxonomy (configured values) ────────────────────────────── */
  const READINESS = [
    /* Green ramp on SDS Standard badges: the sooner someone is ready, the stronger the green; 2+ Years is Neutral Grey. */
    { key: 'immediate', label: 'Immediate', tone: 'rd1' },
    { key: '6m',        label: '6 Months',  tone: 'rd2' },
    { key: '1y',        label: '1 Year',    tone: 'rd3' },
    { key: '2y',        label: '2+ Years',  tone: 'rd4' }
  ];
  const READINESS_MAP = READINESS.reduce((m, r) => (m[r.key] = r, m), {});

  /* Visibility (to successor / to employee) — configured values, in logical order */
  const VISIBILITY = ['Always Visible', 'Never Visible', 'Immediate', '1 Month', '2 Months', '3 Months', '4 Months', '5 Months',
    '6 Months', '10 Months', '1 Year', '1.5 Years', '2 Years', '3 Years', '4 Years'];

  /* Learnings that can be tagged to a successor (prototype catalogue) */
  const LEARNING_POOL = {
    goal:   ['Lead a cross-team architecture review', 'Own the quarterly hiring plan', 'Mentor two engineers to promotion', 'Run the incident review programme', 'Present the roadmap to leadership'],
    course: ['Leading Through Change', 'Strategic Thinking for Managers', 'Coaching Conversations', 'Financial Acumen for Leaders', 'Stakeholder Management Essentials']
  };
  const LEARNING_TYPE = { goal: 'Development Goal', course: 'Course' };
  // What the Link learning panels list
  const GOAL_CATALOG = [
    { id: 'DG-101', name: 'Lead a cross-team architecture review',       category: 'Technical leadership',   timeline: '3 months' },
    { id: 'DG-102', name: 'Own the quarterly hiring plan',               category: 'People management',      timeline: '1 quarter' },
    { id: 'DG-103', name: 'Mentor two engineers to promotion',           category: 'People development',     timeline: '6 months' },
    { id: 'DG-104', name: 'Run the incident review programme',           category: 'Operational excellence', timeline: '3 months' },
    { id: 'DG-105', name: 'Present the roadmap to leadership',           category: 'Stakeholder management', timeline: '1 month' },
    { id: 'DG-106', name: 'Shadow the engineering director for a quarter', category: 'Leadership exposure',  timeline: '1 quarter' },
    { id: 'DG-107', name: 'Drive a cost-optimisation initiative',        category: 'Business acumen',        timeline: '6 months' },
    { id: 'DG-108', name: 'Lead the on-call process redesign',           category: 'Operational excellence', timeline: '2 months' },
    { id: 'DG-109', name: 'Build a technical strategy for the team',     category: 'Strategic thinking',     timeline: '6 months' },
    { id: 'DG-110', name: 'Run a cross-functional planning workshop',    category: 'Collaboration',          timeline: '1 month' }
  ];
  const COURSE_CATALOG = [
    { id: 'CR-2201', name: 'Leading Through Change',            provider: 'Darwinbox Learning',   duration: '2h 30m', format: 'Self-paced' },
    { id: 'CR-2202', name: 'Strategic Thinking for Managers',   provider: 'LinkedIn Learning',    duration: '4h',     format: 'Self-paced' },
    { id: 'CR-2203', name: 'Coaching Conversations',            provider: 'Darwinbox Learning',   duration: '1h 45m', format: 'Virtual classroom' },
    { id: 'CR-2204', name: 'Financial Acumen for Leaders',      provider: 'Coursera',             duration: '6h',     format: 'Self-paced' },
    { id: 'CR-2205', name: 'Stakeholder Management Essentials', provider: 'LinkedIn Learning',    duration: '2h',     format: 'Self-paced' },
    { id: 'CR-2206', name: 'Giving Effective Feedback',         provider: 'Darwinbox Learning',   duration: '1h',     format: 'Self-paced' },
    { id: 'CR-2207', name: 'Managing Remote Teams',             provider: 'Coursera',             duration: '3h 30m', format: 'Self-paced' },
    { id: 'CR-2208', name: 'Decision Making Under Uncertainty', provider: 'Harvard ManageMentor', duration: '2h 15m', format: 'Virtual classroom' },
    { id: 'CR-2209', name: 'Executive Presence',                provider: 'Darwinbox Learning',   duration: '1h 30m', format: 'In-person' },
    { id: 'CR-2210', name: 'Building High-Performing Teams',    provider: 'LinkedIn Learning',    duration: '3h',     format: 'Self-paced' }
  ];
  function learningItems(m) {
    // Lazily seed the tagged items so the list matches the card's Tagged Learnings count
    if (!m.learningItems) {
      const rnd = seeded(hash(m.id + ':lrn'));
      const used = new Set();
      m.learningItems = Array.from({ length: m.learnings || 0 }, () => {
        rnd(); const type = 'course';   // successors are tagged with courses only
        const name = LEARNING_POOL[type].find(n => !used.has(n)) || LEARNING_POOL[type][0];
        used.add(name);
        return { type, name };
      });
    }
    return m.learningItems;
  }

  /* Development goals on the successor's development plan — seeded per person, shown as cards in Successor details */
  const GOAL_STATUS = {
    notStarted: { label: 'Not Started', tag: 'draft' },
    inProgress: { label: 'In Progress', tag: 'info' },
    completed:  { label: 'Completed',   tag: 'success' }
  };
  /* PDP % — average completion of the person's development goals (same goals as the Successor details cards); null when there are none */
  function pdpPct(m) { const g = devGoals(m); return g.length ? Math.round(g.reduce((t, x) => t + x.progress, 0) / g.length) : null; }
  const COURSE_SKILLS = ['Creative Thinking', 'Stakeholder Management', 'Coaching', 'Strategic Planning', 'Decision Making', 'Communication', 'Financial Acumen', 'Change Management', 'Team Leadership'];
  /* Courses tagged to a development goal — seeded per goal, shown when the goal card expands */
  function goalCourses(m, g) {
    if (!g.courses) {
      const rnd = seeded(hash(m.id + ':' + g.id + ':crs')); rnd();
      const n = Math.floor(rnd() * 4);   // 0–3 courses
      g.courses = COURSE_CATALOG.map(c => ({ c, k: rnd() })).sort((a, b) => a.k - b.k).slice(0, n).map(({ c }) => {
        const progress = g.status === 'completed' ? 100 : (g.status === 'notStarted' ? 0 : Math.floor(rnd() * 11) * 10);
        const skills = COURSE_SKILLS.map(k => ({ k, r: rnd() })).sort((a, b) => a.r - b.r).slice(0, 1 + Math.floor(rnd() * 5)).map(x => x.k);
        return { id: c.id, name: c.name, provider: c.provider, progress, skills };
      });
    }
    return g.courses;
  }
  const _goalOpen = new Set();   // expanded goal cards (by person + goal) — survives redraws
  function devGoals(m) {
    if (!m.devGoals) {
      const rnd = seeded(hash(m.id + ':goals')); rnd();
      const r = rnd(), n = r < 0.15 ? 0 : (r < 0.45 ? 1 : (r < 0.8 ? 2 : 3));
      const picks = GOAL_CATALOG.map(g => ({ g, k: rnd() })).sort((a, b) => a.k - b.k).slice(0, n).map(x => x.g);
      m.devGoals = picks.map(g => {
        const t = rnd(), status = t < 0.3 ? 'notStarted' : (t < 0.8 ? 'inProgress' : 'completed');
        const progress = status === 'notStarted' ? 0 : (status === 'completed' ? 100 : 10 + Math.floor(rnd() * 8) * 10);
        const due = new Date(2027, Math.floor(rnd() * 9), 1 + Math.floor(rnd() * 27));
        return { id: g.id, name: g.name, category: g.category, status, progress, skills: Math.floor(rnd() * 5), due };
      });
    }
    return m.devGoals;
  }

  /* 9-box archetypes — mirror the calibration app's N-grid (box-view-panel.js _BOX_LABELS).
     Key "y,x": y 0=Low(bottom)…2=High(top), x 0=Low(left)…2=High(right). Tints match that component. */
  const BOX_ARCHE = {
    '2,0': { label: 'Unassigned Talent',     v: 'green-light' },
    '2,1': { label: 'Ready for Opportunity', v: 'cyan-light'  },
    '2,2': { label: 'Top Talent',            v: 'blue-light'  },
    '1,0': { label: 'New to Role',           v: 'amber-light' },
    '1,1': { label: 'Core Talent',           v: 'cyan-light'  },
    '1,2': { label: 'Emerging Talent',       v: 'cyan-light'  },
    '0,0': { label: 'Under Performing',      v: 'red-light'   },
    '0,1': { label: 'Solid Performer',       v: 'amber-light' },
    '0,2': { label: 'Outstanding Performer', v: 'green-light' }
  };
  /* rating 1–5 → bucket: 1–2 Low(0), 3 Medium(1), 4–5 High(2) (matches box-view-panel _bucket) */
  function nbBucket(v) { v = Number(v); if (!isFinite(v)) return 1; if (v <= 2) return 0; if (v <= 3) return 1; return 2; }
  /* cell 1..9 (1 = bottom-left … 9 = top-right) from Performance(x) & Potential(y) ratings */
  function boxCell(perf, pot) { return nbBucket(pot) * 3 + nbBucket(perf) + 1; }
  function boxLabel(cell) { const i = cell - 1; const a = BOX_ARCHE[Math.floor(i / 3) + ',' + (i % 3)]; return a ? a.label : '—'; }
  /* Config to mount the calibration app's N-grid component (box-view-panel.js) for one employee,
     mirroring the employee right-panel "N-Grid" tab (_mountEmpNgrid / _NGRID_PARAMS). */
  const NGRID_PARAMS = [
    { id: 'competency', label: 'Competency' },
    { id: 'skill', label: 'Skill' },
    { id: 'potential', label: 'Potential' },
    { id: 'promotion', label: 'Promotion Readiness' },
    { id: 'overall', label: 'Overall Rating' }
  ];
  function ngridOverall(e) {
    try { if (global.ORG && typeof global.ORG.computeOverall === 'function') return global.ORG.computeOverall(e); } catch (_) {}
    const w = { competency: 0.30, skill: 0.25, potential: 0.25, promotion: 0.20 };
    return Math.round((e.competency * w.competency + e.skill * w.skill + e.potential * w.potential + e.promotion * w.promotion) * 2) / 2;
  }
  function mountEmployeeNgrid(boardId, m) {
    const board = document.getElementById(boardId);
    if (!board) return;
    const src = pool().find(p => p.id === m.id);
    if (src && global.BoxViewPanel && typeof src.competency === 'number') {
      try {
        // One current-cycle point as the trajectory overlay — same as the employee N-grid tab,
        // which hides the per-cell count/ideal stats and drops the person's avatar in their cell.
        const traj = (typeof src.competency === 'number' && !src.l1Pending) ? [{
          id: src.id + '~cur', name: src.name, img: avatarUrl(src), cycleLabel: 'Current', current: true,
          competency: src.competency, skill: src.skill, potential: src.potential, promotion: src.promotion
        }] : null;
        global.BoxViewPanel.mount(board, {
          employees: [src],
          ratingParams: NGRID_PARAMS,
          defaultX: 'competency', defaultY: 'potential',
          computeOverall: ngridOverall,
          valueFn: (e, axis) => e.l1Pending ? null : (axis === 'overall' ? ngridOverall(e) : e[axis]),
          trajectory: traj,
          compact: true
        });
        return;
      } catch (e) { /* fall through to static */ }
    }
    board.innerHTML = labeledBox(m);   // graceful fallback if the component isn't available
  }

  /* ── Helpers ───────────────────────────────────────────────────────────── */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));

  /* ── Empty states (SDS error-framework: illustration · title · one line · up to two buttons) ──
     Illustrations are drawn for this panel in the SDS illustration style, using only themeIllustration-* tokens,
     so they recolour with the tenant theme. */
  const IL = {
    c: 'var(--sds-themeIllustration-charcoal,#1a1a1a)', w: 'var(--sds-themeIllustration-white,#fff)',
    l1: 'var(--sds-themeIllustration-light1,#eaf6fe)', l2: 'var(--sds-themeIllustration-light2,#d0ebff)',
    l4: 'var(--sds-themeIllustration-light4,#aed7ff)', l6: 'var(--sds-themeIllustration-light6,#61acff)',
    l8: 'var(--sds-themeIllustration-light8,#0183ff)'
  };
  /* SDS stock illustrations (Figma "SDS Illustrations" library) — recoloured only through themeIllustration-* tokens.
     noData: empty lists, plans, pools, history · search: search or filters that match nothing */
  const ART_NODATA = `<svg width="150" height="150" aria-hidden="true" focusable="false" viewBox="0 0 150 150" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M135.521 97.5742L118.22 78.2422V97.5742H135.521Z" fill="${IL.c}"/>
<path d="M64.5366 76.0772L31.894 78.5525L21.9932 63.0822L50.4585 61.5352L64.5366 76.0772Z" fill="${IL.w}" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<path d="M111.721 76.0742H64.7199L31.8555 78.5311L86.8136 78.8589L118.245 78.3407L111.721 76.0742Z" fill="${IL.c}" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<path d="M86.6201 135.463V78.3535L118.22 77.6094V135.463H86.6201Z" fill="${IL.w}" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<path d="M31.8691 78.3555H86.3022V135.999H31.8691V78.3555Z" fill="${IL.l6}"/>
<path d="M97.797 63.2344L86.1943 78.2406H118.218L128.583 63.2344H97.797Z" fill="${IL.w}" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<path d="M14.4131 96.6565L31.9415 78.5234H86.6348L69.8077 96.6565H14.4131Z" fill="${IL.w}" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<rect x="38.3682" y="118.914" width="29.9354" height="1.79837" fill="${IL.w}"/>
<rect x="115.717" y="105.523" width="29.9354" height="1.79837" transform="rotate(90 115.717 105.523)" fill="${IL.c}"/>
<rect x="38.3691" y="122.898" width="11.8812" height="1.79837" fill="${IL.w}"/>
<line x1="14.2832" y1="135.754" x2="135.793" y2="135.754" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<path d="M71.2891 27.3945L82.9467 27.3945L80.5494 55.3695H73.7645L71.2891 27.3945Z" fill="${IL.l6}"/>
<rect x="73.7646" y="60.6055" width="6.78485" height="6.63857" fill="${IL.l6}"/>
<path d="M117.84 43.8809C122.108 46.0149 124.218 40.8192 128.365 41.1052C129.707 41.1977 130.852 42.0307 131.257 42.4357" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<path d="M117.84 46.3692C122.108 48.5032 124.218 43.3074 128.365 43.5935C129.707 43.686 130.852 44.519 131.257 44.924" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<path d="M107.257 21.5006L110.554 18.8398" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<path d="M29.0033 114.368L24.7377 111.252" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<path d="M28.0729 115.806L25.0932 115.924" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<rect x="22.7979" y="48.3711" width="1.94012" height="1.94012" fill="${IL.c}"/>
</svg>`;
  const ART_SEARCH = `<svg width="150" height="150" aria-hidden="true" focusable="false" viewBox="0 0 150 150" fill="none" xmlns="http://www.w3.org/2000/svg">
<line x1="135.135" y1="131.758" x2="13.9571" y2="131.758" stroke="${IL.c}" stroke-width="0.5"/>
<path d="M67.8311 124.792C67.2082 123.622 65.8361 121.23 65.3302 121.02" stroke="${IL.w}" stroke-width="0.5" stroke-linecap="round"/>
<g clip-path="url(#scn-il-se-clip0_8527_42794)">
<rect width="122" height="1.83735" transform="matrix(1 0 0 -1 13.957 133.699)" fill="${IL.c}"/>
<line y1="-0.392448" x2="121.178" y2="-0.392448" transform="matrix(-1 6.32598e-08 1.41452e-07 1 135.135 133.699)" stroke="${IL.c}" stroke-width="0.784896"/>
</g>
<path d="M56.5178 64.3023C57.49 62.6057 59.2285 58.033 61.0954 57.9605C63.2808 57.8756 65.6363 61.2381 65.6363 61.2381L67.3401 65.5447L66.9556 71.1051L66.6884 78.1701C63.2878 82.8814 48.5764 76.9206 48.0826 72.5507C47.4268 66.7466 55.5502 65.9911 56.5178 64.3023Z" fill="${IL.c}"/>
<path d="M70.3049 81.8602C67.0878 79.9838 64.8229 76.295 64.2378 74.3901C63.2677 74.1674 60.8539 73.1248 59.8239 71.6274C56.445 66.7155 59.7051 63.2488 65.1053 65.6681C65.064 65.4121 65.9933 63.7217 67.5407 61.6675C69.3433 59.2746 75.3194 56.3218 79.9536 59.0927C84.5168 61.8211 87.0343 68.5006 84.1346 75.7558C81.2348 83.0109 74.8674 84.5213 70.3049 81.8602Z" fill="${IL.w}" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<path d="M80.2339 64.4768C77.5184 64.3547 68.236 60.3237 67.0399 65.8249C66.7121 67.2059 67.0303 68.2201 65.5568 68.3315C64.0845 68.1435 64.3672 66.5321 64.3672 66.5321C62.9673 65.4921 61.3134 64.6818 60.1403 64.4945C60.2559 58.6681 63.9512 55.5454 66.4351 56.0123C66.4351 56.0123 73.6549 46.4501 77.1987 52.3319C77.1987 52.3319 86.7026 47.1053 88.9436 56.4154C91.1847 65.7255 80.2339 64.4768 80.2339 64.4768Z" fill="${IL.c}"/>
<path d="M65.3386 70.8188C64.8573 68.9343 63.2057 67.5372 61.2469 67.5579C60.716 67.5846 60.6633 68.3664 61.1455 68.407C62.7567 68.4427 64.102 69.4138 64.4787 71.0179C64.6692 71.4628 65.4804 71.331 65.3386 70.8188Z" fill="${IL.c}"/>
<path d="M102.753 132.253C101.264 131.077 95.8597 131.175 93.344 131.37L89.5215 122.451C90.7957 122.19 94.1242 121.863 97.2646 121.863C105.222 121.864 118.225 132.905 114.289 134.352C113.511 134.638 111.902 133.429 111.085 132.253C111.509 132.972 112.503 135.238 111.085 135.879C110.335 136.218 109.386 135.461 108.79 133.911C109.001 134.663 108.649 135.575 108.046 135.879C106.556 136.631 104.616 133.723 102.753 132.253Z" fill="${IL.w}"/>
<path d="M93.344 131.37C95.8597 131.175 101.263 131.077 102.753 132.253C104.616 133.723 106.556 136.631 108.046 135.879C108.71 135.545 109.069 134.473 108.71 133.689C109.298 135.388 110.3 136.234 111.085 135.879C112.503 135.238 111.509 132.972 111.085 132.253C111.902 133.429 113.511 134.638 114.289 134.352C118.225 132.905 105.222 121.864 97.2646 121.863C94.1242 121.863 90.7957 122.19 89.5215 122.451L93.344 131.37Z" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<path d="M67.0798 86.5337C60.438 88.6396 56.14 112.418 55.3301 122.272H90.5633C90.6308 117.142 89.4055 105.306 87.9309 97.9732C85.1554 84.17 75.3819 83.9013 67.0798 86.5337Z" fill="${IL.l6}"/>
<path d="M109.996 102.918C109.996 104.473 91.7811 93.2026 83.5459 89.2376L85.4016 115.535C95.6955 119.881 112.656 125.558 121.624 122.904C130.591 120.251 122.659 89.8005 112.67 74.0547L101.185 74.0548C103.968 82.4042 109.996 101.362 109.996 102.918Z" fill="${IL.l6}"/>
<path d="M93.817 131.625H40.1396C41.8412 116.563 45.5131 97.9911 66.1227 87C61.6375 97.057 54.8651 120.357 58.2005 121.017C61.536 121.677 84.4893 120.8 94.854 120.525L93.817 131.625Z" fill="${IL.l6}"/>
<path d="M92.5718 63.75L76.1222 69.0762C75.7134 69.2086 75.4365 69.5893 75.4365 70.019V71.0162C75.4365 71.4488 75.7171 71.8314 76.1297 71.9614L93.9212 77.5664C92.7611 76.8432 90.0148 74.7917 88.3102 72.371C86.6055 69.9503 90.441 65.615 92.5718 63.75Z" fill="${IL.w}" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<path d="M109.163 63.75L95.3896 69.2982V71.743L110.248 77.5664C109.316 76.8432 107.108 74.7917 105.738 72.371C104.368 69.9503 107.451 65.615 109.163 63.75Z" fill="${IL.w}" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<circle cx="95.0399" cy="70.3573" r="7.37288" fill="${IL.w}" stroke="${IL.c}" stroke-width="0.5"/>
<circle cx="95.0404" cy="70.3568" r="6.24349" fill="${IL.w}" stroke="${IL.c}" stroke-width="0.5"/>
<circle cx="112.006" cy="70.3573" r="7.37288" fill="${IL.w}" stroke="${IL.c}" stroke-width="0.5"/>
<path d="M64.4289 101.008C66.3725 108.027 64.671 113.453 60.2314 120.565" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<path d="M81.9316 120.562L94.7259 120.731C94.2722 125.056 94.53 132.366 93.1844 132.366C91.8387 132.366 87.2529 132.366 85.1282 132.366" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<rect x="103.018" y="52.75" width="8.39973" height="2.65266" fill="${IL.l2}"/>
<rect x="108.467" y="48.5117" width="8.39973" height="2.65266" fill="${IL.l2}"/>
<rect x="106.112" y="55.6523" width="8.39973" height="2.65266" fill="${IL.l2}"/>
<rect x="31.8213" y="59.25" width="8.52674" height="2.69277" fill="${IL.l2}"/>
<rect x="34.9639" y="62.1953" width="8.52674" height="2.69277" fill="${IL.l2}"/>
<circle cx="112.007" cy="70.3568" r="6.49349" fill="${IL.w}" stroke="${IL.c}" stroke-width="0.5"/>
<path d="M84.916 95.2109C87.4702 101.248 87.4699 105.717 87.4702 111.465" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<path d="M107.485 128.914C110.089 130.412 110.059 130.295 111.13 132.317" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<path d="M104.835 130.074C107.69 131.298 107.706 131.136 108.709 133.697" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<mask id="scn-il-se-mask0_8527_42794" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="90" y="65" width="11" height="11">
<rect x="90.5303" y="65.7969" width="9.71834" height="9.71834" fill="${IL.l8}"/>
</mask>
<g mask="url(#scn-il-se-mask0_8527_42794)">
<path d="M95.3898 72.2732C95.896 72.2732 96.3262 72.0961 96.6805 71.7418C97.0348 71.3874 97.212 70.9572 97.212 70.451C97.212 69.9449 97.0348 69.5146 96.6805 69.1603C96.3262 68.806 95.896 68.6289 95.3898 68.6289C94.8836 68.6289 94.4534 68.806 94.0991 69.1603C93.7448 69.5146 93.5676 69.9449 93.5676 70.451C93.5676 70.9572 93.7448 71.3874 94.0991 71.7418C94.4534 72.0961 94.8836 72.2732 95.3898 72.2732ZM95.3898 71.5444C95.0861 71.5444 94.8279 71.4381 94.6154 71.2255C94.4028 71.0129 94.2965 70.7547 94.2965 70.451C94.2965 70.1473 94.4028 69.8892 94.6154 69.6766C94.8279 69.464 95.0861 69.3577 95.3898 69.3577C95.6935 69.3577 95.9516 69.464 96.1642 69.6766C96.3768 69.8892 96.4831 70.1473 96.4831 70.451C96.4831 70.7547 96.3768 71.0129 96.1642 71.2255C95.9516 71.4381 95.6935 71.5444 95.3898 71.5444ZM95.3898 73.488C94.4045 73.488 93.5069 73.213 92.697 72.663C91.8871 72.1129 91.3 71.3756 90.9355 70.451C91.3 69.5265 91.8871 68.7891 92.697 68.2391C93.5069 67.6891 94.4045 67.4141 95.3898 67.4141C96.3751 67.4141 97.2727 67.6891 98.0826 68.2391C98.8924 68.7891 99.4796 69.5265 99.844 70.451C99.4796 71.3756 98.8924 72.1129 98.0826 72.663C97.2727 73.213 96.3751 73.488 95.3898 73.488Z" fill="${IL.l6}"/>
</g>
<mask id="scn-il-se-mask1_8527_42794" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="107" y="65" width="10" height="11">
<rect x="107.149" y="65.7969" width="9.71834" height="9.71834" fill="${IL.l8}"/>
</mask>
<g mask="url(#scn-il-se-mask1_8527_42794)">
<path d="M112.007 72.2732C112.513 72.2732 112.943 72.0961 113.298 71.7418C113.652 71.3874 113.829 70.9572 113.829 70.451C113.829 69.9449 113.652 69.5146 113.298 69.1603C112.943 68.806 112.513 68.6289 112.007 68.6289C111.501 68.6289 111.071 68.806 110.716 69.1603C110.362 69.5146 110.185 69.9449 110.185 70.451C110.185 70.9572 110.362 71.3874 110.716 71.7418C111.071 72.0961 111.501 72.2732 112.007 72.2732ZM112.007 71.5444C111.703 71.5444 111.445 71.4381 111.233 71.2255C111.02 71.0129 110.914 70.7547 110.914 70.451C110.914 70.1473 111.02 69.8892 111.233 69.6766C111.445 69.464 111.703 69.3577 112.007 69.3577C112.311 69.3577 112.569 69.464 112.781 69.6766C112.994 69.8892 113.1 70.1473 113.1 70.451C113.1 70.7547 112.994 71.0129 112.781 71.2255C112.569 71.4381 112.311 71.5444 112.007 71.5444ZM112.007 73.488C111.022 73.488 110.124 73.213 109.314 72.663C108.504 72.1129 107.917 71.3756 107.553 70.451C107.917 69.5265 108.504 68.7891 109.314 68.2391C110.124 67.6891 111.022 67.4141 112.007 67.4141C112.992 67.4141 113.89 67.6891 114.7 68.2391C115.51 68.7891 116.097 69.5265 116.461 70.451C116.097 71.3756 115.51 72.1129 114.7 72.663C113.89 73.213 112.992 73.488 112.007 73.488Z" fill="${IL.l6}"/>
</g>
<path d="M35.6602 95.3374C35.0262 93.7448 34.3019 92.5925 34.2417 91.4478C33.5827 92.4756 32.1582 94.8892 31.732 96.3214C31.1993 98.1116 31.3305 99.4671 31.9277 100.635C32.7773 102.297 35.4973 101.468 35.9705 100.414C36.4437 99.3591 36.2873 96.913 35.6602 95.3374Z" fill="${IL.l2}"/>
<path d="M22.1172 103.979C20.976 103.233 19.9775 102.814 19.4145 102.097C19.456 103.067 19.6335 105.29 20.0115 106.417C20.484 107.825 21.1896 108.647 22.1127 109.134C23.4259 109.827 24.8165 108.043 24.6418 107.14C24.4672 106.237 23.2462 104.717 22.1172 103.979Z" fill="${IL.l2}"/>
<path d="M40.2454 106.42C41.0543 105.322 41.5278 104.348 42.2755 103.827C41.3044 103.814 39.0756 103.867 37.9294 104.181C36.4966 104.574 35.6365 105.233 35.0987 106.127C34.3337 107.399 36.0371 108.888 36.9481 108.764C37.8592 108.64 39.4452 107.506 40.2454 106.42Z" fill="${IL.l2}"/>
<path d="M23.6699 97.7111C22.86 97.2581 22.1623 97.021 21.7464 96.5604C21.8202 97.2173 22.0452 98.7178 22.3548 99.4651C22.7419 100.399 23.2596 100.924 23.9092 101.211C24.8334 101.62 25.6937 100.343 25.5327 99.7385C25.3716 99.1338 24.4711 98.1592 23.6699 97.7111Z" fill="${IL.l2}"/>
<path d="M21.4676 113.405C20.816 112.744 20.4024 112.134 19.848 111.855C20.5009 111.752 22.0073 111.571 22.81 111.672C23.8133 111.797 24.4567 112.157 24.9059 112.707C25.5449 113.49 24.5423 114.658 23.9165 114.663C23.2908 114.668 22.1122 114.058 21.4676 113.405Z" fill="${IL.l2}"/>
<g opacity="0.1">
<path d="M35.9021 114.376C36.3641 113.907 36.6574 113.475 37.0505 113.277C36.5876 113.204 35.5194 113.076 34.9503 113.147C34.2388 113.236 33.7826 113.491 33.4641 113.881C33.011 114.436 33.722 115.265 34.1657 115.268C34.6094 115.272 35.4451 114.84 35.9021 114.376Z" fill="${IL.l8}"/>
</g>
<path d="M28.3539 116.723C28.3495 116.789 28.3717 116.854 28.4159 116.903C28.4602 116.952 28.5228 116.982 28.5897 116.986C28.6566 116.99 28.7222 116.967 28.7716 116.923C28.821 116.878 28.8502 116.816 28.8531 116.75C28.8531 116.75 28.8531 116.75 28.8531 116.75C28.8708 116.355 28.8921 115.958 28.9166 115.561C29.1546 112.615 29.2677 109.525 30.4626 106.856C31.8999 104.061 34.9487 101.697 34.5559 98.2275C34.4132 97.2915 34.2509 96.3617 34.0346 95.4405C33.9403 95.0532 33.8477 94.6627 33.7004 94.293C33.8399 94.6655 33.9242 95.0573 34.0103 95.446C34.207 96.3703 34.3495 97.3019 34.4725 98.2392C34.792 101.633 31.7474 103.9 30.2129 106.713C28.8992 109.501 28.7512 112.556 28.4428 115.527C28.4098 115.926 28.38 116.325 28.3539 116.723Z" fill="${IL.c}"/>
<path d="M36.1835 116.367H20.6772C20.526 116.367 20.3885 116.455 20.3249 116.592L19.7775 117.775C19.7264 117.886 19.73 118.014 19.7875 118.121L20.3195 119.116C20.387 119.243 20.5186 119.322 20.6618 119.322H36.2003C36.3159 119.322 36.4256 119.27 36.4993 119.181L37.3266 118.181C37.439 118.045 37.4458 117.851 37.3431 117.708L36.499 116.529C36.4261 116.428 36.3086 116.367 36.1835 116.367Z" fill="${IL.c}" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<path d="M30.2083 116.225C30.1915 116.289 30.201 116.357 30.2355 116.414C30.2699 116.47 30.3264 116.511 30.3919 116.527C30.4574 116.543 30.5264 116.533 30.583 116.499C30.6397 116.464 30.6794 116.408 30.694 116.344C30.694 116.344 30.694 116.344 30.694 116.344C30.7474 116.108 30.8106 115.872 30.8795 115.637C31.4231 113.876 32.15 112.118 33.2061 110.61C34.7563 108.535 36.8299 106.899 38.8559 105.268C39.0501 105.113 39.2449 104.957 39.4384 104.801C39.2398 104.95 39.0399 105.1 38.8405 105.249C36.761 106.812 34.633 108.372 32.9784 110.435C31.8312 111.965 31.0483 113.7 30.4261 115.495C30.3468 115.735 30.273 115.978 30.2083 116.225Z" fill="${IL.c}"/>
<path d="M27.7311 116.268C27.7482 116.333 27.7388 116.4 27.7043 116.457C27.6699 116.514 27.6133 116.555 27.5476 116.571C27.4819 116.587 27.4127 116.576 27.3561 116.542C27.2994 116.508 27.2598 116.452 27.2454 116.387C27.2454 116.387 27.2454 116.387 27.2454 116.387C27.2003 116.185 27.1515 115.983 27.1001 115.781C26.5733 113.842 25.9864 111.849 24.8784 110.185C23.8382 108.771 22.9065 107.275 21.5092 106.192C21.3459 106.054 21.1884 105.924 21.0215 105.789C21.0215 105.789 21.0215 105.789 21.0215 105.789C21.1935 105.918 21.3563 106.041 21.5249 106.173C22.9637 107.197 23.9785 108.684 25.0635 110.043C26.2859 111.735 26.9411 113.702 27.558 115.655C27.6185 115.858 27.6765 116.062 27.7311 116.268Z" fill="${IL.c}"/>
<path d="M27.1197 116.234C27.1581 116.288 27.1724 116.354 27.1582 116.419C27.1442 116.484 27.1027 116.542 27.0444 116.579C26.9861 116.616 26.9162 116.63 26.8514 116.616C26.7866 116.602 26.7323 116.561 26.699 116.504C26.699 116.504 26.699 116.504 26.699 116.504C26.6531 116.425 26.6056 116.346 26.5568 116.267C26.0749 115.517 25.5503 114.743 24.8692 114.195C24.228 113.729 23.6349 113.22 22.8892 112.945C22.8006 112.908 22.7156 112.874 22.6257 112.838C22.6257 112.838 22.6257 112.838 22.6257 112.838C22.7183 112.866 22.8061 112.892 22.8978 112.921C23.6637 113.127 24.3324 113.601 24.9982 114.001C25.7963 114.537 26.377 115.264 26.9487 115.999C27.0066 116.076 27.0636 116.154 27.1197 116.234Z" fill="${IL.c}"/>
<path d="M30.932 117.175C30.8937 117.229 30.8793 117.295 30.8935 117.36C30.9076 117.425 30.9491 117.483 31.0074 117.52C31.0657 117.558 31.1356 117.571 31.2003 117.557C31.2651 117.543 31.3195 117.502 31.3528 117.445C31.3528 117.445 31.3528 117.445 31.3528 117.445C31.3986 117.366 31.4462 117.287 31.495 117.209C31.9768 116.458 32.5015 115.685 33.1826 115.137C33.8237 114.67 34.4169 114.161 35.1626 113.886C35.2511 113.849 35.3362 113.815 35.426 113.78C35.426 113.78 35.426 113.78 35.426 113.78C35.3335 113.807 35.2456 113.834 35.154 113.863C34.3881 114.069 33.7194 114.542 33.0535 114.943C32.2555 115.479 31.6748 116.205 31.1031 116.94C31.0451 117.017 30.9882 117.095 30.932 117.175Z" fill="${IL.c}"/>
<path d="M28.7751 116.311C28.7916 116.375 28.7818 116.443 28.7474 116.499C28.713 116.556 28.6567 116.597 28.5915 116.613C28.5263 116.629 28.4576 116.618 28.4009 116.584C28.3442 116.549 28.3043 116.494 28.2894 116.429C28.2894 116.429 28.2894 116.429 28.2894 116.429C28.2125 116.078 28.1842 115.74 28.1528 115.4C27.8062 111.026 27.9024 106.534 26.3034 102.442C25.6992 100.894 24.5787 99.6449 23.2154 98.7068C22.9491 98.5019 22.6833 98.2952 22.4211 98.0859C22.6884 98.2887 22.9591 98.4886 23.2304 98.6868C24.6098 99.5827 25.7947 100.839 26.4377 102.38C28.162 106.49 28.1714 111.02 28.6255 115.353C28.6634 115.682 28.7035 116.023 28.7751 116.311Z" fill="${IL.c}"/>
<path d="M22.8415 131.176L21.1536 119.742C21.119 119.507 21.3006 119.297 21.5376 119.297H35.6802C35.9142 119.297 36.095 119.502 36.0653 119.734L34.6002 131.168C34.5753 131.362 34.4105 131.507 34.2152 131.507H23.2255C23.033 131.507 22.8696 131.366 22.8415 131.176Z" fill="${IL.w}" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<path d="M22.3525 120.48L24.1572 130.647" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<path d="M106.255 34.2354C110.51 36.3627 112.613 31.1833 116.747 31.4684C118.085 31.5607 119.226 32.3911 119.63 32.7948" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<path d="M106.255 36.7159C110.51 38.8432 112.613 33.6638 116.747 33.9489C118.085 34.0411 119.226 34.8716 119.63 35.2752" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<path d="M42.5395 88.4378L47.524 86.7369" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<path d="M41.8996 86.8566L43.5076 84.3546" stroke="${IL.c}" stroke-width="0.5" stroke-linecap="round"/>
<rect x="41.0771" y="32.1758" width="3.83447" height="3.83447" transform="rotate(42.1741 41.0771 32.1758)" fill="${IL.c}"/>
<defs>
<clipPath id="scn-il-se-clip0_8527_42794">
<rect width="122" height="1.83735" fill="${IL.w}" transform="matrix(1 0 0 -1 13.957 133.699)"/>
</clipPath>
</defs>
</svg>`;
  const ART = { people: ART_NODATA, stack: ART_NODATA, noData: ART_NODATA, search: ART_SEARCH };
  /* actions: [{ key, label, kind:'secondary'|'tertiary' }] — wire with wireEmpty(scope, { key: fn }) */
  function emptyState({ art = 'stack', title, sub, actions = [], compact = false }) {
    return `<div class="scn-es ${compact ? 'scn-es--compact' : ''}" role="status">
      <div class="scn-es-art">${ART[art] || ART.stack}</div>
      <div class="scn-es-title">${title}</div>
      ${sub ? `<div class="scn-es-sub">${sub}</div>` : ''}
      ${actions.length ? `<div class="scn-es-acts">${actions.map(a => `<button type="button" class="${a.kind === 'tertiary' ? 'scn-btn-tertiary' : 'scn-btn-secondary'}" data-es="${a.key}">${a.icon || ''}<span>${a.label}</span></button>`).join('')}</div>` : ''}
    </div>`;
  }
  function wireEmpty(scope, handlers) {
    scope.querySelectorAll('[data-es]').forEach(b => { const fn = handlers[b.dataset.es]; if (fn) b.addEventListener('click', e => { e.stopPropagation(); fn(); }); });
  }
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0); }
  function seeded(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; }; }
  function today() { return new Date(2026, 11, 16); }
  function fmtDate(d) { return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }); }
  function fmtDMY(d) { const p = n => String(n).padStart(2, '0'); return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()}`; }
  const LEVELS = ['Low', 'Medium', 'High'];

  let _ctx = {};               // { employees, cycleId } passed in from the host at open()
  function pool() {
    try { if (Array.isArray(_ctx.employees) && _ctx.employees.length) return _ctx.employees; } catch (e) {}
    try { if (Array.isArray(global.employees) && global.employees.length) return global.employees; } catch (e) {}
    try { if (global.ORG && global.ORG.employeesForCycle) return global.ORG.employeesForCycle(_ctx.cycleId || global.CYCLE_ID); } catch (e) {}
    return [];
  }
  function avatarUrl(p) {
    if (p && p.img) return p.img;
    try { if (global.ORG && global.ORG.avatarFor && p && p.name) return global.ORG.avatarFor(p.name); } catch (e) {}
    return '';
  }
  function toast(msg, variant) { try { if (typeof global.showToast === 'function') return global.showToast(msg, variant || 'success'); } catch (e) {} }

  /* ── State ─────────────────────────────────────────────────────────────── */
  const _plans = {};           // empId → { successors:[], roleSuccessors:[], history:[] }
  let _emp = null;             // current employee
  let _tab = 'successor';      // successor | successorTo
  let _group = 'successors';   // successors | roleSuccessors
  let _query = '';
  let _reorder = false;
  let _reorderSnapshot = null;
  let _sel = new Set();        // selected row ids (bulk actions)
  let _page = 1, _pageSize = 10;
  let _groupBy = null;         // null | 'readiness' | 'box' — SDS grouped table
  const _gCollapsed = new Set();
  let _sort = null;            // { key:'readiness', dir:'asc'|'desc' } — Role Successors only
  let _toGroup = 'plans';      // Successor To tab: plans | pools
  let _toPage = 1, _tpPage = 1; // current page of the Successor To and Talent Pools tables
  let _mode = 'succession';   // succession | talentPools — the same panel shell serves both
  let _access = 'full';        // full = add directly · nominate = can only nominate (shows as Nominated until approved)
  const _posPlans = {};        // empId → position-based plans this employee is a successor in
  function resetListState() { _sel = new Set(); _page = 1; _sort = null; _toPage = 1; _tpPage = 1; }

  /* Role-pool details — relation to the employee and the talent pool the person sits in.
     Own seed per person so adding these doesn't shift the rest of the generated data. */
  function rolePoolsOf(owner) { const r = (owner && owner.role) || 'Role'; const d = (owner && (owner.function || owner.dept)) || 'Engineering'; return [`${r} Pool`, `${d} Leadership Pool`]; }
  function rolePools() { return rolePoolsOf(_emp); }
  function relationOf(m) { if (m.relation === undefined) { const r = seeded(hash(m.id + ':rel'))(); m.relation = r < 0.3 ? 'Direct Reportee' : (r < 0.45 ? 'Skip-level Reportee' : ''); } return m.relation; }
  function poolFor(owner, m) { if (!m.pool) m.pool = rolePoolsOf(owner)[seeded(hash((owner && owner.id) + ':' + m.id + ':pool'))() < 0.55 ? 0 : 1]; return m.pool; }
  function poolOf(m) { return poolFor(_emp, m); }
  const READINESS_ORDER = READINESS.reduce((o, r, i) => (o[r.key] = i, o), {});

  function member(p, rank, rnd) {
    // Real 9-box cell from the source employee's ratings when present; else deterministic fallback.
    const perf = (typeof p.competency === 'number') ? p.competency : (typeof p.overall === 'number' ? p.overall : null);
    const pot = (typeof p.potential === 'number') ? p.potential : null;
    const box = (perf != null && pot != null) ? boxCell(perf, pot) : (1 + Math.floor(rnd() * 9));
    const added = new Date(2025, 2 + Math.floor(rnd() * 9), 1 + Math.floor(rnd() * 27));
    const updated = new Date(added.getTime() + Math.floor(rnd() * 60) * 86400000);
    return {
      id: p.id, name: p.name,
      role: p.role || 'Associate',
      dept: p.function || p.dept || 'General',
      img: avatarUrl(p),
      rank: rank,
      readiness: READINESS[Math.floor(rnd() * READINESS.length)].key,
      box: box,                               // 9-box cell 1..9 (1=bottom-left … 9=top-right)
      perf: perf, pot: pot,
      learnings: Math.floor(rnd() * 4),       // tagged learnings count
      addedOn: added,
      updatedOn: updated,
      source: rnd() < 0.5 ? 'Manual' : 'System',
      succCount: Math.floor(rnd() * 4),           // successors this person has
      succToCount: 1 + Math.floor(rnd() * 3),     // plans this person is a successor to
      flags: {
        criticality: LEVELS[Math.floor(rnd() * 3)],
        attrition: LEVELS[Math.floor(rnd() * 3)],
        engagement: LEVELS[Math.floor(rnd() * 3)],
        impact: LEVELS[Math.floor(rnd() * 3)],
        relocation: rnd() < 0.45 ? (rnd() < 0.5 ? 'Yes' : 'No') : '',
        certificates: rnd() < 0.45 ? String(1 + Math.floor(rnd() * 4)) : ''
      }
    };
  }

  /* Empty-state demo: this employee starts with no successors, no role successors, isn't anyone's successor,
     sits in no position plan or talent pool and has no history — so every empty state in the panel can be seen. */
  const EMPTY_DEMO_ID = 'EMP-004';   // Hayato Sato
  const NO_ROLE_POOL_IDS = new Set(['EMP-008']);   // Karan Mehta — no role succession pool: only Employee Successors, no Role Successors tab
  const TP_SHOWCASE_ID = 'EMP-001';  // Arjun Kapoor — talent pools show every membership state (approved, pending ×2, graduated, archived)
  function buildPlan(emp) {
    if (emp.id === EMPTY_DEMO_ID) return { successors: [], roleSuccessors: [], history: [] };
    const rnd = seeded(hash(emp.id + ':succ'));
    const others = pool().filter(p => p.id !== emp.id && p.id !== EMPTY_DEMO_ID);
    // Deterministic shuffle
    const shuffled = others.map(p => ({ p, k: rnd() })).sort((a, b) => a.k - b.k).map(x => x.p);
    const nSucc = 2 + Math.floor(rnd() * 2);        // 2–3 ranked successors
    const nPool = 9 + Math.floor(rnd() * 5);        // 9–13 role-pool members (pools run larger than ranked plans)
    const successors = shuffled.slice(0, nSucc).map((p, i) => member(p, i + 1, rnd));
    const roleSuccessors = shuffled.slice(nSucc, nSucc + nPool).map((p) => { const m = member(p, null, rnd); return m; });
    // History entries use the audit-timeline shape: who acted, what happened, optional before → after detail (HTML).
    const s0 = successors[0], s1 = successors[1] || successors[0], r0 = roleSuccessors[0];
    const rl = k => esc(READINESS_MAP[k].label);
    const history = [
      { date: new Date(2026, 7, 4, 10, 12),  who: 'Priya Sharma', whoId: 'HRBP-001', kind: 'add',       subjectId: s0.id, action: `Added ${s0.name} as a successor` },
      { date: new Date(2026, 7, 4, 10, 15),  who: 'Priya Sharma', whoId: 'HRBP-001', kind: 'add',       subjectId: s1.id, action: `Added ${s1.name} as a successor` },
      r0 && { date: new Date(2026, 8, 12, 14, 40), who: 'Priya Sharma', whoId: 'HRBP-001', kind: 'add', subjectId: r0.id, action: `Added ${r0.name} to the role pool` },
      { date: new Date(2026, 9, 3, 9, 5),    who: 'System',                         kind: 'readiness', subjectId: s1.id, action: `Updated ${s1.name}'s readiness`, detail: `Readiness ${changeHTML(rl(s1.readiness === '2y' ? '1y' : '2y'), rl(s1.readiness))}` },
      { date: new Date(2026, 10, 21, 16, 28), who: 'Priya Sharma', whoId: 'HRBP-001', kind: 'rank',     subjectId: s1.id, action: `Changed ${s1.name}'s rank`, detail: `Rank ${changeHTML(1, s1.rank)}` }
    ].filter(Boolean).reverse();
    return { successors, roleSuccessors, history };
  }

  // Before → after tokens, styled by the audit timeline (.alp-old / .alp-new)
  function changeHTML(from, to) { return `<span class="alp-old">${from}</span>→<span class="alp-new">${to}</span>`; }

  function planFor(emp) {
    if (!_plans[emp.id]) _plans[emp.id] = buildPlan(emp);
    return _plans[emp.id];
  }

  // kind: add | remove | rank | readiness | transfer · action: plain text · detail: optional HTML (escape names first)
  function log(kind, action, detail, subjectId) { logTo(planFor(_emp))(kind, action, detail, subjectId); }
  const logTo = plan => (kind, action, detail, subjectId) => plan.history.unshift({ date: new Date(), who: 'You', kind, action, detail, subjectId });

  function currentList() {
    const p = planFor(_emp);
    return _group === 'successors' ? p.successors : p.roleSuccessors;
  }

  /* ── CSS ───────────────────────────────────────────────────────────────── */
  const CSS = `
/* ── SuccessionPanel — Sapien Design System tokens (token-first · 8-pt grid · no card shadow · no focus ring D52) ── */
#scn-root { font-family:var(--sds-font-family,'DarwinSans','Darwin Sans','Noto Sans',sans-serif); }
#scn-backdrop { position:fixed; inset:0; background:var(--sds-bg-overlay-blanket,#2020207a); z-index:1300; opacity:0; pointer-events:none; transition:opacity .22s ease; }
#scn-backdrop.is-open { opacity:1; pointer-events:auto; }
/* Panel Right · Large (960 × full viewport) · box-shadow-level-2 */
#scn-panel { position:fixed; top:0; right:0; bottom:0; width:960px; max-width:96vw;   /* SDS Panel Right › Large (960) */
  background:var(--sds-bg-neutralWhite-default,#fff);
  z-index:1301; display:flex; flex-direction:column; transform:translateX(100%);
  transition:transform .28s cubic-bezier(.22,1,.36,1); box-shadow:var(--sds-box-shadow-level-2,0 8px 16px 0 rgba(32,32,32,.16)); overflow:hidden; }
#scn-panel.is-open { transform:translateX(0); }

/* Header — 56px, 16/16/16/24 padding */
#scn-root .scn-head { flex:0 0 auto; display:flex; align-items:center; gap:var(--sds-gap-16,16px); min-height:56px; box-sizing:border-box; padding:var(--sds-padding-16,16px) var(--sds-padding-16,16px) var(--sds-padding-16,16px) var(--sds-padding-24,24px); }   /* SDS Panel Right header: no bottom stroke */
#scn-root .scn-head-id { min-width:0; flex:1; }
#scn-root .scn-head-name { font-size:var(--sds-title-xs-medium-font-size,20px); font-weight:var(--sds-title-xs-medium-font-weight,500); line-height:var(--sds-title-xs-medium-line-height,24px); color:var(--sds-text-neutral-title,#131313); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
/* Employee block — avatar, name, ID · role, between the header and the tabs */
#scn-root .scn-emp { flex:0 0 auto; display:flex; align-items:center; gap:var(--sds-gap-12,12px); padding:var(--sds-padding-16,16px) var(--sds-padding-24,24px) var(--sds-padding-12,12px); }
#scn-root .scn-emp-act { margin-left:auto; flex:0 0 auto; display:flex; align-items:center; gap:var(--sds-gap-8,8px); }
#scn-root .scn-emp-av { width:40px; height:40px; border-radius:50%; background-size:cover; background-position:center; flex:0 0 auto; background-color:var(--sds-bg-neutralBlue-default,#d9efff); }
#scn-root .scn-emp-id { min-width:0; flex:0 1 auto; }
#scn-root .scn-emp-name { font-size:var(--sds-body-l-medium-font-size,16px); font-weight:var(--sds-body-l-medium-font-weight,500); line-height:var(--sds-body-l-medium-line-height,20px); color:var(--sds-text-neutral-title,#131313); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
#scn-root .scn-emp-sub { font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-neutral-labelLight,#797979); margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
#scn-root .scn-ic { width:24px; height:24px; display:inline-flex; align-items:center; justify-content:center; border-radius:var(--sds-border-radius-2,2px); color:var(--sds-icon-neutralGrey-default,#4d4d4d); cursor:pointer; background:transparent; border:none; }
#scn-root .scn-ic:hover { background:var(--sds-bg-neutralGrey-hover-light,#f6f6f6); }

/* Tabs — SDS Horizontal tabs (mirrors .main-tab): body/m/medium, ghost→title, 3px themeBg-active indicator */
#scn-root .scn-tabs { flex:0 0 auto; display:flex; gap:var(--sds-gap-24,24px); padding:0 var(--sds-padding-24,24px); background:var(--sds-bg-neutralWhite-default,#fff); border-bottom:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9); }
#scn-root .scn-tab { position:relative; display:flex; align-items:center; gap:var(--sds-gap-8,8px); padding:var(--sds-padding-12,12px) 0; background:transparent; border:none; outline:none; cursor:pointer;
  font-family:inherit; font-size:var(--sds-body-m-medium-font-size,14px); font-weight:var(--sds-body-m-medium-font-weight,500); line-height:var(--sds-body-m-medium-line-height,18px); color:var(--sds-text-neutral-ghost,#a6a6a6); }
#scn-root .scn-tab:hover:not(.is-active) { color:var(--sds-text-neutral-label,#4d4d4d); }
#scn-root .scn-tab.is-active { color:var(--sds-text-neutral-title,#131313); }
#scn-root .scn-tab.is-active::after { content:''; position:absolute; bottom:-1px; left:0; right:0; height:3px; background:var(--sds-themeBg-active,var(--sds-bg-neutralBlue-active,#0183ff)); }

/* Toolbar */
#scn-root .scn-toolbar { flex:0 0 auto; display:flex; flex-direction:column; gap:var(--sds-gap-12,12px); padding:var(--sds-padding-16,16px) var(--sds-padding-24,24px) var(--sds-padding-12,12px); }
/* Segmented control — white container, 1px border, radius-4; active = themeBg-default + themeBorder-active */
#scn-root .scn-seg { display:inline-flex; align-self:flex-start; height:32px; background:var(--sds-bg-neutralWhite-default,#fff); border:1px solid var(--sds-border-neutralGrey-default,#a6a6a6); border-radius:var(--sds-border-radius-4,4px); gap:1px; overflow:hidden; }
#scn-root .scn-seg-btn { display:inline-flex; align-items:center; justify-content:center; gap:var(--sds-gap-6,6px); height:100%; padding:0 var(--sds-padding-12,12px); border:none; background:transparent; cursor:pointer;
  font:inherit; font-size:var(--sds-body-m-book-font-size,14px); color:var(--sds-text-neutral-body,#202020); white-space:nowrap; border-radius:var(--sds-border-radius-4,4px); }
/* SDS Badge/Count — Neutral on the inactive segment, Brand (with the 1px white ring drawn outside, D68) on the active one */
#scn-root .scn-seg-btn .scn-seg-count { display:inline-flex; align-items:center; justify-content:center; box-sizing:border-box; height:14px; min-width:14px; padding:0 var(--sds-padding-4,4px) 1px; border-radius:var(--sds-border-radius-24,24px); font-size:var(--sds-caption-medium-medium-font-size,10px); font-weight:var(--sds-caption-medium-medium-font-weight,500); line-height:var(--sds-caption-medium-medium-line-height,14px); background:var(--sds-bg-neutralGrey-default,#d2d2d2); color:var(--sds-text-neutral-label,#4d4d4d); }
#scn-root .scn-seg-btn.is-active .scn-seg-count { background:var(--sds-themeBg-active,#0183ff); color:var(--sds-text-feedback-Null,#fff); box-shadow:0 0 0 var(--sds-border-weight-small,1px) var(--sds-border-neutralWhite-default,#fff); }
#scn-root .scn-seg-btn.is-active { background:var(--sds-themeBg-default,var(--sds-bg-neutralBlue-default,#d9efff)); box-shadow:inset 0 0 0 1px var(--sds-themeBorder-active,var(--sds-bg-neutralBlue-active,#0183ff)); color:var(--sds-text-neutral-title,#131313); font-weight:var(--sds-body-m-medium-font-weight,500); }
#scn-root .scn-seg-row { display:flex; align-items:center; justify-content:space-between; gap:var(--sds-gap-12,12px); }
#scn-root .scn-tools-row { display:flex; align-items:center; gap:var(--sds-gap-8,8px); }
#scn-root .scn-tools-row .scn-searchwrap { flex:0 0 300px; max-width:300px; }
#scn-root .scn-tools-right { display:flex; align-items:center; gap:var(--sds-gap-8,8px); margin-left:auto; }
#scn-root .scn-searchwrap { flex:1; min-width:0; position:relative; display:flex; align-items:center; }
#scn-root .scn-searchwrap > svg { position:absolute; left:10px; color:var(--sds-icon-neutralGrey-default,#4d4d4d); pointer-events:none; }
#scn-root .scn-search { width:100%; height:32px; box-sizing:border-box; padding:0 var(--sds-padding-12,12px) 0 32px; border:1px solid var(--sds-border-neutralGrey-default,#a6a6a6);
  border-radius:var(--sds-border-radius-4,4px); font:inherit; font-size:var(--sds-body-m-book-font-size,14px); color:var(--sds-text-neutral-title,#131313); outline:none; background:var(--sds-bg-neutralWhite-default,#fff); }
#scn-root .scn-search::placeholder { color:var(--sds-text-neutral-ghost,#a6a6a6); }
#scn-root .scn-search:focus { border-color:var(--sds-border-neutralBlue-active,#0183ff); }
/* Tertiary icon buttons — bordered, radius-4, border→blue on focus (no ring) */
/* SDS grouped table — full-width group header row: light grey fill, chevron, group label, count */
#scn-root .scn-grow { background:var(--sds-bg-neutralGrey-light3,#f7f7f7); border-bottom:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-light2,#e9e9e9); }
#scn-root .scn-gcell { grid-column:1 / -1; display:flex; align-items:center; gap:var(--sds-gap-8,8px); min-height:40px; box-sizing:border-box; padding:var(--sds-padding-8,8px) var(--sds-padding-12,12px); cursor:pointer; user-select:none; }
#scn-root .scn-gcell:hover { background:var(--sds-bg-neutralGrey-hover-light,#f2f2f2); }
#scn-root .scn-gchev { display:inline-flex; width:24px; height:24px; align-items:center; justify-content:center; color:var(--sds-icon-neutralGrey-default,#4d4d4d); transition:transform .18s ease; }
#scn-root .scn-gchev svg { width:16px; height:16px; }
#scn-root .scn-gchev.is-collapsed { transform:rotate(-90deg); }
#scn-root .scn-gcount { color:var(--sds-text-neutral-labelLight,#797979); font-weight:var(--sds-body-m-book-font-weight,400); }
#scn-root .scn-glabel { font-size:var(--sds-body-m-medium-font-size,14px); font-weight:var(--sds-body-m-medium-font-weight,500); line-height:var(--sds-body-m-medium-line-height,18px); color:var(--sds-text-neutral-title,#131313); }
#scn-root .scn-gfoot { justify-content:flex-start; }
#scn-root .scn-menu.scn-gb-menu { min-width:160px; width:160px; }   /* beats the shared .scn-menu min-width (232px), declared later */
/* SDS Filter Pill (quick-filter style) — Group By. 24px, 6×12 padding, 6px gap, body/s/book; selected = themeBg-default fill + themeBorder-active */
#scn-root .scn-gb-wrap .scn-menu { left:auto; right:0; }   /* Group By sits near the right edge: open the menu leftwards so it stays inside the panel */
#scn-root .scn-pill { display:inline-flex; align-items:center; gap:6px; height:24px; box-sizing:border-box; padding:6px 12px; border-radius:var(--sds-border-radius-24,24px); border:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-default,#a6a6a6); background:var(--sds-bg-neutralWhite-default,#fff); color:var(--sds-text-neutral-label,#4d4d4d); font:inherit; font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); font-weight:var(--sds-body-s-book-font-weight,400); cursor:pointer; white-space:nowrap; }
#scn-root .scn-pill:hover { background:var(--sds-bg-neutralGrey-hover-light,#f2f2f2); }
#scn-root .scn-gb-wrap:has(.scn-menu.is-open) .scn-pill:not(.is-active) { border-color:var(--sds-border-neutralBlue-active,#0183ff); }
#scn-root .scn-pill.is-active { background:var(--sds-themeBg-default,#d9efff); border-color:var(--sds-themeBorder-active,#0183ff); color:var(--sds-text-neutral-title,#131313); }
#scn-root .scn-pill-val { margin-left:-6px; font-weight:var(--sds-body-s-medium-font-weight,500); }
#scn-root .scn-pill-chev, #scn-root .scn-pill-x { display:inline-flex; align-items:center; color:var(--sds-icon-neutralGrey-default,#4d4d4d); }
#scn-root .scn-pill-chev svg, #scn-root .scn-pill-x svg { width:12px; height:12px; }
#scn-root .scn-pill-x { border-radius:var(--sds-border-radius-2,2px); }
#scn-root .scn-pill-x:hover { background:rgba(0,0,0,.08); }
#scn-root .scn-menu-head { padding:var(--sds-padding-4,4px) var(--sds-padding-8,8px); font-size:var(--sds-body-s-medium-font-size,12px); font-weight:var(--sds-body-s-medium-font-weight,500); line-height:var(--sds-body-s-medium-line-height,16px); color:var(--sds-text-neutral-labelLight,#797979); }
#scn-root .scn-menu-item.is-selected .scn-menu-trail { color:var(--sds-icon-feedback-active---C,var(--sds-bg-neutralBlue-active,#0183ff)); }
#scn-root .scn-tool-btn[aria-disabled="true"] { opacity:.4; cursor:not-allowed; }
#scn-root .scn-tool-btn { width:32px; height:32px; flex:0 0 32px; display:inline-flex; align-items:center; justify-content:center; border-radius:var(--sds-border-radius-4,4px);
  border:var(--sds-border-weight-small,1px) solid var(--sds-border-secondary-default,#a6a6a6); background:var(--sds-bg-secondary-negative,#fff); color:var(--sds-icon-neutralGrey-default,#4d4d4d); cursor:pointer; }
#scn-root .scn-tool-btn:hover { background:var(--sds-bg-secondary-hover,#e9e9e9); }
#scn-root .scn-tool-btn.is-active { background:var(--sds-bg-secondary-default,#d2d2d2); border-color:var(--sds-border-secondary-pressed,#797979); color:var(--sds-icon-neutralGrey-selected,#0b0b0b); }   /* Secondary · Pressed/Active */

/* Menu button (Add ▾) — Primary charcoal, radius-4 */
#scn-root .scn-add-wrap { position:relative; }
#scn-root .scn-add-btn { height:32px; display:inline-flex; align-items:center; gap:var(--sds-gap-6,6px); padding:0 var(--sds-padding-12,12px); border:none; border-radius:var(--sds-border-radius-4,4px);
  background:var(--sds-bg-primary-active,#202020); color:var(--sds-text-feedback-negative,#fff); font:inherit; font-size:var(--sds-body-s-medium-font-size,12px); font-weight:var(--sds-body-m-medium-font-weight,500); cursor:pointer; white-space:nowrap; }
#scn-root .scn-add-btn:hover { background:var(--sds-bg-primary-hover,#4d4d4d); }
/* SDS Contextual Menu (#30) — container radius-4, no border, level-1-bottom elevation, 32px items, 8px gap to trigger */
#scn-root .scn-menu { position:absolute; top:calc(100% + 8px); right:0; min-width:232px; background:var(--sds-bg-neutralWhite-default,#fff); border:none;
  border-radius:var(--sds-border-radius-4,4px); box-shadow:var(--sds-box-shadow-level-1-bottom,0 4px 12px 0 rgba(32,32,32,.12)); padding:var(--sds-padding-8,8px) var(--sds-padding-4,4px); z-index:40; display:none; }
#scn-root .scn-menu.is-open { display:block; }
#scn-root .scn-menu-item { width:100%; display:flex; align-items:center; gap:var(--sds-gap-8,8px); min-height:var(--sds-size-32,32px); padding:var(--sds-padding-4,4px) var(--sds-padding-4,4px) var(--sds-padding-4,4px) var(--sds-padding-8,8px); border:none; background:none; border-radius:var(--sds-border-radius-2,2px); cursor:pointer;
  font:inherit; font-size:var(--sds-body-m-book-font-size,14px); color:var(--sds-text-neutral-body,#202020); text-align:left; }
#scn-root .scn-menu-item:hover { background:var(--sds-bg-neutralGrey-hover,#e9e9e9); }
#scn-root .scn-menu-item.is-destructive, #scn-root .scn-menu-item.is-destructive svg { color:var(--sds-text-feedback-error,#ff2323); }
#scn-root .scn-menu-item svg { width:16px; height:16px; color:var(--sds-icon-neutralGrey-default,#797979); flex:0 0 auto; }
#scn-root .scn-menu-item.is-danger { color:var(--sds-text-feedback-error,#d92020); }
#scn-root .scn-menu-item.is-danger svg { color:var(--sds-text-feedback-error,#d92020); }
#scn-root .scn-menu-item .scn-menu-trail { margin-left:auto; display:inline-flex; }   /* trailing "opens in new tab" icon */
#scn-root .scn-menu-item .scn-check { margin-left:auto; color:var(--sds-text-link-default,#0183ff); }
#scn-root .scn-menu-divider { height:1px; margin:var(--sds-margin-4,4px) var(--sds-margin-8,8px); background:var(--sds-border-secondary-light,#e9e9e9); }
#scn-root .scn-menu-label { font-size:var(--sds-body-s-book-font-size,12px); font-weight:var(--sds-body-s-book-font-weight,400); color:var(--sds-text-neutral-label,#4d4d4d); padding:var(--sds-padding-4,4px) var(--sds-padding-8,8px); }

/* Body / list */
#scn-root .scn-body { flex:1; overflow-y:auto; padding:var(--sds-padding-8,8px) var(--sds-padding-24,24px) var(--sds-padding-24,24px); position:relative; }
#scn-root .scn-cards { display:flex; flex-direction:column; gap:var(--sds-gap-12,12px); }

/* Card — radius-12, 1px border, NO shadow (D64); hover = surface tint */
#scn-root .scn-card { display:flex; align-items:center; gap:var(--sds-gap-16,16px); padding:var(--sds-padding-16,16px); border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9);
  border-radius:var(--sds-border-radius-12,12px); background:var(--sds-bg-neutralWhite-default,#fff); cursor:pointer; transition:background-color .12s ease, border-color .12s ease; }
#scn-root .scn-card:hover { background:var(--sds-bg-neutralGrey-hover-light,#f6f6f6); border-color:var(--sds-border-neutralGrey-default,#a6a6a6); }
/* Rank — leading circle, number only (success fill) */
#scn-root .scn-card-rank { flex:0 0 auto; width:28px; height:28px; border-radius:50%; display:inline-flex; align-items:center; justify-content:center;
  background:var(--sds-bg-feedback-successHigh,#00a251); color:var(--sds-text-feedback-negative,#fff); font-size:var(--sds-body-s-medium-font-size,12px); font-weight:var(--sds-body-s-medium-font-weight,500); line-height:1; }
/* SDS Avatar — 40px circle */
#scn-root .scn-card-av { position:relative; flex:0 0 auto; width:40px; height:40px; }
#scn-root .scn-card-av .scn-av-img { width:40px; height:40px; border-radius:50%; background-size:cover; background-position:center; background-color:var(--sds-bg-neutralBlue-default,#d9efff); }
#scn-root .scn-card-main { flex:1; min-width:0; }
#scn-root .scn-card-name { display:inline-flex; align-items:center; font-size:var(--sds-body-m-medium-font-size,14px); font-weight:var(--sds-body-m-medium-font-weight,500); color:var(--sds-text-link-default,#0183ff); cursor:pointer; text-decoration:none; }
#scn-root .scn-card-name:hover { text-decoration:underline; }
#scn-root .scn-card-eid { font-size:var(--sds-body-s-book-font-size,12px); font-weight:var(--sds-body-m-medium-font-weight,500); color:var(--sds-text-neutral-label,#4d4d4d); }
#scn-root .scn-card-role { font-size:var(--sds-body-s-book-font-size,12px); color:var(--sds-text-neutral-labelLight,#797979); margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
#scn-root .scn-card-metrics { display:flex; align-items:flex-start; gap:var(--sds-gap-24,24px); flex:0 0 auto; }
/* fixed-width metric columns so 9-box / Learnings / Readiness line up vertically across every card */
#scn-root .scn-metric { display:flex; flex-direction:column; align-items:flex-start; gap:var(--sds-gap-8,8px); flex:0 0 auto; }
#scn-root .scn-metric--box   { width:40px; }
#scn-root .scn-metric--learn { width:108px; }
#scn-root .scn-metric--ready { width:84px; }
#scn-root .scn-metric-label { font-size:var(--sds-body-s-book-font-size,12px); font-weight:var(--sds-body-s-book-font-weight,400); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-neutral-labelLight,#797979); white-space:nowrap; }

/* Sticky column header — light-blue bar pinned to the top of the list, labels aligned over each card column */
#scn-root #scn-list { padding-top:0; display:flex; flex-direction:column; min-height:0; overflow:hidden; }
#scn-root .scn-list-head { position:sticky; top:0; z-index:4; display:flex; align-items:center; gap:var(--sds-gap-16,16px);
  padding:var(--sds-padding-8,8px) var(--sds-padding-16,16px); margin:var(--sds-gap-8,8px) 0 var(--sds-gap-12,12px);
  background:var(--sds-bg-neutralBlue-light1,#f5faff); border:1px solid transparent; /* no visible stroke; matches card's 1px border so columns align exactly */ border-radius:var(--sds-border-radius-8,8px); }
#scn-root .scn-lh-rank { flex:0 0 auto; width:28px; text-align:center; overflow:visible; }
#scn-root .scn-lh-av   { flex:0 0 auto; width:40px; }
#scn-root .scn-lh-name { flex:1; min-width:0; }
#scn-root .scn-lh-metrics { display:flex; align-items:center; gap:var(--sds-gap-24,24px); flex:0 0 auto; }
#scn-root .scn-lh-kebab { flex:0 0 auto; width:28px; }
#scn-root .scn-lh-rank, #scn-root .scn-lh-name, #scn-root .scn-lh-col { font-size:var(--sds-body-s-bold-font-size,12px); font-weight:var(--sds-body-s-bold-font-weight,700); line-height:16px; color:var(--sds-text-neutral-title,#131313); white-space:nowrap; }
#scn-root .scn-lh-name, #scn-root .scn-lh-col { overflow:hidden; text-overflow:ellipsis; }
#scn-root .scn-lh-col { flex:0 0 auto; }
/* value slot — fixed height so 9-box, count and chip sit on one line, left-aligned under the label */
#scn-root .scn-metric-val, #scn-root .scn-metric .scn-chip { min-height:24px; display:inline-flex; align-items:center; }
#scn-root .scn-metric .scn-ninebox { min-height:24px; align-content:center; }
#scn-root .scn-metric-val { font-size:var(--sds-body-m-medium-font-size,14px); font-weight:var(--sds-body-m-medium-font-weight,500); color:var(--sds-text-neutral-title,#131313); }

/* 9-box mini */
#scn-root .scn-ninebox { display:grid; grid-template-columns:repeat(3,7px); grid-template-rows:repeat(3,7px); gap:2px; }
#scn-root .scn-ninebox i { width:7px; height:7px; border-radius:var(--sds-border-radius-2,2px); background:var(--sds-bg-neutralBlue-default,#d9efff); }
#scn-root .scn-ninebox i.on { background:var(--sds-bg-neutralBlue-active,#0183ff); }
#scn-root .scn-trow.is-selected .scn-ninebox i:not(.on) { background:var(--sds-bg-neutralWhite-default,#fff); }   /* stay visible on the blue selected row */
#scn-root .scn-ninebox[data-tip] { cursor:help; outline:none; }
#scn-root .scn-pool-roles { cursor:help; outline:none; }
/* SDS Tooltip — white surface, radius-4, 6×8 padding, box-shadow-level-1-top, body/s/book */
#scn-tip { position:fixed; z-index:1340; max-width:240px; padding:var(--sds-padding-6,6px) var(--sds-padding-8,8px); border-radius:var(--sds-border-radius-4,4px);
  background:var(--sds-bg-neutralWhite-default,#fff); border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9); box-shadow:var(--sds-box-shadow-level-1-top,0 2px 4px 0 rgba(32,32,32,.08));
  font-size:var(--sds-body-s-book-font-size,12px); line-height:16px; color:var(--sds-text-neutral-label,#4d4d4d); white-space:nowrap; pointer-events:none; opacity:0; transform:translateY(2px); transition:opacity .12s ease, transform .12s ease; }
#scn-tip.is-open { opacity:1; transform:translateY(0); }
/* People hover card — white, 8px radius, level-1 shadow; title/xxs medium; rows of 32px avatar + body/m name */
#scn-pop { position:fixed; z-index:1340; min-width:200px; max-width:320px; box-sizing:border-box; padding:var(--sds-padding-24,24px);
  background:var(--sds-bg-neutralWhite-default,#fff); border-radius:var(--sds-border-radius-8,8px); box-shadow:var(--sds-box-shadow-level-1-bottom,0 2px 8px 0 rgba(32,32,32,.12));
  pointer-events:none; opacity:0; transform:translateX(-4px); transition:opacity .12s ease, transform .12s ease; }
#scn-pop.is-left { transform:translateX(4px); }
#scn-pop.is-open { opacity:1; transform:translateX(0); }
#scn-pop .scn-pop-title { font-size:var(--sds-title-xxs-medium-font-size,16px); font-weight:var(--sds-title-xxs-medium-font-weight,500); line-height:var(--sds-title-xxs-medium-line-height,20px); color:var(--sds-text-neutral-title,#131313); margin-bottom:var(--sds-margin-16,16px); }
#scn-pop .scn-pop-list { display:flex; flex-direction:column; gap:var(--sds-gap-12,12px); max-height:280px; overflow:hidden; }
#scn-pop .scn-pop-row { display:flex; align-items:center; gap:var(--sds-gap-12,12px); min-width:0; }
#scn-pop .scn-pop-av { width:var(--sds-size-32,32px); height:var(--sds-size-32,32px); flex:0 0 auto; border-radius:50%; background:var(--sds-bg-neutralGrey-light3,#f2f2f2) center/cover no-repeat; }
#scn-pop .scn-pop-name { font-size:var(--sds-body-m-book-font-size,14px); line-height:var(--sds-body-m-book-line-height,18px); color:var(--sds-text-neutral-body,#202020); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
#scn-pop .scn-pop-arrow { position:absolute; left:-5px; width:10px; height:10px; margin-top:-5px; background:inherit; transform:rotate(45deg); box-shadow:-2px 2px 3px -1px rgba(32,32,32,.08); }
#scn-pop.is-left .scn-pop-arrow { left:auto; right:-5px; box-shadow:2px -2px 3px -1px rgba(32,32,32,.08); }

/* Readiness — SDS Standard Badge, Medium (pill radius-24, low-emphasis fill + 1px mid stroke, label text-neutral-label) */
#scn-root .scn-chip { display:inline-flex; align-items:center; height:24px; padding:0 var(--sds-padding-8,8px); border-radius:var(--sds-border-radius-24,24px); border:1px solid transparent; font-size:var(--sds-body-s-book-font-size,12px); font-weight:var(--sds-body-s-book-font-weight,400); line-height:16px; color:var(--sds-text-neutral-label,#4d4d4d); white-space:nowrap; }
#scn-root .scn-chip--success { background:var(--sds-bg-feedback-successLow,#e5f6ee); border-color:var(--sds-border-feedback-successMid,#99dab9); }
#scn-root .scn-chip--warning { background:var(--sds-bg-feedback-warningLow,#fff7e5); border-color:var(--sds-border-feedback-warningMid,#ffdf9e); }
#scn-root .scn-chip--info    { background:var(--sds-bg-neutralBlue-default,#d9efff); border-color:var(--sds-border-neutralBlue-default,#99cdff); }
#scn-root .scn-chip--neutral { background:var(--sds-bg-neutralGrey-light3,#f2f2f2); border-color:var(--sds-border-neutralGrey-light-4,#d2d2d2); }

/* Card kebab — tertiary icon */
#scn-root .scn-card-kebab { flex:0 0 auto; width:28px; height:28px; display:inline-flex; align-items:center; justify-content:center; border-radius:var(--sds-border-radius-4,4px);
  color:var(--sds-icon-neutralGrey-default,#4d4d4d); background:transparent; border:none; cursor:pointer; }
#scn-root .scn-card-kebab:hover { background:var(--sds-bg-neutralGrey-hover,#e9e9e9); }
#scn-root .scn-card-kebab-wrap { position:relative; flex:0 0 auto; }

/* Reorder mode (rank-order) */
#scn-root .scn-card.is-reorder { cursor:default; }
#scn-root .scn-card.is-drag-over { border-color:var(--sds-border-neutralBlue-active,#0183ff); }
#scn-root .scn-card.is-dragging { background:var(--sds-bg-neutralWhite-default,#fff); border-color:var(--sds-border-neutralGrey-light2,#e9e9e9); box-shadow:var(--sds-box-shadow-level-2,0 8px 24px 0 rgba(32,32,32,.16)); position:relative; z-index:5; }
/* SDS drag handle (12×12 dots) */
#scn-root .scn-grip { flex:0 0 auto; width:16px; display:flex; align-items:center; justify-content:center; color:var(--sds-icon-neutralGrey-default,#797979); cursor:grab; touch-action:none; user-select:none; }
#scn-root .scn-cards--dragging { user-select:none; }
#scn-root .scn-cards--dragging .scn-trow.is-dragging { position:relative; z-index:6; cursor:grabbing; background:var(--sds-bg-neutralWhite-default,#fff); box-shadow:var(--sds-box-shadow-level-2,0 8px 16px 0 rgba(32,32,32,.16)); }
#scn-root .scn-cards--dragging .scn-trow:not(.is-dragging) { pointer-events:none; }   /* no hover flicker on rows gliding past */
#scn-root .scn-cards--dragging .scn-grip { cursor:grabbing; }
/* Rank-order arrows — Tertiary Small icon buttons, side by side (24×24, radius-2, no border) */
#scn-root .scn-reorder-ctrls { display:flex; flex-direction:row; align-items:center; gap:var(--sds-gap-4,4px); flex:0 0 auto; }
#scn-root .scn-ro-btn { width:24px; height:24px; display:inline-flex; align-items:center; justify-content:center; border:none; background:transparent; border-radius:var(--sds-border-radius-2,2px); cursor:pointer; color:var(--sds-icon-neutralGrey-default,#4d4d4d); }
#scn-root .scn-ro-btn:hover:not(:disabled) { background:var(--sds-bg-neutralGrey-hover-light,#f6f6f6); }
#scn-root .scn-ro-btn:disabled { opacity:.35; cursor:not-allowed; }

/* Reorder bar — light blue strip that takes the place of the search + tools row while reordering; standard Medium secondary + primary buttons */
#scn-root .scn-reorder-bar { flex:1; min-width:0; display:flex; align-items:center; gap:var(--sds-gap-12,12px); box-sizing:border-box; min-height:48px; margin:var(--sds-margin-8,8px) 0;
  padding:var(--sds-padding-8,8px) var(--sds-padding-8,8px) var(--sds-padding-8,8px) var(--sds-padding-16,16px); background:var(--sds-bg-neutralBlue-default,#d9efff);
  border:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralBlue-default,#99cdff); border-radius:var(--sds-border-radius-4,4px); }
/* While reordering: tabs and segments are disabled; the bar replaces search + tool buttons */
#scn-root.is-reordering .scn-tabs,
#scn-root.is-reordering .scn-seg-row { pointer-events:none; opacity:.5; }
#scn-root.is-reordering .scn-tools-row > :not(.scn-reorder-bar) { display:none; }
#scn-root .scn-rb-text { display:inline-flex; align-items:center; gap:var(--sds-gap-8,8px); font-size:var(--sds-body-m-book-font-size,14px); line-height:var(--sds-body-m-book-line-height,18px); color:var(--sds-text-neutral-title,#131313); }
#scn-root .scn-rb-text svg { flex:0 0 auto; color:var(--sds-icon-neutralGrey-default,#4d4d4d); }
#scn-root .scn-rb-spacer { flex:1; }
/* Ranker list (reorder mode) — one bordered row per successor; Rank Order row tokens */
#scn-root #scn-list.scn-body--ranking { display:block; overflow-y:auto; }
#scn-root #scn-list.scn-body--ranking { --scn-cols:48px 80px minmax(180px,220px) minmax(72px,1fr) minmax(136px,1fr) minmax(120px,1fr) 88px; --scn-minw:708px; }   /* same columns as the successors table */
#scn-root .scn-ranker--xfer { --scn-cols:48px 64px minmax(180px,1fr) 72px 120px 88px; --scn-minw:572px; }   /* transfer rank step: grip · Rank · Name · 9-box · Readiness · arrows */
#scn-root .scn-rk-list { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:var(--sds-gap-8,8px); }
#scn-root .scn-rk-list .scn-rk-row { border:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-default,#d2d2d2); border-radius:var(--sds-border-radius-4,4px); }
#scn-root .scn-rk-list .scn-rk-row:hover { background:var(--sds-bg-neutralWhite-default,#fff); border-color:var(--sds-border-neutralBlue-hover,#61acff); }
#scn-root .scn-rk-row .scn-c-act { position:static; border-radius:0 var(--sds-border-radius-4,4px) var(--sds-border-radius-4,4px) 0; }
#scn-root .scn-rk-name { display:block; font-size:var(--sds-body-m-medium-font-size,14px); font-weight:var(--sds-body-m-medium-font-weight,500); line-height:var(--sds-body-m-medium-line-height,18px); color:var(--sds-text-neutral-title,#131313); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
/* Column header above the ranker rows — the table's blue header (40px, bg-neutralBlue-light1, body/m/medium) */
#scn-root .scn-rk-head { position:sticky; top:0; z-index:4; margin-bottom:var(--sds-margin-8,8px); background:var(--sds-bg-neutralBlue-light1,#fafdff);
  border:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-light2,#e9e9e9); border-radius:var(--sds-border-radius-4,4px); }
/* Picked-up row — Rank Order "While dragging active": light border, 90% opacity, overlay elevation */
#scn-root .scn-rk-list .scn-rk-row.is-dragging { border-color:var(--sds-border-neutralGrey-light2,#e9e9e9); background:var(--sds-bg-neutralWhite-default,#fff); opacity:.9; box-shadow:var(--sds-box-shadow-level-2,0 8px 16px 0 rgba(32,32,32,.16)); position:relative; z-index:5; }

/* Footer — 64px, 1px top border, Medium buttons 12px apart */
/* SDS Panel Right footer — exactly 64px incl. the 1px top border; white fill */
#scn-root .scn-foot { flex:0 0 auto; display:flex; align-items:center; justify-content:flex-end; gap:var(--sds-gap-12,12px); height:64px; box-sizing:border-box; padding:var(--sds-padding-16,16px) var(--sds-padding-24,24px); background:var(--sds-bg-neutralWhite-default,#fff); border-top:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-light2,#e9e9e9); }
/* SDS Secondary button, Medium — fill bg-secondary-negative, 1px border-secondary-default, label text-neutral-body, icon 16px icon-neutralGrey-default, icon→label 8px */
#scn-root .scn-btn-secondary { display:inline-flex; align-items:center; gap:var(--sds-gap-8,8px); height:32px; padding:0 var(--sds-padding-16,16px); border:var(--sds-border-weight-small,1px) solid var(--sds-border-secondary-default,#a6a6a6); background:var(--sds-bg-secondary-negative,#fff); border-radius:var(--sds-border-radius-4,4px);
  font:inherit; font-size:var(--sds-body-s-medium-font-size,12px); font-weight:var(--sds-body-s-medium-font-weight,500); line-height:var(--sds-body-s-medium-line-height,16px); color:var(--sds-text-neutral-body,#202020); cursor:pointer; white-space:nowrap; }
#scn-root .scn-btn-secondary svg { width:16px; height:16px; flex:0 0 auto; color:var(--sds-icon-neutralGrey-default,#4d4d4d); }
#scn-root .scn-btn-secondary:has(> svg:first-child) { padding-left:var(--sds-padding-12,12px); }   /* leading icon: 12 left / 16 right */
#scn-root .scn-btn-secondary:hover { background:var(--sds-bg-secondary-hover,#e9e9e9); }
/* SDS Tertiary button, Medium — no border, white fill, label text-neutral-label, icon 16px icon-neutralGrey-default; hover bg-neutralGrey-hover, pressed bg-neutralGrey-light4 */
#scn-root .scn-btn-tertiary { display:inline-flex; align-items:center; gap:var(--sds-gap-8,8px); height:32px; padding:0 var(--sds-padding-16,16px); border:none; background:var(--sds-bg-neutralWhite-default,#fff); border-radius:var(--sds-border-radius-4,4px);
  font:inherit; font-size:var(--sds-body-s-medium-font-size,12px); font-weight:var(--sds-body-s-medium-font-weight,500); line-height:var(--sds-body-s-medium-line-height,16px); color:var(--sds-text-neutral-label,#4d4d4d); cursor:pointer; white-space:nowrap; }
#scn-root .scn-btn-tertiary svg { width:16px; height:16px; flex:0 0 auto; color:var(--sds-icon-neutralGrey-default,#4d4d4d); }
#scn-root .scn-btn-tertiary:has(> svg:first-child) { padding-left:var(--sds-padding-12,12px); }
#scn-root .scn-btn-tertiary:hover { background:var(--sds-bg-neutralGrey-hover,#e9e9e9); }
#scn-root .scn-btn-tertiary:active { background:var(--sds-bg-neutralGrey-light4,#e9e9e9); }
/* Footer with a left Tertiary action (SDS .Footer Container (S)): tertiary pinned left, footer left padding 8 */
#scn-root .scn-foot > .scn-btn-tertiary:first-child { margin-right:auto; }
#scn-root .scn-foot:has(> .scn-btn-tertiary:first-child) { padding-left:var(--sds-padding-8,8px); }
#scn-root .scn-btn-primary { height:32px; padding:0 var(--sds-padding-16,16px); border:none; background:var(--sds-bg-primary-active,#202020); color:var(--sds-text-feedback-negative,#fff); border-radius:var(--sds-border-radius-4,4px);
  font:inherit; font-size:var(--sds-body-s-medium-font-size,12px); font-weight:var(--sds-body-m-medium-font-weight,500); cursor:pointer; }
#scn-root .scn-btn-primary:hover { background:var(--sds-bg-primary-hover,#4d4d4d); }
#scn-root .scn-btn-ic { display:inline-flex; align-items:center; gap:var(--sds-gap-8,8px); }
#scn-root .scn-btn-ic svg { flex:0 0 auto; }

/* ── SDS Table (pattern #59) ─────────────────────────────────────────────────
   Header 40px bg-neutralBlue-light1 · body/m/medium · 12px side padding (D55) · rows 52px, 10/12 padding, 1px divider
   · hover bg-neutralGrey-hover-light · selected bg-neutralBlue-default + border-neutralBlue-pressed lines · flat (no shadow) */
/* Rank 80px; Name ≤ 220px; 9-box · Tagged learnings · Readiness split the rest evenly */
#scn-root .scn-tbl { --scn-cols:48px 80px minmax(180px,220px) minmax(72px,1fr) minmax(136px,1fr) minmax(120px,1fr) 88px; --scn-minw:708px; border:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-light2,#e9e9e9); border-radius:var(--sds-border-radius-8,8px); background:var(--sds-bg-neutralWhite-default,#fff); }
#scn-root .scn-tbl.is-unranked { --scn-cols:48px minmax(180px,1fr) 112px 152px 128px minmax(160px,1fr) 88px; --scn-minw:868px; }   /* ✓ · Successor · Readiness · Relation · Achievement % · Pool name · Actions */
#scn-root .scn-tbl.scn-tbl--xfer { --scn-cols:48px 64px minmax(180px,1fr) 72px 136px 120px; --scn-minw:620px; }
#scn-root .scn-tbl.scn-tbl--xfer.is-unranked { --scn-cols:48px minmax(180px,1fr) 112px 152px minmax(160px,1fr); --scn-minw:652px; }
/* Successor To tables — no selection column; Action = Edit + kebab */
#scn-root .scn-tbl.scn-tbl--to-plans { --scn-cols:minmax(240px,320px) minmax(96px,1fr) minmax(120px,1fr) 88px; --scn-minw:544px; }   /* Plan for (+ approval tag) ≤ 320px · Rank · Readiness share the rest · Action */
#scn-root .scn-tbl.scn-tbl--to-pools { --scn-cols:minmax(240px,320px) minmax(120px,1fr) minmax(128px,1fr) 88px; --scn-minw:576px; }   /* Pool name (+ approval tag) ≤ 320px · Readiness · Achievement % share the rest · Action */
#scn-root .scn-tbl.scn-tbl--talent { --scn-cols:minmax(240px,280px) minmax(120px,1fr) minmax(128px,1fr) minmax(120px,1fr) 88px; --scn-minw:696px; }   /* Talent pool (+ state tag) ≤ 280px · Readiness · Achievement % · Added on share the rest · Action */
#scn-root #scn-list.scn-body--solo { padding-top:var(--sds-padding-16,16px); }   /* no toolbar above the table */
#scn-root .scn-td-title { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:var(--sds-body-m-medium-font-size,14px); font-weight:var(--sds-body-m-medium-font-weight,500); line-height:var(--sds-body-m-medium-line-height,18px); color:var(--sds-text-neutral-title,#131313); }   /* non-link row names: same weight as the linked names (.scn-td-name), in title black */
#scn-root .scn-td-of { margin-left:var(--sds-margin-4,4px); font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-neutral-labelLight,#797979); white-space:nowrap; }
/* SDS Avatar › Icon — position plans have no photo */
#scn-root .scn-td-av.is-icon { display:inline-flex; align-items:center; justify-content:center; background:var(--sds-bg-neutralGrey-default,#d2d2d2); color:var(--sds-icon-neutralGrey-default,#4d4d4d); }
/* SDS Status Tag › Primary M (Status data-type cell): tinted box, 3px left edge, body/m/book title text */
#scn-root .scn-stag { display:inline-block; box-sizing:border-box; max-width:100%; height:24px; padding:var(--sds-padding-4,4px) var(--sds-padding-8,8px); border-radius:var(--sds-border-radius-4,4px); border-left:var(--sds-border-weight-large,3px) solid transparent;
  overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:var(--sds-body-m-book-font-size,14px); line-height:var(--sds-body-m-book-line-height,18px); font-weight:var(--sds-body-m-book-font-weight,400); color:var(--sds-text-neutral-title,#131313); }
#scn-root .scn-stag--success { background:var(--sds-bg-status-tag-successLow,#e5f6ee); border-left-color:var(--sds-border-feedback-successHigh,#00a251); }
#scn-root .scn-stag--pending { background:var(--sds-bg-status-tag-warningLow,#fff7e5); border-left-color:var(--sds-border-feedback-warningHigh,#ffad0d); }
#scn-root .scn-stag--error   { background:var(--sds-bg-status-tag-errorLow,#ffe9e9);   border-left-color:var(--sds-border-feedback-errorHigh,#ff2323); }
/* SDS Status Tag, Size S (20px · 2×8 padding · body/s/book) beside a name in table rows */
#scn-root .scn-td-line > .scn-stag { flex:0 0 auto; margin:-1px 0; height:var(--sds-size-20,20px); padding:var(--sds-padding-2,2px) var(--sds-padding-8,8px);
  font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); }
#scn-root .scn-stag--draft   { background:var(--sds-bg-status-tag-Grey,#e9e9e9);       border-left-color:var(--sds-border-neutralGrey-default,#a6a6a6); }
/* Read-only context line in the edit slide (which plan / pool is being edited) */
#scn-root .scn-ro-field { margin-bottom:var(--sds-margin-16,16px); }
#scn-root .scn-ro-val { font-size:var(--sds-body-m-book-font-size,14px); line-height:var(--sds-body-m-book-line-height,18px); color:var(--sds-text-neutral-title,#131313); }
#scn-root .scn-tbl.scn-tbl--rank { --scn-cols:48px 64px minmax(180px,1fr) 72px 120px 88px; --scn-minw:572px; }   /* grip · Rank · Name · 9-box · Readiness · arrows */
#scn-root .scn-td-line { display:flex; align-items:center; gap:var(--sds-gap-8,8px); min-width:0; }
#scn-root .scn-xf-help { margin:0 0 var(--sds-margin-12,12px); font-size:var(--sds-body-m-book-font-size,14px); line-height:var(--sds-body-m-book-line-height,18px); color:var(--sds-text-neutral-label,#4d4d4d); }
#scn-root .scn-tr { display:grid; grid-template-columns:var(--scn-cols); align-items:stretch; min-width:var(--scn-minw); }
/* SDS "Sticky header" layout — header and rows share one scroller sized to the remaining panel height */
#scn-root .scn-tscroll { flex:0 1 auto; min-height:0; overflow:auto; border-radius:7px 7px 0 0; }
#scn-root .scn-tscroll:last-child { border-radius:7px; }
#scn-root .scn-thead { position:sticky; top:0; z-index:3; background:var(--sds-bg-neutralBlue-light1,#fafdff); border-bottom:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-light2,#e9e9e9); }
/* Actions column frozen on the right edge (as on the calibration landing table); cell fill follows the row state */
#scn-root .scn-c-act { position:sticky; right:0; z-index:1; background:inherit; }
/* Shadow only while columns are hidden underneath the frozen column — matches the landing table */
#scn-root .scn-tbl.can-scroll-right .scn-c-act { box-shadow:-6px 0 8px -6px rgba(32,32,32,0.18); }
#scn-root .scn-th { height:40px; box-sizing:border-box; display:flex; align-items:center; padding:var(--sds-padding-6,6px) var(--sds-padding-12,12px); min-width:0;
  font-size:var(--sds-body-m-medium-font-size,14px); font-weight:var(--sds-body-m-medium-font-weight,500); line-height:var(--sds-body-m-medium-line-height,18px); color:var(--sds-text-neutral-title,#131313); white-space:nowrap; }
#scn-root .scn-th.scn-c-cb { padding:var(--sds-padding-8,8px); justify-content:center; }
#scn-root .scn-trow { min-height:52px; box-sizing:border-box; background:var(--sds-bg-neutralWhite-default,#fff); border-bottom:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-light2,#e9e9e9); }
#scn-root .scn-trow:hover { background:var(--sds-bg-neutralGrey-hover-light,#f6f6f6); }
#scn-root .scn-trow.is-selected { background:var(--sds-bg-neutralBlue-default,#d9efff); border-bottom-color:var(--sds-border-neutralBlue-pressed,#aed7ff); box-shadow:inset 0 1px 0 var(--sds-border-neutralBlue-pressed,#aed7ff); }
#scn-root .scn-tbl.is-reorder .scn-trow:last-child,
#scn-root .scn-tscroll:last-child .scn-trow:last-child { border-bottom:none; border-radius:0 0 7px 7px; }
#scn-root .scn-trow.is-dragging { position:relative; z-index:2; box-shadow:var(--sds-box-shadow-level-2,0 8px 24px 0 rgba(32,32,32,.16)); }
#scn-root .scn-td { display:flex; align-items:center; min-width:0; box-sizing:border-box; padding:var(--sds-padding-10,10px) var(--sds-padding-12,12px);
  font-size:var(--sds-body-m-book-font-size,14px); font-weight:var(--sds-body-m-book-font-weight,400); line-height:var(--sds-body-m-book-line-height,18px); color:var(--sds-text-neutral-body,#202020); }
#scn-root .scn-td.scn-c-cb { justify-content:center; }                      /* 12 + 24 + 12 = 48 */
#scn-root .scn-td.scn-c-act { padding:0 var(--sds-padding-12,12px); justify-content:flex-start; gap:var(--sds-gap-8,8px); }
/* Primary (identity) cell — 32px avatar, 8px gap, name body/m/medium link, subtext body/s/book labelLight */
#scn-root .scn-td.scn-c-emp { gap:var(--sds-gap-8,8px); padding-top:var(--sds-padding-8,8px); padding-bottom:var(--sds-padding-8,8px); }
#scn-root .scn-td-av { flex:0 0 32px; width:32px; height:32px; border-radius:var(--sds-border-radius-24,24px); background-size:cover; background-position:center; background-color:var(--sds-bg-neutralBlue-default,#d9efff); }
#scn-root .scn-td-main { min-width:0; display:flex; flex-direction:column; }
#scn-root .scn-td-name { align-self:flex-start; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; cursor:pointer; text-decoration:none;
  font-size:var(--sds-body-m-medium-font-size,14px); font-weight:var(--sds-body-m-medium-font-weight,500); line-height:var(--sds-body-m-medium-line-height,18px); color:var(--sds-text-link-default,#0183ff); }
#scn-root .scn-td-name:hover { text-decoration:underline; }
#scn-root .scn-td-sub { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-neutral-labelLight,#797979); }
/* Overflow (kebab) — 24×24 Tertiary Small, 4px padding, radius-2 */
#scn-root .scn-tbl .scn-card-kebab { width:24px; height:24px; padding:var(--sds-padding-4,4px); border-radius:var(--sds-border-radius-2,2px); color:var(--sds-icon-neutralGrey-default,#4d4d4d); }
#scn-root .scn-tbl .scn-card-kebab:hover { background:var(--sds-bg-neutralGrey-hover,#e9e9e9); }
#scn-root .scn-tbl-empty { grid-column:1 / -1; }
/* Transfer: one or more people, one divider under the group */
#scn-root .scn-xf-people { display:flex; flex-direction:column; gap:var(--sds-gap-12,12px); padding-bottom:var(--sds-padding-16,16px); margin-bottom:var(--sds-margin-16,16px); border-bottom:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-light2,#e9e9e9); }
#scn-root .scn-xf-people .scn-rd-person { padding-bottom:0; margin-bottom:0; border-bottom:none; }
/* SDS Avatar group — 32px circles, 8px overlap, 2px white ring; "+N" overflow chip */
#scn-root .scn-avgroup { display:inline-flex; align-items:center; align-self:flex-start; outline:none; cursor:default; }
#scn-root .scn-avgroup-av { width:var(--sds-size-32,32px); height:var(--sds-size-32,32px); flex:0 0 auto; box-sizing:border-box; border-radius:50%; background:var(--sds-bg-neutralGrey-light3,#f2f2f2) center/cover no-repeat;
  border:2px solid var(--sds-border-neutralWhite-default,#fff); }
#scn-root .scn-avgroup-av + .scn-avgroup-av { margin-left:-8px; }
#scn-root .scn-avgroup-more { display:inline-flex; align-items:center; justify-content:center; font-size:var(--sds-body-s-medium-font-size,12px); font-weight:var(--sds-body-s-medium-font-weight,500); color:var(--sds-text-neutral-label,#4d4d4d); }
/* Rank in the table — plain "#N", body/m/bold, text-neutral-title */
#scn-root .scn-tbl .scn-card-rank, #scn-root .scn-rk-row .scn-card-rank { width:auto; height:auto; border-radius:0; background:none; justify-content:flex-start;
  font-size:var(--sds-body-m-bold-font-size,14px); font-weight:var(--sds-body-m-bold-font-weight,700); line-height:var(--sds-body-m-bold-line-height,18px); color:var(--sds-text-neutral-title,#131313); }
#scn-root .scn-td-ellip { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
/* Sortable header cell — 16px sort icon 4px after the text; hover bg-neutralBlue-light2; sorted bg-neutralBlue-default + one arrow */
#scn-root .scn-th-sort { gap:var(--sds-gap-4,4px); border:none; background:transparent; cursor:pointer; font-family:inherit; text-align:left; }
#scn-root .scn-th-sort svg { flex:0 0 auto; color:var(--sds-icon-neutralGrey-subtle,#a6a6a6); }
#scn-root .scn-th-sort:hover { background:var(--sds-bg-neutralBlue-light2,#d9efff); }
#scn-root .scn-th-sort:hover svg { color:var(--sds-icon-neutralGrey-hover,#202020); }
#scn-root .scn-th-sort.is-sorted { background:var(--sds-bg-neutralBlue-default,#d9efff); }
#scn-root .scn-th-sort.is-sorted svg { color:var(--sds-icon-neutralGrey-selected,#0b0b0b); }
#scn-root .scn-th-sort.is-asc .scn-sort-dn, #scn-root .scn-th-sort.is-desc .scn-sort-up { display:none; }

/* SDS Badge · Standard · Small (tables / dense layouts) — 20px, 0×6 padding, radius-24, body/s/book, text-neutral-label, no stroke */
#scn-root .scn-sbadge { display:inline-flex; align-items:center; height:var(--sds-size-20,20px); min-width:var(--sds-size-20,20px); box-sizing:border-box; padding:0 var(--sds-padding-6,6px); border-radius:var(--sds-border-radius-24,24px);
  font-size:var(--sds-body-s-book-font-size,12px); font-weight:var(--sds-body-s-book-font-weight,400); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-neutral-label,#4d4d4d); white-space:nowrap; }
#scn-root .scn-sbadge--positive { background:var(--sds-bg-feedback-successLow,#e5f6ee); }   /* Positive-Low */
#scn-root .scn-sbadge--warning  { background:var(--sds-bg-feedback-warningLow,#fff7e5); }   /* Warning-Low */
#scn-root .scn-sbadge--blue     { background:var(--sds-bg-neutralBlue-default,#d9efff); }  /* Neutral Blue */
#scn-root .scn-sbadge--grey     { background:var(--sds-bg-neutralGrey-light3,#f2f2f2); }   /* Neutral Grey */
#scn-root .scn-sbadge--positiveMid  { background:var(--sds-bg-feedback-successMid,#99dab9); }                                        /* Positive-Mid */
#scn-root .scn-sbadge--positiveHigh { background:var(--sds-bg-feedback-successHigh,#00a251); color:var(--sds-text-feedback-Null,#fff); }   /* Positive High Emphasis */

/* SDS Pagination — 56px bar, 16px padding, range · pages · items-per-page, bottom corners 8, 2px upward shadow */
#scn-root .scn-pg { position:relative; flex:0 0 auto; z-index:4; box-shadow:0 -2px 4px 0 #20202014; display:grid; grid-template-columns:1fr auto 1fr; align-items:center; height:56px; box-sizing:border-box; padding:0 var(--sds-padding-16,16px); background:var(--sds-bg-neutralWhite-default,#fff); border-radius:0 0 7px 7px; }
#scn-root .scn-pg-range, #scn-root .scn-pg-lbl { font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-neutral-body,#202020); white-space:nowrap; }
#scn-root .scn-pg-pages { display:flex; align-items:center; gap:var(--sds-gap-8,8px); }
#scn-root .scn-pg-btn { min-width:24px; height:24px; box-sizing:border-box; display:inline-flex; align-items:center; justify-content:center; padding:var(--sds-padding-4,4px) var(--sds-padding-6,6px); border:none; border-radius:var(--sds-border-radius-2,2px); background:var(--sds-bg-neutralWhite-default,#fff); cursor:pointer;
  font:inherit; font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-neutral-label,#4d4d4d); }
#scn-root .scn-pg-btn.is-icon { padding:var(--sds-padding-4,4px); color:var(--sds-icon-neutralGrey-default,#4d4d4d); }
#scn-root .scn-pg-btn:hover:not(:disabled) { background:var(--sds-bg-neutralGrey-hover,#e9e9e9); }
#scn-root .scn-pg-btn.is-current { background:var(--sds-bg-neutralGrey-light3,#f2f2f2); }
#scn-root .scn-pg-btn:disabled { cursor:default; color:var(--sds-icon-neutralGrey-disabled,#a6a6a6); }
#scn-root .scn-pg-gap { min-width:24px; text-align:center; font-size:var(--sds-body-s-book-font-size,12px); color:var(--sds-text-neutral-label,#4d4d4d); }
#scn-root .scn-pg-size { justify-self:end; position:relative; display:flex; align-items:center; gap:var(--sds-gap-6,6px); }
/* Items-per-page — Menu Button, Tertiary Small: 24px, 4×8 padding, body/s/medium, 16px chevron */
#scn-root .scn-pg-mb { height:24px; box-sizing:border-box; display:inline-flex; align-items:center; gap:var(--sds-gap-4,4px); padding:var(--sds-padding-4,4px) var(--sds-padding-8,8px); border:none; border-radius:var(--sds-border-radius-2,2px); background:var(--sds-bg-neutralWhite-default,#fff); cursor:pointer;
  font:inherit; font-size:var(--sds-body-s-medium-font-size,12px); font-weight:var(--sds-body-s-medium-font-weight,500); line-height:16px; color:var(--sds-text-neutral-body,#202020); }
#scn-root .scn-pg-mb:hover, #scn-root .scn-pg-mb[aria-expanded="true"] { background:var(--sds-bg-neutralGrey-light3,#f2f2f2); }
#scn-root .scn-pg-mb svg { width:16px; height:16px; color:var(--sds-icon-neutralGrey-default,#4d4d4d); }
#scn-root .scn-pg-mb[aria-expanded="true"] svg { transform:rotate(180deg); }
#scn-root .scn-pg-menu { top:auto; bottom:calc(100% + 4px); left:0; right:auto; min-width:80px; }

/* SDS Data Table bulk-action strip (Figma node 251-50134, same as the calibration table):
   black bar over the pagination row · count left · outlined white buttons · × clears */
#scn-root .scn-tbl { position:relative; display:flex; flex-direction:column; flex:0 1 auto; min-height:0; }
#scn-root .scn-bab { position:absolute; left:0; right:0; bottom:0; z-index:4; display:flex; align-items:center; gap:var(--sds-gap-12,12px); height:56px; box-sizing:border-box;
  padding:0 var(--sds-padding-12,12px) 0 var(--sds-padding-16,16px); background:var(--sds-bg-primary-active,#202020); color:var(--sds-text-neutral-negative,#fff); border-radius:0 0 7px 7px;
  animation:scnBabIn .22s cubic-bezier(.22,1,.36,1); }
#scn-root .scn-bab[hidden] { display:none; }
@keyframes scnBabIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:none; } }
#scn-root .scn-bab-count { font-size:var(--sds-body-m-medium-font-size,14px); font-weight:var(--sds-body-m-medium-font-weight,500); line-height:var(--sds-body-m-medium-line-height,18px); white-space:nowrap; }
#scn-root .scn-bab-count strong { font-weight:var(--sds-body-m-bold-font-weight,700); }
#scn-root .scn-bab-spacer { flex:1; }
#scn-root .scn-bab-btn { height:32px; display:inline-flex; align-items:center; gap:var(--sds-gap-8,8px); padding:0 var(--sds-padding-16,16px) 0 var(--sds-padding-12,12px); background:transparent; color:var(--sds-text-neutral-negative,#fff);
  border:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralWhite-default,#fff); border-radius:var(--sds-border-radius-4,4px);
  font:inherit; font-size:var(--sds-body-s-medium-font-size,12px); font-weight:var(--sds-body-s-medium-font-weight,500); line-height:var(--sds-body-s-medium-line-height,16px); cursor:pointer; white-space:nowrap; }
#scn-root .scn-bab-btn:hover { background:var(--sds-bg-neutralWhite-pressed,#ffffff52); }
/* Primary action on the dark bulk bar — inverse fill (white) so it reads as the main action next to the outlined ones */
#scn-root .scn-bab-btn--primary { padding:0 var(--sds-padding-16,16px); background:var(--sds-bg-neutralWhite-default,#fff); color:var(--sds-text-neutral-title,#131313); border-color:var(--sds-bg-neutralWhite-default,#fff); }
#scn-root .scn-bab-btn--primary.scn-bab-btn--ic { padding-left:var(--sds-padding-12,12px); }
#scn-root .scn-bab-btn.scn-bab-btn--primary svg { color:var(--sds-icon-neutralGrey-default,#4d4d4d); }
#scn-root .scn-bab-btn--primary:hover { background:var(--sds-bg-neutralGrey-hover-light,#f2f2f2); }
#scn-root .scn-bab-btn svg { flex:0 0 auto; width:16px; height:16px; color:var(--sds-icon-neutralGrey-negative,#fff); }
#scn-root .scn-bab-close { width:32px; height:32px; display:inline-flex; align-items:center; justify-content:center; padding:0; border:none; background:transparent; color:var(--sds-icon-neutralGrey-negative,#fff); border-radius:var(--sds-border-radius-4,4px); cursor:pointer; }
#scn-root .scn-bab-close:hover { background:var(--sds-bg-neutralWhite-pressed,#ffffff52); }

/* Change history — SDS Timeline · Basic markers · Opposite structure (date left, content right).
   Scoped to the embedded timeline in this panel; other screens keep their own history panel. */
#scn-root .alp-embed .alp-item { display:grid; grid-template-columns:56px var(--sds-size-8,8px) minmax(0,1fr); column-gap:var(--sds-gap-12,12px); padding-bottom:var(--sds-padding-24,24px); }
#scn-root .alp-embed .alp-item:last-child { padding-bottom:0; }
#scn-root .alp-embed .alp-date { padding-top:0; font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); font-weight:var(--sds-body-s-book-font-weight,400); color:var(--sds-text-neutral-label,#4d4d4d); }
#scn-root .alp-embed .alp-date small { display:block; font-size:inherit; color:var(--sds-text-neutral-labelLight,#797979); }
#scn-root .alp-embed .alp-rail { position:relative; display:block; }
#scn-root .alp-embed .alp-node { position:absolute; top:5px; left:0; width:var(--sds-size-8,8px); height:var(--sds-size-8,8px); border:none; border-radius:50%; background:var(--sds-icon-neutralGrey-subtle,#a6a6a6); }
#scn-root .alp-embed .alp-item:first-child .alp-node { background:var(--sds-bg-neutralCharcoal-default,#202020); }   /* latest event = Active */
#scn-root .alp-embed .alp-node svg, #scn-root .alp-embed .alp-node-unread { display:none; }
/* connector: 1px, 4px clear of each marker */
#scn-root .alp-embed .alp-item:not(:last-child) .alp-rail::after { content:''; position:absolute; left:50%; transform:translateX(-50%); top:17px; bottom:-25px; width:var(--sds-border-weight-small,1px); background:var(--sds-border-neutralGrey-default,#a6a6a6); }
#scn-root .alp-embed .alp-content { padding-top:0; display:flex; flex-direction:column; gap:var(--sds-gap-2,2px); }
#scn-root .alp-embed .alp-actor { font-size:var(--sds-body-m-medium-font-size,14px); line-height:var(--sds-body-m-medium-line-height,18px); font-weight:var(--sds-body-m-medium-font-weight,500); color:var(--sds-text-neutral-title,#131313); }
#scn-root .alp-embed .alp-actor-id { font-weight:var(--sds-body-m-book-font-weight,400); color:var(--sds-text-neutral-labelLight,#797979); }
#scn-root .alp-embed .alp-action,
#scn-root .alp-embed .alp-detail,
#scn-root .alp-embed .alp-comment { margin:0; font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-neutral-label,#4d4d4d); }
#scn-root .alp-embed .alp-comment-box { margin-top:var(--sds-margin-4,4px); padding:var(--sds-padding-8,8px) var(--sds-padding-12,12px); border:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-light2,#e9e9e9); border-radius:var(--sds-border-radius-4,4px);
  font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-neutral-body,#202020); }
/* before → after values */
#scn-root .alp-embed .alp-detail .alp-old,
#scn-root .alp-embed .alp-detail .alp-new { display:inline-block; margin:0 var(--sds-margin-4,4px); padding:0 var(--sds-padding-4,4px); border-radius:var(--sds-border-radius-2,2px); font-weight:var(--sds-body-s-medium-font-weight,500); }
#scn-root .alp-embed .alp-detail .alp-old { background:var(--sds-bg-feedback-errorLow,#ffe9e9); color:var(--sds-text-feedback-error,#ff2323); }
#scn-root .alp-embed .alp-detail .alp-new { background:var(--sds-bg-feedback-successLow,#e5f6ee); color:var(--sds-text-feedback-success,#00a76f); }
#scn-root .alp-embed .alp-detail .alp-old:first-child { margin-left:0; }

/* Field error (SDS Dropdown error) — border-feedback-errorHigh, 12px icon + 12/16 text-feedback-error, 4px above */
#scn-root .scn-field.has-error .scn-dd-trigger { border-color:var(--sds-border-feedback-errorHigh,#ff2323); }
#scn-root .scn-ferr { display:none; align-items:center; gap:var(--sds-gap-4,4px); padding-top:var(--sds-padding-4,4px); font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-feedback-error,#ff2323); }
#scn-root .scn-ferr svg { width:12px; height:12px; flex:0 0 auto; }
#scn-root .scn-field.has-error .scn-ferr { display:flex; }

/* Add Successors — picked employee summary with Change */
/* Add Successor — employee option (name + muted ID · role), preview spacing */
#scn-root #scn-add-emp-dd .scn-dd-opt { height:auto; min-height:40px; }
#scn-root .scn-dd-opt-txt { display:flex; flex-direction:column; min-width:0; }
#scn-root .scn-dd-opt-sub { display:flex; align-items:center; gap:var(--sds-gap-8,8px); font-size:var(--sds-body-s-book-font-size,12px); line-height:16px; color:var(--sds-text-neutral-labelLight,#797979); }
#scn-root .scn-dd-opt-sep { width:var(--sds-border-weight-small,1px); height:12px; background:var(--sds-border-neutralGrey-default,#d2d2d2); }
#scn-root .scn-add-detail { margin-top:var(--sds-margin-24,24px); }

/* Empty / error-framework states */
/* Empty state — centred in the table body / content area */
#scn-root .scn-es { display:flex; flex-direction:column; align-items:center; text-align:center; padding:var(--sds-padding-40,40px) var(--sds-padding-24,24px) var(--sds-padding-48,48px); }
#scn-root .scn-es--compact { padding:var(--sds-padding-24,24px) var(--sds-padding-16,16px); }
#scn-root .scn-es-art { width:150px; height:150px; margin-bottom:var(--sds-margin-8,8px); }
#scn-root .scn-es--compact .scn-es-art { width:120px; height:120px; }
#scn-root .scn-es-art svg { display:block; width:100%; height:100%; }
#scn-root .scn-es-title { font-size:var(--sds-title-xxs-medium-font-size,16px); font-weight:var(--sds-title-xxs-medium-font-weight,500); line-height:var(--sds-title-xxs-medium-line-height,20px); color:var(--sds-text-neutral-title,#131313); }
#scn-root .scn-es-sub { margin-top:var(--sds-margin-4,4px); max-width:400px; font-size:var(--sds-body-m-book-font-size,14px); line-height:var(--sds-body-m-book-line-height,18px); color:var(--sds-text-neutral-label,#4d4d4d); }
#scn-root .scn-es-acts { display:flex; gap:var(--sds-gap-12,12px); margin-top:var(--sds-margin-16,16px); }
#scn-root .scn-btn-tertiary { display:inline-flex; align-items:center; gap:var(--sds-gap-8,8px); height:32px; padding:0 var(--sds-padding-12,12px); border:none; background:transparent; border-radius:var(--sds-border-radius-4,4px); color:var(--sds-text-neutral-title,#131313);
  font:inherit; font-size:var(--sds-body-s-medium-font-size,12px); font-weight:var(--sds-body-s-medium-font-weight,500); line-height:var(--sds-body-s-medium-line-height,16px); cursor:pointer; white-space:nowrap; }
#scn-root .scn-btn-tertiary:hover { background:var(--sds-bg-neutralGrey-hover,#f2f2f2); }
#scn-root .scn-empty { text-align:center; padding:48px 24px; color:var(--sds-text-neutral-labelLight,#797979); }
#scn-root .scn-empty svg { color:var(--sds-icon-neutralGrey-subtle,#a6a6a6); margin-bottom:var(--sds-margin-12,12px); }
#scn-root .scn-empty-title { font-size:var(--sds-body-m-medium-font-size,14px); font-weight:var(--sds-body-m-medium-font-weight,500); color:var(--sds-text-neutral-label,#4d4d4d); margin-bottom:var(--sds-margin-4,4px); }
#scn-root .scn-empty-sub { font-size:var(--sds-body-s-book-font-size,12px); line-height:16px; max-width:300px; margin:0 auto; }

/* Slide-over (Panel Right Level 2) — detail + history + add flows */
#scn-root .scn-slide { position:absolute; inset:0; background:var(--sds-bg-neutralWhite-default,#fff); display:flex; flex-direction:column; transform:translateX(100%);
  transition:transform .26s cubic-bezier(.22,1,.36,1); z-index:30; }
#scn-root .scn-slide.is-open { transform:translateX(0); }
/* Nested screen — fills the Large panel like the other slide-overs, stacked above the current one */
#scn-root .scn-nest { position:absolute; inset:0; background:var(--sds-bg-neutralWhite-default,#fff); display:flex; flex-direction:column;
  transform:translateX(100%); transition:transform .26s cubic-bezier(.22,1,.36,1); z-index:41; }
#scn-root .scn-nest.is-open { transform:translateX(0); }
#scn-root .scn-nest-body { flex:1; min-height:0; display:flex; flex-direction:column; gap:var(--sds-gap-16,16px); padding:var(--sds-padding-24,24px); overflow:hidden; }
#scn-root .scn-nest-search { flex:0 0 auto; width:320px; max-width:100%; }
/* Course filters — filter icon button + "Select Filters" right panel (mirrors the calibration filter panel) */
#scn-root .scn-nest-spacer { flex:1; }
#scn-root .scn-fbtn { position:relative; }
#scn-root .scn-fbtn.is-filtered { color:var(--sds-text-neutralBlue-active,#0183ff); }
#scn-root .scn-fbadge { position:absolute; top:-6px; right:-6px; min-width:16px; height:16px; padding:0 var(--sds-padding-4,4px); box-sizing:border-box; border-radius:var(--sds-border-radius-24,24px); background:var(--sds-themeBg-active,var(--sds-bg-neutralBlue-active,#0183ff)); color:var(--sds-text-neutral-white,#fff); font-size:var(--sds-caption-medium-font-size,10px); font-weight:var(--sds-body-s-medium-font-weight,500); line-height:16px; display:flex; align-items:center; justify-content:center; pointer-events:none; }
#scn-root .scn-fp-scrim { position:absolute; inset:0; z-index:20; background:var(--sds-bg-blanket-default,rgba(32,32,32,.36)); opacity:0; transition:opacity .2s; }
#scn-root .scn-fp-scrim.is-open { opacity:1; }
#scn-root .scn-fp { position:absolute; top:0; right:0; bottom:0; z-index:21; width:420px; max-width:100%; display:flex; flex-direction:column; background:var(--sds-bg-neutralWhite-default,#fff); box-shadow:var(--sds-box-shadow-level-2,-8px 0 32px rgba(32,32,32,.16)); transform:translateX(100%); transition:transform .22s cubic-bezier(.22,1,.36,1); }
#scn-root .scn-fp.is-open { transform:translateX(0); }
#scn-root .scn-fp-head { justify-content:space-between; }
#scn-root .scn-fp-search { flex:0 0 auto; padding:0 var(--sds-padding-24,24px) var(--sds-padding-12,12px); }
#scn-root .scn-fp-list { flex:1; overflow-y:auto; border-top:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-light2,#e9e9e9); }
#scn-root .scn-fp-acc { border-bottom:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-light2,#e9e9e9); }
#scn-root .scn-fp-acc-head { width:100%; display:flex; align-items:center; justify-content:space-between; padding:var(--sds-padding-16,16px) var(--sds-padding-24,24px); background:none; border:0; font:inherit; cursor:pointer; text-align:left; }
#scn-root .scn-fp-acc-head:hover { background:var(--sds-bg-neutralGrey-hover-light,#f2f2f2); }
#scn-root .scn-fp-acc-lbl { display:inline-flex; align-items:center; gap:var(--sds-gap-8,8px); font-size:var(--sds-body-m-book-font-size,14px); line-height:var(--sds-body-m-book-line-height,18px); color:var(--sds-text-neutral-label,#4d4d4d); }
#scn-root .scn-fp-chev { display:inline-flex; color:var(--sds-icon-neutralGrey-default,#4d4d4d); transition:transform .2s; }
#scn-root .scn-fp-chev svg { width:16px; height:16px; }
#scn-root .scn-fp-acc.is-open .scn-fp-chev { transform:rotate(180deg); }
#scn-root .scn-fp-acc-body { padding:var(--sds-padding-4,4px) 0 var(--sds-padding-8,8px); background:var(--sds-bg-neutralGrey-light3,#f7f7f7); }
#scn-root .scn-fp-opt { width:100%; display:flex; align-items:center; gap:var(--sds-gap-8,8px); padding:var(--sds-padding-8,8px) var(--sds-padding-24,24px); background:none; border:0; font:inherit; font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-neutral-label,#4d4d4d); cursor:pointer; text-align:left; }
#scn-root .scn-fp-opt:hover { background:var(--sds-bg-neutralGrey-hover-light,#f2f2f2); }
#scn-root .scn-fp-opt.is-checked { background:var(--sds-bg-neutralBlue-light1,#f2faff); }
#scn-root .scn-fp-none { padding:var(--sds-padding-16,16px) var(--sds-padding-24,24px); font-size:var(--sds-body-s-book-font-size,12px); color:var(--sds-text-neutral-ghost,#a6a6a6); }
#scn-root .scn-fp-foot { justify-content:flex-end; }
#scn-root .scn-nest-tools { flex:0 0 auto; display:flex; align-items:center; flex-wrap:wrap; gap:var(--sds-gap-12,12px); }
#scn-root .scn-nest-foot .scn-nest-count { margin-right:auto; font-size:var(--sds-body-m-book-font-size,14px); line-height:var(--sds-body-m-book-line-height,18px); color:var(--sds-text-neutral-label,#4d4d4d); }
#scn-root .scn-tbl.scn-tbl--lrn-goal   { --scn-cols:48px minmax(240px,1fr) 204px 112px; --scn-minw:604px; }              /* ☐ · Goal · Category · Timeline */
#scn-root .scn-tbl.scn-tbl--lrn-course { --scn-cols:48px minmax(220px,1fr) 160px 96px 136px; --scn-minw:660px; }        /* ☐ · Course · Provider · Duration · Format */
/* SDS Checkbox › Selected Disabled — already linked */
#scn-root [role="checkbox"][aria-disabled="true"] { cursor:default; }
#scn-root [role="checkbox"][aria-disabled="true"][aria-checked="true"] .scn-cbx-box { background:var(--sds-bg-neutralBlue-disabled,#aed7ff); border-color:transparent; }
#scn-root [role="checkbox"][aria-disabled="true"]:hover .scn-cbx-box { border-color:var(--sds-border-neutralGrey-default,#a6a6a6); background:var(--sds-bg-neutralWhite-default,#fff); }
#scn-root [role="checkbox"][aria-disabled="true"][aria-checked="true"]:hover .scn-cbx-box { background:var(--sds-bg-neutralBlue-disabled,#aed7ff); border-color:transparent; }

#scn-root .scn-slide-head { flex:0 0 auto; display:flex; align-items:center; gap:var(--sds-gap-12,12px); min-height:56px; box-sizing:border-box; padding:var(--sds-padding-16,16px) var(--sds-padding-16,16px) var(--sds-padding-16,16px) var(--sds-padding-24,24px); }   /* no bottom stroke (SDS panel header) */
#scn-root .scn-slide-title { font-size:var(--sds-title-xs-medium-font-size,20px); font-weight:var(--sds-title-xs-medium-font-weight,500); line-height:var(--sds-title-xs-medium-line-height,24px); color:var(--sds-text-neutral-title,#131313); }
#scn-root .scn-slide-body { flex:1; overflow-y:auto; padding:var(--sds-padding-24,24px); }
/* Edit-readiness nested panel */
#scn-root .scn-rd-person { display:flex; align-items:center; gap:var(--sds-gap-12,12px); padding-bottom:var(--sds-padding-16,16px); margin-bottom:var(--sds-margin-16,16px); border-bottom:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9); }
#scn-root .scn-rd-av { width:40px; height:40px; border-radius:50%; background-size:cover; background-position:center; flex:0 0 auto; background-color:var(--sds-bg-neutralBlue-default,#d9efff); }
#scn-root .scn-rd-pname { font-size:var(--sds-body-m-medium-font-size,14px); font-weight:var(--sds-body-m-medium-font-weight,500); color:var(--sds-text-neutral-title,#131313); }
#scn-root .scn-rd-psub { font-size:var(--sds-body-s-book-font-size,12px); color:var(--sds-text-neutral-labelLight,#797979); margin-top:2px; }
#scn-root .scn-field { display:flex; flex-direction:column; }
#scn-root .scn-flabel { font-size:var(--sds-body-s-book-font-size,12px); font-weight:var(--sds-body-s-book-font-weight,400); color:var(--sds-text-neutral-label,#4d4d4d); }
/* SDS Dropdown (single-select) — custom trigger + menu, never a native select */
#scn-root .scn-dd { position:relative; margin-top:var(--sds-gap-4,4px); }
/* Half-width field — one column of a 2-col, 16px-gutter grid */
#scn-root .scn-dd--half { width:calc(50% - var(--sds-gap-16,16px) / 2); }

/* Edit Successor form — fields 16px apart (SDS forms-layout) */
#scn-root .scn-form { display:flex; flex-direction:column; gap:var(--sds-gap-16,16px); }
#scn-root .scn-at-form:not(:empty) { margin-top:var(--sds-margin-16,16px); }
#scn-root .scn-fopt { color:var(--sds-text-neutral-labelLight,#797979); }   /* "(optional)" marker, D60 */
/* Rank on the person row */
#scn-root .scn-rd-person .scn-rd-rank { margin-left:auto; text-align:right; }
#scn-root .scn-rd-rank-k { font-size:var(--sds-body-s-book-font-size,12px); line-height:16px; color:var(--sds-text-neutral-labelLight,#797979); }
#scn-root .scn-rd-rank-v { font-size:var(--sds-title-xxs-bold-font-size,16px); font-weight:var(--sds-title-xxs-bold-font-weight,700); line-height:var(--sds-title-xxs-bold-line-height,20px); color:var(--sds-text-neutral-title,#131313); margin-top:2px; }   /* title/xxs/bold */
/* SDS Text Area — 80px, padding 8/12/12, 1px border, radius-4, body/m/book; vertical resize only */
#scn-root .scn-ta { display:block; width:100%; height:80px; box-sizing:border-box; margin-top:var(--sds-gap-4,4px); padding:var(--sds-padding-8,8px) var(--sds-padding-12,12px) var(--sds-padding-12,12px); border:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-default,#a6a6a6); border-radius:var(--sds-border-radius-4,4px); background:var(--sds-bg-neutralWhite-default,#fff);
  font:inherit; font-size:var(--sds-body-m-book-font-size,14px); font-weight:var(--sds-body-m-book-font-weight,400); line-height:var(--sds-body-m-book-line-height,18px); color:var(--sds-text-neutral-body,#202020); resize:vertical; outline:none; }
/* SDS Text Field — 32px, padding 0 12, 1px border, radius 4, body/m/book (D58) */
#scn-root .scn-tin { display:block; width:100%; height:32px; box-sizing:border-box; margin-top:var(--sds-gap-4,4px); padding:0 var(--sds-padding-12,12px); border:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-default,#a6a6a6); border-radius:var(--sds-border-radius-4,4px); background:var(--sds-bg-neutralWhite-default,#fff);
  font:inherit; font-size:var(--sds-body-m-book-font-size,14px); line-height:var(--sds-body-m-book-line-height,18px); color:var(--sds-text-neutral-body,#202020); outline:none; }
#scn-root .scn-tin::placeholder { color:var(--sds-text-neutral-ghost,#999999); }
#scn-root .scn-tin:focus { border-color:var(--sds-border-neutralBlue-active,#0183ff); }
#scn-root .scn-field.has-error .scn-tin { border-color:var(--sds-border-feedback-errorHigh,#ff2323); }
#scn-root .scn-tin-wrap { position:relative; }
#scn-root .scn-tin--date { padding-right:40px; cursor:pointer; }
#scn-root .scn-tin-ic { position:absolute; right:var(--sds-padding-12,12px); top:calc(50% + 2px); transform:translateY(-50%); display:inline-flex; color:var(--sds-icon-neutralGrey-default,#4d4d4d); cursor:pointer; }
#scn-root .scn-tin-native { position:absolute; left:0; bottom:0; width:1px; height:1px; opacity:0; pointer-events:none; border:0; padding:0; }
/* Initiator form section */
#scn-root .scn-init { margin-top:var(--sds-margin-24,24px); padding-top:var(--sds-padding-24,24px); border-top:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-light2,#e9e9e9); }
#scn-root .scn-init .scn-form > .scn-field { max-width:none; }
#scn-root .scn-init-consent { display:inline-flex; align-items:center; gap:var(--sds-gap-4,4px); margin-top:var(--sds-gap-4,4px); margin-left:-4px; cursor:pointer; outline:none; font-size:var(--sds-body-m-book-font-size,14px); line-height:var(--sds-body-m-book-line-height,18px); color:var(--sds-text-neutral-label,#4d4d4d); }
#scn-root .scn-ta::placeholder { color:var(--sds-text-neutral-ghost,#999999); }
#scn-root .scn-ta:hover { border-color:var(--sds-border-secondary-hover,#797979); }
#scn-root .scn-ta:focus { border-color:var(--sds-border-neutralBlue-active,#0183ff); }
/* Tagged learnings section */
#scn-root .scn-lrn { margin-top:var(--sds-margin-24,24px); padding-top:var(--sds-padding-24,24px); border-top:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-light2,#e9e9e9); }
#scn-root .scn-lrn-head { display:flex; align-items:center; justify-content:space-between; gap:var(--sds-gap-12,12px); margin-bottom:var(--sds-margin-12,12px); }
#scn-root .scn-lrn-title { font-size:var(--sds-body-m-medium-font-size,14px); font-weight:var(--sds-body-m-medium-font-weight,500); line-height:18px; color:var(--sds-text-neutral-title,#131313); }
#scn-root .scn-lrn-title { display:flex; align-items:center; gap:var(--sds-gap-6,6px); }
/* SDS Badge / Count — Brand: 14px pill, padding 0×4 (1px bottom), caption/medium 10/14, themeBg-active + white, 1px white ring */
#scn-root .scn-badge-count { display:inline-flex; align-items:center; justify-content:center; box-sizing:border-box; height:14px; min-width:14px; padding:0 var(--sds-padding-4,4px) 1px; border-radius:var(--sds-border-radius-24,24px); box-shadow:0 0 0 var(--sds-border-weight-small,1px) var(--sds-border-neutralWhite-default,#fff); background:var(--sds-themeBg-active,#0183ff); color:var(--sds-text-feedback-Null,#fff); font-size:var(--sds-caption-medium-medium-font-size,10px); font-weight:var(--sds-caption-medium-medium-font-weight,500); line-height:var(--sds-caption-medium-medium-line-height,14px); }
#scn-root .scn-btn-secondary .scn-mb-chev { display:inline-flex; color:var(--sds-icon-neutralGrey-default,#4d4d4d); transition:transform .15s ease; }
#scn-root .scn-btn-secondary[aria-expanded="true"] .scn-mb-chev { transform:rotate(180deg); }
#scn-root .scn-lrn-bar { display:flex; align-items:center; justify-content:space-between; gap:var(--sds-gap-12,12px); margin-bottom:var(--sds-margin-12,12px); }
#scn-root .scn-lrn-row { display:flex; align-items:center; gap:var(--sds-gap-12,12px); padding:var(--sds-padding-12,12px) var(--sds-padding-16,16px); border:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-light2,#e9e9e9); border-radius:var(--sds-border-radius-8,8px); }
#scn-root .scn-lrn-row + .scn-lrn-row { margin-top:var(--sds-gap-8,8px); }
#scn-root .scn-lrn-name { flex:1; min-width:0; font-size:var(--sds-body-m-book-font-size,14px); line-height:18px; color:var(--sds-text-neutral-title,#131313); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
#scn-root .scn-lrn-empty { font-size:var(--sds-body-s-book-font-size,12px); line-height:16px; color:var(--sds-text-neutral-labelLight,#797979); }
#scn-root .scn-dd-trigger { display:flex; align-items:center; justify-content:space-between; gap:var(--sds-gap-8,8px); width:100%; height:32px; padding:var(--sds-padding-4,4px) var(--sds-padding-8,8px); background:var(--sds-bg-neutralWhite-default,#fff); border:1px solid var(--sds-border-neutralGrey-default,#a6a6a6); border-radius:var(--sds-border-radius-4,4px); cursor:pointer; font:inherit; font-size:var(--sds-body-m-book-font-size,14px); color:var(--sds-text-neutral-title,#131313); }
#scn-root .scn-dd-trigger:hover { border-color:var(--sds-border-neutralGrey-hover,#797979); }
#scn-root .scn-dd.is-open .scn-dd-trigger { border-color:var(--sds-border-neutralBlue-active,#0183ff); border-bottom-left-radius:0; border-bottom-right-radius:0; }
#scn-root .scn-dd-value { flex:1; min-width:0; text-align:left; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
#scn-root .scn-dd-chev { flex:0 0 auto; display:inline-flex; color:var(--sds-icon-neutralGrey-default,#4d4d4d); transition:transform .15s ease; }
#scn-root .scn-dd-chev svg { width:16px; height:16px; }
#scn-root .scn-dd.is-open .scn-dd-chev { transform:rotate(180deg); }
#scn-root .scn-dd-menu { position:absolute; left:0; right:0; top:100%; z-index:1100; max-height:280px; overflow:auto; background:var(--sds-bg-neutralWhite-default,#fff); border-radius:0 0 var(--sds-border-radius-8,8px) var(--sds-border-radius-8,8px); box-shadow:var(--sds-box-shadow-level-2,0 8px 24px 0 rgba(32,32,32,.16)); }
#scn-root .scn-dd-menu[hidden] { display:none; }
#scn-root .scn-dd-opt { display:flex; align-items:center; justify-content:space-between; gap:var(--sds-gap-8,8px); width:100%; height:40px; padding:var(--sds-padding-8,8px) var(--sds-padding-12,12px); border:none; background:none; cursor:pointer; font:inherit; font-size:var(--sds-body-m-book-font-size,14px); color:var(--sds-text-neutral-label,#4d4d4d); text-align:left; }
#scn-root .scn-dd-opt:hover { background:var(--sds-bg-neutralGrey-hover,#e9e9e9); }
#scn-root .scn-dd-opt.is-selected { color:var(--sds-text-neutral-body,#333333); }
#scn-root .scn-dd-check { flex:0 0 auto; width:24px; display:inline-flex; align-items:center; justify-content:center; color:var(--sds-icon-feedback-activeHover,#0168d4); visibility:hidden; }
#scn-root .scn-dd-check svg { width:16px; height:16px; }
#scn-root .scn-dd-opt.is-selected .scn-dd-check { visibility:visible; }
#scn-root .scn-dd-ph { color:var(--sds-text-neutral-ghost,#999999); }
/* Single Search row — 32px, border top/bottom, trailing magnifier */
#scn-root .scn-dd-search { position:sticky; top:0; z-index:1; display:flex; align-items:center; height:32px; padding:0 var(--sds-padding-12,12px); background:var(--sds-bg-neutralWhite-default,#fff); border-bottom:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9); }
#scn-root .scn-dd-search input { flex:1; min-width:0; border:none; outline:none; background:none; font:inherit; font-size:var(--sds-body-m-book-font-size,14px); color:var(--sds-text-neutral-title,#131313); }
#scn-root .scn-dd-search input::placeholder { color:var(--sds-text-neutral-ghost,#999999); }
#scn-root .scn-dd-search svg { flex:0 0 auto; width:16px; height:16px; color:var(--sds-icon-neutralGrey-default,#797979); }
/* SDS Dropdown › Category Single — group heading in text-neutral-labelLight */
#scn-root .scn-dd-cat { padding:var(--sds-padding-12,12px) var(--sds-padding-12,12px) var(--sds-padding-4,4px); font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-neutral-labelLight,#797979); }
#scn-root .scn-dd-noresults { padding:var(--sds-padding-8,8px) var(--sds-padding-12,12px); font-size:var(--sds-body-m-book-font-size,14px); color:var(--sds-text-neutral-ghost,#999999); }

/* Detail content */
#scn-root .scn-dprofile { display:flex; align-items:center; justify-content:space-between; gap:var(--sds-gap-16,16px); margin-bottom:var(--sds-margin-16,16px); }
#scn-root .scn-dp-id { display:flex; align-items:center; gap:var(--sds-gap-12,12px); min-width:0; }
#scn-root .scn-dprofile .scn-av-img { width:40px; height:40px; border-radius:50%; background-size:cover; background-position:center; background-color:var(--sds-bg-neutralBlue-default,#d9efff); flex:0 0 auto; }
#scn-root .scn-dname { font-size:var(--sds-body-m-medium-font-size,14px); font-weight:var(--sds-body-m-medium-font-weight,500); color:var(--sds-text-neutral-title,#131313); }
#scn-root .scn-dsub { font-size:var(--sds-body-s-book-font-size,12px); color:var(--sds-text-neutral-labelLight,#797979); margin-top:2px; }
#scn-root .scn-ddivider { height:1px; background:var(--sds-border-secondary-light,#d2d2d2); }
#scn-root .scn-dsection { margin-top:var(--sds-margin-32,32px); }   /* 32px between detail sections */
/* Development goal card — SDS card: white, 1px light2 border, radius 8, no shadow */
#scn-root .scn-grp-title { margin:0; }
#scn-root .scn-goals-title { display:flex; align-items:center; gap:var(--sds-gap-8,8px); }
#scn-root .scn-goals { display:flex; flex-direction:column; gap:var(--sds-gap-12,12px); }
#scn-root .scn-goal { position:relative; background:var(--sds-bg-neutralWhite-default,#fff); border:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-light2,#e9e9e9); border-radius:var(--sds-border-radius-8,8px); overflow:hidden; }
#scn-root .scn-goal-head { position:relative; display:flex; align-items:center; gap:var(--sds-gap-16,16px); padding:var(--sds-padding-12,12px) var(--sds-padding-16,16px) var(--sds-padding-12,12px) var(--sds-padding-8,8px); cursor:pointer; }
/* Status edge — 3px, inset 4px top and bottom on the header only (Figma Goal Card) */
#scn-root .scn-goal-head::before { content:''; position:absolute; left:0; top:var(--sds-padding-4,4px); bottom:var(--sds-padding-4,4px); width:3px; border-radius:0 var(--sds-border-radius-2,2px) var(--sds-border-radius-2,2px) 0; background:var(--sds-border-neutralGrey-default,#a6a6a6); }
#scn-root .scn-goal--info .scn-goal-head::before    { background:var(--sds-border-feedback-infoHigh,#0183ff); }
#scn-root .scn-goal--success .scn-goal-head::before { background:var(--sds-border-feedback-successHigh,#00a251); }
#scn-root .scn-goal-chev { flex:0 0 auto; align-self:flex-start; width:24px; height:24px; display:inline-flex; align-items:center; justify-content:center; padding:0; margin-right:calc(var(--sds-gap-4,4px) - var(--sds-gap-16,16px)); border:none; background:none; border-radius:var(--sds-border-radius-2,2px); color:var(--sds-icon-neutral-default,#4d4d4d); cursor:pointer; }
#scn-root .scn-goal-chev:hover { background:var(--sds-bg-neutralGrey-hover-light,#f2f2f2); }
#scn-root .scn-goal-chev svg { width:16px; height:16px; transition:transform .15s ease; }
#scn-root .scn-goal.is-open .scn-goal-chev svg { transform:rotate(180deg); }
#scn-root .scn-goal-main { flex:1; min-width:0; padding-top:var(--sds-padding-4,4px); }
#scn-root .scn-goal-name { font-size:var(--sds-body-m-medium-font-size,14px); font-weight:var(--sds-body-m-medium-font-weight,500); line-height:var(--sds-body-m-medium-line-height,18px); color:var(--sds-text-neutral-title,#131313); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
#scn-root .scn-goal-link { color:var(--sds-text-link-default,#0183ff); cursor:pointer; text-decoration:none; outline:none; }
#scn-root .scn-goal-link:hover { text-decoration:underline; }
/* Development Plan Details */
#scn-root .scn-title-note { font-size:var(--sds-body-m-book-font-size,14px); font-weight:var(--sds-body-m-book-font-weight,400); line-height:var(--sds-body-m-book-line-height,18px); color:var(--sds-text-neutral-labelLight,#797979); }
#scn-root .scn-dp-tabs { padding:0 var(--sds-padding-24,24px); }
#scn-root .scn-dcell--full { grid-column:1 / -1; }
#scn-root .scn-dp-grid { margin-top:0; }
#scn-root .scn-dp-grid .scn-dcell-v { font-weight:var(--sds-body-m-book-font-weight,400); }
#scn-root .scn-dp-more { margin-left:var(--sds-gap-8,8px); color:var(--sds-text-link-default,#0183ff); cursor:help; outline:none; }
#scn-root .scn-dp-file { display:inline-flex; align-items:center; gap:var(--sds-gap-12,12px); max-width:320px; margin-top:var(--sds-margin-4,4px); padding:var(--sds-padding-12,12px) var(--sds-padding-16,16px); border:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-light2,#e9e9e9); border-radius:var(--sds-border-radius-8,8px); }
#scn-root .scn-dp-file-ic { flex:0 0 auto; padding:2px var(--sds-padding-4,4px); border-radius:var(--sds-border-radius-2,2px); background:var(--sds-bg-feedback-errorHigh,#ff2323); color:var(--sds-text-feedback-Null,#fff); font-size:var(--sds-caption-bold-font-size,10px); font-weight:var(--sds-caption-bold-font-weight,700); line-height:var(--sds-caption-bold-line-height,14px); }
#scn-root .scn-dp-file-txt { display:flex; flex-direction:column; min-width:0; }
#scn-root .scn-dp-file-name { font-size:var(--sds-body-m-book-font-size,14px); line-height:var(--sds-body-m-book-line-height,18px); color:var(--sds-text-neutral-title,#131313); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
#scn-root .scn-dp-file-size { font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-neutral-labelLight,#797979); }
#scn-root [data-dp-pane][hidden] { display:none; }
/* Competency scale — current (filled bar + dot), target (green ring), expected (amber dot) */
#scn-root .scn-cmp-list { display:flex; flex-direction:column; gap:var(--sds-gap-16,16px); }
#scn-root .scn-cmp { padding:var(--sds-padding-16,16px) var(--sds-padding-24,24px) var(--sds-padding-12,12px); border-radius:var(--sds-border-radius-8,8px); background:var(--sds-bg-neutralBlue-light1,#f5faff); }
#scn-root .scn-cmp-name { font-size:var(--sds-body-m-medium-font-size,14px); font-weight:var(--sds-body-m-medium-font-weight,500); line-height:var(--sds-body-m-medium-line-height,18px); color:var(--sds-text-neutral-title,#131313); }
#scn-root .scn-cmp-track { position:relative; height:16px; margin:var(--sds-margin-16,16px) 0 var(--sds-margin-8,8px); }
#scn-root .scn-cmp-rail, #scn-root .scn-cmp-fill { position:absolute; left:0; top:6px; height:4px; border-radius:999px; }
#scn-root .scn-cmp-rail { right:0; background:var(--sds-bg-neutralGrey-default,#d2d2d2); }
#scn-root .scn-cmp-fill { background:var(--sds-bg-neutralBlue-active,#0183ff); }
#scn-root .scn-cmp-tick { position:absolute; top:7px; width:2px; height:2px; margin-left:-1px; border-radius:50%; background:var(--sds-bg-neutralGrey-dark,#797979); }
#scn-root .scn-cmp-mk { position:absolute; top:50%; transform:translate(-50%,-50%); border-radius:50%; box-sizing:border-box; }
#scn-root .scn-cmp-mk--target { width:16px; height:16px; border:2px solid var(--sds-border-feedback-successHigh,#00a251); background:var(--sds-bg-neutralWhite-default,#fff); }
#scn-root .scn-cmp-mk--expected { width:10px; height:10px; background:var(--sds-border-feedback-warningHigh,#ffad0d); }
#scn-root .scn-cmp-mk--current { width:8px; height:8px; background:var(--sds-bg-neutralBlue-active,#0183ff); }
#scn-root .scn-cmp-labels { position:relative; height:16px; }
#scn-root .scn-cmp-labels span { position:absolute; transform:translateX(-50%); font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-neutral-labelLight,#797979); }
#scn-root .scn-cmp-labels span:first-child { transform:none; }
#scn-root .scn-cmp-labels span:last-child { transform:translateX(-100%); }
#scn-root .scn-cmp-labels span.is-current { font-weight:var(--sds-body-s-medium-font-weight,500); color:var(--sds-text-link-default,#0183ff); }
#scn-root .scn-cmp-legend { display:flex; flex-wrap:wrap; gap:var(--sds-gap-24,24px); margin-top:var(--sds-margin-16,16px); font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-neutral-label,#4d4d4d); }
#scn-root .scn-cmp-legend span { display:inline-flex; align-items:center; gap:var(--sds-gap-8,8px); }
#scn-root .scn-cmp-dot { width:10px; height:10px; border-radius:50%; box-sizing:border-box; }
#scn-root .scn-cmp-dot--current { background:var(--sds-bg-neutralBlue-active,#0183ff); }
#scn-root .scn-cmp-dot--target { border:2px solid var(--sds-border-feedback-successHigh,#00a251); }
#scn-root .scn-cmp-dot--expected { background:var(--sds-border-feedback-warningHigh,#ffad0d); }
#scn-root .scn-goal-meta { margin-top:2px; font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-neutral-labelLight,#797979); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
#scn-root .scn-goal-status { display:flex; align-items:center; gap:var(--sds-gap-8,8px); margin-top:var(--sds-margin-8,8px); }
#scn-root .scn-goal-pct { font-size:var(--sds-body-m-medium-font-size,14px); font-weight:var(--sds-body-m-medium-font-weight,500); line-height:var(--sds-body-m-medium-line-height,18px); color:var(--sds-text-neutral-title,#131313); }
#scn-root .scn-goal-stats { flex:0 0 auto; display:flex; align-items:stretch; gap:var(--sds-gap-32,32px); }
#scn-root .scn-goal-stat { min-width:56px; }
#scn-root .scn-goal-vdiv { width:var(--sds-border-weight-small,1px); background:var(--sds-border-neutralGrey-light2,#e9e9e9); }
#scn-root .scn-goal-k { font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-neutral-labelLight,#797979); }
#scn-root .scn-goal-v { margin-top:var(--sds-margin-4,4px); font-size:var(--sds-title-xs-medium-font-size,20px); font-weight:var(--sds-title-xs-medium-font-weight,500); line-height:var(--sds-title-xs-medium-line-height,24px); color:var(--sds-text-neutral-body,#202020); }
#scn-root .scn-goal .scn-card-kebab-wrap { flex:0 0 auto; align-self:center; }
/* Expanded — tagged courses on a neutralBlue-light1 well, inset to the title column */
#scn-root .scn-goal-exp { padding:0 var(--sds-padding-16,16px) var(--sds-padding-16,16px) 36px; }
#scn-root .scn-goal-exp[hidden] { display:none; }
#scn-root .scn-goal-exp-box { display:flex; flex-direction:column; gap:var(--sds-gap-8,8px); padding:var(--sds-padding-16,16px); border-radius:var(--sds-border-radius-4,4px); background:var(--sds-bg-neutralBlue-light1,#f5faff); }
#scn-root .scn-goal-exp-title { font-size:var(--sds-body-m-medium-font-size,14px); font-weight:var(--sds-body-m-medium-font-weight,500); line-height:var(--sds-body-m-medium-line-height,18px); color:var(--sds-text-neutral-title,#131313); }
#scn-root .scn-goal-exp-empty { font-size:var(--sds-body-m-book-font-size,14px); line-height:var(--sds-body-m-book-line-height,18px); color:var(--sds-text-neutral-label,#4d4d4d); }
/* Course card — SDS Talent Hub "Cards / Progress": 208px, 86px media + vendor tab, title, provider, progress bar, skill badges */
#scn-root .scn-crs-list { display:flex; flex-wrap:wrap; gap:var(--sds-gap-16,16px); }
#scn-root .scn-crs { width:208px; min-height:270px; display:flex; flex-direction:column; background:var(--sds-bg-neutralWhite-default,#fff); border:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-light2,#e9e9e9); border-radius:var(--sds-border-radius-8,8px); overflow:hidden; cursor:default; }
#scn-root .scn-crs-media { position:relative; height:86px; flex:0 0 auto; display:flex; align-items:center; justify-content:center; background:var(--sds-bg-neutralBlue-default,#d9efff); color:var(--sds-icon-neutral-default,#4d4d4d); }
#scn-root .scn-crs-icon svg { width:32px; height:32px; }
#scn-root .scn-crs-vendor { position:absolute; left:0; bottom:0; max-width:calc(100% - 24px); padding:var(--sds-padding-4,4px) var(--sds-padding-12,12px) 0; border-radius:0 var(--sds-border-radius-6,6px) 0 0; background:var(--sds-bg-neutralWhite-default,#fff); font-size:var(--sds-caption-medium-font-size,10px); line-height:var(--sds-caption-medium-line-height,14px); font-weight:var(--sds-caption-medium-font-weight,500); color:var(--sds-text-neutral-label,#4d4d4d); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
#scn-root .scn-crs-body { flex:1; display:flex; flex-direction:column; justify-content:space-between; gap:var(--sds-gap-16,16px); padding:var(--sds-padding-16,16px); }
#scn-root .scn-crs-text { display:flex; flex-direction:column; gap:var(--sds-gap-8,8px); }
#scn-root .scn-crs-name { height:36px; font-size:var(--sds-body-m-medium-font-size,14px); font-weight:var(--sds-body-m-medium-font-weight,500); line-height:var(--sds-body-m-medium-line-height,18px); color:var(--sds-text-neutral-title,#131313); display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
#scn-root .scn-crs-meta { font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-neutral-labelLight,#797979); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
#scn-root .scn-crs-prog { display:flex; align-items:center; gap:var(--sds-gap-4,4px); }
#scn-root .scn-crs-track { flex:1; height:4px; border-radius:999px; background:var(--sds-bg-neutralGrey-default,#d2d2d2); overflow:hidden; }
#scn-root .scn-crs-fill { display:block; height:100%; border-radius:999px; background:var(--sds-bg-feedback-infoHigh,#0183ff); }
#scn-root .scn-crs-pct { min-width:28px; text-align:right; font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-neutral-label,#4d4d4d); }
#scn-root .scn-crs-badges { display:flex; flex-wrap:wrap; gap:var(--sds-gap-8,8px); }
#scn-root .scn-crs-badge { display:inline-flex; align-items:center; height:24px; min-width:24px; box-sizing:border-box; padding:0 var(--sds-padding-8,8px); border-radius:var(--sds-border-radius-24,24px); background:var(--sds-bg-neutralBlue-default,#d9efff); font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-neutral-label,#4d4d4d); white-space:nowrap; max-width:100%; overflow:hidden; text-overflow:ellipsis; }
#scn-root .scn-goals-empty { padding:var(--sds-padding-16,16px); border:var(--sds-border-weight-small,1px) dashed var(--sds-border-neutralGrey-default,#d2d2d2); border-radius:var(--sds-border-radius-8,8px); font-size:var(--sds-body-m-book-font-size,14px); line-height:var(--sds-body-m-book-line-height,18px); color:var(--sds-text-neutral-label,#4d4d4d); text-align:center; }
#scn-root .scn-stag--info { background:var(--sds-bg-status-tag-infoLow,#e5f2ff); border-left-color:var(--sds-border-feedback-infoHigh,#0183ff); }
#scn-root .scn-dsection-title { font-size:var(--sds-title-xxs-bold-font-size,16px); font-weight:var(--sds-body-m-bold-font-weight,700); line-height:var(--sds-title-xxs-bold-line-height,20px); color:var(--sds-text-neutral-title,#131313); margin-bottom:var(--sds-margin-12,12px); }
#scn-root .scn-drow { display:flex; align-items:center; justify-content:space-between; gap:var(--sds-gap-12,12px); padding:var(--sds-padding-8,8px) 0; border-bottom:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9); font-size:var(--sds-body-m-book-font-size,14px); color:var(--sds-text-neutral-body,#202020); }
#scn-root .scn-drow:last-child { border-bottom:none; }
#scn-root .scn-drow-k { color:var(--sds-text-neutral-labelLight,#797979); }
/* Succession-details container: summary + title/subtitle attribute grid */
#scn-root .scn-dcard { display:flex; flex-direction:column; gap:var(--sds-gap-16,16px); padding:var(--sds-padding-16,16px); border:1px solid var(--sds-border-neutralGrey-light2,#e9e9e9); border-radius:var(--sds-border-radius-8,8px); background:var(--sds-bg-neutralWhite-default,#fff); }
/* Succession plan details — "Successor to" card (SDS card: white, 1px light2 border, radius 8, no shadow) */
#scn-root .scn-sto-card { border:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-light2,#e9e9e9); border-radius:var(--sds-border-radius-8,8px); background:var(--sds-bg-neutralWhite-default,#fff); padding:var(--sds-padding-16,16px); margin:var(--sds-margin-12,12px) 0 var(--sds-margin-24,24px); }
#scn-root .scn-sto-head { display:flex; align-items:center; gap:var(--sds-gap-12,12px); }
#scn-root .scn-sto-av { width:40px; height:40px; border-radius:50%; background-size:cover; background-position:center; background-color:var(--sds-bg-neutralBlue-default,#d9efff); flex:0 0 auto; }
#scn-root .scn-sto-id { flex:1; min-width:0; }
#scn-root .scn-sto-name { font-size:var(--sds-title-xxs-medium-font-size,16px); font-weight:var(--sds-title-xxs-medium-font-weight,500); line-height:var(--sds-title-xxs-medium-line-height,20px); color:var(--sds-text-neutral-title,#131313); }
#scn-root .scn-sto-grid { display:grid; grid-template-columns:repeat(4, 1fr); gap:var(--sds-gap-16,16px); margin-top:var(--sds-margin-16,16px); padding-top:var(--sds-padding-16,16px); border-top:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-light2,#e9e9e9); }
/* Succession plan details: line the successor's "View talent profile" up with the one inside the Successor to card (card padding + border) */
#scn-root .scn-pd-body > .scn-dprofile { padding-right:calc(var(--sds-padding-16,16px) + var(--sds-border-weight-small,1px)); }
#scn-root .scn-sto-next { margin-top:var(--sds-margin-24,24px); margin-bottom:var(--sds-margin-12,12px); }
#scn-root .scn-dgrid { display:grid; grid-template-columns:1fr 1fr; gap:var(--sds-gap-16,16px) var(--sds-gap-24,24px); margin-top:var(--sds-margin-16,16px); }
#scn-root .scn-dcell { display:flex; flex-direction:column; gap:2px; min-width:0; }
#scn-root .scn-dcell-k { font-size:var(--sds-body-s-book-font-size,12px); color:var(--sds-text-neutral-labelLight,#797979); }
#scn-root .scn-dcell-v { display:flex; align-items:center; min-height:20px; font-size:var(--sds-body-m-medium-font-size,14px); font-weight:var(--sds-body-m-medium-font-weight,500); color:var(--sds-text-neutral-title,#131313); }
/* right-hand values (Target Talent Flags etc.) use medium title */
#scn-root .scn-drow > span:last-child { font-weight:var(--sds-body-m-medium-font-weight,500); color:var(--sds-text-neutral-title,#131313); }
#scn-root .scn-ngrid-board { margin-top:var(--sds-margin-4,4px); }
/* Hide the N-grid's X/Y axis selectors here — axes are fixed to Competency × Potential */
#scn-root .scn-ngrid-board .bv-controls { display:none; }
#scn-root .scn-ninebox-lg { display:grid; grid-template-columns:repeat(3,1fr); gap:var(--sds-gap-4,4px); max-width:180px; }
#scn-root .scn-ninebox-lg i { aspect-ratio:1; border-radius:var(--sds-border-radius-4,4px); background:var(--sds-bg-neutralBlue-default,#d9efff); }
#scn-root .scn-ninebox-lg i.on { background:var(--sds-bg-neutralBlue-active,#0183ff); }
/* Labeled, highlighted N-grid — archetype tints mirror the calibration app's box-view-panel (non-tokenized by design there). */
#scn-root .scn-nb { display:grid; grid-template-columns:16px auto minmax(0,1fr); grid-template-rows:minmax(0,1fr) auto auto; gap:var(--sds-gap-4,4px) var(--sds-gap-8,8px); max-width:420px; }
#scn-root .scn-nb-ytitle { grid-column:1; grid-row:1; writing-mode:vertical-rl; transform:rotate(180deg); text-align:center; align-self:center;
  font-size:var(--sds-body-s-book-font-size,12px); color:var(--sds-text-neutral-labelLight,#797979); }
#scn-root .scn-nb-ybuckets { grid-column:2; grid-row:1; display:flex; flex-direction:column; justify-content:space-around; align-items:flex-end; text-align:right;
  font-size:var(--sds-body-s-book-font-size,12px); color:var(--sds-text-neutral-labelLight,#797979); }
#scn-root .scn-nb-grid { grid-column:3; grid-row:1; display:grid; grid-template-columns:repeat(3,1fr); grid-template-rows:repeat(3,1fr); gap:var(--sds-gap-8,8px); }
#scn-root .scn-nb-xbuckets { grid-column:3; grid-row:2; display:flex; justify-content:space-around;
  font-size:var(--sds-body-s-book-font-size,12px); color:var(--sds-text-neutral-labelLight,#797979); }
#scn-root .scn-nb-xtitle { grid-column:3; grid-row:3; text-align:center;
  font-size:var(--sds-body-s-book-font-size,12px); color:var(--sds-text-neutral-labelLight,#797979); }
#scn-root .scn-nb-cell { position:relative; min-height:72px; border-radius:var(--sds-border-radius-6,6px); padding:var(--sds-padding-8,8px); display:flex; }
#scn-root .scn-nb-label { font-size:var(--sds-body-s-book-font-size,12px); line-height:1.3; color:var(--sds-text-neutral-body,#202020); }
#scn-root .scn-nb-cell.is-here { box-shadow:inset 0 0 0 2px var(--sds-border-neutralBlue-active,#0183ff); }
#scn-root .scn-nb-you { position:absolute; right:8px; bottom:8px; width:28px; height:28px; border-radius:50%; background-size:cover; background-position:center;
  border:2px solid var(--sds-border-neutralWhite-default,#fff); outline:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralBlue-active,#0183ff); box-sizing:border-box; }
#scn-root .scn-nb--green-light { background:#ecf6e8; }
#scn-root .scn-nb--cyan-light  { background:#d8f0ec; }
#scn-root .scn-nb--blue-light  { background:#e0eef9; }
#scn-root .scn-nb--amber-light { background:#fbf3e0; }
#scn-root .scn-nb--red-light   { background:#fae0e0; }
#scn-root .scn-nb-pos { margin:var(--sds-margin-4,4px) 0 var(--sds-margin-12,12px); font-size:var(--sds-body-s-book-font-size,12px); color:var(--sds-text-neutral-label,#4d4d4d); }
#scn-root .scn-nb-pos strong { font-weight:var(--sds-body-s-medium-font-weight,500); color:var(--sds-text-neutral-title,#131313); }
#scn-root .scn-perf { display:flex; align-items:flex-end; gap:var(--sds-gap-8,8px); height:84px; padding-top:6px; }
#scn-root .scn-perf-bar { flex:1; display:flex; flex-direction:column; align-items:center; gap:var(--sds-gap-4,4px); }
#scn-root .scn-perf-fill { width:100%; max-width:34px; background:var(--sds-bg-neutralBlue-default,#d9efff); border-radius:var(--sds-border-radius-4,4px) var(--sds-border-radius-4,4px) 0 0; }
#scn-root .scn-perf-fill.is-last { background:var(--sds-bg-neutralBlue-active,#0183ff); }
#scn-root .scn-perf-lbl { font-size:var(--sds-caption-medium-font-size,10px); font-weight:var(--sds-caption-medium-font-weight,500); line-height:var(--sds-caption-medium-line-height,14px); color:var(--sds-text-neutral-labelLight,#797979); }

/* History — timeline */

/* Add / Transfer picker rows */
#scn-root .scn-pick-row { display:flex; align-items:center; gap:var(--sds-gap-12,12px); padding:var(--sds-padding-8,8px) var(--sds-padding-4,4px); border-radius:var(--sds-border-radius-8,8px); cursor:pointer; }
#scn-root .scn-pick-row:hover { background:var(--sds-bg-neutralGrey-hover-light,#f6f6f6); }
#scn-root .scn-pick-av { width:34px; height:34px; border-radius:50%; background-size:cover; background-position:center; background-color:var(--sds-bg-neutralBlue-default,#d9efff); flex:0 0 auto; }
#scn-root .scn-pick-main { flex:1; min-width:0; }
#scn-root .scn-pick-name { font-size:var(--sds-body-m-medium-font-size,14px); font-weight:var(--sds-body-m-medium-font-weight,500); color:var(--sds-text-neutral-title,#131313); }
#scn-root .scn-pick-sub { font-size:var(--sds-body-s-book-font-size,12px); color:var(--sds-text-neutral-labelLight,#797979); }

/* SDS Modal (#33), Size=Small — 400px, radius-4, box-shadow-level-2, bg-overlay-blanket, 40px safe margin; no danger button (D38) */
#scn-modal-backdrop { position:fixed; inset:0; background:var(--sds-bg-overlay-blanket,#2020207a); z-index:1320; display:none; align-items:center; justify-content:center; padding:var(--sds-padding-40,40px); opacity:0; transition:opacity .2s ease; }
#scn-modal-backdrop.is-open { display:flex; }
#scn-modal-backdrop.is-shown { opacity:1; }
#scn-root .scn-modal { width:400px; max-width:100%; background:var(--sds-bg-neutralWhite-Overlay,#fff); border-radius:var(--sds-border-radius-4,4px); box-shadow:var(--sds-box-shadow-level-2,0 8px 24px 0 rgba(32,32,32,.16)); overflow:hidden; transform:scale(.96); transition:transform .2s ease; }
#scn-modal-backdrop.is-shown .scn-modal { transform:scale(1); }
#scn-root .scn-af-body { gap:var(--sds-gap-12,12px); overflow:auto; }
/* Nomination Details */
#scn-root .scn-nd-body .scn-dgrid { margin-top:0; }
#scn-root .scn-nd-sec { margin-top:var(--sds-margin-32,32px); }   /* sections 32px apart, no dividers */
/* SDS Accordion · Standalone · Grey — 1px light2 box, radius 4; 48px header (12/16 padding), title + right chevron in a 24px tertiary small button; body 16px padding */
#scn-root .scn-nd-acc { border:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-light2,#e9e9e9); border-radius:var(--sds-border-radius-4,4px); overflow:hidden; background:var(--sds-bg-neutralWhite-default,#fff); }
#scn-root .scn-nd-acc-head { width:100%; box-sizing:border-box; min-height:48px; display:flex; align-items:center; justify-content:space-between; gap:var(--sds-gap-16,16px); padding:var(--sds-padding-12,12px) var(--sds-padding-16,16px); background:var(--sds-bg-neutralWhite-default,#fff); border:0; font:inherit; text-align:left; cursor:pointer; }
#scn-root .scn-nd-acc-head:hover { background:var(--sds-bg-neutralGrey-hover-light,#f2f2f2); }
#scn-root .scn-nd-acc-head:focus-visible { outline:none; }
#scn-root .scn-nd-acc-title { font-size:var(--sds-body-l-book-font-size,16px); line-height:24px; font-weight:var(--sds-body-l-book-font-weight,400); color:var(--sds-text-neutral-label,#4d4d4d); }
#scn-root .scn-nd-acc.is-open .scn-nd-acc-title { font-size:var(--sds-body-l-medium-font-size,16px); line-height:var(--sds-body-l-medium-line-height,20px); font-weight:var(--sds-body-l-medium-font-weight,500); }
#scn-root .scn-nd-acc-chev { flex:0 0 auto; display:inline-flex; align-items:center; justify-content:center; width:var(--sds-size-24,24px); height:var(--sds-size-24,24px); border-radius:var(--sds-border-radius-2,2px); color:var(--sds-icon-neutralGrey-default,#4d4d4d); transition:transform .2s; }
#scn-root .scn-nd-acc-chev svg { width:var(--sds-size-16,16px); height:var(--sds-size-16,16px); }
#scn-root .scn-nd-acc.is-open .scn-nd-acc-chev { transform:rotate(180deg); }
#scn-root .scn-nd-acc-body { padding:var(--sds-padding-16,16px); border-top:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-light2,#e9e9e9); }
#scn-root .scn-nd-acc-body[hidden] { display:none; }
@media (prefers-reduced-motion: reduce) { #scn-root .scn-nd-acc-chev { transition:none; } }
#scn-root .scn-nd-sec-title { margin:0; font-size:var(--sds-title-xxs-bold-font-size,16px); font-weight:var(--sds-body-m-bold-font-weight,700); line-height:var(--sds-title-xxs-bold-line-height,20px); color:var(--sds-text-neutral-title,#131313); }   /* same as .scn-dsection-title (Successor details section headers) */
#scn-root .scn-nd-sec-body { margin-top:var(--sds-margin-12,12px); }
#scn-root .scn-nd-qa { display:flex; flex-direction:column; gap:var(--sds-gap-16,16px); }
#scn-root .scn-nd-qa .scn-dcell-v { font-weight:var(--sds-body-m-book-font-weight,400); }
#scn-root .scn-btn-link { padding:0; border:none; background:none; font:inherit; font-size:var(--sds-body-m-medium-font-size,14px); font-weight:var(--sds-body-m-medium-font-weight,500); color:var(--sds-text-link-default,#0183ff); cursor:pointer; }
#scn-root .scn-btn-link:hover { text-decoration:underline; }
#scn-root .scn-af-meta { font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-neutral-labelLight,#797979); }
#scn-root .scn-tbl.scn-tbl--af { --scn-cols:minmax(160px,1.2fr) minmax(112px,1fr) 176px 160px 160px 104px; --scn-minw:872px; }
#scn-root .scn-tbl--af .scn-td { color:var(--sds-text-neutral-title,#131313); }
#scn-root .scn-tbl--af .scn-td:nth-child(4), #scn-root .scn-tbl--af .scn-td:nth-child(5) { white-space:nowrap; }
#scn-root .scn-af-empty { color:var(--sds-text-neutral-labelLight,#797979); }
#scn-root .scn-btn-secondary.scn-af-act { height:24px; padding:0 var(--sds-padding-12,12px); }
/* Header — 48px, padding 12/24, title + dismiss space-between (Small: 16px gap) */
#scn-root .scn-modal-head { display:flex; align-items:center; justify-content:space-between; gap:var(--sds-gap-16,16px); min-height:48px; box-sizing:border-box; padding:var(--sds-padding-12,12px) var(--sds-padding-24,24px); }
#scn-root .scn-modal-title { font-size:var(--sds-title-xxs-medium-font-size,16px); font-weight:var(--sds-title-xxs-medium-font-weight,500); line-height:var(--sds-title-xxs-medium-line-height,20px); color:var(--sds-text-neutral-title,#131313); }
/* Dismiss — 12px × in a 24px box, 6px padding */
#scn-root .scn-modal-x { flex:0 0 auto; width:24px; height:24px; padding:6px; box-sizing:border-box; display:inline-flex; align-items:center; justify-content:center; border:none; background:transparent; border-radius:var(--sds-border-radius-2,2px); color:var(--sds-icon-neutralGrey-default,#4d4d4d); cursor:pointer; }
#scn-root .scn-modal-x svg { width:12px; height:12px; }
#scn-root .scn-modal-x:hover { background:var(--sds-bg-neutralGrey-hover-light,#f6f6f6); }
/* Body — 0 / 24 / 16, body/m/book, text-neutral-label */
#scn-root .scn-modal.scn-modal--wide { width:560px; }
#scn-root .scn-foot .scn-btn-tertiary.scn-btn-tertiary--icon { padding-left:var(--sds-padding-16,16px); }
/* SDS Alert — Warning, title only: warningLow fill, warningMid 1px border, radius 4, 24px Exclamation-Circle */
#scn-root .scn-alert { display:flex; align-items:center; gap:var(--sds-gap-8,8px); padding:var(--sds-padding-12,12px) var(--sds-padding-16,16px); border-radius:var(--sds-border-radius-4,4px); }
#scn-root .scn-alert--warning { background:var(--sds-bg-Alert-warningLow,#fff7e5); border:var(--sds-border-weight-small,1px) solid var(--sds-border-feedback-warningMid,#ffdf9e); }
#scn-root .scn-alert--warning .scn-alert-ic { flex:0 0 auto; display:inline-flex; color:var(--sds-icon-feedback-warning,#ffad0d); }
#scn-root .scn-alert-title { font-size:var(--sds-body-m-medium-font-size,14px); font-weight:var(--sds-body-m-medium-font-weight,500); line-height:var(--sds-body-m-medium-line-height,18px); color:var(--sds-text-neutral-title,#131313); }
#scn-root .scn-alert--error { align-items:flex-start; background:var(--sds-bg-Alert-errorLow,#ffe9e9); border:var(--sds-border-weight-small,1px) solid var(--sds-border-feedback-errorMid,#ffa7a7); }
#scn-root .scn-alert--error .scn-alert-ic { flex:0 0 auto; display:inline-flex; color:var(--sds-icon-feedback-error,#ff2323); }
#scn-root .scn-alert--error .scn-alert-ic svg { width:24px; height:24px; }
#scn-root .scn-alert-main { display:flex; flex-direction:column; gap:var(--sds-gap-4,4px); min-width:0; padding-top:3px; }
#scn-root .scn-alert-body { font-size:var(--sds-body-m-book-font-size,14px); line-height:var(--sds-body-m-book-line-height,18px); color:var(--sds-text-neutral-label,#4d4d4d); }
/* Informative Multiple: padding 8/8/12/8 · header icon+title (4px) · pager 24px off · body inset 28px */
#scn-root .scn-alert--multi { display:block; padding:var(--sds-padding-8,8px) var(--sds-padding-8,8px) var(--sds-padding-12,12px); }
#scn-root .scn-alert-head { display:flex; align-items:flex-start; gap:var(--sds-gap-4,4px); }
#scn-root .scn-alert--multi .scn-alert-title { flex:1; min-width:0; padding-top:var(--sds-padding-4,4px); }
#scn-root .scn-alert-pager { flex:0 0 auto; display:inline-flex; align-items:center; gap:var(--sds-gap-4,4px); margin-left:var(--sds-gap-24,24px); padding-top:var(--sds-padding-4,4px); font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-neutral-label,#4d4d4d); }
#scn-root .scn-alert-count b { font-weight:var(--sds-body-s-medium-font-weight,500); color:var(--sds-text-neutral-title,#131313); }
#scn-root .scn-alert-pg { display:inline-flex; padding:0; border:none; background:none; color:var(--sds-icon-neutralGrey-default,#4d4d4d); cursor:pointer; }
#scn-root .scn-alert-pg:disabled { color:var(--sds-text-neutral-disabled,#a6a6a6); cursor:default; }
#scn-root .scn-alert-content { display:flex; flex-direction:column; align-items:flex-start; gap:var(--sds-gap-8,8px); margin-top:var(--sds-gap-4,4px); padding:0 var(--sds-padding-8,8px) 0 var(--sds-margin-28,28px); }
#scn-root .scn-alert-name { font-size:var(--sds-body-m-medium-font-size,14px); font-weight:var(--sds-body-m-medium-font-weight,500); line-height:var(--sds-body-m-medium-line-height,18px); color:var(--sds-text-neutral-title,#131313); }
#scn-root .scn-alert-code { font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-neutral-labelLight,#797979); }
#scn-root .scn-alert--multi .scn-alert-body, #scn-root .scn-alert-steps { font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-neutral-label,#4d4d4d); }
#scn-root .scn-alert-link { padding:0; border:none; background:none; font:inherit; font-size:var(--sds-body-s-book-font-size,12px); line-height:var(--sds-body-s-book-line-height,16px); color:var(--sds-text-neutral-label,#4d4d4d); cursor:pointer; }
#scn-root .scn-alert-link:hover { text-decoration:underline; }
#scn-root .scn-alert-steps[hidden] { display:none; }
#scn-root .scn-at-block { margin-top:var(--sds-margin-12,12px); }
#scn-root .scn-at-block[hidden], #scn-root .scn-at-form[hidden] { display:none; }
#scn-root .scn-goal-confirm { display:flex; flex-direction:column; gap:var(--sds-gap-16,16px); }
#scn-root .scn-goal-confirm .scn-ta { margin-top:var(--sds-margin-4,4px); }
#scn-root .scn-modal-body { padding:0 var(--sds-padding-24,24px) var(--sds-padding-16,16px); font-size:var(--sds-body-m-book-font-size,14px); font-weight:var(--sds-body-m-book-font-weight,400); line-height:var(--sds-body-m-book-line-height,18px); color:var(--sds-text-neutral-label,#4d4d4d); }
/* Footer — 64px, padding 16/24, white fill, 1px top border, actions right-aligned 12px apart */
#scn-root .scn-modal-foot { display:flex; align-items:center; justify-content:flex-end; gap:var(--sds-gap-12,12px); min-height:64px; box-sizing:border-box; padding:var(--sds-padding-16,16px) var(--sds-padding-24,24px); background:var(--sds-bg-neutralWhite-default,#fff); border-top:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-light2,#e9e9e9); }
/* SDS Checkbox — 16px box in a 24px hit frame, radius-4, 1px border; selected = bg-neutralBlue-active + white 1.6px tick */
#scn-root .scn-cbx { flex:0 0 auto; width:24px; height:24px; display:inline-flex; align-items:center; justify-content:center; }
#scn-root .scn-cbx-box { width:16px; height:16px; box-sizing:border-box; display:inline-flex; align-items:center; justify-content:center; border:var(--sds-border-weight-small,1px) solid var(--sds-border-neutralGrey-default,#a6a6a6); border-radius:var(--sds-border-radius-4,4px); background:var(--sds-bg-neutralWhite-default,#fff); color:var(--sds-icon-neutralGrey-placeholder-inverse,#fff); }
#scn-root .scn-cbx-box svg { width:10px; height:10px; visibility:hidden; }
/* indeterminate bar — 8px × 1.6px */
#scn-root .scn-cbx-bar { display:none; width:8px; height:1.6px; border-radius:1px; background:currentColor; }
#scn-root [role="checkbox"]:hover .scn-cbx-box { border-color:var(--sds-border-neutralGrey-hover,#797979); background:var(--sds-bg-neutralGrey-hover,#e9e9e9); }
#scn-root [role="checkbox"][aria-checked="true"] .scn-cbx-box,
#scn-root [role="checkbox"][aria-checked="mixed"] .scn-cbx-box { background:var(--sds-bg-neutralBlue-active,#0183ff); border-color:var(--sds-bg-neutralBlue-active,#0183ff); }
#scn-root [role="checkbox"][aria-checked="true"] .scn-cbx-box svg { visibility:visible; }
#scn-root [role="checkbox"][aria-checked="mixed"] .scn-cbx-box svg { display:none; }
#scn-root [role="checkbox"][aria-checked="mixed"] .scn-cbx-bar { display:block; }
/* Footer selection count — left side, body/m/book */
#scn-root .scn-foot-count { margin-right:auto; font-size:var(--sds-body-m-book-font-size,14px); font-weight:var(--sds-body-m-book-font-weight,400); line-height:var(--sds-body-m-book-line-height,18px); color:var(--sds-text-neutral-label,#4d4d4d); }
`;

  /* ── DOM bootstrap ─────────────────────────────────────────────────────── */
  let _root, _panel, _backdrop;
  function ensureDom() {
    if (_root) return;
    const style = document.createElement('style');
    style.id = 'scn-style';
    style.textContent = CSS;
    document.head.appendChild(style);

    _root = document.createElement('div');
    _root.id = 'scn-root';
    _root.innerHTML = `
      <div id="scn-backdrop"></div>
      <aside id="scn-panel" role="dialog" aria-modal="true" aria-labelledby="scn-head-name">
        <div class="scn-head">
          <div class="scn-head-id">
            <div class="scn-head-name" id="scn-head-name">—</div>
          </div>
          <button class="scn-ic" id="scn-close" aria-label="Close">${I.close}</button>
        </div>
        <div class="scn-emp" id="scn-emp"></div>
        <div class="scn-tabs" id="scn-tabs">
          <button class="scn-tab" data-tab="successor">Successor</button>
          <button class="scn-tab" data-tab="successorTo">Successor To</button>
        </div>
        <div id="scn-tabbody" style="position:relative; flex:1; display:flex; flex-direction:column; min-height:0;"></div>
        <div class="scn-slide" id="scn-slide"></div>
        <div class="scn-nest" id="scn-nest" role="dialog" aria-modal="true" aria-labelledby="scn-nest-title"></div>
      </aside>
      <div id="scn-modal-backdrop"><div class="scn-modal" id="scn-modal"></div></div>
      <div id="scn-tip" role="tooltip"></div>
      <div id="scn-pop" class="scn-pop" role="tooltip"></div>`;
    document.body.appendChild(_root);
    _panel = document.getElementById('scn-panel');
    _backdrop = document.getElementById('scn-backdrop');

    _backdrop.addEventListener('click', close);
    document.getElementById('scn-close').addEventListener('click', close);
    _root.querySelectorAll('.scn-tab').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));
    // No dismiss on blanket click — the only modal here is a destructive confirmation (SDS Modal › Closing). Esc, × and Cancel still close it.
    _panel.addEventListener('scroll', () => { hideTip(); closeCardMenus(); }, true);  // tooltips and row menus don't follow inner scroll
    window.addEventListener('resize', syncTableX);
    document.addEventListener('click', onDocClick, true);
    // Esc on a nested panel = its header back icon, so it follows the same path (e.g. Edit → back to Successor details)
    const escBack = (id, fallback) => { const b = document.querySelector('#' + id + ' .scn-slide-head .scn-ic[aria-label="Back"]'); b ? b.click() : fallback(); };
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (document.getElementById('scn-modal-backdrop').classList.contains('is-open')) closeModal(); else if (document.getElementById('scn-nest').classList.contains('is-open')) escBack('scn-nest', closeNest); else if (document.getElementById('scn-slide').classList.contains('is-open')) escBack('scn-slide', closeSlide); else if (_panel.classList.contains('is-open')) close(); } });
  }

  function closeCardMenus() { if (_panel) _panel.querySelectorAll('.scn-card-menu').forEach(m => m.remove()); }

  function onDocClick(e) {
    if (!_root) return;
    if (!e.target.closest('.scn-menu') && !e.target.closest('.scn-add-btn') && !e.target.closest('.scn-card-kebab')) {
      _root.querySelectorAll('.scn-menu.is-open').forEach(m => m.classList.remove('is-open'));
    }
  }

  /* ── Open / close ──────────────────────────────────────────────────────── */
  function open(emp, ctx) {
    if (!emp) return;
    openShell(emp, ctx, 'succession');
    _tab = 'successor'; _group = 'successors'; _toGroup = 'plans'; _query = ''; _reorder = false; resetListState();
    planFor(emp);
    renderTab();
    _root.querySelectorAll('.scn-tab').forEach(b => b.classList.toggle('is-active', b.dataset.tab === _tab));
    showShell();
  }
  /* Manage talent pools — same Panel Right Large, no tabs: the pools this employee is in + Add to Talent Pool */
  function openTalentPools(emp, ctx) {
    if (!emp) return;
    openShell(emp, ctx, 'talentPools');
    renderTab();
    showShell();
  }
  function openShell(emp, ctx, mode) {
    ensureDom();
    _ctx = ctx || {};
    if (_ctx.access) _access = _ctx.access;
    if (!_emp || _emp.id !== emp.id || _mode !== mode) { _toPage = 1; _tpPage = 1; }   // new person or panel → back to page 1
    _emp = emp; _mode = mode;
    document.getElementById('scn-tabs').hidden = mode === 'talentPools';
    // SDS Panel Right header: action title (Title Case) + who it's for
    document.getElementById('scn-head-name').textContent = mode === 'talentPools' ? 'Manage Talent Pools' : 'Manage Succession';
    // Who the panel is for — inside the body, above the tabs
    document.getElementById('scn-emp').innerHTML = `
      <div class="scn-emp-av" style="background-image:url(${avatarUrl(emp)})" aria-hidden="true"></div>
      <div class="scn-emp-id">
        <div class="scn-emp-name">${esc(emp.name || '—')}</div>
        <div class="scn-emp-sub">${esc(emp.id || '')}${emp.role ? ' · ' + esc(emp.role) : ''}</div>
      </div>`;
    closeSlide(true);
  }
  function showShell() {
    _panel.hidden = false;
    requestAnimationFrame(() => { _panel.classList.add('is-open'); _backdrop.classList.add('is-open'); });
  }
  function close() {
    if (!_panel) return;
    _panel.classList.remove('is-open'); _backdrop.classList.remove('is-open');
    closeModal(); closeSlide(true); hideTip();
  }

  function switchTab(tab) {
    _tab = tab; _reorder = false; _query = ''; resetListState();
    _root.querySelectorAll('.scn-tab').forEach(b => b.classList.toggle('is-active', b.dataset.tab === _tab));
    renderTab();
  }

  function switchGroup(g) {
    if (_reorder) return;
    _group = g; _query = ''; resetListState();
    renderTab();
  }

  /* ── Render: tab body ──────────────────────────────────────────────────── */
  function renderTab() {
    const host = document.getElementById('scn-tabbody');
    if (_mode === 'talentPools') { renderTalentPools(host); return; }
    if (_tab === 'successorTo') { renderSuccessorTo(host); return; }
    const p = planFor(_emp);
    const noRole = NO_ROLE_POOL_IDS.has(_emp.id);
    if (noRole && _group !== 'successors') _group = 'successors';
    const addMenu = `
      <div class="scn-menu" id="scn-add-menu">
        <button class="scn-menu-item" data-add="manual"><span>Add Successor</span></button>
        <button class="scn-menu-item" data-add="transfer"><span>Add via Transfer</span></button>
        <button class="scn-menu-item" data-add="search" aria-label="Add via Search (opens in a new tab)"><span>Add via Search</span><span class="scn-menu-trail">${I.extLink}</span></button>
      </div>`;
    host.innerHTML = `
      <div class="scn-toolbar">
        <div class="scn-seg-row">
          ${noRole ? `<div class="scn-dsection-title scn-goals-title scn-grp-title">Employee Successors <span class="scn-badge-count">${p.successors.length}</span></div>` : `<div class="scn-seg" role="tablist">
            <button class="scn-seg-btn ${_group === 'successors' ? 'is-active' : ''}" data-group="successors">Employee Successors <span class="scn-seg-count">${p.successors.length}</span></button>
            <button class="scn-seg-btn ${_group === 'roleSuccessors' ? 'is-active' : ''}" data-group="roleSuccessors">Role Successors <span class="scn-seg-count">${p.roleSuccessors.length}</span></button>
          </div>`}
          ${_group === 'successors' ? `<div class="scn-add-wrap">
            <button class="scn-add-btn" id="scn-add">${I.plus}<span>Add Successor</span> ${I.chevD}</button>
            ${addMenu}
          </div>` : ''}
        </div>
        <div class="scn-tools-row" id="scn-tools-row">
          <div class="scn-searchwrap">${I.search}<input class="scn-search" id="scn-search" placeholder="Search by name or ID" value="${esc(_query)}"></div>
          <div class="scn-tools-right">
            <div class="scn-add-wrap scn-gb-wrap">
              <button type="button" class="scn-pill ${_groupBy ? 'is-active' : ''}" id="scn-groupby" aria-haspopup="menu" aria-expanded="false">
                <span class="scn-pill-lbl">Group By</span>${_groupBy ? `<span class="scn-pill-val">: ${GROUP_BY[_groupBy].label}</span>` : ''}
                ${_groupBy ? `<span class="scn-pill-x" role="button" tabindex="0" id="scn-gb-clear" aria-label="Clear grouping">${I.close}</span>` : `<span class="scn-pill-chev">${I.chevD}</span>`}
              </button>
              <div class="scn-menu scn-gb-menu" id="scn-gb-menu" role="menu" aria-label="Group by">
                ${[['readiness', 'Readiness'], ['box', '9-Box']].map(([k, l]) => `<button type="button" class="scn-menu-item ${_groupBy === k ? 'is-selected' : ''}" role="menuitemradio" aria-checked="${_groupBy === k}" data-gb="${k}"><span>${l}</span>${_groupBy === k ? `<span class="scn-menu-trail">${I.check}</span>` : ''}</button>`).join('')}
              </div>
            </div>
            ${_group === 'successors' ? `<button class="scn-tool-btn ${_reorder ? 'is-active' : ''}" id="scn-reorder" data-tip="${p.successors.length < 2 ? 'Add at least 2 successors to reorder' : 'Reorder ranks'}" aria-label="Reorder ranks" ${p.successors.length < 2 ? 'aria-disabled="true"' : ''}>${I.reorder}</button>` : ''}
            ${_group === 'successors' ? `<button class="scn-tool-btn" id="scn-history" data-tip="View history" aria-label="View history">${I.history}</button>` : ''}
          </div>
          ${_reorder ? `<div class="scn-reorder-bar" role="region" aria-label="Reorder successors">
            <span class="scn-rb-text">${I.reorder}Drag rows or use the arrows to reorder, then Save.</span>
            <span class="scn-rb-spacer"></span>
            <button type="button" class="scn-btn-secondary" id="scn-ro-cancel">Cancel</button>
            <button type="button" class="scn-btn-primary" id="scn-ro-save">Save order</button>
          </div>` : ''}
        </div>
      </div>
      <div class="scn-body" id="scn-list"></div>`;

    // Wire toolbar
    host.querySelectorAll('.scn-seg-btn').forEach(b => b.addEventListener('click', () => switchGroup(b.dataset.group)));
    const search = document.getElementById('scn-search');
    if (search) search.addEventListener('input', e => { _query = e.target.value; _page = 1; renderList(); });
    const ro = document.getElementById('scn-reorder'); if (ro) ro.addEventListener('click', () => { if (ro.getAttribute('aria-disabled') === 'true' && !_reorder) return; toggleReorder(); });
    document.getElementById('scn-history')?.addEventListener('click', () => openHistory());
    const gbBtn = document.getElementById('scn-groupby'), gbMenu = document.getElementById('scn-gb-menu');
    gbBtn.addEventListener('click', e => { e.stopPropagation(); closeCardMenus(); const open = !gbMenu.classList.contains('is-open'); _root.querySelectorAll('.scn-menu.is-open').forEach(m => m.classList.remove('is-open')); gbMenu.classList.toggle('is-open', open); gbBtn.setAttribute('aria-expanded', String(open)); hideTip(); });
    const gbClear = document.getElementById('scn-gb-clear');
    if (gbClear) { const clr = e => { e.stopPropagation(); e.preventDefault(); _groupBy = null; _gCollapsed.clear(); _page = 1; renderTab(); }; gbClear.addEventListener('click', clr); gbClear.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') clr(e); }); }
    gbMenu.querySelectorAll('[data-gb]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); _groupBy = b.dataset.gb || null; _gCollapsed.clear(); _sel.clear(); _page = 1; renderTab(); }));
    const add = document.getElementById('scn-add');
    if (add) add.addEventListener('click', e => { e.stopPropagation(); document.getElementById('scn-add-menu').classList.toggle('is-open'); });
    host.querySelectorAll('[data-add]').forEach(b => b.addEventListener('click', () => { document.getElementById('scn-add-menu').classList.remove('is-open'); openAdd(b.dataset.add); }));
    _root.classList.toggle('is-reordering', _reorder);
    if (_reorder) {
      host.querySelector('#scn-ro-cancel').addEventListener('click', cancelReorder);
      host.querySelector('#scn-ro-save').addEventListener('click', saveReorder);
    }
    bindTips(host);
    renderList();
  }

  /* SDS Data Table bulk-action strip — black bar that overlays the pagination row while rows are selected */
  function syncBulk() {
    const bar = document.getElementById('scn-bab'); if (!bar) return;
    const n = _sel.size;
    bar.hidden = !n;
    if (n) document.getElementById('scn-bab-count').textContent = n;
  }
  function bulkBar() {
    return `<div class="scn-bab" id="scn-bab" role="toolbar" aria-label="Bulk actions" hidden>
      <span class="scn-bab-count" aria-live="polite"><strong id="scn-bab-count">0</strong> selected</span>
      <span class="scn-bab-spacer"></span>
      <button type="button" class="scn-bab-btn" id="scn-bab-remove">${I.trash}<span>Remove</span></button>
      ${_group === 'successors' ? `<button type="button" class="scn-bab-btn scn-bab-btn--primary scn-bab-btn--ic" id="scn-bab-transfer">${I.transfer}<span>Transfer</span></button>` : ''}
      ${_group === 'successors' ? '' : `<button type="button" class="scn-bab-btn scn-bab-btn--primary" id="scn-bab-graduate"><span>Graduate</span></button>`}
      <button type="button" class="scn-bab-close" id="scn-bab-close" aria-label="Clear selection" data-tip="Clear selection">${I.close}</button>
    </div>`;
  }

  const CBX = `<span class="scn-cbx"><span class="scn-cbx-box">${I.check}<i class="scn-cbx-bar"></i></span></span>`;

  /* ── Group by (SDS grouped table) ──────────────────────────────────────────
     A full-width group header row (chevron · group label · count) above each group's rows; click to collapse.
     Groups keep the list order inside them (rank order for Employee Successors); empty groups are left out. */
  const GROUP_BY = {
    readiness: { label: 'Readiness', groups: () => READINESS.map(r => ({ key: r.key, label: r.label, lead: chip(r.key) })), keyOf: m => m.readiness },
    box: { label: '9-Box', groups: () => [9, 8, 7, 6, 5, 4, 3, 2, 1].map(c => ({ key: String(c), label: boxLabel(c), lead: nineBox(c, false, boxLabel(c)) })), keyOf: m => String(m.box) }
  };
  function groupedRowsHTML(rows, ranked) {
    const gb = GROUP_BY[_groupBy];
    return gb.groups().map(g => {
      const items = rows.filter(m => gb.keyOf(m) === g.key); if (!items.length) return '';
      const gk = _groupBy + ':' + g.key, collapsed = _gCollapsed.has(gk);
      return `<div class="scn-tr scn-grow" role="row">
          <div class="scn-gcell" role="rowheader" data-gkey="${esc(gk)}" tabindex="0" aria-expanded="${!collapsed}">
            <span class="scn-gchev ${collapsed ? 'is-collapsed' : ''}">${I.chevD}</span>
            <span class="scn-glabel">${esc(g.label)} <span class="scn-gcount" aria-label="${items.length} ${items.length === 1 ? 'person' : 'people'}">(${items.length})</span></span>
          </div>
        </div>${collapsed ? '' : items.map((m, i) => row(m, ranked, i, items.length)).join('')}`;
    }).join('');
  }
  function groupFootHTML(total, ranked) {
    return `<div class="scn-pg scn-gfoot"><span class="scn-pg-info">${total} ${ranked ? (total === 1 ? 'successor' : 'successors') : (total === 1 ? 'role successor' : 'role successors')} · grouped by ${GROUP_BY[_groupBy].label.toLowerCase()}</span></div>`;
  }

  /* ── Render: SDS table + pagination ────────────────────────────────────── */
  function renderList() {
    hideTip();
    const host = document.getElementById('scn-list');
    if (!host) return;
    const ranked = _group === 'successors';
    const all = currentList();
    // Drop selections for people no longer in this list
    const live = new Set(all.map(m => m.id)); [..._sel].forEach(id => { if (!live.has(id)) _sel.delete(id); });

    let list = all;
    const q = _query.trim().toLowerCase();
    if (q) list = list.filter(m => m.name.toLowerCase().includes(q) || String(m.id).toLowerCase().includes(q));
    if (!ranked && _sort) {
      const k = _sort.dir === 'asc' ? 1 : -1;
      list = list.slice().sort((a, b) => (READINESS_ORDER[a.readiness] - READINESS_ORDER[b.readiness]) * k || a.name.localeCompare(b.name));
    }
    const total = list.length;
    const pages = Math.max(1, Math.ceil(total / _pageSize));
    _page = Math.min(Math.max(1, _page), pages);
    const grouped = !!_groupBy && !_reorder;
    const rows = (_reorder || grouped) ? list : list.slice((_page - 1) * _pageSize, _page * _pageSize);
    const pageIds = rows.map(m => m.id);
    const nSelOnPage = pageIds.filter(id => _sel.has(id)).length;
    const headState = !pageIds.length || !nSelOnPage ? 'false' : (nSelOnPage === pageIds.length ? 'true' : 'mixed');

    const sortDir = _sort && _sort.key === 'readiness' ? _sort.dir : '';
    const headCb = _reorder
      ? `<div class="scn-th scn-c-cb" aria-hidden="true"></div>`
      : `<div class="scn-th scn-c-cb"><span class="scn-row-cbx" id="scn-head-cbx" role="checkbox" aria-checked="${headState}" tabindex="0" aria-label="Select all on this page" ${pageIds.length ? '' : 'aria-disabled="true"'}>${CBX}</span></div>`;
    const head = ranked
      ? `${headCb}<div class="scn-th">Rank</div><div class="scn-th">Name</div><div class="scn-th">9-box</div><div class="scn-th">Tagged learnings</div><div class="scn-th">Readiness</div><div class="scn-th scn-c-act">Action</div>`
      : `${headCb}<div class="scn-th">Successor</div>
         <button type="button" class="scn-th scn-th-sort ${sortDir ? 'is-sorted is-' + sortDir : ''}" id="scn-sort-ready" aria-sort="${sortDir === 'asc' ? 'ascending' : sortDir === 'desc' ? 'descending' : 'none'}">Readiness${I.sort}</button>
         <div class="scn-th">Relation</div><div class="scn-th">Achievement %</div><div class="scn-th">Pool name</div><div class="scn-th scn-c-act">Action</div>`;

    const body = total
      ? (grouped ? groupedRowsHTML(rows, ranked) : rows.map((m, i) => row(m, ranked, i, rows.length)).join(''))
      : `<div class="scn-tbl-empty">${q
          ? emptyState({ art: 'search', title: `No matches for “${esc(_query.trim())}”`, sub: 'Check spelling or try a broader term.', actions: [{ key: 'clear', label: 'Clear search' }] })
          : ranked
            ? emptyState({ art: 'people', title: 'No successors yet', sub: `Add successors to build ${esc(_emp.name)}’s succession plan.`, actions: [{ key: 'add', label: 'Add successor', icon: I.plus }] })
            : emptyState({ art: 'people', title: 'No role successors yet', sub: `People in the ${esc(_emp.role || 'role')} succession pool will show here.`, actions: [{ key: 'add', label: 'Add successor', icon: I.plus }] })}</div>`;

    host.classList.toggle('scn-body--ranking', _reorder);
    if (_reorder) { renderRanker(host, rows); return; }
    host.innerHTML = `
      <div class="scn-tbl ${ranked ? '' : 'is-unranked'} ${_reorder ? 'is-reorder' : ''}" role="table" aria-label="${ranked ? 'Employee successors' : 'Role successors'}">
        <div class="scn-tscroll">
          <div class="scn-tr scn-thead" role="row">${head}</div>
          <div class="scn-tbody" role="rowgroup">${body}</div>
        </div>
        ${!_reorder && total ? (grouped ? groupFootHTML(total, ranked) : pagerHTML(total, _page, ranked ? 'successors' : 'role successors')) + bulkBar() : ''}
      </div>`;

    host.querySelectorAll('[data-gkey]').forEach(h => {
      const toggle = () => { const k = h.dataset.gkey; _gCollapsed.has(k) ? _gCollapsed.delete(k) : _gCollapsed.add(k); renderList(); };
      h.addEventListener('click', toggle);
      h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    });
    wireEmpty(host, {
      clear: () => { _query = ''; const s = document.getElementById('scn-search'); if (s) { s.value = ''; s.focus(); } _page = 1; renderList(); },
      add: () => openAdd('manual')
    });
    // Header checkbox — selects / clears every row on this page
    const hc = host.querySelector('#scn-head-cbx');
    if (hc && pageIds.length) {
      const flipAll = () => { if (nSelOnPage === pageIds.length) pageIds.forEach(id => _sel.delete(id)); else pageIds.forEach(id => _sel.add(id)); renderList(); };
      hc.addEventListener('click', flipAll);
      hc.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flipAll(); } });
    }
    // Sortable header: ascending → descending → off
    const sh = host.querySelector('#scn-sort-ready');
    if (sh) sh.addEventListener('click', () => {
      _sort = !_sort ? { key: 'readiness', dir: 'asc' } : (_sort.dir === 'asc' ? { key: 'readiness', dir: 'desc' } : null);
      _page = 1; renderList();
    });

    host.querySelectorAll('.scn-trow').forEach(el => {
      const id = el.dataset.id;
      if (!_reorder) {
        const cb = el.querySelector('.scn-row-cbx');
        const flip = () => {
          _sel.has(id) ? _sel.delete(id) : _sel.add(id);
          const on = _sel.has(id);
          el.classList.toggle('is-selected', on); cb.setAttribute('aria-checked', String(on));
          const n = pageIds.filter(x => _sel.has(x)).length;
          if (hc) hc.setAttribute('aria-checked', !n ? 'false' : (n === pageIds.length ? 'true' : 'mixed'));
          syncBulk();
        };
        cb.addEventListener('click', e => { e.stopPropagation(); flip(); });
        cb.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); } });
        const nm = el.querySelector('.scn-td-name');
        nm.addEventListener('click', e => { e.stopPropagation(); openDetail(id); });   // name opens the successor's details
        nm.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); openDetail(id); } });
        const edit = el.querySelector('.scn-tbl-edit');
        if (edit) edit.addEventListener('click', e => { e.stopPropagation(); closeCardMenus(); openReadinessEdit(id); });
        const kb = el.querySelector('.scn-card-kebab-wrap .scn-card-kebab');
        if (kb) kb.addEventListener('click', e => { e.stopPropagation(); openCardMenu(el, id); });
      } else {
        const up = el.querySelector('[data-ro="up"]'); const dn = el.querySelector('[data-ro="down"]');
        if (up) up.addEventListener('click', () => moveRank(id, -1));
        if (dn) dn.addEventListener('click', () => moveRank(id, +1));
        const grip = el.querySelector('.scn-grip');
        if (grip) grip.addEventListener('pointerdown', e => startPointerDrag(e, el, grip));
      }
    });

    // Pagination
    wirePager(host, n => { _page = n; renderList(); host.scrollTop = 0; }, () => { _page = 1; renderList(); });
    const bab = host.querySelector('#scn-bab');
    if (bab) {
      const babXfer = bab.querySelector('#scn-bab-transfer');
      if (babXfer) babXfer.addEventListener('click', () => openTransfer([..._sel]));
      bab.querySelector('#scn-bab-remove').addEventListener('click', () => confirmBulkRemove([..._sel]));
      bab.querySelector('#scn-bab-graduate')?.addEventListener('click', () => confirmBulkGraduate([..._sel]));
      bab.querySelector('#scn-bab-close').addEventListener('click', () => { hideTip(); _sel.clear(); renderList(); });
    }
    const ts = host.querySelector('.scn-tscroll');
    if (ts) ts.addEventListener('scroll', syncTableX, { passive: true });
    syncTableX(); requestAnimationFrame(syncTableX);
    syncBulk();
    bindTips(host);
  }

  /* Shadow the frozen Action column only while columns are hidden underneath it */
  function syncTableX() {
    const host = document.getElementById('scn-list'); if (!host) return;
    const tbl = host.querySelector('.scn-tbl'), ts = host.querySelector('.scn-tscroll');
    if (!tbl || !ts) return;
    tbl.classList.toggle('can-scroll-right', ts.scrollWidth - ts.clientWidth - ts.scrollLeft > 1);
  }

  /* SDS Pagination — shared by every table in the panel: range · page numbers · items per page.
     The page size is one setting across tables; each table keeps its own current page. */
  function pageSlice(list, page) {
    const pages = Math.max(1, Math.ceil(list.length / _pageSize));
    const cur = Math.min(Math.max(1, page), pages);
    return { cur, pages, rows: list.slice((cur - 1) * _pageSize, cur * _pageSize) };
  }
  function pagerHTML(total, page, noun) {
    const pages = Math.max(1, Math.ceil(total / _pageSize));
    const from = (page - 1) * _pageSize + 1, to = Math.min(total, page * _pageSize);
    let nums = [];
    if (pages <= 7) nums = Array.from({ length: pages }, (_, i) => i + 1);
    else {
      nums = [1];
      const a = Math.max(2, page - 1), b = Math.min(pages - 1, page + 1);
      if (a > 2) nums.push('…');
      for (let i = a; i <= b; i++) nums.push(i);
      if (b < pages - 1) nums.push('…');
      nums.push(pages);
    }
    const btns = nums.map(n => n === '…'
      ? `<span class="scn-pg-gap" aria-hidden="true">…</span>`
      : `<button type="button" class="scn-pg-btn ${n === page ? 'is-current' : ''}" data-page="${n}" ${n === page ? 'aria-current="page"' : ''} aria-label="Page ${n}">${n}</button>`).join('');
    return `<nav class="scn-pg" aria-label="Pagination">
      <div class="scn-pg-range">${from}–${to} of ${total} ${total === 1 ? noun.replace(/s$/, '') : noun}</div>
      <div class="scn-pg-pages">
        <button type="button" class="scn-pg-btn is-icon" ${page > 1 ? `data-page="${page - 1}"` : 'disabled'} aria-label="Previous page">${I.chevL}</button>
        ${btns}
        <button type="button" class="scn-pg-btn is-icon" ${page < pages ? `data-page="${page + 1}"` : 'disabled'} aria-label="Next page">${I.chevR}</button>
      </div>
      <div class="scn-pg-size">
        <button type="button" class="scn-pg-mb" aria-haspopup="menu" aria-expanded="false">${_pageSize}${I.chevD}</button>
        <span class="scn-pg-lbl">Items per page</span>
        <div class="scn-menu scn-pg-menu" role="menu">
          ${[5, 10, 20].map(n => `<button type="button" class="scn-menu-item ${n === _pageSize ? 'is-selected' : ''}" role="menuitemradio" aria-checked="${n === _pageSize}" data-size="${n}"><span>${n}</span></button>`).join('')}
        </div>
      </div>
    </nav>`;
  }
  /* onPage(n) — go to page n · onSize() — page size changed (go back to page 1) */
  function wirePager(scope, onPage, onSize) {
    const pg = scope.querySelector('.scn-pg'); if (!pg) return;
    pg.querySelectorAll('[data-page]').forEach(b => b.addEventListener('click', () => onPage(+b.dataset.page)));
    const mb = pg.querySelector('.scn-pg-mb'), pm = pg.querySelector('.scn-pg-menu');
    if (!mb) return;
    mb.addEventListener('click', e => { e.stopPropagation(); const open = !pm.classList.contains('is-open'); pm.classList.toggle('is-open', open); mb.setAttribute('aria-expanded', String(open)); });
    pm.querySelectorAll('[data-size]').forEach(o => o.addEventListener('click', e => { e.stopPropagation(); _pageSize = +o.dataset.size; onSize(); }));
  }

  /* ── SDS hover/focus tooltips for any [data-tip] element ────────────────── */
  function bindTips(scope) {
    (scope || _root).querySelectorAll('[data-tip]').forEach(el => {
      if (el._tipBound) return; el._tipBound = true;
      el.addEventListener('mouseenter', () => showTip(el));
      el.addEventListener('mouseleave', hideTip);
      el.addEventListener('focus', () => showTip(el));
      el.addEventListener('blur', hideTip);
    });
  }

  /* ── 9-box tooltip (body-level, so the scroll container never clips it) ── */
  function showTip(el) {
    const tip = document.getElementById('scn-tip'); if (!tip || !el.dataset.tip) return;
    tip.textContent = el.dataset.tip;
    tip.style.whiteSpace = el.dataset.tipMulti ? 'pre-line' : '';   // multi-line list tooltips (e.g. avatar group)
    tip.classList.add('is-open');            // measure with layout applied
    const r = el.getBoundingClientRect();
    const tr = tip.getBoundingClientRect();
    let top = r.top - tr.height - 6;          // above by 6px (SDS 4–6 offset)
    if (top < 8) top = r.bottom + 6;          // flip below if no room
    let left = r.left + r.width / 2 - tr.width / 2;
    left = Math.max(8, Math.min(left, window.innerWidth - tr.width - 8));
    tip.style.top = `${Math.round(top)}px`;
    tip.style.left = `${Math.round(left)}px`;
  }
  function hideTip() { const tip = document.getElementById('scn-tip'); if (tip) tip.classList.remove('is-open'); hidePop(); }

  /* People hover card (SDS Popover look) — title + one row per person (avatar · name), beside the anchor with a pointer */
  function bindPeoplePop(el, title, people) {
    const show = () => {
      const pop = document.getElementById('scn-pop'); if (!pop) return;
      pop.innerHTML = `<div class="scn-pop-title">${esc(title)}</div>
        <div class="scn-pop-list">${people.map(p => `<div class="scn-pop-row"><span class="scn-pop-av" style="background-image:url(${avatarUrl(p)})"></span><span class="scn-pop-name">${esc(p.name)}</span></div>`).join('')}</div>
        <span class="scn-pop-arrow" aria-hidden="true"></span>`;
      pop.classList.remove('is-left');
      pop.classList.add('is-open');
      const r = el.getBoundingClientRect(), pr = pop.getBoundingClientRect(), off = 12;
      let left = r.right + off;
      if (left + pr.width > window.innerWidth - 8) { left = r.left - off - pr.width; pop.classList.add('is-left'); }   // no room on the right → open left
      let top = r.top + r.height / 2 - pr.height / 2;
      top = Math.max(8, Math.min(top, window.innerHeight - pr.height - 8));
      pop.style.left = `${Math.round(left)}px`; pop.style.top = `${Math.round(top)}px`;
      pop.querySelector('.scn-pop-arrow').style.top = `${Math.round(r.top + r.height / 2 - top)}px`;
    };
    el.addEventListener('mouseenter', show); el.addEventListener('focus', show);
    el.addEventListener('mouseleave', hidePop); el.addEventListener('blur', hidePop);
  }
  function hidePop() { const pop = document.getElementById('scn-pop'); if (pop) pop.classList.remove('is-open'); }

  function nineBox(cell, big, tip) {
    // cell 1..9, bottom-left=1 … top-right=9; render top row first
    let out = '';
    for (let r = 2; r >= 0; r--) for (let c = 0; c < 3; c++) { const n = r * 3 + c + 1; out += `<i class="${n === cell ? 'on' : ''}"></i>`; }
    const tipAttr = tip ? ` data-tip="${esc(tip)}" tabindex="0" aria-label="9-box position: ${esc(tip)}"` : '';
    return `<div class="${big ? 'scn-ninebox-lg' : 'scn-ninebox'}"${tipAttr}>${out}</div>`;
  }
  /* Labeled, highlighted single-person N-grid (archetype labels + tints from the calibration app). */
  function labeledBox(m) {
    const myY = Math.floor((m.box - 1) / 3), myX = (m.box - 1) % 3;
    let cells = '';
    for (let y = 2; y >= 0; y--) for (let x = 0; x < 3; x++) {
      const a = BOX_ARCHE[y + ',' + x]; const on = (y === myY && x === myX);
      cells += `<div class="scn-nb-cell scn-nb--${a.v}${on ? ' is-here' : ''}">
        <span class="scn-nb-label">${esc(a.label)}</span>
        ${on ? `<span class="scn-nb-you" style="background-image:url(${avatarUrl(m)})" title="${esc(m.name)}"></span>` : ''}
      </div>`;
    }
    return `<div class="scn-nb">
      <div class="scn-nb-ytitle">Potential</div>
      <div class="scn-nb-ybuckets"><span>High</span><span>Medium</span><span>Low</span></div>
      <div class="scn-nb-grid">${cells}</div>
      <div class="scn-nb-xbuckets"><span>Low</span><span>Medium</span><span>High</span></div>
      <div class="scn-nb-xtitle">Performance</div>
    </div>`;
  }
  /* Readiness → SDS Standard badge (Small) */
  function chip(readinessKey) {   // readiness → SDS Standard badge, Neutral Grey for every level
    const r = READINESS_MAP[readinessKey] || READINESS_MAP['2y'];
    return `<span class="scn-sbadge scn-sbadge--grey">${esc(r.label)}</span>`;
  }

  /* Reorder mode — SDS Rank Order: a table can't be dragged, so each successor becomes its own bordered row
     (handle · rank · person · 9-box · readiness · up/down), with the Save / Cancel bar right below the list */
  function renderRanker(host, rows) {
    const item = (m, i) => `<li class="scn-tr scn-trow scn-rk-row" data-id="${esc(m.id)}">
        <div class="scn-td scn-c-cb"><span class="scn-grip" aria-label="Drag to reorder ${esc(m.name)}">${I.grip}</span></div>
        <div class="scn-td"><span class="scn-card-rank" aria-label="Rank ${i + 1}">#${i + 1}</span></div>
        <div class="scn-td scn-c-emp">
          <div class="scn-td-av" style="background-image:url(${avatarUrl(m)})"></div>
          <div class="scn-td-main"><span class="scn-rk-name">${esc(m.name)}</span><div class="scn-td-sub">${esc(m.id)} · ${esc(m.role)}</div></div>
        </div>
        <div class="scn-td">${nineBox(m.box, false, boxLabel(m.box))}</div>
        <div class="scn-td">${m.learnings}</div>
        <div class="scn-td">${chip(m.readiness)}</div>
        <div class="scn-td scn-c-act">
          <button class="scn-ro-btn" data-ro="up" ${i === 0 ? 'disabled' : ''} aria-label="Move ${esc(m.name)} up" data-tip="Move up">${I.up}</button>
          <button class="scn-ro-btn" data-ro="down" ${i === rows.length - 1 ? 'disabled' : ''} aria-label="Move ${esc(m.name)} down" data-tip="Move down">${I.down}</button>
        </div>
      </li>`;
    host.innerHTML = `
      <div class="scn-tr scn-rk-head" aria-hidden="true">
        <div class="scn-th scn-c-cb"></div><div class="scn-th">Rank</div><div class="scn-th">Name</div><div class="scn-th">9-box</div>
        <div class="scn-th">Tagged learnings</div><div class="scn-th">Readiness</div><div class="scn-th">Action</div>
      </div>
      <ol class="scn-rk-list" aria-label="Employee successors, in rank order">${rows.map(item).join('')}</ol>`;
    host.querySelectorAll('.scn-rk-row').forEach(el => {
      const id = el.dataset.id;
      el.querySelector('[data-ro="up"]').addEventListener('click', () => moveRank(id, -1));
      el.querySelector('[data-ro="down"]').addEventListener('click', () => moveRank(id, +1));
      const grip = el.querySelector('.scn-grip');
      grip.addEventListener('pointerdown', e => startPointerDrag(e, el, grip));
    });
    bindTips(host);
  }

  /* One SDS table row */
  function row(m, ranked, idx, total) {
    const sel = _sel.has(m.id);
    const lead = _reorder
      ? `<div class="scn-td scn-c-cb"><span class="scn-grip" aria-label="Drag to reorder">${I.grip}</span></div>`
      : `<div class="scn-td scn-c-cb"><span class="scn-row-cbx" role="checkbox" aria-checked="${sel}" tabindex="0" aria-label="Select ${esc(m.name)}">${CBX}</span></div>`;
    const emp = `<div class="scn-td scn-c-emp">
        <div class="scn-td-av" style="background-image:url(${avatarUrl(m)})"></div>
        <div class="scn-td-main"><a class="scn-td-name" role="link" tabindex="0" data-tip="View succession details">${esc(m.name)}</a><div class="scn-td-sub">${esc(m.id)} · ${esc(m.role)}</div></div>
      </div>`;
    const act = _reorder
      ? `<div class="scn-td scn-c-act">
           <button class="scn-ro-btn" data-ro="up" ${idx === 0 ? 'disabled' : ''} aria-label="Move up" data-tip="Move up">${I.up}</button>
           <button class="scn-ro-btn" data-ro="down" ${idx === total - 1 ? 'disabled' : ''} aria-label="Move down" data-tip="Move down">${I.down}</button>
         </div>`
      : `<div class="scn-td scn-c-act">
           <button class="scn-card-kebab scn-tbl-edit" aria-label="Edit ${esc(m.name)}" data-tip="Edit">${I.edit}</button>
           <div class="scn-card-kebab-wrap"><button class="scn-card-kebab" aria-label="Actions for ${esc(m.name)}" data-tip="Actions">${I.kebab}</button></div>
         </div>`;
    const cells = ranked
      ? `<div class="scn-td"><span class="scn-card-rank" aria-label="Rank ${m.rank}">#${m.rank}</span></div>
         ${emp}
         <div class="scn-td">${nineBox(m.box, false, boxLabel(m.box))}</div>
         <div class="scn-td">${m.learnings}</div>
         <div class="scn-td">${chip(m.readiness)}</div>`
      : `${emp}
         <div class="scn-td">${chip(m.readiness)}</div>
         <div class="scn-td">${relationOf(m) ? esc(relationOf(m)) : '—'}</div>
         <div class="scn-td">${pdpPct(m) == null ? '—' : pdpPct(m) + '%'}</div>
         <div class="scn-td"><span class="scn-td-ellip" title="${esc(poolOf(m))}">${esc(poolOf(m))}</span></div>`;
    return `<div class="scn-tr scn-trow ${sel ? 'is-selected' : ''}" role="row" data-id="${esc(m.id)}">${lead}${cells}${act}</div>`;
  }

  /* ── Per-row actions menu ──────────────────────────────────────────────── */
  /* Contextual menu under a row's kebab — flips up when there's no room; same kebab toggles it off */
  function showRowMenu(kb, key, itemsHTML, onAct) {
    const already = [..._panel.querySelectorAll('.scn-card-menu.is-open')].some(m => m.dataset.for === key);
    _root.querySelectorAll('.scn-menu.is-open').forEach(m => m.classList.remove('is-open'));
    closeCardMenus();
    if (already) return;                        // toggle off
    const menu = document.createElement('div');
    menu.className = 'scn-menu scn-card-menu is-open';
    menu.dataset.for = key;
    menu.innerHTML = itemsHTML;
    // #scn-panel is transformed, so position:fixed is relative to the panel box: place under the kebab, flip up if no room
    menu.style.cssText = 'position:fixed; top:0; left:auto;';
    _panel.appendChild(menu);
    const pr = _panel.getBoundingClientRect(), kr = kb.getBoundingClientRect(), mh = menu.getBoundingClientRect().height;
    let top = kr.bottom + 8;
    if (top + mh > pr.bottom - 8) top = kr.top - 8 - mh;
    menu.style.top = Math.round(top - pr.top) + 'px';
    menu.style.right = Math.round(pr.right - kr.right) + 'px';
    menu.addEventListener('click', e => {
      const btn = e.target.closest('[data-act]'); if (!btn) return;
      menu.remove(); onAct(btn.dataset.act);
    });
  }

  function openCardMenu(cardEl, id) {
    const kb = cardEl.querySelector('.scn-card-kebab-wrap .scn-card-kebab');
    showRowMenu(kb, id, `
      <button class="scn-menu-item" data-act="details"><span>View Succession Details</span></button>
      <button class="scn-menu-item" data-act="profile"><span>View Talent Profile</span></button>
      ${_group === 'successors' ? `<button class="scn-menu-item" data-act="transfer"><span>Transfer</span></button>` : ''}
      ${_group === 'successors' ? '' : `<button class="scn-menu-item" data-act="graduate"><span>Graduate</span></button>`}
      <button class="scn-menu-item" data-act="history"><span>View History</span></button>
      <div class="scn-menu-divider"></div>
      <button class="scn-menu-item is-destructive" data-act="remove"><span>Remove from Plan</span></button>`, act => {
      if (act === 'details') openDetail(id);
      else if (act === 'profile') viewTalentProfile(id);
      else if (act === 'history') openHistory(id);
      else if (act === 'transfer') openTransfer(id);
      else if (act === 'graduate') confirmGraduate(id);
      else if (act === 'remove') confirmRemove(id);
    });
  }

  const READINESS_DESC = {
    immediate: 'Ready to step into the role now',
    '6m': 'On track to be ready within 6 months',
    '1y': 'On track to be ready within a year',
    '2y': 'Longer-term successor, 2+ years out',
  };

  /* ── Successor details form (shared by Edit Successor and Add Successor) ──────
   * Readiness · Visibility to successor · Visibility to employee · Notes · Tagged learnings.
   * Required-vs-optional (SDS Label): most fields are required, so only the optional one is marked "(optional)".
   * draft = { readiness, visSuccessor, visEmployee, notes, learnings[] } — readiness '' shows the "Select" placeholder. */
  const newDraft = () => ({ readiness: '', visSuccessor: 'Never Visible', visEmployee: 'Never Visible', visPool: 'Never Visible', notes: '', learnings: [] });
  const draftOf = m => ({
    readiness: m.readiness,
    visSuccessor: m.visSuccessor || 'Never Visible',
    visEmployee: m.visEmployee || 'Never Visible',
    visPool: m.visPool || 'Never Visible',
    notes: m.notes || '',
    learnings: learningItems(m).map(x => ({ ...x }))
  });
  const fieldLabel = (key, val) => key === 'readiness' ? (val ? READINESS_MAP[val].label : '') : val;

  function successorFormHTML(draft, opts) {
    const readinessOpts = READINESS.map(r => ({ val: r.key, label: r.label }));
    const visOpts = VISIBILITY.map(v => ({ val: v, label: v }));
    const ddField = (key, label, opts, searchable, err) => `
      <div class="scn-field" data-field="${key}">
        <label class="scn-flabel" id="scn-ed-${key}-lbl">${label}</label>
        <div class="scn-dd scn-dd--half" data-dd="${key}">
          <button type="button" class="scn-dd-trigger" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="scn-ed-${key}-lbl" aria-required="true">
            <span class="scn-dd-value ${draft[key] ? '' : 'scn-dd-ph'}">${draft[key] ? esc(fieldLabel(key, draft[key])) : 'Select'}</span>
            <span class="scn-dd-chev">${I.chevD}</span>
          </button>
          <div class="scn-dd-menu" role="listbox" aria-labelledby="scn-ed-${key}-lbl" hidden>
            ${searchable ? `<div class="scn-dd-search"><input type="text" placeholder="Search" autocomplete="off" aria-label="Search options">${I.search}</div>` : ''}
            ${opts.map(o => `
              <button type="button" class="scn-dd-opt ${o.val === draft[key] ? 'is-selected' : ''}" role="option" data-val="${esc(o.val)}" aria-selected="${o.val === draft[key]}">
                <span>${esc(o.label)}</span><span class="scn-dd-check">${I.check}</span>
              </button>`).join('')}
          </div>
        </div>
        ${err ? `<div class="scn-ferr" role="alert">${I.errCircle}<span>${err}</span></div>` : ''}
      </div>`;
    if (opts && opts.readinessOnly) return `<div class="scn-form">${ddField('readiness', 'Readiness', readinessOpts, false, 'Select a readiness')}</div>`;
    /* Role successor (pool member): readiness + who in the pool can see them — no notes, no tagged learnings */
    if (opts && opts.rolePool) return `<div class="scn-form">
        ${ddField('readiness', 'Readiness', readinessOpts, false, 'Select a readiness')}
        ${ddField('visPool', 'Visibility to pool members', visOpts, true)}
      </div>`;
    return `
      <div class="scn-form">
        ${ddField('readiness', 'Readiness', readinessOpts, false, 'Select a readiness')}
        ${ddField('visSuccessor', 'Visibility to successor', visOpts, true)}
        ${ddField('visEmployee', 'Visibility to employee (Successor To)', visOpts, true)}
        <div class="scn-field">
          <label class="scn-flabel" for="scn-ed-notes">Notes <span class="scn-fopt">(optional)</span></label>
          <textarea class="scn-ta" id="scn-ed-notes" placeholder="Enter here">${esc(draft.notes)}</textarea>
        </div>
      </div>
      <div class="scn-lrn">
        <div class="scn-lrn-bar">
          <div class="scn-lrn-title">Tagged learnings <span class="scn-badge-count" id="scn-lrn-count"></span></div>
          <button type="button" class="scn-btn-secondary" id="scn-lrn-btn">${I.plus}<span>Link courses</span></button>
        </div>
        <div id="scn-lrn-list"></div>
      </div>`;
  }

  /* Wires the form inside scope; returns { validate(), cleanup() } */
  function wireSuccessorForm(scope, draft, onChange) {
    const changed = () => { if (onChange) onChange(); };
    /* SDS Dropdowns — one open at a time; searchable lists filter as you type */
    const dds = [...scope.querySelectorAll('[data-dd]')];
    const closeAll = except => dds.forEach(dd => { if (dd !== except) setOpen(dd, false); });
    function setOpen(dd, open) {
      const menu = dd.querySelector('.scn-dd-menu'), trig = dd.querySelector('.scn-dd-trigger');
      menu.hidden = !open; dd.classList.toggle('is-open', open); trig.setAttribute('aria-expanded', String(open));
      const s = menu.querySelector('.scn-dd-search input');
      if (open && s) setTimeout(() => s.focus(), 0);
    }
    dds.forEach(dd => {
      const key = dd.dataset.dd, trig = dd.querySelector('.scn-dd-trigger'), menu = dd.querySelector('.scn-dd-menu');
      trig.addEventListener('click', e => { e.stopPropagation(); const open = menu.hidden; closeAll(dd); setOpen(dd, open); });
      trig.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(dd, false); } });
      const s = menu.querySelector('.scn-dd-search input');
      if (s) {
        s.addEventListener('click', e => e.stopPropagation());
        s.addEventListener('input', () => {
          const q = s.value.trim().toLowerCase(); let any = false;
          menu.querySelectorAll('.scn-dd-opt').forEach(o => { const hit = o.textContent.toLowerCase().includes(q); o.style.display = hit ? '' : 'none'; if (hit) any = true; });
          let nr = menu.querySelector('.scn-dd-noresults');
          if (!any && !nr) { nr = document.createElement('div'); nr.className = 'scn-dd-noresults'; nr.textContent = 'No matches'; menu.appendChild(nr); }
          else if (any && nr) nr.remove();
        });
      }
      menu.querySelectorAll('.scn-dd-opt').forEach(opt => opt.addEventListener('click', e => {
        e.stopPropagation();
        draft[key] = opt.dataset.val;
        menu.querySelectorAll('.scn-dd-opt').forEach(o => { const on = o === opt; o.classList.toggle('is-selected', on); o.setAttribute('aria-selected', String(on)); });
        const v = dd.querySelector('.scn-dd-value'); v.textContent = fieldLabel(key, draft[key]); v.classList.remove('scn-dd-ph');
        dd.closest('.scn-field').classList.remove('has-error');
        setOpen(dd, false); changed();
      }));
    });

    /* Notes */
    const notesEl = scope.querySelector('#scn-ed-notes');
    if (notesEl) notesEl.addEventListener('input', e => { draft.notes = e.target.value; changed(); });

    /* Tagged learnings — courses only (development goals aren't tagged on a successor) */
    const lrnBtn = scope.querySelector('#scn-lrn-btn');
    if (lrnBtn) {
    function drawLearnings() {
      const rows = draft.learnings.map((l, i) => ({ l, i })).filter(x => x.l.type === 'course');
      scope.querySelector('#scn-lrn-count').textContent = rows.length;
      const list = scope.querySelector('#scn-lrn-list');
      list.innerHTML = rows.length
        ? rows.map(({ l, i }) => `
            <div class="scn-lrn-row">
              <span class="scn-lrn-name" title="${esc(l.name)}">${esc(l.name)}</span>
              <button type="button" class="scn-ro-btn" data-unlink="${i}" aria-label="Remove ${esc(l.name)}" data-tip="Remove">${I.del}</button>
            </div>`).join('')
        : `<div class="scn-lrn-empty">No courses linked yet.</div>`;
      list.querySelectorAll('[data-unlink]').forEach(b => b.addEventListener('click', () => { draft.learnings.splice(+b.dataset.unlink, 1); hideTip(); drawLearnings(); changed(); }));
      bindTips(list);
    }
    lrnBtn.addEventListener('click', e => {
      e.stopPropagation(); closeAll();
      openLearningPicker('course', draft.learnings.filter(l => l.type === 'course').map(l => l.name), names => {
        names.forEach(name => draft.learnings.push({ type: 'course', name })); drawLearnings(); changed();
      });
    });
    drawLearnings();
    }

    /* Close open menus on outside click (listener lives only while this form is on screen) */
    const onDoc = e => {
      if (!scope.isConnected || !scope.querySelector('[data-dd]')) { document.removeEventListener('click', onDoc); return; }   // form left by Esc / re-render
      if (!e.target.closest('.scn-dd')) closeAll();
    };
    document.addEventListener('click', onDoc);
    return {
      cleanup() { document.removeEventListener('click', onDoc); },
      validate() {
        const ok = !!draft.readiness;
        const f = scope.querySelector('[data-field="readiness"]');
        f.classList.toggle('has-error', !ok);
        if (!ok) f.querySelector('.scn-dd-trigger').focus();
        return ok;
      }
    };
  }

  /* ── Link learning — nested screen inside the Large panel (no panel over panel):
     Back / Cancel return to the form; Add returns with the picks added.
     A selectable SDS table; items already linked to this successor are left out */
  function openLearningPicker(type, linkedNames, onLink) {
    const isGoal = type === 'goal';
    const linked = new Set(linkedNames);
    const items = (isGoal ? GOAL_CATALOG : COURSE_CATALOG).filter(it => !linked.has(it.name));   // already linked → not offered again
    const picked = new Set();
    let q = '', page = 1, pageItems = [];
    const nest = document.getElementById('scn-nest');
    const plural = isGoal ? 'development goals' : 'courses';
    nest.innerHTML = `
      <div class="scn-slide-head">
        <button class="scn-ic" id="scn-nest-back" aria-label="Back">${I.back}</button>
        <div class="scn-slide-title" id="scn-nest-title">Link ${plural}</div>
      </div>
      <div class="scn-nest-body">
        <div class="scn-nest-tools">
          <div class="scn-searchwrap scn-nest-search">${I.search}<input class="scn-search" id="scn-nest-q" placeholder="Search by name or ID" aria-label="Search ${plural}"></div>
          ${isGoal ? '' : `<span class="scn-nest-spacer"></span><button type="button" class="scn-tool-btn scn-fbtn" id="scn-fbtn" aria-label="Filter" data-tip="Filter">${I.filter}</button>`}
        </div>
        <div class="scn-tbl ${isGoal ? 'scn-tbl--lrn-goal' : 'scn-tbl--lrn-course'}" role="table" aria-label="${isGoal ? 'Development goals' : 'Courses'}">
          <div class="scn-tscroll">
            <div class="scn-tr scn-thead" role="row">
              <div class="scn-th scn-c-cb"><span class="scn-row-cbx" id="scn-nest-all" role="checkbox" aria-checked="false" tabindex="0" aria-label="Select all">${CBX}</span></div>
              ${isGoal
                ? `<div class="scn-th">Development goal</div><div class="scn-th">Category</div><div class="scn-th">Timeline</div>`
                : `<div class="scn-th">Course</div><div class="scn-th">Provider</div><div class="scn-th">Duration</div><div class="scn-th">Format</div>`}
            </div>
            <div class="scn-tbody" role="rowgroup" id="scn-nest-rows"></div>
          </div>
          <div id="scn-nest-pg"></div>
        </div>
      </div>
      <div class="scn-foot scn-nest-foot">
        <span class="scn-nest-count" id="scn-nest-count" aria-live="polite"></span>
        <button class="scn-btn-primary" id="scn-nest-link" disabled>Add</button>
      </div>`;
    const rowsEl = nest.querySelector('#scn-nest-rows'), all = nest.querySelector('#scn-nest-all');
    const countEl = nest.querySelector('#scn-nest-count'), linkBtn = nest.querySelector('#scn-nest-link');
    /* SDS Quick Filters (courses) — up to three Filter Pills in the toolbar; each opens a checklist; applies on select */
    const mins = d => { const h = /(\d+)h/.exec(d), m = /(\d+)m/.exec(d); return (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0); };
    const durBucket = it => { const n = mins(it.duration); return n < 120 ? 'Under 2 hours' : (n <= 240 ? '2–4 hours' : 'Over 4 hours'); };
    const QF = isGoal ? [] : [
      { key: 'provider', label: 'Provider', get: it => it.provider, opts: [...new Set(items.map(it => it.provider))].sort() },
      { key: 'duration', label: 'Duration', get: durBucket, opts: ['Under 2 hours', '2–4 hours', 'Over 4 hours'] },
      { key: 'format',   label: 'Format',   get: it => it.format,   opts: [...new Set(items.map(it => it.format))].sort() }
    ];
    const fsel = {}; QF.forEach(f => { fsel[f.key] = new Set(); });
    const nFilters = () => QF.filter(f => fsel[f.key].size).length;
    const matchFilters = it => QF.every(f => !fsel[f.key].size || fsel[f.key].has(f.get(it)));
    const visible = () => items.filter(it => (!q || it.name.toLowerCase().includes(q) || it.id.toLowerCase().includes(q)) && matchFilters(it));
    /* Filter button → "Select Filters" right panel (same pattern as the calibration tables' filter panel):
       search options · one accordion per field with checkboxes · Clear All / Apply. Choices apply on Apply. */
    function drawQf() {
      const btn = nest.querySelector('#scn-fbtn'); if (!btn) return;
      const n = QF.reduce((t, f) => t + fsel[f.key].size, 0);
      btn.classList.toggle('is-filtered', n > 0);
      btn.dataset.tip = n ? `Filter · ${n} applied` : 'Filter';
      btn.innerHTML = I.filter + (n ? `<span class="scn-fbadge">${n > 99 ? '99+' : n}</span>` : '');
    }
    function clearFilters() { QF.forEach(f => fsel[f.key].clear()); page = 1; drawQf(); draw(); }
    function openFilterPanel() {
      hideTip();
      const stage = {}; QF.forEach(f => { stage[f.key] = new Set(fsel[f.key]); });
      const openAcc = new Set(QF.filter(f => fsel[f.key].size).map(f => f.key));
      let fq = '';
      const scrim = document.createElement('div'); scrim.className = 'scn-fp-scrim';
      const fp = document.createElement('aside'); fp.className = 'scn-fp'; fp.setAttribute('role', 'dialog'); fp.setAttribute('aria-label', 'Select filters');
      fp.innerHTML = `
        <div class="scn-slide-head scn-fp-head"><div class="scn-slide-title">Select Filters</div><button class="scn-ic" id="scn-fp-close" aria-label="Close">${I.close}</button></div>
        <div class="scn-fp-search"><div class="scn-searchwrap">${I.search}<input class="scn-search" id="scn-fp-q" placeholder="Search options" aria-label="Search filter options"></div></div>
        <div class="scn-fp-list" id="scn-fp-list"></div>
        <div class="scn-foot scn-fp-foot"><button class="scn-btn-secondary" id="scn-fp-clear">Clear All</button><button class="scn-btn-primary" id="scn-fp-apply">Apply</button></div>`;
      nest.appendChild(scrim); nest.appendChild(fp);
      requestAnimationFrame(() => { scrim.classList.add('is-open'); fp.classList.add('is-open'); });
      const listEl = fp.querySelector('#scn-fp-list');
      function drawList() {
        const html = QF.map(f => {
          const shown = fq ? f.opts.filter(o => o.toLowerCase().includes(fq)) : f.opts;
          if (fq && !shown.length) return '';
          const open = fq ? true : openAcc.has(f.key), n = stage[f.key].size;
          return `<div class="scn-fp-acc ${open ? 'is-open' : ''}">
            <button type="button" class="scn-fp-acc-head" data-acc="${f.key}" aria-expanded="${open}">
              <span class="scn-fp-acc-lbl">${f.label}${n ? `<span class="scn-badge-count">${n}</span>` : ''}</span>
              <span class="scn-fp-chev">${I.chevD}</span>
            </button>
            ${open ? `<div class="scn-fp-acc-body">${shown.map(o => {
              const on = stage[f.key].has(o);
              return `<button type="button" class="scn-fp-opt ${on ? 'is-checked' : ''}" role="checkbox" aria-checked="${on}" data-fk="${f.key}" data-fv="${esc(o)}"><span class="scn-row-cbx" aria-hidden="true">${CBX}</span><span>${esc(o)}</span></button>`;
            }).join('')}</div>` : ''}
          </div>`;
        }).join('');
        listEl.innerHTML = html || `<div class="scn-fp-none">No options match "${esc(fq)}"</div>`;
        listEl.querySelectorAll('[data-acc]').forEach(h => h.addEventListener('click', () => { const k = h.dataset.acc; openAcc.has(k) ? openAcc.delete(k) : openAcc.add(k); drawList(); }));
        listEl.querySelectorAll('[data-fk]').forEach(o => o.addEventListener('click', () => { const set = stage[o.dataset.fk], v = o.dataset.fv; set.has(v) ? set.delete(v) : set.add(v); openAcc.add(o.dataset.fk); drawList(); }));
      }
      const done = () => { scrim.classList.remove('is-open'); fp.classList.remove('is-open'); setTimeout(() => { scrim.remove(); fp.remove(); }, 220); document.removeEventListener('keydown', onKey, true); };
      const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); done(); } };
      document.addEventListener('keydown', onKey, true);
      scrim.addEventListener('click', done);
      fp.querySelector('#scn-fp-close').addEventListener('click', done);
      fp.querySelector('#scn-fp-q').addEventListener('input', e => { fq = e.target.value.trim().toLowerCase(); drawList(); });
      fp.querySelector('#scn-fp-clear').addEventListener('click', () => { QF.forEach(f => stage[f.key].clear()); drawList(); });
      fp.querySelector('#scn-fp-apply').addEventListener('click', () => { QF.forEach(f => { fsel[f.key] = new Set(stage[f.key]); }); page = 1; drawQf(); draw(); done(); });
      drawList();
      fp.querySelector('#scn-fp-q').focus();
    }
    nest.querySelector('#scn-fbtn')?.addEventListener('click', openFilterPanel);
    function sync() {
      const open = pageItems.filter(it => !linked.has(it.name));
      const n = open.filter(it => picked.has(it.name)).length;
      all.setAttribute('aria-checked', !n ? 'false' : (n === open.length ? 'true' : 'mixed'));
      all.setAttribute('aria-disabled', String(!open.length));
      countEl.textContent = picked.size ? `${picked.size} selected` : '';
      linkBtn.disabled = !picked.size;
    }
    function draw() {
      const found = visible();
      const pg = pageSlice(found, page); page = pg.cur;
      const list = pageItems = pg.rows;
      const pgHost = nest.querySelector('#scn-nest-pg');
      pgHost.innerHTML = found.length ? pagerHTML(found.length, page, plural) : '';
      wirePager(pgHost, n => { page = n; draw(); nest.querySelector('.scn-nest-body').scrollTop = 0; }, () => { page = 1; draw(); });
      rowsEl.innerHTML = !items.length
        ? `<div class="scn-tbl-empty">${emptyState({ art: 'stack', title: `All ${plural} linked`, sub: `Every ${isGoal ? 'development goal' : 'course'} in the catalogue is already linked to this successor.` })}</div>`
        : list.length ? list.map(it => {
        const done = linked.has(it.name), on = done || picked.has(it.name);
        return `<div class="scn-tr scn-trow ${on ? 'is-selected' : ''} ${done ? 'is-disabled' : ''}" role="row" data-name="${esc(it.name)}">
          <div class="scn-td scn-c-cb"><span class="scn-row-cbx" role="checkbox" aria-checked="${on}" ${done ? 'aria-disabled="true"' : 'tabindex="0"'} aria-label="Select ${esc(it.name)}">${CBX}</span></div>
          <div class="scn-td scn-c-emp"><div class="scn-td-main">
            <div class="scn-td-line"><span class="scn-td-title" title="${esc(it.name)}">${esc(it.name)}</span>${done ? '<span class="scn-sbadge scn-sbadge--grey">Linked</span>' : ''}</div>
            <div class="scn-td-sub">${esc(it.id)}</div>
          </div></div>
          ${isGoal
            ? `<div class="scn-td"><span class="scn-td-ellip">${esc(it.category)}</span></div><div class="scn-td">${esc(it.timeline)}</div>`
            : `<div class="scn-td"><span class="scn-td-ellip">${esc(it.provider)}</span></div><div class="scn-td">${esc(it.duration)}</div><div class="scn-td"><span class="scn-td-ellip">${esc(it.format)}</span></div>`}
        </div>`;
      }).join('') : `<div class="scn-tbl-empty">${nFilters()
          ? emptyState({ art: 'search', title: 'No matches for these filters', sub: q ? `Nothing matches “${esc(nest.querySelector('#scn-nest-q').value.trim())}” with the filters applied.` : 'Try removing a filter to see more results.', actions: [{ key: 'clearF', label: 'Clear all filters' }] })
          : emptyState({ art: 'search', title: `No matches for “${esc(nest.querySelector('#scn-nest-q').value.trim())}”`, sub: 'Check spelling or try a broader term.', actions: [{ key: 'clearQ', label: 'Clear search' }] })}</div>`;
      wireEmpty(rowsEl, {
        clearF: () => clearFilters(),
        clearQ: () => { q = ''; page = 1; const inp = nest.querySelector('#scn-nest-q'); inp.value = ''; inp.focus(); draw(); }
      });
      rowsEl.querySelectorAll('.scn-trow:not(.is-disabled)').forEach(row => {
        const cb = row.querySelector('.scn-row-cbx'), name = row.dataset.name;
        const flip = () => { picked.has(name) ? picked.delete(name) : picked.add(name); const on = picked.has(name); row.classList.toggle('is-selected', on); cb.setAttribute('aria-checked', String(on)); sync(); };
        cb.addEventListener('click', e => { e.stopPropagation(); flip(); });
        cb.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); } });
      });
      sync();
    }
    const flipAll = () => {
      const open = pageItems.filter(it => !linked.has(it.name)); if (!open.length) return;
      const every = open.every(it => picked.has(it.name));
      open.forEach(it => every ? picked.delete(it.name) : picked.add(it.name));
      draw();
    };
    all.addEventListener('click', flipAll);
    all.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flipAll(); } });
    nest.querySelector('#scn-nest-q').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); page = 1; draw(); });
    nest.querySelector('#scn-nest-back').addEventListener('click', () => closeNest());
    linkBtn.addEventListener('click', () => {
      if (!picked.size) return;
      onLink(items.filter(it => picked.has(it.name)).map(it => it.name));   // catalogue order
      closeNest();
    });
    drawQf();
    draw();
    requestAnimationFrame(() => { nest.classList.add('is-open'); setTimeout(() => nest.querySelector('#scn-nest-q').focus(), 260); });
  }
  function closeNest(immediate) {
    const nest = document.getElementById('scn-nest'); if (!nest) return;
    nest.classList.remove('is-open');
    if (immediate) nest.innerHTML = '';
  }

  /* ── Edit successor (nested slide-over panel) ──────────────────────────── */
  function openReadinessEdit(id, fromDetail) {
    const m = currentList().find(x => x.id === id); if (!m) return;
    const role = _group !== 'successors';
    openEditSlide(m, { rank: role ? null : m.rank, rolePool: role, title: role ? 'Edit role successor' : null,
      onSave: draft => { role ? applyPoolDraft(m, draft, log) : applyDraft(m, draft, log); renderList(); },
      onBack: fromDetail ? () => openDetail(id) : null });
  }

  /* Edit successor slide — m is the successor entry being edited; context = read-only "which plan / pool" line */
  function openEditSlide(m, { rank, context, onSave, readinessOnly, rolePool, title, onBack }) {
    const slide = document.getElementById('scn-slide');
    const draft = draftOf(m);
    const original = JSON.stringify(draft);
    slide.innerHTML = `
      <div class="scn-slide-head">
        <button class="scn-ic" id="scn-ed-back" aria-label="Back">${I.back}</button>
        <div class="scn-slide-title">${esc(title || 'Edit successor')}</div>
      </div>
      <div class="scn-slide-body">
        <div class="scn-rd-person">
          <div class="scn-av-img scn-rd-av" style="background-image:url(${avatarUrl(m)})"></div>
          <div style="min-width:0;"><div class="scn-rd-pname">${esc(m.name)}</div><div class="scn-rd-psub">${esc(m.id)} · ${esc(m.role)}</div></div>
          ${rank ? `<div class="scn-rd-rank"><div class="scn-rd-rank-k">Rank</div><div class="scn-rd-rank-v">${String(rank).startsWith('#') ? rank : '#' + rank}</div></div>` : ''}
        </div>
        ${context ? `<div class="scn-field scn-ro-field"><div class="scn-flabel">${esc(context.label)}</div><div class="scn-ro-val">${esc(context.value)}</div></div>` : ''}
        ${successorFormHTML(draft, { readinessOnly, rolePool })}
      </div>
      <div class="scn-foot">
        <button class="scn-btn-primary" id="scn-ed-save" disabled>Save</button>
      </div>`;
    const save = slide.querySelector('#scn-ed-save');
    const form = wireSuccessorForm(slide, draft, () => { save.disabled = JSON.stringify(draft) === original; });
    const done = () => { form.cleanup(); if (onBack) onBack(); else closeSlide(); };   // onBack: return to the screen the edit was opened from
    slide.querySelector('#scn-ed-back').addEventListener('click', done);
    save.addEventListener('click', () => {
      onSave(draft);
      done();
      toast(`${m.name}’s details updated`, 'success');
    });
    slide.classList.add('is-open');
  }

  /* Role successor edit — readiness + visibility to pool members only */
  function applyPoolDraft(m, draft, logFn) {
    if (draft.readiness !== m.readiness) {
      logFn('readiness', `Updated ${m.name}'s readiness`, `Readiness ${changeHTML(esc(READINESS_MAP[m.readiness].label), esc(READINESS_MAP[draft.readiness].label))}`, m.id);
      m.readiness = draft.readiness;
    }
    const prev = m.visPool || 'Never Visible';
    if (draft.visPool !== prev) logFn('visibility', `Updated ${m.name}'s visibility to pool members`, changeHTML(esc(prev), esc(draft.visPool)), m.id);
    m.visPool = draft.visPool;
  }

  /* Write an edit draft onto a successor entry, logging each change to that plan's history */
  function applyDraft(m, draft, logFn) {
    if (draft.readiness !== m.readiness) {
      logFn('readiness', `Updated ${m.name}'s readiness`, `Readiness ${changeHTML(esc(READINESS_MAP[m.readiness].label), esc(READINESS_MAP[draft.readiness].label))}`, m.id);
      m.readiness = draft.readiness;
    }
    const prevVisS = m.visSuccessor || 'Never Visible', prevVisE = m.visEmployee || 'Never Visible';
    if (draft.visSuccessor !== prevVisS) logFn('visibility', `Updated ${m.name}'s visibility to successor`, changeHTML(esc(prevVisS), esc(draft.visSuccessor)), m.id);
    if (draft.visEmployee !== prevVisE)  logFn('visibility', `Updated ${m.name}'s visibility to employee`, changeHTML(esc(prevVisE), esc(draft.visEmployee)), m.id);
    m.visSuccessor = draft.visSuccessor; m.visEmployee = draft.visEmployee;
    if (draft.notes !== (m.notes || '')) { logFn('notes', `Updated notes for ${m.name}`, '', m.id); m.notes = draft.notes; }
    const before = learningItems(m).map(l => l.name), after = draft.learnings.map(l => l.name);
    draft.learnings.filter(l => !before.includes(l.name)).forEach(l => logFn('learning', `Linked a ${LEARNING_TYPE[l.type].toLowerCase()} to ${m.name}`, `“${esc(l.name)}”`, m.id));
    learningItems(m).filter(l => !after.includes(l.name)).forEach(l => logFn('learning', `Unlinked a ${LEARNING_TYPE[l.type].toLowerCase()} from ${m.name}`, `“${esc(l.name)}”`, m.id));
    m.learningItems = draft.learnings.map(x => ({ ...x })); m.learnings = m.learningItems.length;
  }

  /* ── Remove (confirm → ranks shift up) ─────────────────────────────────── */
  function confirmRemove(id) {
    const list = currentList(); const m = list.find(x => x.id === id); if (!m) return;
    const ranked = _group === 'successors';
    openModal(`
      <div class="scn-modal-head">
        <div class="scn-modal-title" id="scn-modal-title">Remove ${ranked ? 'Successor' : 'Role Successor'}?</div>
        <button class="scn-modal-x" data-close aria-label="Close">${I.close}</button>
      </div>
      <div class="scn-modal-body">${esc(m.name)} will no longer be ${ranked ? 'a successor' : 'in the role pool'} for ${esc(_emp.name)}.${ranked ? ' Successors ranked below move up 1 rank.' : ''} You can add them again later.</div>
      <div class="scn-modal-foot"><button class="scn-btn-secondary" data-close>Cancel</button><button class="scn-btn-primary" data-confirm>${ranked ? 'Remove successor' : 'Remove role successor'}</button></div>`);
    document.querySelector('#scn-modal [data-confirm]').addEventListener('click', () => {
      takeOut([id]);
      log('remove', `Removed ${m.name} from the ${ranked ? 'plan' : 'role pool'}`, ranked ? `Was rank ${m.rank}` : '', m.id);
      closeModal(); closeSlide(true); renderTab();
      toast(`${m.name} removed from ${ranked ? 'plan' : 'role pool'}`, 'success');
    });
  }

  /* Take people out of the current list; ranked lists close the gaps */
  function takeOut(ids) {
    const list = currentList(); const out = [];
    ids.forEach(id => { const i = list.findIndex(x => x.id === id); if (i >= 0) out.push(list.splice(i, 1)[0]); });
    if (_group === 'successors') list.forEach((x, idx) => x.rank = idx + 1);
    ids.forEach(id => _sel.delete(id));
    return out;
  }
  const nameList = ms => ms.length === 1 ? ms[0].name : (ms.length <= 3 ? `${ms.slice(0, -1).map(m => m.name).join(', ')} and ${ms[ms.length - 1].name}` : `These ${ms.length} people`);

  /* ── Graduate (row menu) ───────────────────────────────────────────────── */
  // Role successors only — employee successors have no Graduate action
  function confirmGraduate(id) {
    if (_group === 'successors') return;
    const m = currentList().find(x => x.id === id); if (!m) return;
    openModal(`
      <div class="scn-modal-head">
        <div class="scn-modal-title" id="scn-modal-title">Graduate Role Successor?</div>
        <button class="scn-modal-x" data-close aria-label="Close">${I.close}</button>
      </div>
      <div class="scn-modal-body">${esc(m.name)} will graduate and leave the role pool for ${esc(_emp.name)}. Their record stays in the change history.</div>
      <div class="scn-modal-foot"><button class="scn-btn-secondary" data-close>Cancel</button><button class="scn-btn-primary" data-confirm>Graduate successor</button></div>`);
    document.querySelector('#scn-modal [data-confirm]').addEventListener('click', () => {
      takeOut([id]);
      log('graduate', `Graduated ${m.name}`, '', m.id);
      closeModal(); closeSlide(true); renderTab();
      toast(`${m.name} graduated`, 'success');
    });
  }

  /* ── Bulk graduate (Role Successors) ───────────────────────────────────── */
  function confirmBulkGraduate(ids) {
    if (_group === 'successors') return;
    const ms = currentList().filter(x => ids.includes(x.id)); if (!ms.length) return;
    if (ms.length === 1) return confirmGraduate(ms[0].id);
    openModal(`
      <div class="scn-modal-head">
        <div class="scn-modal-title" id="scn-modal-title">Graduate ${ms.length} Role Successors?</div>
        <button class="scn-modal-x" data-close aria-label="Close">${I.close}</button>
      </div>
      <div class="scn-modal-body">${esc(nameList(ms))} will graduate and leave the role pool for ${esc(_emp.name)}. Their records stay in the change history.</div>
      <div class="scn-modal-foot"><button class="scn-btn-secondary" data-close>Cancel</button><button class="scn-btn-primary" data-confirm>Graduate successors</button></div>`);
    document.querySelector('#scn-modal [data-confirm]').addEventListener('click', () => {
      takeOut(ms.map(m => m.id));
      ms.forEach(m => log('graduate', `Graduated ${m.name}`, '', m.id));
      closeModal(); closeSlide(true); renderTab();
      toast(`${ms.length} role successors graduated`, 'success');
    });
  }

  /* ── Bulk remove ───────────────────────────────────────────────────────── */
  function confirmBulkRemove(ids) {
    const ms = currentList().filter(x => ids.includes(x.id)); if (!ms.length) return;
    if (ms.length === 1) return confirmRemove(ms[0].id);
    const ranked = _group === 'successors';
    openModal(`
      <div class="scn-modal-head">
        <div class="scn-modal-title" id="scn-modal-title">Remove ${ms.length} ${ranked ? 'Successors' : 'Role Successors'}?</div>
        <button class="scn-modal-x" data-close aria-label="Close">${I.close}</button>
      </div>
      <div class="scn-modal-body">${esc(nameList(ms))} will no longer be ${ranked ? 'successors' : 'in the role pool'} for ${esc(_emp.name)}.${ranked ? ' Successors ranked below move up.' : ''} You can add them again later.</div>
      <div class="scn-modal-foot"><button class="scn-btn-secondary" data-close>Cancel</button><button class="scn-btn-primary" data-confirm>${ranked ? 'Remove successors' : 'Remove role successors'}</button></div>`);
    document.querySelector('#scn-modal [data-confirm]').addEventListener('click', () => {
      takeOut(ms.map(m => m.id));
      ms.forEach(m => log('remove', `Removed ${m.name} from the ${ranked ? 'plan' : 'role pool'}`, ranked ? `Was rank ${m.rank}` : '', m.id));
      closeModal(); closeSlide(true); renderTab();
      toast(`${ms.length} ${ranked ? 'successors' : 'role successors'} removed`, 'success');
    });
  }

  /* ── Transfer confirmation (SDS confirmation prompt: verb-led question title, outcome body, Cancel + Confirm) ── */
  function confirmTransfer(n, onConfirm, info) {
    const who = info && info.who ? esc(info.who) : (n > 1 ? `These ${n} successors` : 'This successor');
    const to = info && info.to ? `${esc(info.to)}’s plan` : 'the new plan';
    openModal(`
      <div class="scn-modal-head">
        <div class="scn-modal-title" id="scn-modal-title">Transfer ${n > 1 ? 'Successors' : 'Successor'}?</div>
        <button class="scn-modal-x" data-close aria-label="Close">${I.close}</button>
      </div>
      <div class="scn-modal-body">${who} will move from ${info && info.from ? `${esc(info.from)}’s plan` : 'the current plan'} to ${to}. Tagged courses move with them.</div>
      <div class="scn-modal-foot"><button class="scn-btn-secondary" data-close>Cancel</button><button class="scn-btn-primary" data-confirm>${n > 1 ? 'Transfer successors' : 'Transfer successor'}</button></div>`);
    document.querySelector('#scn-modal [data-confirm]').addEventListener('click', () => { closeModal(); onConfirm(); });
  }

  /* ── Transfer ──────────────────────────────────────────────────────────── */
  // Employee successors only — role successors have no Transfer action
  function openTransfer(idOrIds) {
    if (_group !== 'successors') return;
    const ids = Array.isArray(idOrIds) ? idOrIds : [idOrIds];
    const ms = currentList().filter(x => ids.includes(x.id)); if (!ms.length) return;
    const many = ms.length > 1, m = ms[0];
    const ranked = _group === 'successors';
    const slide = document.getElementById('scn-slide');
    let sel = '';
    let order = null;          // destination ranking (ids) while on the rank step
    // Destination = another employee's succession plan (same list: successors ↔ successors, role pool ↔ role pool)
    const moving = new Set(ms.map(x => x.id));
    const targets = pool().filter(p => p.id !== _emp.id && !moving.has(p.id));
    const targetEmp = () => targets.find(p => p.id === sel);
    const destList = () => { const tp = planFor(targetEmp()); return ranked ? tp.successors : tp.roleSuccessors; };
    const title = `Transfer ${many ? 'successors' : 'successor'}`;

    // Step 1 — who moves, and to whose plan
    function showPick() {
      order = null;
      const t = targetEmp();
      const optRows = targets.map(p => `
        <button type="button" class="scn-dd-opt ${p.id === sel ? 'is-selected' : ''}" role="option" data-val="${esc(p.id)}" aria-selected="${p.id === sel}">
          <span class="scn-dd-opt-txt"><span>${esc(p.name)}</span><span class="scn-dd-opt-sub">${esc(p.id)} · ${esc(p.role || '')}</span></span><span class="scn-dd-check">${I.check}</span>
        </button>`).join('');
      slide.innerHTML = `
        <div class="scn-slide-head">
          <button class="scn-ic" id="scn-xf-back" aria-label="Back">${I.back}</button>
          <div class="scn-slide-title">${title}</div>
        </div>
        <div class="scn-slide-body">
          ${many ? `<div class="scn-dsection-title">${ms.length} selected</div>` : ''}
          <div class="scn-xf-people">${many
            /* SDS Avatar group — up to 5 overlapping avatars + "+N"; hover / focus lists everyone in a tooltip */
            ? `<div class="scn-avgroup" tabindex="0" aria-label="${ms.length} selected: ${esc(ms.map(x => x.name).join(', '))}">
                ${ms.slice(0, 5).map(x => `<span class="scn-avgroup-av" style="background-image:url(${avatarUrl(x)})"></span>`).join('')}
                ${ms.length > 5 ? `<span class="scn-avgroup-av scn-avgroup-more">+${ms.length - 5}</span>` : ''}
              </div>`
            : ms.map(x => `
          <div class="scn-rd-person">
            <div class="scn-av-img scn-rd-av" style="background-image:url(${avatarUrl(x)})"></div>
            <div style="min-width:0;"><div class="scn-rd-pname">${esc(x.name)}</div><div class="scn-rd-psub">${esc(x.id)} · ${esc(x.role)}</div></div>
          </div>`).join('')}</div>
          <div class="scn-field">
            <label class="scn-flabel" id="scn-xf-lbl">Transfer to</label>
            <div class="scn-dd" id="scn-xf-dd">
              <button type="button" class="scn-dd-trigger" id="scn-xf-trigger" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="scn-xf-lbl">
                <span class="scn-dd-value ${t ? '' : 'scn-dd-ph'}" id="scn-xf-value">${t ? `${esc(t.name)} (${esc(t.id)})` : 'Select'}</span>
                <span class="scn-dd-chev">${I.chevD}</span>
              </button>
              <div class="scn-dd-menu" id="scn-xf-menu" role="listbox" aria-labelledby="scn-xf-lbl" hidden>
                <div class="scn-dd-search"><input type="text" id="scn-xf-search" placeholder="Search by name or ID" autocomplete="off" aria-label="Search employees">${I.search}</div>
                ${optRows}
              </div>
            </div>
          </div>
        </div>
        <div class="scn-foot">
          ${ranked ? `<button class="scn-btn-secondary" id="scn-xf-rank">Rank Successors And Transfer</button>` : ''}
          <button class="scn-btn-primary" id="scn-xf-confirm">Transfer</button>
        </div>`;
      const dd = slide.querySelector('#scn-xf-dd');
      const trigger = slide.querySelector('#scn-xf-trigger');
      const menu = slide.querySelector('#scn-xf-menu');
      const valueEl = slide.querySelector('#scn-xf-value');
      const search = slide.querySelector('#scn-xf-search');
      const onDoc = e => { if (!dd.isConnected) { document.removeEventListener('click', onDoc); return; } if (!dd.contains(e.target)) closeMenu(); };
      function openMenu() { menu.hidden = false; dd.classList.add('is-open'); trigger.setAttribute('aria-expanded', 'true'); setTimeout(() => { document.addEventListener('click', onDoc); search.focus(); }, 0); }
      function closeMenu() { menu.hidden = true; dd.classList.remove('is-open'); trigger.setAttribute('aria-expanded', 'false'); document.removeEventListener('click', onDoc); }
      trigger.addEventListener('click', e => { e.stopPropagation(); menu.hidden ? openMenu() : closeMenu(); });
      search.addEventListener('click', e => e.stopPropagation());
      search.addEventListener('input', () => {
        const q = search.value.trim().toLowerCase(); let any = false;
        menu.querySelectorAll('.scn-dd-opt').forEach(o => { const match = o.textContent.toLowerCase().includes(q); o.style.display = match ? '' : 'none'; if (match) any = true; });
        let nr = menu.querySelector('.scn-dd-noresults');
        if (!any) { if (!nr) { nr = document.createElement('div'); nr.className = 'scn-dd-noresults'; nr.textContent = 'No matches'; menu.appendChild(nr); } }
        else if (nr) nr.remove();
      });
      menu.querySelectorAll('.scn-dd-opt').forEach(opt => opt.addEventListener('click', () => {
        sel = opt.dataset.val;
        menu.querySelectorAll('.scn-dd-opt').forEach(o => { const on = o === opt; o.classList.toggle('is-selected', on); o.setAttribute('aria-selected', String(on)); });
        const tt = targetEmp();
        valueEl.textContent = `${tt.name} (${tt.id})`; valueEl.classList.remove('scn-dd-ph');
        closeMenu();
      }));
      slide.querySelector('#scn-xf-back').addEventListener('click', closeSlide);
      const avg = slide.querySelector('.scn-avgroup');
      if (avg) bindPeoplePop(avg, 'Selected successors', ms);   // hover card listing everyone selected
      const rankBtn = slide.querySelector('#scn-xf-rank');
      if (rankBtn) rankBtn.addEventListener('click', () => { if (!sel) { toast('Select an employee to transfer to', 'error'); return; } showRank(); });
      slide.querySelector('#scn-xf-confirm').addEventListener('click', () => { if (!sel) { toast('Select an employee to transfer to', 'error'); return; } confirmTransfer(ms.length, () => commit(null), { who: nameList(ms), from: _emp.name, to: targetEmp().name }); });
    }

    // Step 2 — the destination's successors as a rank list; the incoming people start at the bottom
    function showRank() {
      const t = targetEmp(), dest = destList();
      const destIds = dest.map(x => x.id);
      if (!order) order = destIds.concat(ms.filter(x => !destIds.includes(x.id)).map(x => x.id));
      const byId = id => dest.find(x => x.id === id) || ms.find(x => x.id === id);
      const rowHTML = (id, i) => {
        const x = byId(id), incoming = moving.has(id);
        return `<li class="scn-tr scn-trow scn-rk-row" data-id="${esc(id)}">
          <div class="scn-td scn-c-cb"><span class="scn-grip" aria-label="Drag to reorder ${esc(x.name)}">${I.grip}</span></div>
          <div class="scn-td"><span class="scn-card-rank" aria-label="Rank ${i + 1}">#${i + 1}</span></div>
          <div class="scn-td scn-c-emp">
            <div class="scn-td-av" style="background-image:url(${avatarUrl(x)})"></div>
            <div class="scn-td-main">
              <div class="scn-td-line"><a class="scn-td-name" role="link" tabindex="0" data-tip="View succession details">${esc(x.name)}</a>${incoming ? '<span class="scn-sbadge scn-sbadge--blue">Transferring</span>' : ''}</div>
              <div class="scn-td-sub">${esc(x.id)} · ${esc(x.role)}</div>
            </div>
          </div>
          <div class="scn-td">${nineBox(x.box, false, boxLabel(x.box))}</div>
          <div class="scn-td">${chip(x.readiness)}</div>
          <div class="scn-td scn-c-act">
            <button class="scn-ro-btn" data-ro="up" ${i === 0 ? 'disabled' : ''} aria-label="Move up" data-tip="Move up">${I.up}</button>
            <button class="scn-ro-btn" data-ro="down" ${i === order.length - 1 ? 'disabled' : ''} aria-label="Move down" data-tip="Move down">${I.down}</button>
          </div>
        </li>`;
      };
      const body = slide.querySelector('.scn-slide-body'), foot = slide.querySelector('.scn-foot');
      const oldBack = slide.querySelector('#scn-xf-back'), back = oldBack.cloneNode(true);
      oldBack.replaceWith(back);
      back.addEventListener('click', showPick);
      body.innerHTML = `
        <div class="scn-dsection-title">Rank ${esc(t.name)}’s successors</div>
        <p class="scn-xf-help">Drag rows or use the arrows to set the order. ${many ? 'The transferred successors start' : `${esc(m.name)} starts`} at the bottom.</p>
        <div class="scn-ranker scn-ranker--xfer">
          <div class="scn-tr scn-rk-head" aria-hidden="true"><div class="scn-th scn-c-cb"></div><div class="scn-th">Rank</div><div class="scn-th">Name</div><div class="scn-th">9-box</div><div class="scn-th">Readiness</div><div class="scn-th">Action</div></div>
          <ol class="scn-rk-list" aria-label="${esc(t.name)}’s successors, in rank order">${order.map(rowHTML).join('')}</ol>
        </div>`;
      foot.innerHTML = `<button class="scn-btn-primary" id="scn-xf-confirm">Transfer</button>`;
      const tbody = body.querySelector('.scn-rk-list');
      const syncOrder = container => { order = [...container.querySelectorAll('.scn-trow')].map(el => el.dataset.id); };
      tbody.querySelectorAll('.scn-trow').forEach(row => {
        const id = row.dataset.id;
        row.querySelector('.scn-grip').addEventListener('pointerdown', e => startPointerDrag(e, row, row.querySelector('.scn-grip'), syncOrder));
        const mv = d => { const i = order.indexOf(id), j = i + d; if (j < 0 || j >= order.length) return; [order[i], order[j]] = [order[j], order[i]]; const before = flipCapture(body); showRank(); flipPlay(body, before); };
        row.querySelector('[data-ro="up"]').addEventListener('click', () => mv(-1));
        row.querySelector('[data-ro="down"]').addEventListener('click', () => mv(+1));
        const nm = row.querySelector('.scn-td-name');
        nm.addEventListener('click', e => { e.stopPropagation(); openMemberDetailNest(byId(id)); });
      });
      bindTips(body);
      foot.querySelector('#scn-xf-confirm').addEventListener('click', () => confirmTransfer(ms.length, () => commit(order), { who: nameList(ms), from: _emp.name, to: targetEmp().name }));
    }

    // Move the people out of this plan and into the destination; ranked order = the rank step's order, else appended
    function commit(finalOrder) {
      const target = targetEmp(), dest = destList();
      const there = new Set(dest.map(x => x.id));
      ms.forEach(x => { if (!there.has(x.id)) dest.push(Object.assign({}, x)); });
      if (ranked) {
        if (finalOrder) dest.sort((a, b) => finalOrder.indexOf(a.id) - finalOrder.indexOf(b.id));
        dest.forEach((x, i) => { x.rank = i + 1; });
      } else dest.forEach(x => { x.rank = null; });
      takeOut(ms.map(x => x.id));
      ms.forEach(x => {
        const r = ranked ? dest.find(d => d.id === x.id).rank : null;
        log('transfer', `Transferred ${x.name} out`, `To ${esc(target.name)}’s succession plan${r ? ` · rank ${r}` : ''}`, x.id);
      });
      closeSlide(); renderTab();
      toast(many ? `${ms.length} successors transferred to ${target.name}’s plan` : `${m.name} transferred`, 'success');
    }

    showPick();
    slide.classList.add('is-open');
  }

  /* ── Reorder (rank) ────────────────────────────────────────────────────── */
  function toggleReorder() { _reorder ? cancelReorder() : enterReorder(); }
  function enterReorder() {
    _reorder = true; _query = ''; _sel.clear(); _groupBy = null; _gCollapsed.clear();   // ranks are global, so reorder works on the ungrouped list
    _reorderSnapshot = planFor(_emp).successors.map(m => ({ ...m }));
    renderTab();
  }
  function cancelReorder() {
    if (_reorderSnapshot) planFor(_emp).successors = _reorderSnapshot;
    _reorder = false; _reorderSnapshot = null; renderTab();
  }
  function saveReorder() {
    const list = planFor(_emp).successors; list.forEach((m, i) => m.rank = i + 1);
    // One timeline entry per successor whose rank actually changed
    const before = {}; (_reorderSnapshot || []).forEach(s => { before[s.id] = s.rank; });
    _reorder = false; _reorderSnapshot = null;
    list.filter(m => before[m.id] != null && before[m.id] !== m.rank).reverse()
      .forEach(m => log('rank', `Changed ${m.name}'s rank`, `Rank ${changeHTML(before[m.id], m.rank)}`, m.id));
    renderTab(); toast('Succession order saved', 'success');
  }
  function moveRank(id, dir) {
    const list = planFor(_emp).successors; const i = list.findIndex(x => x.id === id);
    const j = i + dir; if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    const scope = document.getElementById('scn-tabbody'), before = flipCapture(scope);
    list.forEach((m, k) => m.rank = k + 1); renderList();
    flipPlay(scope, before);
  }
  /* Smooth drag reorder (grip handle), shared by the reorder table, the rank list and the transfer rank step.
     The picked-up row follows the pointer (transform only, no layout work while dragging); the others glide out of its
     way; ranks renumber live; the list auto-scrolls near its edges; on release the row settles into its slot and only
     then is the DOM reordered and the order committed. */
  const EASE = 'cubic-bezier(.2,0,0,1)';
  function scrollParentOf(el) {
    for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
      const oy = getComputedStyle(n).overflowY;
      if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight > n.clientHeight) return n;
    }
    return null;
  }
  function labelRanks(rowsInOrder) {
    rowsInOrder.forEach((el, i) => {
      const rk = el.querySelector('.scn-card-rank');
      if (rk) { rk.textContent = '#' + (i + 1); rk.setAttribute('aria-label', 'Rank ' + (i + 1)); }
    });
  }
  function startPointerDrag(e, card, grip, onCommit) {
    if (e.button != null && e.button !== 0) return;
    const container = card.parentNode;
    const rows = [...container.children].filter(n => n.classList.contains('scn-trow'));
    const from = rows.indexOf(card);
    if (from < 0 || rows.length < 2) return;
    e.preventDefault();
    hideTip();
    try { grip.setPointerCapture(e.pointerId); } catch (_) {}

    const scroller = scrollParentOf(container);
    const scroll0 = scroller ? scroller.scrollTop : 0;
    const rects = rows.map(r => r.getBoundingClientRect());           // layout at pick-up, viewport coords
    const gap = Math.max(0, rects[1].top - rects[0].bottom);
    const shift = rects[from].height + gap;                           // how far a neighbour moves to make room
    const mids = rects.map(r => r.top + r.height / 2);
    const minDy = rects[0].top - rects[from].top, maxDy = rects[rows.length - 1].bottom - rects[from].bottom;
    const startY = e.clientY;
    let pointerY = startY, to = from, dy = 0, raf = 0, done = false;

    card.classList.add('is-dragging');
    container.classList.add('scn-cards--dragging');
    rows.forEach(r => { r.style.willChange = 'transform'; if (r !== card) r.style.transition = `transform 200ms ${EASE}`; });
    card.style.transition = 'none';

    const frame = () => {
      raf = 0;
      if (done) return;
      // Auto-scroll when the pointer nears the scroll area's top / bottom edge
      if (scroller) {
        const sr = scroller.getBoundingClientRect(), edge = 56;
        const v = pointerY < sr.top + edge ? -(sr.top + edge - pointerY) : (pointerY > sr.bottom - edge ? pointerY - (sr.bottom - edge) : 0);
        if (v) scroller.scrollTop += Math.max(-18, Math.min(18, v / 3));
      }
      const scrolled = scroller ? scroller.scrollTop - scroll0 : 0;
      dy = Math.max(minDy, Math.min(maxDy, pointerY - startY + scrolled));
      card.style.transform = `translateY(${dy}px) scale(1.01)`;
      const c = mids[from] + dy;                                       // dragged row's centre in pick-up coords
      let t = from;
      for (let i = from + 1; i < rows.length; i++) if (c >= mids[i]) t = i;   // >= so the clamped end still reaches the last slot
      for (let i = from - 1; i >= 0; i--) if (c <= mids[i]) t = i;
      if (t !== to) {
        to = t;
        rows.forEach((r, i) => {
          if (r === card) return;
          const off = from < to && i > from && i <= to ? -shift : (to < from && i >= to && i < from ? shift : 0);
          r.style.transform = off ? `translateY(${off}px)` : '';
        });
        const order = rows.filter(r => r !== card); order.splice(to, 0, card);
        labelRanks(order);
      }
      if (scroller) raf = requestAnimationFrame(frame);                // keep auto-scroll running while held still
    };
    const onMove = ev => { pointerY = ev.clientY; if (!raf) raf = requestAnimationFrame(frame); };
    const finish = () => {
      if (done) return; done = true;
      if (raf) cancelAnimationFrame(raf);
      try { grip.releasePointerCapture(e.pointerId); } catch (_) {}
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', finish);
      document.removeEventListener('pointercancel', finish);
      // Settle into the slot, then reorder the DOM with no visible jump
      const slot = to > from ? rects[to].bottom - rects[from].bottom : rects[to].top - rects[from].top;
      card.style.transition = `transform 180ms ${EASE}`;
      card.style.transform = `translateY(${slot}px)`;
      let settled = false;
      const settle = () => {
        if (settled) return; settled = true;
        rows.forEach(r => { r.style.transition = 'none'; r.style.transform = ''; r.style.willChange = ''; });
        if (to !== from) container.insertBefore(card, to > from ? rows[to].nextSibling : rows[to]);
        void container.offsetHeight;                                   // flush before transitions come back
        rows.forEach(r => { r.style.transition = ''; });
        card.classList.remove('is-dragging');
        container.classList.remove('scn-cards--dragging');
        renumberCards(container);
        if (to !== from) (onCommit || commitCardOrder)(container);
      };
      card.addEventListener('transitionend', settle, { once: true });
      setTimeout(settle, 220);                                         // fallback if no transition fires
    };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', finish);
    document.addEventListener('pointercancel', finish);
  }

  /* FLIP for arrow moves: remember row positions, re-render, then glide each row from where it was */
  function flipCapture(scope) {
    const m = new Map();
    if (scope) scope.querySelectorAll('.scn-trow[data-id]').forEach(r => m.set(r.dataset.id, r.getBoundingClientRect().top));
    return m;
  }
  function flipPlay(scope, before) {
    if (!scope) return;
    const moved = [];
    scope.querySelectorAll('.scn-trow[data-id]').forEach(r => {
      const was = before.get(r.dataset.id); if (was == null) return;
      const d = was - r.getBoundingClientRect().top; if (!d) return;
      r.style.transition = 'none'; r.style.transform = `translateY(${d}px)`; moved.push(r);
    });
    if (!moved.length) return;
    void scope.offsetHeight;
    moved.forEach(r => {
      r.style.transition = `transform 200ms ${EASE}`; r.style.transform = '';
      r.addEventListener('transitionend', () => { r.style.transition = ''; }, { once: true });
    });
  }

  function renumberCards(container) {
    const cards = [...container.querySelectorAll('.scn-trow')];
    cards.forEach((el, i) => {
      const rk = el.querySelector('.scn-card-rank');
      if (rk) { rk.textContent = '#' + (i + 1); rk.setAttribute('aria-label', 'Rank ' + (i + 1)); }
      const up = el.querySelector('[data-ro="up"]'); const dn = el.querySelector('[data-ro="down"]');
      if (up) up.disabled = i === 0;
      if (dn) dn.disabled = i === cards.length - 1;
    });
  }

  function commitCardOrder(container) {
    const ids = [...container.querySelectorAll('.scn-trow')].map(el => el.dataset.id);
    const list = planFor(_emp).successors;
    list.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    list.forEach((m, k) => m.rank = k + 1);
    renderList();
  }

  /* ── Detail slide-over ─────────────────────────────────────────────────── */
  /* Successor-details body — shared by Successor Details and the Add Successor preview.
     candidate = true for someone not yet in this plan (no rank / readiness / plan dates yet). */
  function detailBodyHTML(m, candidate, opts) {
    const r = READINESS_MAP[m.readiness];
    const cell = (k, v) => `<div class="scn-dcell"><div class="scn-dcell-k">${k}</div><div class="scn-dcell-v">${v}</div></div>`;
    const cells = candidate
      ? cell('9-box', esc(boxLabel(m.box))) + cell('Successors', m.succCount) + cell('Successor to', m.succToCount)
      : (opts && opts.rank != null ? cell('Rank', `#${opts.rank} <span class="scn-td-of">of ${opts.total}</span>`) : (!opts && _group === 'successors' ? cell('Rank', '#' + m.rank) : '')) + cell('Readiness', chip(m.readiness)) + cell('Added on', fmtDMY(m.addedOn)) + cell('Last updated', fmtDMY(m.updatedOn))
        + cell('Source', esc(m.source)) + cell('Tagged learnings', m.learnings) + cell('Successors', m.succCount) + cell('Successor to', m.succToCount);
    return `
        <div class="scn-dprofile">
          <div class="scn-dp-id">
            <div class="scn-av-img" style="background-image:url(${avatarUrl(m)})"></div>
            <div style="min-width:0;">
              <div class="scn-dname">${esc(m.name)}</div>
              <div class="scn-dsub">${esc(m.id)} · ${esc(m.role)} · ${esc(m.dept)}</div>
            </div>
          </div>
          <button class="scn-btn-secondary" data-tp="${esc(m.id)}">${I.extLink}<span>View talent profile</span></button>
        </div>
        ${opts && opts.noDivider ? '' : '<div class="scn-ddivider"></div>'}

        <div class="scn-dsection">
          ${opts && opts.noDetailsTitle ? '' : `<div class="scn-dsection-title">${candidate ? 'Talent details' : 'Succession details'}</div>`}
          <div class="scn-dgrid">${cells}</div>
        </div>

        ${candidate ? '' : `<div class="scn-dsection" id="scn-goals-sec">${goalsSectionHTML(m)}</div>`}

        <div class="scn-dsection">
          <div class="scn-dsection-title">N Grid position</div>
          <div id="scn-ngrid-board" class="scn-ngrid-board"></div>
        </div>

        <div class="scn-dsection">
          <div class="scn-dsection-title">Target talent flags</div>
          <div class="scn-drow"><span class="scn-drow-k">Criticality of talent</span><span>${esc(m.flags.criticality)}</span></div>
          <div class="scn-drow"><span class="scn-drow-k">Attrition risk</span><span>${esc(m.flags.attrition)}</span></div>
          <div class="scn-drow"><span class="scn-drow-k">Engagement level</span><span>${esc(m.flags.engagement)}</span></div>
          <div class="scn-drow"><span class="scn-drow-k">Impact of loss</span><span>${esc(m.flags.impact)}</span></div>
          <div class="scn-drow"><span class="scn-drow-k">Relocation preference</span><span>${m.flags.relocation ? esc(m.flags.relocation) : '—'}</span></div>
          <div class="scn-drow"><span class="scn-drow-k">Certificates</span><span>${m.flags.certificates ? esc(m.flags.certificates) : '—'}</span></div>
        </div>`;
  }
  /* Development goals — one expandable card per goal (SDS Talent Hub "Goal Card"):
     3px status edge · chevron · title + status tag + progress · Skills | Courses · kebab; expanded → tagged course cards */
  function courseCardHTML(c) {
    const extra = c.skills.length - 1;
    return `<div class="scn-crs">
      <div class="scn-crs-media" aria-hidden="true"><span class="scn-crs-icon">${I.book}</span><span class="scn-crs-vendor">${esc(c.provider)}</span></div>
      <div class="scn-crs-body">
        <div class="scn-crs-text">
          <div class="scn-crs-name" title="${esc(c.name)}">${esc(c.name)}</div>
          <div class="scn-crs-meta">${esc(c.provider)}</div>
          <div class="scn-crs-prog"><span class="scn-crs-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${c.progress}" aria-label="${esc(c.name)} progress"><span class="scn-crs-fill" style="width:${c.progress}%"></span></span><span class="scn-crs-pct">${c.progress}%</span></div>
        </div>
        <div class="scn-crs-badges"><span class="scn-crs-badge">${esc(c.skills[0])}</span>${extra > 0 ? `<span class="scn-crs-badge" data-tip="${esc(c.skills.slice(1).join(', '))}">+${extra}</span>` : ''}</div>
      </div>
    </div>`;
  }
  function goalsSectionHTML(m) {
    const goals = devGoals(m);
    const card = g => {
      const st = GOAL_STATUS[g.status], courses = goalCourses(m, g), key = m.id + ':' + g.id, open = _goalOpen.has(key);
      const expId = 'scn-gexp-' + esc(g.id);
      return `<div class="scn-goal scn-goal--${st.tag} ${open ? 'is-open' : ''}" data-goal="${esc(g.id)}">
        <div class="scn-goal-head">
          <button type="button" class="scn-goal-chev" aria-expanded="${open}" aria-controls="${expId}" aria-label="${open ? 'Collapse' : 'Expand'} ${esc(g.name)}">${I.chevD}</button>
          <div class="scn-goal-main">
            <div class="scn-goal-name"><a class="scn-goal-link" role="link" tabindex="0" title="${esc(g.name)}" data-tip="View development plan details">${esc(g.name)}</a></div>
            <div class="scn-goal-status"><span class="scn-stag scn-stag--${st.tag}">${st.label}</span><span class="scn-goal-pct" aria-label="${g.progress}% complete">${g.progress}%</span></div>
          </div>
          <div class="scn-goal-stats">
            <div class="scn-goal-stat"><div class="scn-goal-k">Skills</div><div class="scn-goal-v">${String(g.skills).padStart(2, '0')}</div></div>
            <span class="scn-goal-vdiv" aria-hidden="true"></span>
            <div class="scn-goal-stat"><div class="scn-goal-k">Courses</div><div class="scn-goal-v">${String(courses.length).padStart(2, '0')}</div></div>
          </div>
          <div class="scn-card-kebab-wrap"><button type="button" class="scn-card-kebab" aria-label="Actions for ${esc(g.name)}" data-tip="Actions">${I.kebab}</button></div>
        </div>
        <div class="scn-goal-exp" id="${expId}" ${open ? '' : 'hidden'}>
          <div class="scn-goal-exp-box">
            <div class="scn-goal-exp-title">Tagged courses</div>
            ${courses.length ? `<div class="scn-crs-list">${courses.map(courseCardHTML).join('')}</div>` : `<div class="scn-goal-exp-empty">No courses tagged to this goal yet.</div>`}
          </div>
        </div>
      </div>`;
    };
    return `<div class="scn-dsection-title scn-goals-title">Development goals <span class="scn-badge-count">${goals.length}</span></div>
      ${goals.length ? `<div class="scn-goals">${goals.map(card).join('')}</div>` : `<div class="scn-goals-empty">No development goals on ${esc(m.name)}’s development plan yet.</div>`}`;
  }
  /* Development Plan Details (nested panel) — SDS Tabs: Details · Competencies · Audit */
  const COMPETENCIES = ['Strategic Thinking', 'Stakeholder Management', 'Business Acumen', 'Coaching', 'Decision Making', 'Change Management', 'Communication', 'Resource Management'];
  function goalDetail(m, g) {
    if (!g.detail) {
      const rnd = seeded(hash(m.id + ':' + g.id + ':dp')); rnd();
      const due = g.due || new Date(2027, 2, 15);
      const start = new Date(due.getTime() - (90 + Math.floor(rnd() * 120)) * 86400000);
      const comps = COMPETENCIES.map(c => ({ c, k: rnd() })).sort((a, b) => a.k - b.k).slice(0, 3 + Math.floor(rnd() * 3)).map(({ c }) => {
        const three = rnd() < 0.25, n = three ? 3 : 5;
        const cur = 1 + Math.floor(rnd() * n), target = Math.min(n, cur + Math.floor(rnd() * 3)), expected = 1 + Math.floor(rnd() * n);
        return { name: c, labels: three ? ['FN', 'IN', 'PR'] : ['1', '2', '3', '4', '5'], cur, target, expected };
      });
      const people = pool().filter(e => e.id !== m.id), who = () => people[Math.floor(rnd() * people.length)] || { name: 'Admin', id: '' };
      const t0 = new Date(start.getTime() + 9 * 3600000 + Math.floor(rnd() * 600) * 60000);
      const audit = [
        { ts: t0, who: who(), action: 'Added as Approver', detail: `Goal “${g.name}” added to the development plan` },
        { ts: new Date(t0.getTime() + (1 + Math.floor(rnd() * 20)) * 86400000), who: who(), action: 'Edited as Approver', detail: 'End date and tags updated' },
        { ts: new Date(t0.getTime() + (25 + Math.floor(rnd() * 30)) * 86400000), who: who(), action: 'Edited as Approver', detail: `Status set to ${GOAL_STATUS[g.status].label}` }
      ];
      const tags = [g.category, ['Knowledge Enhancement', 'Leadership', 'Stretch Assignment'][Math.floor(rnd() * 3)]];
      g.detail = { start, due, comps, audit, tags,
        description: ['Plan and deliver this goal with clear milestones agreed with the manager.', 'Build the capability through on-the-job practice, a mentor and tagged courses.', 'Take ownership end to end and share progress in monthly check-ins.'][Math.floor(rnd() * 3)],
        guide: { name: `${m.name.replace(/\s+/g, '_')}_${g.id}_goal_guide.pdf`, size: (1 + rnd() * 3).toFixed(2) + ' MB' } };
    }
    return g.detail;
  }
  function openDevPlanDetail(m, g, onBack) {
    hideTip();
    const d = goalDetail(m, g), st = GOAL_STATUS[g.status];
    const cell = (k, v, full) => `<div class="scn-dcell ${full ? 'scn-dcell--full' : ''}"><div class="scn-dcell-k">${k}</div><div class="scn-dcell-v">${v}</div></div>`;
    const extraTags = d.tags.slice(1);
    const detailsHTML = `<div class="scn-dgrid scn-dp-grid">
        ${cell('Title', esc(g.name), true)}
        ${cell('Description', esc(d.description), true)}
        ${cell('Start date', fmtDMY(d.start))}${cell('End date', fmtDMY(d.due))}
        ${cell('Achievement %', g.progress + '%')}${cell('Status', `<span class="scn-stag scn-stag--${st.tag}">${st.label}</span>`)}
        ${cell('Tags', `${esc(d.tags[0])}${extraTags.length ? ` <span class="scn-dp-more" tabindex="0" data-tip="${esc(extraTags.join(', '))}">+${extraTags.length} more</span>` : ''}`, true)}
        ${cell('Goal guide', `<div class="scn-dp-file"><span class="scn-dp-file-ic" aria-hidden="true">PDF</span><span class="scn-dp-file-txt"><span class="scn-dp-file-name" title="${esc(d.guide.name)}">${esc(d.guide.name)}</span><span class="scn-dp-file-size">${d.guide.size}</span></span></div>`, true)}
      </div>`;
    const pct = (lv, n) => ((lv - 1) / (n - 1)) * 100;
    const compHTML = `<div class="scn-cmp-list">${d.comps.map(c => {
        const n = c.labels.length;
        return `<div class="scn-cmp">
          <div class="scn-cmp-name">${esc(c.name)}</div>
          <div class="scn-cmp-track" role="img" aria-label="${esc(c.name)}: current ${c.labels[c.cur - 1]}, target ${c.labels[c.target - 1]}, expected ${c.labels[c.expected - 1]}">
            <span class="scn-cmp-rail"></span><span class="scn-cmp-fill" style="width:${pct(c.cur, n)}%"></span>
            ${c.labels.map((_, i) => `<span class="scn-cmp-tick" style="left:${pct(i + 1, n)}%"></span>`).join('')}
            <span class="scn-cmp-mk scn-cmp-mk--target" style="left:${pct(c.target, n)}%"></span>
            <span class="scn-cmp-mk scn-cmp-mk--expected" style="left:${pct(c.expected, n)}%"></span>
            <span class="scn-cmp-mk scn-cmp-mk--current" style="left:${pct(c.cur, n)}%"></span>
          </div>
          <div class="scn-cmp-labels">${c.labels.map((l, i) => `<span class="${i + 1 === c.cur ? 'is-current' : ''}" style="left:${pct(i + 1, n)}%">${l}</span>`).join('')}</div>
        </div>`;
      }).join('')}</div>
      <div class="scn-cmp-legend"><span><i class="scn-cmp-dot scn-cmp-dot--current"></i>Current proficiency</span><span><i class="scn-cmp-dot scn-cmp-dot--target"></i>Target proficiency</span><span><i class="scn-cmp-dot scn-cmp-dot--expected"></i>Expected proficiency</span></div>`;
    const nest = document.getElementById('scn-nest');
    nest.innerHTML = `
      <div class="scn-slide-head">
        <button class="scn-ic" id="scn-nest-back" aria-label="Back">${I.back}</button>
        <div class="scn-slide-title" id="scn-nest-title">Development Plan Details <span class="scn-title-note">(use existing panel)</span></div>
      </div>
      <div class="scn-tabs scn-dp-tabs" role="tablist">
        <button class="scn-tab is-active" role="tab" aria-selected="true" data-dp="details">Details</button>
        <button class="scn-tab" role="tab" aria-selected="false" data-dp="competencies">Competencies</button>
        <button class="scn-tab" role="tab" aria-selected="false" data-dp="audit">Audit</button>
      </div>
      <div class="scn-slide-body scn-dp-body">
        <div data-dp-pane="details">${detailsHTML}</div>
        <div data-dp-pane="competencies" hidden>${compHTML}</div>
        <div data-dp-pane="audit" hidden></div>
      </div>`;
    nest.setAttribute('aria-labelledby', 'scn-nest-title');
    nest.querySelector('#scn-nest-back').addEventListener('click', () => onBack ? onBack() : closeNest());
    const auditHost = nest.querySelector('[data-dp-pane="audit"]');
    let auditMounted = false;
    nest.querySelectorAll('[data-dp]').forEach(t => t.addEventListener('click', () => {
      nest.querySelectorAll('[data-dp]').forEach(x => { const on = x === t; x.classList.toggle('is-active', on); x.setAttribute('aria-selected', String(on)); });
      nest.querySelectorAll('[data-dp-pane]').forEach(p => { p.hidden = p.dataset.dpPane !== t.dataset.dp; });
      if (t.dataset.dp === 'audit' && !auditMounted) {
        auditMounted = true;
        const entries = [...d.audit].reverse().map(a => ({ ts: a.ts, type: 'person', actor: { name: a.who.name, id: a.who.id }, action: a.action, detail: a.detail }));
        if (global.AuditLogPanel && typeof global.AuditLogPanel.mount === 'function') global.AuditLogPanel.mount(auditHost, entries, { controls: false });
        else auditHost.innerHTML = emptyState({ art: 'stack', title: 'No changes yet', sub: 'Changes to this goal will show here.' });
      }
    }));
    bindTips(nest);
    requestAnimationFrame(() => { nest.classList.add('is-open'); setTimeout(() => nest.querySelector('#scn-nest-back').focus(), 260); });
  }

  function wireGoals(scope, m) {
    const sec = scope.querySelector('#scn-goals-sec'); if (!sec) return;
    const redraw = () => { hideTip(); sec.innerHTML = goalsSectionHTML(m); wireGoals(scope, m); };
    sec.querySelectorAll('[data-goal]').forEach(el => {
      const g = devGoals(m).find(x => x.id === el.dataset.goal), kb = el.querySelector('.scn-card-kebab');
      const chev = el.querySelector('.scn-goal-chev'), exp = el.querySelector('.scn-goal-exp'), key = m.id + ':' + g.id;
      const toggle = () => {
        const open = !el.classList.contains('is-open');
        el.classList.toggle('is-open', open); exp.hidden = !open;
        chev.setAttribute('aria-expanded', String(open)); chev.setAttribute('aria-label', (open ? 'Collapse ' : 'Expand ') + g.name);
        open ? _goalOpen.add(key) : _goalOpen.delete(key);
      };
      chev.addEventListener('click', e => { e.stopPropagation(); toggle(); });
      el.querySelector('.scn-goal-head').addEventListener('click', e => { if (!e.target.closest('.scn-card-kebab-wrap, .scn-goal-chev, .scn-goal-link')) toggle(); });
      // Goal name opens Development Plan Details; from a nested Successor details panel, Back returns there
      const link = el.querySelector('.scn-goal-link');
      const openDP = () => openDevPlanDetail(m, g, scope.id === 'scn-nest' ? () => openMemberDetailNest(m) : null);
      link.addEventListener('click', e => { e.stopPropagation(); openDP(); });
      link.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); openDP(); } });
      kb.addEventListener('click', e => {
        e.stopPropagation();
        showRowMenu(kb, 'goal:' + g.id, `
          <button class="scn-menu-item" data-act="edit"><span>Edit</span></button>
          <button class="scn-menu-item" data-act="archive"><span>Archive</span></button>
          <div class="scn-menu-divider"></div>
          <button class="scn-menu-item is-destructive" data-act="delete"><span>Delete</span></button>`, act => {
          if (act === 'edit') openGoalEditInfo(g);
          else if (act === 'archive') confirmGoalAction('archive', m, g, redraw);
          else if (act === 'delete') confirmGoalAction('delete', m, g, redraw);
        });
      });
    });
    bindTips(sec);
  }
  /* Edit lives in the Development Plan module — the prototype only points to it */
  function openGoalEditInfo(g) {
    openModal(`
      <div class="scn-modal-head">
        <div class="scn-modal-title" id="scn-modal-title">Edit Development Goal</div>
        <button class="scn-modal-x" data-close aria-label="Close">${I.close}</button>
      </div>
      <div class="scn-modal-body">Opens the development goal edit panel for “${esc(g.name)}”.</div>
      <div class="scn-modal-foot"><button class="scn-btn-primary" data-close>Close</button></div>`);
  }
  /* Archive / Delete development goal — confirmation with warning alert and optional comments (Development Plan pattern) */
  function confirmGoalAction(kind, m, g, done) {
    const del = kind === 'delete';
    openModal(`
      <div class="scn-modal-head">
        <div class="scn-modal-title" id="scn-modal-title">${del ? 'Delete' : 'Archive'} Development Goal?</div>
        <button class="scn-modal-x" data-close aria-label="Close">${I.close}</button>
      </div>
      <div class="scn-modal-body scn-goal-confirm">
        <div>${del ? 'Deleting' : 'Archiving'} removes “${esc(g.name)}” and all its progress from ${esc(m.name)}’s development plan.</div>
        <div class="scn-alert scn-alert--warning" role="alert"><span class="scn-alert-ic">${I.exclF}</span><span class="scn-alert-title">This cannot be undone, and progress can no longer be updated.</span></div>
        <div class="scn-field">
          <label class="scn-flabel" for="scn-goal-cmt">Add comments</label>
          <textarea class="scn-ta" id="scn-goal-cmt" placeholder="Enter here"></textarea>
        </div>
      </div>
      <div class="scn-modal-foot"><button class="scn-btn-secondary" data-close>Cancel</button><button class="scn-btn-primary" data-confirm>${del ? 'Delete goal' : 'Archive goal'}</button></div>`, { wide: true });
    document.querySelector('#scn-modal [data-confirm]').addEventListener('click', () => {
      m.devGoals = devGoals(m).filter(x => x !== g);
      _goalOpen.delete(m.id + ':' + g.id);
      closeModal(); done(); toast(del ? 'Goal deleted' : 'Goal archived', 'success');
    });
  }

  function wireDetailBody(scope, m) {
    const tp = scope.querySelector('[data-tp]'); if (tp) tp.addEventListener('click', () => viewTalentProfile(m.id));
    wireGoals(scope, m);
    mountEmployeeNgrid('scn-ngrid-board', m);
  }

  function openDetail(id) {
    const m = currentList().find(x => x.id === id); if (!m) return;
    hideTip();   // the name's "View succession details" tooltip would otherwise stay on screen
    const slide = document.getElementById('scn-slide');
    slide.innerHTML = `
      <div class="scn-slide-head">
        <button class="scn-ic" id="scn-detail-back" aria-label="Back">${I.back}</button>
        <div class="scn-slide-title">Successor details</div>
      </div>
      <div class="scn-slide-body">${detailBodyHTML(m, false)}</div>
      <div class="scn-foot">
        <button class="scn-btn-tertiary scn-btn-tertiary--icon" id="scn-detail-remove">${I.del}<span>Remove</span></button>
        <button class="scn-btn-primary" id="scn-detail-edit">Edit readiness</button>
      </div>`;
    document.getElementById('scn-detail-back').addEventListener('click', closeSlide);
    document.getElementById('scn-detail-edit').addEventListener('click', () => openReadinessEdit(id, true));
    document.getElementById('scn-detail-remove').addEventListener('click', () => confirmRemove(id));
    wireDetailBody(slide, m);
    slide.classList.add('is-open');
  }


  /* Successor details over a transfer step (nested panel) — read-only; Back returns to the transfer with its selection intact.
     The talent profile link sits inside the details. */
  function openMemberDetailNest(m) {
    if (!m) return;
    hideTip();
    const nest = document.getElementById('scn-nest');
    nest.innerHTML = `
      <div class="scn-slide-head">
        <button class="scn-ic" id="scn-nest-back" aria-label="Back">${I.back}</button>
        <div class="scn-slide-title" id="scn-nest-title">Successor details</div>
      </div>
      <div class="scn-slide-body">${detailBodyHTML(m, false)}</div>`;
    nest.setAttribute('aria-labelledby', 'scn-nest-title');
    nest.querySelector('#scn-nest-back').addEventListener('click', () => closeNest());
    wireDetailBody(nest, m);
    bindTips(nest);
    requestAnimationFrame(() => { nest.classList.add('is-open'); setTimeout(() => nest.querySelector('#scn-nest-back').focus(), 260); });
  }

  function viewTalentProfile(id) {
    if (typeof global.openNewTalentProfile === 'function') { global.openNewTalentProfile(id); return; }
    if (typeof global.openTalent === 'function') { global.openTalent(id); return; }
    toast('Talent profile is not available here', 'default');
  }

  /* ── Successor To tab ──────────────────────────────────────────────────────
     Where the open employee is themselves a successor:
       Succession Plans — person plans (read from other employees' plans, so edits show on their Successor tab too)
                          and position plans (seeded per employee)
       Succession Pools — role-based pools, one row per pool name across the plans that hold this employee */
  const PLAN_STATUS = {
    approved: { label: 'Approved',         type: 'success' },
    pending:  { label: 'Pending Approval', type: 'pending' },
    nominated:{ label: 'Nominated',        type: 'pending' },
    rejected: { label: 'Rejected',         type: 'error' }      // approval-flow stage only (red SDS status tag)
  };
  function stag(key) { const st = PLAN_STATUS[key] || PLAN_STATUS.approved; return `<span class="scn-stag scn-stag--${st.type}" title="${esc(st.label)}">${esc(st.label)}</span>`; }
  // No draft state: a nomination is either approved or pending approval (same seed split as before; former drafts are approved)
  function seededStatus(seed, withDraft) { const r = seeded(hash(seed + ':status'))(); return r >= 0.6 && (r < 0.85 || !withDraft) ? 'pending' : 'approved'; }
  function planStatus(plan, ownerId) { if (!plan.status) plan.status = seededStatus(ownerId, true); return plan.status; }

  // Position-based plans in the org (finite list); count = successors already in each
  const POSITIONS = [
    { key: 'POS-2172', title: 'Director, Engineering' },
    { key: 'POS-3405', title: 'Head of Engineering Operations' },
    { key: 'POS-4410', title: 'VP, Platform Engineering' },
    { key: 'POS-5128', title: 'Principal Engineer, Payments' },
    { key: 'POS-6093', title: 'Engineering Manager, Data Platform' },
    { key: 'POS-7731', title: 'Head of Developer Experience' }
  ];
  function positionCount(pos) { if (pos.count == null) pos.count = 1 + Math.floor(seeded(hash(pos.key + ':n'))() * 3); return pos.count; }

  function posPlansFor(emp) {
    if (!_posPlans[emp.id] && emp.id === EMPTY_DEMO_ID) _posPlans[emp.id] = [];
    if (!_posPlans[emp.id]) {
      const rnd = seeded(hash(emp.id + ':pos'));
      const r = rnd(), n = r < 0.2 ? 0 : (r < 0.7 ? 1 : 2);
      const picks = POSITIONS.map(pos => ({ pos, k: rnd() })).sort((x, y) => x.k - y.k).slice(0, n).map(x => x.pos);
      _posPlans[emp.id] = picks.map(pos => {
        const total = positionCount(pos) + 1, rank = 1 + Math.floor(rnd() * total);
        return { kind: 'position', key: pos.key, title: pos.title, total, status: seededStatus(pos.key + ':' + emp.id, true), history: [], m: member(emp, rank, rnd) };
      });
    }
    return _posPlans[emp.id];
  }

  // Roles that make up a role-based pool: the plan owners' roles, plus related roles from the same function
  function poolRoles(r) {
    if (r.roles) return r.roles;
    const set = new Set();
    r.refs.forEach(x => { if (x.owner && x.owner.role) set.add(x.owner.role); });
    if (!/ Leadership Pool$/.test(r.name)) set.add(r.role);
    const o = r.refs[0] && r.refs[0].owner, dept = o && (o.function || o.dept);
    const related = [...new Set(pool().filter(e => e.role && (e.function || e.dept) === dept).map(e => e.role))].filter(x => !set.has(x));
    const rnd = seeded(hash(r.key + ':roles'));
    related.map(x => ({ x, k: rnd() })).sort((a, b) => a.k - b.k).slice(0, 1 + Math.floor(rnd() * 3)).forEach(({ x }) => set.add(x));
    r.roles = [...set].sort((a, b) => a.localeCompare(b));
    return r.roles;
  }

  // Achievement % — this employee's seeded progress in a pool (stable per pool + employee)
  function poolAchievement(r) { return 30 + Math.round(seeded(hash(r.key + ':' + _emp.id + ':ach'))() * 65); }

  function successorToData() {
    const me = _emp.id, plans = [], pools = new Map(), seen = new Set();
    pool().forEach(owner => {
      if (owner.id === me || seen.has(owner.id)) return;      // the host list can repeat an employee
      seen.add(owner.id);
      const p = planFor(owner);
      const s = p.successors.find(x => x.id === me);
      if (s) plans.push({ kind: 'person', key: owner.id, owner, plan: p, m: s, total: p.successors.length, status: s.toStatus || planStatus(p, owner.id) });
      const r = p.roleSuccessors.find(x => x.id === me);
      if (r) {
        const name = poolFor(owner, r);
        if (!pools.has(name)) pools.set(name, { kind: 'pool', key: 'pool:' + name, name, role: name.replace(/ Pool$/, ''), status: seededStatus(name + ':' + me, false), refs: [] });
        pools.get(name).refs.push({ owner, plan: p, m: r });
        if (r.toStatus) pools.get(name).status = r.toStatus;
      }
    });
    plans.sort((a, b) => a.owner.name.localeCompare(b.owner.name));
    return {
      plans: plans.concat(posPlansFor(_emp)),
      pools: [...pools.values()].sort((a, b) => a.name.localeCompare(b.name))
    };
  }

  function renderSuccessorTo(host) {
    hideTip();
    const d = successorToData();
    const isPlans = _toGroup === 'plans';
    const all = isPlans ? d.plans : d.pools;
    // Search by name or ID — same behaviour as the Successor tab's search
    const q = _query.trim().toLowerCase();
    const hay = r => (isPlans
      ? (r.kind === 'position' ? [r.title, r.key] : [r.owner.name, r.owner.id, r.owner.role])
      : [r.name, ...poolRoles(r)]).filter(Boolean).join(' ').toLowerCase();
    const found = q ? all.filter(r => hay(r).includes(q)) : all;
    const pg = pageSlice(found, _toPage); _toPage = pg.cur;
    const rows = pg.rows;
    const kebab = label => `<div class="scn-td scn-c-act">
        <button class="scn-card-kebab scn-tbl-edit" aria-label="Edit ${esc(label)}" data-tip="Edit">${I.edit}</button>
        <div class="scn-card-kebab-wrap"><button class="scn-card-kebab" aria-label="Actions for ${esc(label)}" data-tip="Actions">${I.kebab}</button></div>
      </div>`;
    // Approval state is not a status column: a Pending Approval badge beside the name; approved rows show nothing
    const isPend = r => r.status === 'pending' || r.status === 'nominated';
    const stBadge = r => isPend(r) ? stag('pending') : '';   // SDS Status Tag beside the name
    const planRow = r => {
      const pos = r.kind === 'position';
      const label = pos ? r.title : r.owner.name;
      return `<div class="scn-tr scn-trow" role="row" data-key="${esc(r.key)}">
        <div class="scn-td scn-c-emp">
          ${pos ? `<div class="scn-td-av is-icon" aria-hidden="true">${I.position}</div>` : `<div class="scn-td-av" style="background-image:url(${avatarUrl(r.owner)})"></div>`}
          <div class="scn-td-main">
            <div class="scn-td-line">${pos ? `<span class="scn-td-title">${esc(r.title)}</span>` : `<a class="scn-td-name" role="link" tabindex="0">${esc(r.owner.name)}</a>`}${stBadge(r)}</div>
            <div class="scn-td-sub">${pos ? `${esc(r.key)} · Position` : `${esc(r.owner.id)} · ${esc(r.owner.role || '')}`}</div>
          </div>
        </div>
        <div class="scn-td">${isPend(r) ? '<span class="scn-af-empty" aria-label="No rank until approved">—</span>' : `<span class="scn-card-rank" aria-label="Rank ${r.m.rank} of ${r.total}">#${r.m.rank}</span><span class="scn-td-of">of ${r.total}</span>`}</div>
        <div class="scn-td">${chip(r.m.readiness)}</div>
        ${kebab(label)}
      </div>`;
    };
    const poolRow = r => `<div class="scn-tr scn-trow" role="row" data-key="${esc(r.key)}">
        <div class="scn-td scn-c-emp"><div class="scn-td-main">
          <div class="scn-td-line"><span class="scn-td-title">${esc(r.name)}</span>${stBadge(r)}</div>
          <div class="scn-td-sub">${(() => { const rl = poolRoles(r); return `<span class="scn-pool-roles" tabindex="0" data-tip="${esc(rl.join(', '))}" aria-label="${rl.length} roles: ${esc(rl.join(', '))}">${rl.length} ${rl.length === 1 ? 'role' : 'roles'}</span>`; })()}</div>
        </div></div>
        <div class="scn-td">${isPend(r) ? '<span class="scn-af-empty" aria-label="No readiness until approved">—</span>' : chip(r.refs[0].m.readiness)}</div>
        <div class="scn-td">${isPend(r) ? '<span class="scn-af-empty" aria-label="No achievement until approved">—</span>' : `${poolAchievement(r)}%`}</div>
        ${kebab(r.name)}
      </div>`;
    const head = isPlans
      ? `<div class="scn-th">Plan for</div><div class="scn-th">Rank</div><div class="scn-th">Readiness</div><div class="scn-th scn-c-act">Action</div>`
      : `<div class="scn-th">Succession pool name</div><div class="scn-th">Readiness</div><div class="scn-th">Achievement %</div><div class="scn-th scn-c-act">Action</div>`;
    const nom = _access === 'nominate';
    const empty = `<div class="scn-tbl-empty">${emptyState({ art: 'stack',
        title: isPlans ? 'No succession plans' : 'No succession pools',
        sub: isPlans ? `${esc(_emp.name)} isn’t a successor in any employee or position plan.` : `${esc(_emp.name)} isn’t in any role-based succession pool.`,
        actions: [{ key: 'addTo', label: nom ? 'Nominate' : (isPlans ? 'Add to plan' : 'Add to pool'), icon: I.plus }] })}</div>`;
    const noMatch = `<div class="scn-tbl-empty">${emptyState({ art: 'search', title: `No matches for “${esc(_query.trim())}”`, sub: 'Check spelling or try a broader term.', actions: [{ key: 'clear', label: 'Clear search' }] })}</div>`;
    host.innerHTML = `
      <div class="scn-toolbar">
        <div class="scn-seg-row">
          <div class="scn-seg" role="tablist">
            <button class="scn-seg-btn ${isPlans ? 'is-active' : ''}" data-to-group="plans">Succession Plans <span class="scn-seg-count">${d.plans.length}</span></button>
            <button class="scn-seg-btn ${isPlans ? '' : 'is-active'}" data-to-group="pools">Succession Pools <span class="scn-seg-count">${d.pools.length}</span></button>
          </div>
          <div class="scn-add-wrap">
            <button class="scn-add-btn" id="scn-to-add" aria-haspopup="menu">${I.plus}<span>Nominate To</span> ${I.chevD}</button>
            <div class="scn-menu" id="scn-to-add-menu" role="menu">
              <button class="scn-menu-item" role="menuitem" data-to-add="plan"><span>Succession Plan</span></button>
              <button class="scn-menu-item" role="menuitem" data-to-add="pool"><span>Succession Pool</span></button>
            </div>
          </div>
        </div>
        ${all.length ? `<div class="scn-tools-row">
          <div class="scn-searchwrap">${I.search}<input class="scn-search" id="scn-search" placeholder="Search by name or ID" aria-label="Search ${isPlans ? 'succession plans' : 'succession pools'}" value="${esc(_query)}"></div>
        </div>` : ''}
      </div>
      <div class="scn-body" id="scn-list">
        <div class="scn-tbl ${isPlans ? 'scn-tbl--to-plans' : 'scn-tbl--to-pools'}" role="table" aria-label="${isPlans ? 'Succession plans' : 'Succession pools'}">
          <div class="scn-tscroll">
            <div class="scn-tr scn-thead" role="row">${head}</div>
            <div class="scn-tbody" role="rowgroup">${rows.length ? rows.map(isPlans ? planRow : poolRow).join('') : (all.length ? noMatch : empty)}</div>
          </div>
          ${found.length ? pagerHTML(found.length, _toPage, isPlans ? 'succession plans' : 'succession pools') : ''}
        </div>
      </div>`;

    host.querySelectorAll('[data-to-group]').forEach(b => b.addEventListener('click', () => { if (_toGroup !== b.dataset.toGroup) { _query = ''; _toPage = 1; } _toGroup = b.dataset.toGroup; renderTab(); }));
    const search = host.querySelector('#scn-search');
    if (search) search.addEventListener('input', e => {
      _query = e.target.value; _toPage = 1; const pos = e.target.selectionStart;
      renderTab();   // re-render, then put the caret back where it was
      const s2 = document.getElementById('scn-search'); if (s2) { s2.focus(); s2.setSelectionRange(pos, pos); }
    });
    wireEmpty(host, {
      addTo: () => openAddToSuccession(isPlans ? 'plan' : 'pool'),
      clear: () => { _query = ''; _toPage = 1; renderTab(); const s2 = document.getElementById('scn-search'); if (s2) s2.focus(); },
    });
    wirePager(host, n => { _toPage = n; renderTab(); document.getElementById('scn-list').scrollTop = 0; }, () => { _toPage = 1; renderTab(); });
    const toAdd = host.querySelector('#scn-to-add'), toMenu = host.querySelector('#scn-to-add-menu');
    toAdd.addEventListener('click', e => { e.stopPropagation(); closeCardMenus(); toMenu.classList.toggle('is-open'); });
    toMenu.querySelectorAll('[data-to-add]').forEach(b => b.addEventListener('click', () => { toMenu.classList.remove('is-open'); openAddToSuccession(b.dataset.toAdd); }));
    host.querySelectorAll('.scn-trow').forEach(el => {
      const r = rows.find(x => x.key === el.dataset.key); if (!r) return;
      const nm = el.querySelector('a.scn-td-name');
      if (nm) {
        nm.addEventListener('click', e => { e.stopPropagation(); openPlanDetail(r); });
        nm.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); openPlanDetail(r); } });
      }
      el.querySelector('.scn-tbl-edit').addEventListener('click', e => { e.stopPropagation(); closeCardMenus(); editSuccessorTo(r); });
      const kb = el.querySelector('.scn-card-kebab-wrap .scn-card-kebab');
      kb.addEventListener('click', e => {
        e.stopPropagation();
        // Pending nominations: only Nomination Details (removing happens via Delete nomination there)
        showRowMenu(kb, r.key, isPend(r)
          ? `<button class="scn-menu-item" data-act="flow"><span>Nomination Details</span></button>`
          : `${r.kind === 'pool' ? `<button class="scn-menu-item" data-act="graduate"><span>Graduate</span></button><div class="scn-menu-divider"></div>` : ''}
          <button class="scn-menu-item is-destructive" data-act="remove"><span>${r.kind === 'pool' ? 'Remove from Pool' : 'Remove from Plan'}</span></button>`, act => {
          if (act === 'flow') openApprovalFlow(r);
          else if (act === 'graduate') confirmSuccessorToGraduate(r);
          else if (act === 'remove') confirmSuccessorToRemove(r);
        });
      });
    });
    const ts = host.querySelector('.scn-tscroll');
    if (ts) ts.addEventListener('scroll', syncTableX, { passive: true });
    syncTableX(); requestAnimationFrame(syncTableX);
    bindTips(host);
  }

  /* Searchable / plain SDS dropdown for the Add to Succession slide.
     opts: [{ val, label, sub?, cat? }] — cat renders Category Single headings */
  function ddHTML(id, labelId, opts, searchPh, emptyText, placeholder = 'Select') {
    let cat = null;
    const rows = opts.map(o => {
      const head = o.cat && o.cat !== cat ? `<div class="scn-dd-cat" data-cat="${esc(o.cat)}">${esc(o.cat)}</div>` : '';
      cat = o.cat || cat;
      return head + `<button type="button" class="scn-dd-opt" role="option" data-val="${esc(o.val)}" data-label="${esc(o.label)}" ${o.cat ? `data-cat="${esc(o.cat)}"` : ''} aria-selected="false">
          ${o.sub || o.subHtml ? `<span class="scn-dd-opt-txt"><span>${esc(o.label)}</span><span class="scn-dd-opt-sub">${o.subHtml || esc(o.sub)}</span></span>` : `<span>${esc(o.label)}</span>`}<span class="scn-dd-check">${I.check}</span>
        </button>`;
    }).join('');
    return `<div class="scn-dd" id="${id}">
        <button type="button" class="scn-dd-trigger" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="${labelId}" aria-required="true">
          <span class="scn-dd-value scn-dd-ph">${esc(placeholder)}</span><span class="scn-dd-chev">${I.chevD}</span>
        </button>
        <div class="scn-dd-menu" role="listbox" aria-labelledby="${labelId}" hidden>
          ${searchPh ? `<div class="scn-dd-search"><input type="text" placeholder="${esc(searchPh)}" autocomplete="off" aria-label="${esc(searchPh)}">${I.search}</div>` : ''}
          ${rows || `<div class="scn-dd-noresults">${esc(emptyText || 'No options')}</div>`}
        </div>
      </div>`;
  }
  function wireDd(dd, onPick) {
    const trigger = dd.querySelector('.scn-dd-trigger'), menu = dd.querySelector('.scn-dd-menu');
    const search = dd.querySelector('.scn-dd-search input'), valueEl = dd.querySelector('.scn-dd-value');
    const onDoc = e => { if (!dd.isConnected) { document.removeEventListener('click', onDoc); return; } if (!dd.contains(e.target)) closeMenu(); };
    function openMenu() { menu.hidden = false; dd.classList.add('is-open'); trigger.setAttribute('aria-expanded', 'true'); setTimeout(() => { document.addEventListener('click', onDoc); if (search) search.focus(); }, 0); }
    function closeMenu() { menu.hidden = true; dd.classList.remove('is-open'); trigger.setAttribute('aria-expanded', 'false'); document.removeEventListener('click', onDoc); }
    trigger.addEventListener('click', e => { e.stopPropagation(); menu.hidden ? openMenu() : closeMenu(); });
    if (search) {
      search.addEventListener('click', e => e.stopPropagation());
      search.addEventListener('input', () => {
        const q = search.value.trim().toLowerCase(); let any = false;
        menu.querySelectorAll('.scn-dd-opt').forEach(o => { const hit = o.textContent.toLowerCase().includes(q); o.style.display = hit ? '' : 'none'; if (hit) any = true; });
        menu.querySelectorAll('.scn-dd-cat').forEach(c => { c.style.display = [...menu.querySelectorAll(`.scn-dd-opt[data-cat="${c.dataset.cat}"]`)].some(o => o.style.display !== 'none') ? '' : 'none'; });
        let nr = menu.querySelector('.scn-dd-noresults.is-search');
        if (!any) { if (!nr) { nr = document.createElement('div'); nr.className = 'scn-dd-noresults is-search'; nr.textContent = 'No matches'; menu.appendChild(nr); } }
        else if (nr) nr.remove();
      });
    }
    menu.querySelectorAll('.scn-dd-opt').forEach(opt => opt.addEventListener('click', () => {
      menu.querySelectorAll('.scn-dd-opt').forEach(o => { const on = o === opt; o.classList.toggle('is-selected', on); o.setAttribute('aria-selected', String(on)); });
      valueEl.textContent = opt.dataset.label; valueEl.classList.remove('scn-dd-ph');
      dd.closest('.scn-field').classList.remove('has-error');
      closeMenu(); onPick(opt.dataset.val);
    }));
  }

  /* Some employees' plans are outside the user's access (seeded per plan owner) — explained in an SDS Error alert,
     Informative Multiple type: icon · "Errors identified" · count pager, then error name · code · message · Resolution Steps */
  function planAccessBlock(owner) { return seeded(hash(owner.id + ':' + _emp.id + ':access'))() < 0.3; }
  function planBlockHTML(owner, nominate) {
    const verb = nominate ? 'nominate' : 'add';
    const who = [`${_emp.name} (${_emp.id})`, _emp.role, _emp.function || _emp.dept].filter(Boolean).join(' - ');
    return `<div class="scn-alert scn-alert--error scn-alert--multi" role="alert">
        <div class="scn-alert-head">
          <span class="scn-alert-ic">${I.errCircle}</span>
          <span class="scn-alert-title">Errors identified</span>
          <span class="scn-alert-pager" aria-label="Error 1 of 1">
            <button type="button" class="scn-alert-pg" aria-label="Previous error" disabled>${I.chevL}</button>
            <span class="scn-alert-count"><b>1</b>/1</span>
            <button type="button" class="scn-alert-pg" aria-label="Next error" disabled>${I.chevR}</button>
          </span>
        </div>
        <div class="scn-alert-content">
          <div class="scn-alert-name">Cannot ${verb} to selected plan</div>
          <div class="scn-alert-code">SP-05</div>
          <div class="scn-alert-body">You don't have access to ${verb} ${esc(who)} to ${esc(owner.name)}'s plan</div>
          <button type="button" class="scn-alert-link" aria-expanded="false">Resolution Steps</button>
          <div class="scn-alert-steps" hidden>Ask your HR admin for access to ${esc(owner.name)}'s plan, then try again.</div>
        </div>
      </div>`;
  }

  /* Initiator form — the workflow's custom questions, filled by whoever nominates someone to a succession plan or pool */
  function initiatorFormHTML() {
    const cbx = `<span class="scn-cbx"><span class="scn-cbx-box">${I.check}<i class="scn-cbx-bar"></i></span></span>`;
    return `<div class="scn-init">
      <div class="scn-dsection-title">Initiator form</div>
      <div class="scn-form">
        <div class="scn-field" data-init="purpose">
          <label class="scn-flabel" for="scn-init-purpose">Explain the purpose of this nomination</label>
          <input type="text" class="scn-tin" id="scn-init-purpose" placeholder="Enter here" autocomplete="off" aria-required="true">
          <div class="scn-ferr" role="alert">${I.errCircle}<span>This is a required field</span></div>
        </div>
        <div class="scn-field">
          <label class="scn-flabel" for="scn-init-date">Select the date the readiness was assessed <span class="scn-fopt">(optional)</span></label>
          <div class="scn-tin-wrap">
            <input type="text" class="scn-tin scn-tin--date" id="scn-init-date" placeholder="DD-MM-YYYY" readonly>
            <span class="scn-tin-ic">${I.cal}</span>
            <input type="date" class="scn-tin-native" id="scn-init-date-native" tabindex="-1" aria-hidden="true">
          </div>
        </div>
        <div class="scn-field">
          <div class="scn-flabel" id="scn-init-consent-lbl">Provide consent to submit this nomination for approval <span class="scn-fopt">(optional)</span></div>
          <span class="scn-init-consent" role="checkbox" aria-checked="false" tabindex="0" aria-labelledby="scn-init-consent-lbl scn-init-consent-txt">${cbx}<span id="scn-init-consent-txt">Yes, I am providing my consent</span></span>
        </div>
      </div>
    </div>`;
  }
  function wireInitiatorForm(host, draft) {
    const purpose = host.querySelector('#scn-init-purpose'), dateTxt = host.querySelector('#scn-init-date'), dateNat = host.querySelector('#scn-init-date-native');
    const consent = host.querySelector('.scn-init-consent'), pf = purpose.closest('.scn-field');
    purpose.addEventListener('input', () => { draft.purpose = purpose.value; if (purpose.value.trim()) pf.classList.remove('has-error'); });
    const openPicker = () => { try { dateNat.showPicker(); } catch (e) { dateNat.focus(); dateNat.click(); } };
    dateTxt.addEventListener('click', openPicker);
    host.querySelector('.scn-tin-ic').addEventListener('click', openPicker);
    dateTxt.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPicker(); } });
    dateNat.addEventListener('change', () => { if (!dateNat.value) return; const [y, m, d] = dateNat.value.split('-').map(Number); draft.assessedOn = new Date(y, m - 1, d); dateTxt.value = fmtDMY(draft.assessedOn); });
    const flip = () => { draft.consent = !draft.consent; consent.setAttribute('aria-checked', String(!!draft.consent)); };
    consent.addEventListener('click', flip);
    consent.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); } });
    return { validate: () => { const ok = !!(draft.purpose || '').trim(); pf.classList.toggle('has-error', !ok); if (!ok) purpose.focus(); return ok; } };
  }

  /* Add to Succession (or Nominate): pick a plan / pool this employee is eligible for and not already in, set readiness */
  function openAddToSuccession(kind) {
    const isPlan = kind === 'plan', nominate = _access === 'nominate';
    const me = _emp.id, d = successorToData();
    let opts;
    if (isPlan) {
      const inPlan = new Set(d.plans.map(r => r.key)), seen = new Set(), people = [];
      pool().forEach(o => { if (o.id === me || seen.has(o.id) || inPlan.has(o.id)) return; seen.add(o.id); people.push(o); });
      people.sort((a, b) => a.name.localeCompare(b.name));
      opts = people.map(o => ({ val: o.id, label: o.name, sub: `${o.id} · ${o.role || ''}`, cat: 'Employees' }))
        .concat(POSITIONS.filter(pos => !inPlan.has(pos.key)).map(pos => ({ val: pos.key, label: pos.title, sub: `${pos.key} · Position`, cat: 'Positions' })));
    } else {
      const inPool = new Set(d.pools.map(r => r.name)), names = new Set();
      pool().forEach(o => { if (o.id !== me) rolePoolsOf(o).forEach(n => { if (!inPool.has(n)) names.add(n); }); });
      // Each pool shows its size: pool members · roles that feed it (plans whose owners hold this pool)
      const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
      opts = [...names].sort().map(n => {
        const owners = pool().filter(o => rolePoolsOf(o).includes(n)), members = new Set(), roles = new Set();
        owners.forEach(o => { if (o.role) roles.add(o.role); planFor(o).roleSuccessors.forEach(x => { if (poolFor(o, x) === n) members.add(x.id); }); });
        return { val: n, label: n, subHtml: `<span>${plural(members.size, 'pool member', 'pool members')}</span><span class="scn-dd-opt-sep" aria-hidden="true"></span><span>${plural(roles.size, 'role', 'roles')}</span>` };
      });
    }
    const noun = isPlan ? 'succession plan' : 'succession pool';
    const slide = document.getElementById('scn-slide');
    slide.innerHTML = `
      <div class="scn-slide-head">
        <button class="scn-ic" id="scn-at-back" aria-label="Back">${I.back}</button>
        <div class="scn-slide-title">${nominate ? `Nominate for ${noun}` : `Add to ${noun}`}</div>
      </div>
      <div class="scn-slide-body">
        <div class="scn-rd-person">
          <div class="scn-av-img scn-rd-av" style="background-image:url(${avatarUrl(_emp)})"></div>
          <div style="min-width:0;"><div class="scn-rd-pname">${esc(_emp.name)}</div><div class="scn-rd-psub">${esc(_emp.id)} · ${esc(_emp.role || '')}</div></div>
          <div class="scn-rd-rank" id="scn-at-rank" hidden><div class="scn-rd-rank-k">Rank</div><div class="scn-rd-rank-v"></div></div>
        </div>
        <div class="scn-form">
          <div class="scn-field">
            <label class="scn-flabel" id="scn-at-target-lbl">${isPlan ? 'Succession plan' : 'Succession pool'}</label>
            ${ddHTML('scn-at-target', 'scn-at-target-lbl', opts, isPlan ? 'Search by employee name or ID' : 'Search pools', isPlan ? 'No eligible plans' : 'No eligible pools', isPlan ? 'Search by employee name or ID' : 'Select')}
            <div class="scn-ferr" role="alert">${I.errCircle}<span>Select a ${noun}</span></div>
            <div id="scn-at-block" class="scn-at-block" hidden></div>
          </div>
        </div>
        <div id="scn-at-form" class="scn-at-form"></div>
      </div>
      <div class="scn-foot">
        <button class="scn-btn-primary" id="scn-at-confirm">Nominate</button>
      </div>`;
    let target = '', form = null, blocked = false, initForm = null;
    const draft = newDraft();          // kept if the user switches plan / pool
    const blockBox = slide.querySelector('#scn-at-block'), formHost = slide.querySelector('#scn-at-form');
    const rankBox = slide.querySelector('#scn-at-rank');
    // Same successor fields as Add successor, shown once a plan / pool is picked
    const showForm = () => {
      if (form) return;
      const host = slide.querySelector('#scn-at-form');
      host.innerHTML = successorFormHTML(draft, isPlan ? {} : { rolePool: true }) + initiatorFormHTML();
      form = wireSuccessorForm(host, draft);
      initForm = wireInitiatorForm(host, draft);
    };
    const done = () => { if (form) form.cleanup(); closeSlide(); };
    const nextRank = val => {
      const owner = pool().find(o => o.id === val);
      if (owner) return planFor(owner).successors.length + 1;
      const pos = POSITIONS.find(x => x.key === val); return pos ? positionCount(pos) + 1 : null;
    };
    wireDd(slide.querySelector('#scn-at-target'), val => {
      target = val;
      const owner = isPlan ? pool().find(o => o.id === val) : null;
      blocked = owner ? planAccessBlock(owner) : false;
      // No access → explain why below the field; hide rank and the successor fields until an allowed plan is picked
      blockBox.hidden = !blocked; blockBox.innerHTML = blocked ? planBlockHTML(owner, nominate) : '';
      const link = blockBox.querySelector('.scn-alert-link');
      if (link) link.addEventListener('click', () => { const steps = blockBox.querySelector('.scn-alert-steps'); steps.hidden = !steps.hidden; link.setAttribute('aria-expanded', String(!steps.hidden)); });
      formHost.hidden = !!blocked;
      if (isPlan) { rankBox.hidden = !!blocked; if (!blocked) rankBox.querySelector('.scn-rd-rank-v').textContent = nextRank(val); }   // next available rank
      if (!blocked) showForm();
    });
    slide.querySelector('#scn-at-back').addEventListener('click', done);
    slide.querySelector('#scn-at-confirm').addEventListener('click', () => {
      slide.querySelector('#scn-at-target').closest('.scn-field').classList.toggle('has-error', !target);
      if (blocked) { blockBox.querySelector('.scn-alert').scrollIntoView({ block: 'nearest' }); return; }   // the alert already says why
      if (!target) return;
      const okFields = form.validate(), okInit = initForm ? initForm.validate() : true;
      if (!okFields || !okInit) return;
      const status = nominate ? 'nominated' : 'approved';
      const entry = rank => Object.assign(member(_emp, rank, seeded(hash(target + ':' + me + ':add'))), isPlan
        ? { readiness: draft.readiness, visSuccessor: draft.visSuccessor, visEmployee: draft.visEmployee, notes: draft.notes,
            learningItems: draft.learnings.map(x => ({ ...x })), learnings: draft.learnings.length,
            initiator: { purpose: draft.purpose.trim(), assessedOn: draft.assessedOn || null, consent: !!draft.consent } }
        : { readiness: draft.readiness, visPool: draft.visPool, learningItems: [], learnings: 0,
            initiator: { purpose: draft.purpose.trim(), assessedOn: draft.assessedOn || null, consent: !!draft.consent } },
        { toStatus: status, source: 'Manual', addedOn: today(), updatedOn: today() });
      const verb = nominate ? `Nominated ${_emp.name}` : `Added ${_emp.name}`;
      let label;
      if (isPlan) {
        const owner = pool().find(o => o.id === target);
        if (owner) {
          const p = planFor(owner), m = entry(p.successors.length + 1);
          p.successors.push(m);
          logTo(p)('add', `${verb} as a successor`, `Rank ${m.rank}`, me);
          label = `${owner.name}’s plan`;
        } else {
          const pos = POSITIONS.find(x => x.key === target), total = positionCount(pos) + 1;
          posPlansFor(_emp).push({ kind: 'position', key: pos.key, title: pos.title, total, status, history: [], m: entry(total) });
          label = `the ${pos.title} position`;
        }
      } else {
        // A pool lives on the plans of employees in that role: file the entry on the first such plan that doesn't hold this employee
        const host = pool().find(o => o.id !== me && rolePoolsOf(o).includes(target) && !planFor(o).roleSuccessors.some(x => x.id === me));
        if (!host) { toast('Unable to add to this pool temporarily. Retry in some time.', 'error'); return; }
        const p = planFor(host), m = entry(null);
        m.pool = target;
        p.roleSuccessors.push(m);
        logTo(p)('add', `${verb} to the role pool`, '', me);
        label = `the ${target}`;
      }
      _toGroup = isPlan ? 'plans' : 'pools';
      done(); renderTab();
      toast(`${_emp.name} ${nominate ? 'nominated for' : 'added to'} ${isPlan ? 'plan' : 'pool'}`, 'success');
    });
    slide.classList.add('is-open');
  }

  // "Hayato Sato’s plan" · "the Director, Engineering position" · "the Staff Engineer Pool"
  function toLabel(r) { return r.kind === 'person' ? `${r.owner.name}’s plan` : (r.kind === 'position' ? `the ${r.title} position` : `the ${r.name}`); }

  function editSuccessorTo(r, onBack) {
    if (r.kind === 'pool') {
      openEditSlide(r.refs[0].m, {
        context: { label: 'Succession pool', value: r.name },
        rolePool: true,
        onSave: draft => { r.refs.forEach(ref => applyPoolDraft(ref.m, draft, logTo(ref.plan))); renderTab(); }
      });
    } else {
      openEditSlide(r.m, {
        rank: r.m.rank,
        context: { label: 'Succession plan', value: r.kind === 'person' ? `${r.owner.name} (${r.owner.id})` : `${r.title} (${r.key})` },
        onSave: draft => { applyDraft(r.m, draft, logTo(r.kind === 'person' ? r.plan : r)); renderTab(); },
        onBack
      });
    }
  }

  /* Succession plan details (Successor To › Succession Plans › plan owner's name):
     a "Successor to" card for the plan owner (who, their own succession numbers, link to their talent profile),
     then the same Successor details body, for the open employee as a successor in that plan. */
  function openPlanDetail(r) {
    if (r.kind !== 'person') return;
    const o = r.owner, slide = document.getElementById('scn-slide');
    const op = planFor(o);
    const oSuccTo = pool().filter(x => x.id !== o.id && planFor(x).successors.some(s => s.id === o.id)).length;
    const oBox = member(o, null, seeded(hash(o.id + ':box'))).box;
    const cell = (k, v) => `<div class="scn-dcell"><div class="scn-dcell-k">${k}</div><div class="scn-dcell-v">${v}</div></div>`;
    slide.innerHTML = `
      <div class="scn-slide-head">
        <button class="scn-ic" id="scn-pd-back" aria-label="Back">${I.back}</button>
        <div class="scn-slide-title">Succession plan details</div>
      </div>
      <div class="scn-slide-body scn-pd-body">
        <div class="scn-dsection-title">Successor to</div>
        <div class="scn-sto-card">
          <div class="scn-sto-head">
            <div class="scn-av-img scn-sto-av" style="background-image:url(${avatarUrl(o)})"></div>
            <div class="scn-sto-id">
              <div class="scn-sto-name">${esc(o.name)}</div>
              <div class="scn-dsub">${esc(o.id)} · ${esc(o.role || '')}${o.function || o.dept ? ' · ' + esc(o.function || o.dept) : ''}</div>
            </div>
            <button type="button" class="scn-btn-secondary" id="scn-sto-tp">${I.extLink}<span>View talent profile</span></button>
          </div>
          <div class="scn-sto-grid">
            ${cell('9-box', esc(boxLabel(oBox)))}${cell('Successors', op.successors.length)}${cell('Role successors', op.roleSuccessors.length)}${cell('Successor to', oSuccTo)}
          </div>
        </div>
        <div class="scn-ddivider"></div>
        <div class="scn-dsection-title scn-sto-next">Successor details</div>
        ${detailBodyHTML(r.m, false, { rank: r.m.rank, total: r.plan.successors.length, noDivider: true, noDetailsTitle: true })}
      </div>
      <div class="scn-foot">
        <button class="scn-btn-tertiary" id="scn-pd-remove">${I.trash}<span>Remove from plan</span></button>
        <button class="scn-btn-primary" id="scn-pd-edit">Edit</button>
      </div>`;
    slide.querySelector('#scn-pd-back').addEventListener('click', closeSlide);
    slide.querySelector('#scn-sto-tp').addEventListener('click', () => viewTalentProfile(o.id));
    slide.querySelector('#scn-pd-edit').addEventListener('click', () => editSuccessorTo(r, () => openPlanDetail(r)));
    slide.querySelector('#scn-pd-remove').addEventListener('click', () => confirmSuccessorToRemove(r));
    wireDetailBody(slide, r.m);
    slide.classList.add('is-open');
  }

  // Take the open employee out of a plan / pool; person plans close the rank gap
  function leaveSuccessorTo(r, kind) {
    const me = _emp.id, name = _emp.name;
    // Drop every entry for this employee (duplicates in the host list can seed one twice); true if any left
    const drop = list => { let n = 0; for (let i = list.length - 1; i >= 0; i--) if (list[i].id === me) { list.splice(i, 1); n++; } return n > 0; };
    if (r.kind === 'person') {
      const was = r.m.rank;
      if (drop(r.plan.successors)) { r.plan.successors.forEach((x, k) => x.rank = k + 1); logTo(r.plan)(kind, `Removed ${name} from the plan`, `Was rank ${was}`, me); }
    } else if (r.kind === 'position') {
      const list = posPlansFor(_emp), i = list.indexOf(r); if (i >= 0) list.splice(i, 1);
    } else {
      r.refs.forEach(ref => {
        if (drop(ref.plan.roleSuccessors)) logTo(ref.plan)(kind, kind === 'graduate' ? `Graduated ${name}` : `Removed ${name} from the role pool`, '', me);
      });
    }
  }

  /* Approval flow — stages of the pending approval for a Successor To row (seeded, stable per row) */
  const APPROVAL_STAGES = ['Employee Themselves, Admin, HRBP', 'Employee Themselves, L2 Manager, Admin', 'Employee Themselves, Manager, Admin'];
  function approvalFlow(r) {
    const rnd = seeded(hash(r.key + ':' + _emp.id + ':flow'));
    rnd(); const done = 1;                                          // first stage approved, second pending, third not started
    const people = pool().filter(e => e.id !== _emp.id);
    const p2 = n => String(n).padStart(2, '0');
    const stamp = d => `${fmtDMY(d)} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
    let t = new Date(2026, 11, 22 - done * 3, 9 + Math.floor(rnd() * 8), Math.floor(rnd() * 60));
    const parse = str => { const [d, hm] = str.split(' '), [dd, mm, yy] = d.split('-').map(Number), [h, mi] = hm.split(':').map(Number); return new Date(yy, mm - 1, dd, h, mi); };
    const flow = APPROVAL_STAGES.map((role, i) => {
      if (i < done) {
        const by = people[Math.floor(rnd() * people.length)], trig = new Date(t), comp = new Date(t.getTime() + (1 + Math.floor(rnd() * 2)) * 86400000 + Math.floor(rnd() * 5) * 3600000);
        t = comp;
        return { role, by: by ? by.name : 'Admin', status: 'approved', trigger: stamp(trig), completed: stamp(comp) };
      }
      if (i === done) return { role, by: '', status: 'pending', trigger: stamp(t), completed: '', act: true };
      return { role, by: '', status: '', trigger: '', completed: '' };
    });
    // Showcase: one nomination was rejected at the second stage, then resubmitted — that stage is pending again
    if (_emp.id === TP_SHOWCASE_ID && r.kind === 'person' && /Beatrice Costa/.test(r.owner && r.owner.name || '')) {
      const pend = flow[done], trig = parse(pend.trigger), comp = new Date(trig.getTime() + 86400000 + 3 * 3600000);
      const by = people.filter(e => e.name !== flow[0].by)[Math.floor(rnd() * (people.length - 1))];
      pend.trigger = stamp(new Date(comp.getTime() + 2 * 3600000));
      flow.splice(done, 0, { role: pend.role, by: by ? by.name : 'Admin', status: 'rejected', trigger: stamp(trig), completed: stamp(comp) });
    }
    return flow;
  }
  /* Nomination Details (nested panel) — who nominated whom, when, to what; the initiator form answers and the approval flow */
  function nominationInfo(r) {
    const m = r.m || (r.refs && r.refs[0] && r.refs[0].m) || {};
    const rnd = seeded(hash(r.key + ':' + _emp.id + ':nom'));
    const people = pool().filter(e => e.id !== _emp.id);
    const by = people[Math.floor(rnd() * people.length)] || { name: 'Admin', id: '' };
    const first = approvalFlow(r)[0].trigger || '';          // the nomination starts the approval flow
    const init = m.initiator || {
      purpose: ['Consistently exceeds expectations and is ready for broader scope', 'Strong fit for the next role based on the last two review cycles', 'Shows the leadership range this plan needs'][Math.floor(rnd() * 3)],
      assessedOn: new Date(2026, 10, 1 + Math.floor(rnd() * 28)), consent: true
    };
    return { m, by, initiated: first.replace(' ', ' | '), init };
  }
  function openApprovalFlow(r) {
    const dash = '<span class="scn-af-empty">—</span>';
    const flow = approvalFlow(r), info = nominationInfo(r), isTalent = r.kind === 'talent', isPool = r.kind === 'pool' || isTalent;
    const latest = [...flow].reverse().find(st => st.completed || st.trigger);
    const target = r.kind === 'person' ? `${r.owner.name}’s plan` : (r.kind === 'position' ? r.title : r.name);
    const cell = (k, v) => `<div class="scn-dcell"><div class="scn-dcell-k">${k}</div><div class="scn-dcell-v">${v}</div></div>`;
    const rows = flow.map((st, i) => `<div class="scn-tr scn-trow" role="row">
        <div class="scn-td">${esc(st.role)}</div>
        <div class="scn-td">${st.by ? esc(st.by) : dash}</div>
        <div class="scn-td">${st.status ? stag(st.status) : dash}</div>
        <div class="scn-td">${st.trigger || dash}</div>
        <div class="scn-td">${st.completed || dash}</div>
        <div class="scn-td">${st.act ? '<button type="button" class="scn-btn-secondary scn-af-act" data-af-act>Act</button>'
          : (st.completed ? `<button type="button" class="scn-btn-link scn-af-view" data-af-view="${i}">View</button>` : dash)}</div>
      </div>`).join('');
    const sec = (key, title, body) => `<section class="scn-nd-sec" data-sec="${key}" aria-labelledby="scn-nd-${key}">
        <h3 class="scn-nd-sec-title" id="scn-nd-${key}">${title}</h3>
        <div class="scn-nd-sec-body">${body}</div>
      </section>`;
    // Initiator Form — SDS Standalone accordion, collapsed by default
    const accSec = (key, title, body) => `<section class="scn-nd-sec scn-nd-acc" data-sec="${key}">
        <button type="button" class="scn-nd-acc-head" id="scn-nd-${key}" aria-expanded="false" aria-controls="scn-nd-${key}-body">
          <span class="scn-nd-acc-title">${title}</span><span class="scn-nd-acc-chev" aria-hidden="true">${I.chevD}</span>
        </button>
        <div class="scn-nd-acc-body" id="scn-nd-${key}-body" role="region" aria-labelledby="scn-nd-${key}" hidden>${body}</div>
      </section>`;
    const initBody = `<div class="scn-nd-qa">
        ${cell('Explain the purpose of this nomination', esc(info.init.purpose))}
        ${cell('Date the readiness was assessed', info.init.assessedOn ? fmtDMY(new Date(info.init.assessedOn)) : '—')}
        ${cell('Consent to submit this nomination for approval', info.init.consent ? 'Yes, I am providing my consent' : '—')}
      </div>`;
    const flowBody = `<div class="scn-tbl scn-tbl--af" role="table" aria-label="Approval flow">
        <div class="scn-tscroll">
          <div class="scn-tr scn-thead" role="row"><div class="scn-th">Approval role</div><div class="scn-th">Action taken by</div><div class="scn-th">Approval status</div><div class="scn-th">Trigger date</div><div class="scn-th">Completion date</div><div class="scn-th">Approval form</div></div>
          <div class="scn-tbody" role="rowgroup">${rows}</div>
        </div>
      </div>`;
    const nest = document.getElementById('scn-nest');
    nest.innerHTML = `
      <div class="scn-slide-head">
        <button class="scn-ic" id="scn-nest-back" aria-label="Back">${I.back}</button>
        <div class="scn-slide-title" id="scn-nest-title">Nomination Details</div>
      </div>
      <div class="scn-slide-body scn-nd-body">
        <div class="scn-dgrid">
          ${cell('Nominated by', esc(info.by.name))}
          ${cell('Initiated on', info.initiated)}
          ${cell('Status', stag(r.status))}
          ${cell('Nominee', `${esc(_emp.name)} (${esc(_emp.id)})`)}
          ${cell('Latest action date', latest ? esc((latest.completed || latest.trigger).split(' ')[0]) : '—')}
          ${cell(isTalent ? 'Talent pool' : (isPool ? 'Succession pool' : 'Succession plan'), esc(target))}
          ${cell('Pool type', isTalent ? 'Talent Pool' : (isPool ? 'Succession Pool' : 'Succession Plan'))}
          ${cell('Readiness', info.m.readiness ? chip(info.m.readiness) : '—')}
        </div>
        ${accSec('init', 'Initiator Form', initBody)}
        ${sec('flow', 'Approval Flow', flowBody)}
      </div>
      <div class="scn-foot"><button type="button" class="scn-btn-secondary" id="scn-nd-del">Delete nomination</button></div>`;
    nest.setAttribute('aria-labelledby', 'scn-nest-title');
    nest.querySelector('#scn-nest-back').addEventListener('click', () => closeNest());
    nest.querySelectorAll('.scn-nd-acc-head').forEach(h => h.addEventListener('click', () => {
      const open = h.getAttribute('aria-expanded') !== 'true';
      h.setAttribute('aria-expanded', String(open));
      h.closest('.scn-nd-acc').classList.toggle('is-open', open);
      document.getElementById(h.getAttribute('aria-controls')).hidden = !open;
    }));
    const act = nest.querySelector('[data-af-act]');
    // Acting on an approval happens in the product's existing Act panel — the prototype only points to it
    if (act) act.addEventListener('click', () => openModal(`
      <div class="scn-modal-head">
        <div class="scn-modal-title" id="scn-modal-title">Act on Nomination</div>
        <button class="scn-modal-x" data-close aria-label="Close">${I.close}</button>
      </div>
      <div class="scn-modal-body">Opens the existing Act panel for this nomination.</div>
      <div class="scn-modal-foot"><button class="scn-btn-primary" data-close>Close</button></div>`));
    // Viewing a completed approval happens in the product's existing view panel — the prototype only points to it
    nest.querySelectorAll('[data-af-view]').forEach(b => b.addEventListener('click', () => openModal(`
      <div class="scn-modal-head">
        <div class="scn-modal-title" id="scn-modal-title">View Approval Form</div>
        <button class="scn-modal-x" data-close aria-label="Close">${I.close}</button>
      </div>
      <div class="scn-modal-body">Opens the existing view panel for this approval.</div>
      <div class="scn-modal-foot"><button class="scn-btn-primary" data-close>Close</button></div>`)));
    nest.querySelector('#scn-nd-del').addEventListener('click', () => {
      openModal(`
        <div class="scn-modal-head">
          <div class="scn-modal-title" id="scn-modal-title">Delete Nomination?</div>
          <button class="scn-modal-x" data-close aria-label="Close">${I.close}</button>
        </div>
        <div class="scn-modal-body">${esc(_emp.name)}’s nomination to ${esc(target)} will be withdrawn and its approval flow will stop. You can nominate them again later.</div>
        <div class="scn-modal-foot"><button class="scn-btn-secondary" data-close>Cancel</button><button class="scn-btn-primary" data-confirm>Delete nomination</button></div>`);
      document.querySelector('#scn-modal [data-confirm]').addEventListener('click', () => {
        if (isTalent) { const list = talentPoolsFor(_emp), i = list.indexOf(r); if (i >= 0) list.splice(i, 1); }
        else leaveSuccessorTo(r, 'remove');
        closeModal(); closeNest(true); renderTab();
        toast('Nomination deleted', 'success');
      });
    });
    bindTips(nest);
    requestAnimationFrame(() => { nest.classList.add('is-open'); setTimeout(() => nest.querySelector('#scn-nest-back').focus(), 260); });
  }

  function confirmSuccessorToRemove(r) {
    const pool_ = r.kind === 'pool';
    const body = r.kind === 'person'
      ? `${esc(_emp.name)} will no longer be a successor for ${esc(r.owner.name)}.${r.m.rank < r.total ? ' Successors ranked below move up 1 rank.' : ''}`
      : (r.kind === 'position'
        ? `${esc(_emp.name)} will no longer be a successor for the ${esc(r.title)} position.`
        : `${esc(_emp.name)} will leave the ${esc(r.name)}.`);
    openModal(`
      <div class="scn-modal-head">
        <div class="scn-modal-title" id="scn-modal-title">Remove from ${pool_ ? 'Succession Pool' : 'Succession Plan'}?</div>
        <button class="scn-modal-x" data-close aria-label="Close">${I.close}</button>
      </div>
      <div class="scn-modal-body">${body} You can add them again later.</div>
      <div class="scn-modal-foot"><button class="scn-btn-secondary" data-close>Cancel</button><button class="scn-btn-primary" data-confirm>${pool_ ? 'Remove from pool' : 'Remove from plan'}</button></div>`);
    document.querySelector('#scn-modal [data-confirm]').addEventListener('click', () => {
      leaveSuccessorTo(r, 'remove');
      closeModal(); closeSlide(true); renderTab();
      toast(`${_emp.name} removed from ${pool_ ? 'pool' : 'plan'}`, 'success');
    });
  }

  function confirmSuccessorToGraduate(r) {
    if (r.kind !== 'pool') return;
    openModal(`
      <div class="scn-modal-head">
        <div class="scn-modal-title" id="scn-modal-title">Graduate from Succession Pool?</div>
        <button class="scn-modal-x" data-close aria-label="Close">${I.close}</button>
      </div>
      <div class="scn-modal-body">${esc(_emp.name)} will graduate and leave the ${esc(r.name)}. Their record stays in the change history.</div>
      <div class="scn-modal-foot"><button class="scn-btn-secondary" data-close>Cancel</button><button class="scn-btn-primary" data-confirm>Graduate from pool</button></div>`);
    document.querySelector('#scn-modal [data-confirm]').addEventListener('click', () => {
      leaveSuccessorTo(r, 'graduate');
      closeModal(); closeSlide(true); renderTab();
      toast(`${_emp.name} graduated from pool`, 'success');
    });
  }

  /* ── Talent pools ──────────────────────────────────────────────────────────
     Org-wide pools (not tied to a role or plan). Membership = readiness + status, like a succession pool. */
  const TALENT_POOLS = [
    { key: 'TP-101', name: 'High Potentials' },
    { key: 'TP-102', name: 'Future Leaders' },
    { key: 'TP-103', name: 'Critical Talent' },
    { key: 'TP-104', name: 'Emerging Managers' },
    { key: 'TP-105', name: 'Technical Experts' },
    { key: 'TP-106', name: 'Women in Leadership' },
    { key: 'TP-107', name: 'Global Mobility' },
    { key: 'TP-108', name: 'Graduate Programme' }
  ];
  function talentPoolSize(tp) { if (tp.size == null) tp.size = 6 + Math.floor(seeded(hash(tp.key + ':n'))() * 40); return tp.size; }
  const _talent = {};          // empId → [{ key, name, status, history, m }]
  // Talent pool membership: approved, pending approval, graduated or archived (shown as badges, not a column)
  const tpStatus = x => x < 0.5 ? 'approved' : (x < 0.75 ? 'pending' : (x < 0.88 ? 'graduated' : 'archived'));
  const TP_BADGE = { pending: ['pending', 'Pending Approval'], graduated: ['success', 'Graduated'], archived: ['draft', 'Archived'] };   // SDS Status Tag type · label
  function talentPoolsFor(emp) {
    if (!_talent[emp.id] && emp.id === EMPTY_DEMO_ID) _talent[emp.id] = [];
    if (!_talent[emp.id]) {
      const rnd = seeded(hash(emp.id + ':tp')); rnd();   // first draw of this LCG clusters for similar ids
      const r = rnd(), n = r < 0.1 ? 0 : (r < 0.45 ? 1 : (r < 0.8 ? 2 : 3));
      const picks = TALENT_POOLS.map(tp => ({ tp, k: rnd() })).sort((x, y) => x.k - y.k).slice(0, n).map(x => x.tp);
      if (emp.id === TP_SHOWCASE_ID) {
        const states = ['approved', 'pending', 'graduated', 'archived', 'pending'];
        _talent[emp.id] = TALENT_POOLS.slice(0, states.length).map((tp, i) => ({ key: tp.key, name: tp.name, status: states[i], kind: 'talent', history: [], m: member(emp, null, rnd) }));
      } else
      _talent[emp.id] = picks.map(tp => ({ key: tp.key, name: tp.name, status: tpStatus(rnd()), kind: 'talent', history: [], m: member(emp, null, rnd) }));
    }
    return _talent[emp.id];
  }

  function renderTalentPools(host) {
    hideTip();
    const allTp = talentPoolsFor(_emp).slice().sort((a, b) => a.name.localeCompare(b.name));
    const pg = pageSlice(allTp, _tpPage); _tpPage = pg.cur;
    const rows = pg.rows;
    const nominate = _access === 'nominate';
    const rowHTML = r => `<div class="scn-tr scn-trow" role="row" data-key="${esc(r.key)}">
        <div class="scn-td scn-c-emp"><div class="scn-td-main">
          <div class="scn-td-line"><span class="scn-td-title">${esc(r.name)}</span>${TP_BADGE[r.status] ? `<span class="scn-stag scn-stag--${TP_BADGE[r.status][0]}">${TP_BADGE[r.status][1]}</span>` : ''}</div>
          <div class="scn-td-sub">${esc(r.key)} · ${talentPoolSize(TALENT_POOLS.find(t => t.key === r.key) || {})} members</div>
        </div></div>
        <div class="scn-td">${r.status === 'pending' ? '<span class="scn-af-empty" aria-label="No readiness until approved">—</span>' : chip(r.m.readiness)}</div>
        <div class="scn-td">${r.status === 'pending' ? '<span class="scn-af-empty" aria-label="No achievement until approved">—</span>' : `${poolAchievement(r)}%`}</div>
        <div class="scn-td"><span class="scn-td-line">${fmtDMY(r.m.addedOn)}</span></div>
        <div class="scn-td scn-c-act">
          <button class="scn-card-kebab scn-tbl-edit" aria-label="Edit ${esc(r.name)}" data-tip="Edit">${I.edit}</button>
          <div class="scn-card-kebab-wrap"><button class="scn-card-kebab" aria-label="Actions for ${esc(r.name)}" data-tip="Actions">${I.kebab}</button></div>
        </div>
      </div>`;
    const empty = `<div class="scn-tbl-empty">${emptyState({ art: 'stack', title: 'No talent pools yet',
        sub: `${esc(_emp.name)} isn’t in any talent pool.`,
        actions: [{ key: 'addTp', label: 'Nominate', icon: I.plus }] })}</div>`;
    host.innerHTML = `
      <div class="scn-body scn-body--solo" id="scn-list">
        <div class="scn-tbl scn-tbl--talent" role="table" aria-label="Talent pools">
          <div class="scn-tscroll">
            <div class="scn-tr scn-thead" role="row"><div class="scn-th">Talent pool</div><div class="scn-th">Readiness</div><div class="scn-th">Achievement %</div><div class="scn-th">Added on</div><div class="scn-th scn-c-act">Action</div></div>
            <div class="scn-tbody" role="rowgroup">${rows.length ? rows.map(rowHTML).join('') : empty}</div>
          </div>
          ${allTp.length ? pagerHTML(allTp.length, _tpPage, 'talent pools') : ''}
        </div>
      </div>`;
    /* Add button sits at the right end of the employee (avatar) row */
    const empRow = document.getElementById('scn-emp');
    const oldAdd = empRow.querySelector('.scn-emp-act'); if (oldAdd) oldAdd.remove();
    empRow.insertAdjacentHTML('beforeend', `<div class="scn-emp-act"><button class="scn-btn-primary scn-btn-ic" id="scn-tp-add">${I.plus}<span>Nominate</span></button></div>`);
    empRow.querySelector('#scn-tp-add').addEventListener('click', e => { e.stopPropagation(); closeCardMenus(); openAddToTalentPool(); });
    wireEmpty(host, { addTp: () => { closeCardMenus(); openAddToTalentPool(); } });
    wirePager(host, n => { _tpPage = n; renderTab(); document.getElementById('scn-list').scrollTop = 0; }, () => { _tpPage = 1; renderTab(); });
    host.querySelectorAll('.scn-trow').forEach(el => {
      const r = rows.find(x => x.key === el.dataset.key); if (!r) return;
      el.querySelector('.scn-tbl-edit').addEventListener('click', e => {
        e.stopPropagation(); closeCardMenus();
        openEditSlide(r.m, { title: 'Edit talent pool member', context: { label: 'Talent pool', value: r.name }, rolePool: true,   // readiness + visibility to pool members
          onSave: draft => { applyPoolDraft(r.m, draft, logTo(r)); renderTab(); } });
      });
      const kb = el.querySelector('.scn-card-kebab-wrap .scn-card-kebab');
      kb.addEventListener('click', e => {
        e.stopPropagation();
        // Pending: Nomination Details only · Approved: Graduate + Remove · Graduated / Archived: Remove only
        const items = r.status === 'pending' ? `<button class="scn-menu-item" data-act="flow"><span>Nomination Details</span></button>`
          : `${r.status === 'approved' ? `<button class="scn-menu-item" data-act="graduate"><span>Graduate</span></button><div class="scn-menu-divider"></div>` : ''}
          <button class="scn-menu-item is-destructive" data-act="remove"><span>Remove from Pool</span></button>`;
        showRowMenu(kb, r.key, items, act => act === 'flow' ? openApprovalFlow(r) : confirmLeaveTalentPool(r, act));
      });
    });
    const ts = host.querySelector('.scn-tscroll');
    if (ts) ts.addEventListener('scroll', syncTableX, { passive: true });
    syncTableX(); requestAnimationFrame(syncTableX);
    bindTips(host);
  }

  function confirmLeaveTalentPool(r, act) {
    const grad = act === 'graduate';
    openModal(`
      <div class="scn-modal-head">
        <div class="scn-modal-title" id="scn-modal-title">${grad ? 'Graduate from Talent Pool?' : 'Remove from Talent Pool?'}</div>
        <button class="scn-modal-x" data-close aria-label="Close">${I.close}</button>
      </div>
      <div class="scn-modal-body">${grad ? `${esc(_emp.name)} will graduate from ${esc(r.name)} and show as Graduated in this list.` : `${esc(_emp.name)} will leave ${esc(r.name)}. You can add them again later.`}</div>
      <div class="scn-modal-foot"><button class="scn-btn-secondary" data-close>Cancel</button><button class="scn-btn-primary" data-confirm>${grad ? 'Graduate from pool' : 'Remove from pool'}</button></div>`);
    document.querySelector('#scn-modal [data-confirm]').addEventListener('click', () => {
      if (grad) r.status = 'graduated';                  // stays listed with a Graduated badge
      else { const list = talentPoolsFor(_emp), i = list.indexOf(r); if (i >= 0) list.splice(i, 1); }
      closeModal(); closeSlide(true); renderTab();
      toast(`${_emp.name} ${grad ? 'graduated from' : 'removed from'} talent pool`, 'success');
    });
  }

  /* Add to Talent Pool (or Nominate): pick a pool the employee isn't in, set readiness — same flow as Add to succession pool */
  function openAddToTalentPool() {
    const nominate = _access === 'nominate';
    const inPool = new Set(talentPoolsFor(_emp).map(r => r.key));
    const opts = TALENT_POOLS.filter(tp => !inPool.has(tp.key)).map(tp => ({ val: tp.key, label: tp.name, sub: `${tp.key} · ${talentPoolSize(tp)} members` }));
    const slide = document.getElementById('scn-slide');
    slide.innerHTML = `
      <div class="scn-slide-head">
        <button class="scn-ic" id="scn-at-back" aria-label="Back">${I.back}</button>
        <div class="scn-slide-title">${nominate ? 'Nominate for talent pool' : 'Add to talent pool'}</div>
      </div>
      <div class="scn-slide-body">
        <div class="scn-rd-person">
          <div class="scn-av-img scn-rd-av" style="background-image:url(${avatarUrl(_emp)})"></div>
          <div style="min-width:0;"><div class="scn-rd-pname">${esc(_emp.name)}</div><div class="scn-rd-psub">${esc(_emp.id)} · ${esc(_emp.role || '')}</div></div>
        </div>
        <div class="scn-form">
          <div class="scn-field">
            <label class="scn-flabel" id="scn-at-target-lbl">Talent pool</label>
            ${ddHTML('scn-at-target', 'scn-at-target-lbl', opts, 'Search pools', 'No eligible pools')}
            <div class="scn-ferr" role="alert">${I.errCircle}<span>Select a talent pool</span></div>
          </div>
        </div>
        <div id="scn-at-form" class="scn-at-form"></div>
      </div>
      <div class="scn-foot">
        <button class="scn-btn-primary" id="scn-at-confirm">Nominate</button>
      </div>`;
    let target = '', form = null, initForm = null;
    const draft = newDraft();
    const done = () => { if (form) form.cleanup(); closeSlide(); };
    wireDd(slide.querySelector('#scn-at-target'), val => {
      target = val;
      if (form) return;
      const host = slide.querySelector('#scn-at-form');
      // Readiness + visibility to pool members, then the initiator form (same as Nominate to succession pool)
      host.innerHTML = successorFormHTML(draft, { rolePool: true }) + initiatorFormHTML();
      form = wireSuccessorForm(host, draft);
      initForm = wireInitiatorForm(host, draft);
    });
    slide.querySelector('#scn-at-back').addEventListener('click', done);
    slide.querySelector('#scn-at-confirm').addEventListener('click', () => {
      slide.querySelector('#scn-at-target').closest('.scn-field').classList.toggle('has-error', !target);
      if (!target) return;
      const okFields = form.validate(), okInit = initForm.validate();
      if (!okFields || !okInit) return;
      const tp = TALENT_POOLS.find(t => t.key === target);
      const m = Object.assign(member(_emp, null, seeded(hash(target + ':' + _emp.id + ':add'))),
        { readiness: draft.readiness, visPool: draft.visPool, learningItems: [], learnings: 0, source: 'Manual', addedOn: today(), updatedOn: today(),
          initiator: { purpose: draft.purpose.trim(), assessedOn: draft.assessedOn || null, consent: !!draft.consent } });
      talentPoolsFor(_emp).push({ key: tp.key, name: tp.name, status: nominate ? 'pending' : 'approved', kind: 'talent', history: [], m });
      tp.size = talentPoolSize(tp) + 1;
      done(); renderTab();
      toast(`${_emp.name} ${nominate ? 'nominated for' : 'added to'} talent pool`, 'success');
    });
    slide.classList.add('is-open');
  }

  /* ── History drawer (slide-over) ───────────────────────────────────────── */
  // subjectId omitted → whole plan's history; given → only that successor's changes (card ⋯ › View History)
  function openHistory(subjectId) {
    const slide = document.getElementById('scn-slide');
    const p = planFor(_emp);
    const m = subjectId ? [...p.successors, ...p.roleSuccessors].find(x => x.id === subjectId) : null;
    const rows = m ? p.history.filter(h => h.subjectId === m.id) : p.history;
    slide.innerHTML = `
      <div class="scn-slide-head">
        <button class="scn-ic" id="scn-hist-back" aria-label="Back">${I.back}</button>
        <div class="scn-slide-title">Change history</div>
      </div>
      <div class="scn-slide-body">
        ${m ? `<div class="scn-rd-person">
          <div class="scn-av-img scn-rd-av" style="background-image:url(${avatarUrl(m)})"></div>
          <div style="min-width:0;"><div class="scn-rd-pname">${esc(m.name)}</div><div class="scn-rd-psub">${esc(m.id)} · ${esc(m.role)}</div></div>
        </div>` : ''}
        <div id="scn-hist-body"></div>
      </div>`;
    document.getElementById('scn-hist-back').addEventListener('click', closeSlide);
    const body = document.getElementById('scn-hist-body');
    const empty = emptyState({ art: 'stack', title: 'No changes yet',
      sub: m ? `Changes to ${esc(m.name)}’s readiness, rank or plan will show here.` : 'Adds, removals, rank changes, readiness updates and transfers will show here.' });
    if (!rows.length) body.innerHTML = empty;
    else if (global.AuditLogPanel && typeof global.AuditLogPanel.mount === 'function') {
      // Same timeline component as the Audit history module (shared/audit-log-panel.js) — timeline only
      const entries = rows.map(h => ({
        ts: h.date,
        type: h.who === 'System' ? 'system' : 'person',
        actor: { name: h.who, id: h.whoId },
        action: h.action, detail: h.detail || ''
      }));
      global.AuditLogPanel.mount(body, entries, { controls: false });
    } else {
      console.warn('SuccessionPanel: load shared/audit-log-panel.js to render history');
      body.innerHTML = empty;
    }
    slide.classList.add('is-open');
  }

  function closeSlide(immediate) {
    closeNest(immediate);
    const slide = document.getElementById('scn-slide'); if (!slide) return;
    slide.classList.remove('is-open');
    if (immediate) slide.innerHTML = '';
  }

  /* ── Add flows (manual / search / transfer-in) ─────────────────────────── */
  function openAdd(mode) {
    if (mode === 'search') { toast('Redirecting to Talent Search', 'default'); return; }   // Talent Search lives outside this panel
    const slide = document.getElementById('scn-slide');
    const ranked = _group === 'successors';
    const title = mode === 'transfer' ? 'Add via transfer' : (mode === 'search' ? 'Add via search' : 'Add successor');
    const already = new Set([...planFor(_emp).successors, ...planFor(_emp).roleSuccessors].map(m => m.id).concat(_emp.id));
    const candidates = pool().filter(p => !already.has(p.id));

    if (mode === 'transfer') {
      // Transfer-in: search for the employee whose plan the successors come from, then pick which of their successors move here.
      const sources = pool().filter(p => p.id !== _emp.id);
      const optRows = sources.map(p => `
        <button type="button" class="scn-dd-opt" role="option" data-val="${esc(p.id)}" aria-selected="false">
          <span class="scn-dd-opt-txt"><span>${esc(p.name)}</span><span class="scn-dd-opt-sub">${esc(p.id)} · ${esc(p.role || '')}</span></span><span class="scn-dd-check">${I.check}</span>
        </button>`).join('');
      slide.innerHTML = `
        <div class="scn-slide-head"><button class="scn-ic" id="scn-add-back" aria-label="Back">${I.back}</button><div class="scn-slide-title">${title}</div></div>
        <div class="scn-slide-body">
          <div class="scn-field">
            <label class="scn-flabel" id="scn-add-lbl">Transfer from</label>
            <div class="scn-dd" id="scn-add-dd">
              <button type="button" class="scn-dd-trigger" id="scn-add-trigger" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="scn-add-lbl">
                <span class="scn-dd-value scn-dd-ph" id="scn-add-value">Select</span>
                <span class="scn-dd-chev">${I.chevD}</span>
              </button>
              <div class="scn-dd-menu" id="scn-add-menu-src" role="listbox" aria-labelledby="scn-add-lbl" hidden>
                <div class="scn-dd-search"><input type="text" id="scn-add-src-search" placeholder="Search by name or ID" autocomplete="off" aria-label="Search employees">${I.search}</div>
                ${optRows}
              </div>
            </div>          </div>
          <div id="scn-add-preview" style="margin-top:var(--sds-margin-24,24px);"></div>
        </div>
        <div class="scn-foot"><span class="scn-foot-count" id="scn-add-count" aria-live="polite">0 selected</span><button class="scn-btn-primary" id="scn-add-confirm">Transfer</button></div>`;
      slide.classList.add('is-open');
      document.getElementById('scn-add-back').addEventListener('click', closeSlide);
      const dd = slide.querySelector('#scn-add-dd'), trigger = slide.querySelector('#scn-add-trigger');
      const menu = slide.querySelector('#scn-add-menu-src'), valueEl = slide.querySelector('#scn-add-value');
      const search = slide.querySelector('#scn-add-src-search'), confirm = document.getElementById('scn-add-confirm');
      const countEl = document.getElementById('scn-add-count');
      let srcId = '', srcEmp = null, srcList = [], chosen = [];
      const picked = new Set();
      const syncCount = () => { countEl.textContent = `${picked.size} selected`; };
      const onDoc = e => { if (!dd.contains(e.target)) closeMenu(); };
      function openMenu() { menu.hidden = false; dd.classList.add('is-open'); trigger.setAttribute('aria-expanded', 'true'); setTimeout(() => { document.addEventListener('click', onDoc); search.focus(); }, 0); }
      function closeMenu() { menu.hidden = true; dd.classList.remove('is-open'); trigger.setAttribute('aria-expanded', 'false'); document.removeEventListener('click', onDoc); }
      trigger.addEventListener('click', e => { e.stopPropagation(); menu.hidden ? openMenu() : closeMenu(); });
      search.addEventListener('click', e => e.stopPropagation());
      search.addEventListener('input', () => {
        const q = search.value.trim().toLowerCase(); let any = false;
        menu.querySelectorAll('.scn-dd-opt').forEach(o => { const match = o.textContent.toLowerCase().includes(q); o.style.display = match ? '' : 'none'; if (match) any = true; });
        let nr = menu.querySelector('.scn-dd-noresults');
        if (!any) { if (!nr) { nr = document.createElement('div'); nr.className = 'scn-dd-noresults'; nr.textContent = 'No matches'; menu.appendChild(nr); } }
        else if (nr) nr.remove();
      });
      menu.querySelectorAll('.scn-dd-opt').forEach(opt => opt.addEventListener('click', () => {
        srcId = opt.dataset.val;
        menu.querySelectorAll('.scn-dd-opt').forEach(o => { o.classList.remove('is-selected'); o.setAttribute('aria-selected', 'false'); });
        opt.classList.add('is-selected'); opt.setAttribute('aria-selected', 'true');
        srcEmp = sources.find(p => p.id === srcId);
        valueEl.textContent = `${srcEmp.name} (${srcEmp.id})`; valueEl.classList.remove('scn-dd-ph');
        closeMenu();
        // The source employee's own plan: ranked successors on the Employee Successors tab, role successors on the Role tab.
        const sp = planFor(srcEmp);
        srcList = ranked ? sp.successors : sp.roleSuccessors;
        chosen = srcList.filter(m => !already.has(m.id));
        picked.clear(); syncCount();
        const prev = document.getElementById('scn-add-preview');
        if (!chosen.length) {
          prev.innerHTML = emptyState({ art: 'people', compact: true, title: 'No successors to transfer', sub: `${esc(srcEmp.name)}’s ${ranked ? 'successors are' : 'role successors are'} already in this plan, or there are none.` });
          return;
        }
        // SDS Table — same cells as the main list (minus the Action column); only the checkbox selects a row
        const cbx = `<span class="scn-cbx"><span class="scn-cbx-box">${I.check}<i class="scn-cbx-bar"></i></span></span>`;
        const empCell = m => `<div class="scn-td scn-c-emp">
            <div class="scn-td-av" style="background-image:url(${avatarUrl(m)})"></div>
            <div class="scn-td-main"><a class="scn-td-name" role="link" tabindex="0" data-tip="View succession details">${esc(m.name)}</a><div class="scn-td-sub">${esc(m.id)} · ${esc(m.role)}</div></div>
          </div>`;
        const head = ranked
          ? `<div class="scn-th">Rank</div><div class="scn-th">Name</div><div class="scn-th">9-box</div><div class="scn-th">Tagged learnings</div><div class="scn-th">Readiness</div>`
          : `<div class="scn-th">Successor</div><div class="scn-th">Readiness</div><div class="scn-th">Relation</div><div class="scn-th">Pool name</div>`;
        const cells = m => ranked
          ? `<div class="scn-td"><span class="scn-card-rank" aria-label="Rank ${m.rank}">#${m.rank}</span></div>${empCell(m)}
             <div class="scn-td">${nineBox(m.box, false, boxLabel(m.box))}</div>
             <div class="scn-td">${m.learnings}</div>
             <div class="scn-td">${chip(m.readiness)}</div>`
          : `${empCell(m)}
             <div class="scn-td">${chip(m.readiness)}</div>
             <div class="scn-td">${relationOf(m) ? esc(relationOf(m)) : '—'}</div>
             <div class="scn-td"><span class="scn-td-ellip" title="${esc(poolOf(m))}">${esc(poolOf(m))}</span></div>`;
        let xPage = 1;
        const drawX = () => {
        const pg = pageSlice(chosen, xPage); xPage = pg.cur;
        prev.innerHTML = `<div class="scn-dsection-title">Select ${ranked ? 'successors' : 'role successors'} to transfer</div>
          <div class="scn-tbl scn-tbl--xfer ${ranked ? '' : 'is-unranked'}" role="table" aria-label="${ranked ? 'Successors' : 'Role successors'} of ${esc(srcEmp.name)}">
            <div class="scn-tscroll">
              <div class="scn-tr scn-thead" role="row"><div class="scn-th scn-c-cb"><span class="scn-row-cbx scn-xf-all" role="checkbox" aria-checked="false" tabindex="0" aria-label="Select all">${cbx}</span></div>${head}</div>
              <div class="scn-tbody" role="rowgroup">${pg.rows.map(m => `
                <div class="scn-tr scn-trow" role="row" data-id="${esc(m.id)}">
                  <div class="scn-td scn-c-cb"><span class="scn-row-cbx" role="checkbox" aria-checked="false" tabindex="0" aria-label="Select ${esc(m.name)}">${cbx}</span></div>
                  ${cells(m)}
                </div>`).join('')}</div>
            </div>
            ${pagerHTML(chosen.length, xPage, ranked ? 'successors' : 'role successors')}
          </div>`;
        const allEl = prev.querySelector('.scn-xf-all');
        const rows = [...prev.querySelectorAll('.scn-trow')];
        const syncAll = () => {
          rows.forEach(r => { const on = picked.has(r.dataset.id); r.classList.toggle('is-selected', on); r.querySelector('.scn-row-cbx').setAttribute('aria-checked', String(on)); });
          const nOn = rows.filter(r => picked.has(r.dataset.id)).length;
          allEl.setAttribute('aria-checked', nOn === 0 ? 'false' : (nOn === rows.length ? 'true' : 'mixed'));
          syncCount();
        };
        const onKey = fn => e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); fn(); } };
        rows.forEach(row => {
          const flip = () => { const id = row.dataset.id; picked.has(id) ? picked.delete(id) : picked.add(id); syncAll(); };
          const cb = row.querySelector('.scn-row-cbx');
          cb.addEventListener('click', e => { e.stopPropagation(); flip(); });
          cb.addEventListener('keydown', onKey(flip));
          const nm = row.querySelector('.scn-td-name');
          const showDetail = () => openMemberDetailNest(chosen.find(x => x.id === row.dataset.id));
          nm.addEventListener('click', e => { e.stopPropagation(); showDetail(); });
          nm.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); showDetail(); } });
        });
        const flipAll = () => { const every = rows.every(r => picked.has(r.dataset.id)); rows.forEach(r => every ? picked.delete(r.dataset.id) : picked.add(r.dataset.id)); syncAll(); };
        allEl.addEventListener('click', flipAll);
        allEl.addEventListener('keydown', onKey(flipAll));
        syncAll();
        wirePager(prev, n => { xPage = n; drawX(); }, () => { xPage = 1; drawX(); });
        bindTips(prev);
        };
        drawX();
      }));
      confirm.addEventListener('click', () => {
        if (!srcId) { toast('Select an employee to transfer from', 'error'); return; }
        if (!picked.size) { toast('Select at least 1 successor', 'error'); return; }
        confirmTransfer(picked.size, () => {
          const moving = chosen.filter(m => picked.has(m.id));
          // Move out of the source plan (and close its rank gaps), then into this one
          for (let i = srcList.length - 1; i >= 0; i--) if (picked.has(srcList[i].id)) srcList.splice(i, 1);
          if (ranked) srcList.forEach((x, i) => { x.rank = i + 1; });
          commitAdd(moving, { label: `${srcEmp.name}’s succession plan` }, true);
        }, { who: nameList(chosen.filter(m => picked.has(m.id))), from: srcEmp.name, to: _emp.name });
      });
      return;
    }

    // manual / search — Step 1: SDS single-select dropdown → preview the person's details → Next
    //                   Step 2: successor details form → Add
    let pickedId = '', m = null, draft = null, form = null;
    slide.innerHTML = `
      <div class="scn-slide-head"><button class="scn-ic" id="scn-add-back" aria-label="Back">${I.back}</button><div class="scn-slide-title">${title}</div></div>
      <div class="scn-slide-body" id="scn-add-step"></div>
      <div class="scn-foot" id="scn-add-foot"></div>`;
    slide.classList.add('is-open');
    const step = document.getElementById('scn-add-step'), foot = document.getElementById('scn-add-foot');
    const done = () => { if (form) form.cleanup(); closeSlide(); };
    // Stable member record per person, so the preview and what gets added match
    const recordFor = id => member(candidates.find(p => p.id === id), null, seeded(hash(_emp.id + ':add:' + id)));

    function showPick() {
      if (form) { form.cleanup(); form = null; }
      step.innerHTML = `
        <div class="scn-field">
          <label class="scn-flabel" id="scn-add-emp-lbl">Select employee</label>
          <div class="scn-dd" id="scn-add-emp-dd">
            <button type="button" class="scn-dd-trigger" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="scn-add-emp-lbl" aria-required="true">
              <span class="scn-dd-value ${m ? '' : 'scn-dd-ph'}">${m ? `${esc(m.name)} (${esc(m.id)})` : 'Select'}</span>
              <span class="scn-dd-chev">${I.chevD}</span>
            </button>
            <div class="scn-dd-menu" role="listbox" aria-labelledby="scn-add-emp-lbl" hidden>
              <div class="scn-dd-search"><input type="text" placeholder="Search by name or ID" autocomplete="off" aria-label="Search employees">${I.search}</div>
              ${candidates.map(p => `
                <button type="button" class="scn-dd-opt ${p.id === pickedId ? 'is-selected' : ''}" role="option" data-val="${esc(p.id)}" aria-selected="${p.id === pickedId}">
                  <span class="scn-dd-opt-txt"><span>${esc(p.name)}</span><span class="scn-dd-opt-sub">${esc(p.id)} · ${esc(p.role || '')}</span></span><span class="scn-dd-check">${I.check}</span>
                </button>`).join('')}
            </div>
          </div>
        </div>
        <div id="scn-add-preview"></div>`;
      foot.innerHTML = `<button class="scn-btn-primary" id="scn-add-next">Next</button>`;
      foot.querySelector('#scn-add-next').addEventListener('click', () => { if (!m) { toast('Select an employee', 'error'); return; } showForm(); });

      const dd = step.querySelector('#scn-add-emp-dd'), trig = dd.querySelector('.scn-dd-trigger'), menu = dd.querySelector('.scn-dd-menu');
      const search = menu.querySelector('.scn-dd-search input');
      const onDoc = e => { if (!dd.isConnected) { document.removeEventListener('click', onDoc); return; } if (!dd.contains(e.target)) setOpen(false); };
      function setOpen(open) {
        menu.hidden = !open; dd.classList.toggle('is-open', open); trig.setAttribute('aria-expanded', String(open));
        if (open) { document.addEventListener('click', onDoc); setTimeout(() => search.focus(), 0); } else document.removeEventListener('click', onDoc);
      }
      trig.addEventListener('click', e => { e.stopPropagation(); setOpen(menu.hidden); });
      trig.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); } });
      search.addEventListener('click', e => e.stopPropagation());
      search.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); trig.focus(); } });
      search.addEventListener('input', () => {
        const q = search.value.trim().toLowerCase(); let any = false;
        menu.querySelectorAll('.scn-dd-opt').forEach(o => { const hit = o.textContent.toLowerCase().includes(q); o.style.display = hit ? '' : 'none'; if (hit) any = true; });
        let nr = menu.querySelector('.scn-dd-noresults');
        if (!any && !nr) { nr = document.createElement('div'); nr.className = 'scn-dd-noresults'; nr.textContent = 'No matches'; menu.appendChild(nr); }
        else if (any && nr) nr.remove();
      });
      menu.querySelectorAll('.scn-dd-opt').forEach(opt => opt.addEventListener('click', e => {
        e.stopPropagation();
        pickedId = opt.dataset.val; m = recordFor(pickedId); draft = null;   // new person → fresh form
        menu.querySelectorAll('.scn-dd-opt').forEach(o => { const on = o === opt; o.classList.toggle('is-selected', on); o.setAttribute('aria-selected', String(on)); });
        const v = dd.querySelector('.scn-dd-value'); v.textContent = `${m.name} (${m.id})`; v.classList.remove('scn-dd-ph');
        setOpen(false); drawPreview();
      }));
      drawPreview();
    }

    function drawPreview() {
      const prev = step.querySelector('#scn-add-preview');
      if (!m) {
        prev.innerHTML = '';   // nothing below the field until someone is picked
        return;
      }
      prev.innerHTML = `<div class="scn-add-detail">${detailBodyHTML(m, true)}</div>`;
      wireDetailBody(prev, m);
    }

    function showForm() {
      if (!draft) draft = newDraft();
      const ranked = _group === 'successors';
      step.innerHTML = `
        <div class="scn-rd-person">
          <div class="scn-av-img scn-rd-av" style="background-image:url(${avatarUrl(m)})"></div>
          <div style="min-width:0;"><div class="scn-rd-pname">${esc(m.name)}</div><div class="scn-rd-psub">${esc(m.id)} · ${esc(m.role)}</div></div>
          ${ranked ? `<div class="scn-rd-rank"><div class="scn-rd-rank-k">Rank</div><div class="scn-rd-rank-v">#${currentList().length + 1}</div></div>` : ''}
        </div>
        ${successorFormHTML(draft)}`;
      foot.innerHTML = `<button class="scn-btn-primary" id="scn-add-confirm">Add</button>`;
      form = wireSuccessorForm(step, draft);
      step.scrollTop = 0;
      foot.querySelector('#scn-add-confirm').addEventListener('click', () => {
        if (!form.validate()) return;
        const list = currentList();
        m.rank = ranked ? list.length + 1 : null;
        m.readiness = draft.readiness;
        m.visSuccessor = draft.visSuccessor; m.visEmployee = draft.visEmployee; m.notes = draft.notes;
        m.learningItems = draft.learnings.map(x => ({ ...x })); m.learnings = m.learningItems.length;
        m.addedOn = m.updatedOn = today(); m.source = 'Manual';
        list.push(m);
        log('add', ranked ? `Added ${m.name} as a successor` : `Added ${m.name} to the role pool`, `Readiness ${esc(READINESS_MAP[m.readiness].label)}`, m.id);
        done(); renderTab();
        toast(`${m.name} added ${ranked ? 'as successor' : 'to role pool'}`, 'success');
      });
    }

    // Header back: step 2 → step 1; step 1 → close
    document.getElementById('scn-add-back').addEventListener('click', () => { if (form) showPick(); else done(); });
    showPick();
  }

  function commitAdd(people, source, prebuilt) {
    if (!people || !people.length) return;
    const list = currentList(); const ranked = _group === 'successors';
    const rnd = seeded(hash(_emp.id + ':add' + Date.now()));
    people.forEach(p => {
      // prebuilt = already a member record (transfer preview) — keep the details the user saw
      const m = prebuilt ? Object.assign({}, p, { rank: ranked ? list.length + 1 : null }) : member(p, ranked ? list.length + 1 : null, rnd);
      list.push(m);
    });
    people.forEach(p => log(source ? 'transfer' : 'add',
      ranked ? `Added ${p.name} as a successor` : `Added ${p.name} to the role pool`,
      source ? `Transferred in from “${esc(source.label)}”` : '', p.id));
    closeSlide(); renderTab();
    toast(people.length > 1 ? `${people.length} successors transferred in` : `${people[0].name} transferred in`, 'success');
  }

  /* ── Modal helpers ─────────────────────────────────────────────────────── */
  function openModal(html, opts = {}) {
    const bd = document.getElementById('scn-modal-backdrop');
    const modal = document.getElementById('scn-modal');
    modal.innerHTML = html;
    modal.classList.toggle('scn-modal--wide', !!opts.wide);
    modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true');
    if (modal.querySelector('#scn-modal-title')) modal.setAttribute('aria-labelledby', 'scn-modal-title');
    bd.classList.add('is-open');
    requestAnimationFrame(() => bd.classList.add('is-shown'));          // fade in + scale 96% → 100%
    modal.querySelectorAll('[data-close]').forEach(c => c.addEventListener('click', closeModal));
    const primary = modal.querySelector('.scn-btn-primary'); if (primary) primary.focus();
  }
  function closeModal() { const bd = document.getElementById('scn-modal-backdrop'); if (bd) bd.classList.remove('is-open', 'is-shown'); }

  // Demo hook: SuccessionPanel.setAccess('nominate' | 'full')
  function setAccess(mode) { _access = mode === 'nominate' ? 'nominate' : 'full'; if (_panel && _panel.classList.contains('is-open')) renderTab(); }
  global.SuccessionPanel = { open, openTalentPools, close, setAccess };
})(window);
