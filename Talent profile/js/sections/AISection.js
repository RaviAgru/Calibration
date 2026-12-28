/* AI Section — tabbed AI-generated insights inside the profile card.
   Tabs: Employee Snapshot · SWOT Analysis · Future Readiness.
   Tab/panel contract: [data-tab] buttons toggle [data-tab-panel] panels (panel.js).
   The pre-calibration review (multi-stage appraisal) is exported separately
   (TPS.L1Rationale) and placed in its own card directly under the profile banner
   by panel.js. */
(function(){
const SWOT_META = {
  Strength:    { tone: 'success', icon: 'thumbsUp' },
  Weaknesses:  { tone: 'error',   icon: 'eyeOff' },
  Opportunity: { tone: 'info',    icon: 'target' },
  Threats:     { tone: 'warning', icon: 'flag' },
};

function snapValue(c) {
  if (c.type === 'ring') {
    return `<span class="tp-ring-wrap">${ring(c.value, 44, 5, 'var(--sds-text-feedback-success)')}<span class="tp-ring-wrap__label">${c.display}</span></span>`;
  }
  if (c.type === 'person') return `${avatar(c.initials, 24)} <span>${c.value}</span>`;
  if (c.type === 'pile') {
    const m = c.label.match(/\((\d+)\)/);
    const total = m ? +m[1] : c.count;
    const shown = Math.min(4, total);
    return `${c.icon ? icon(c.icon, 16) : ''}${avatarPile(shown, Math.max(0, total - shown))}`;
  }
  const trend = c.trend === 'down' ? icon('arrowDownRight', 16)
    : c.trend === 'up' ? icon('arrowUpRight', 16) : '';
  return `<span>${c.value}</span>${trend}`;
}

function snapCard(c) {
  const small = c.type === 'person' || c.type === 'pile';
  return `<div class="tp-snap">
    <span class="tp-snap__label">${c.label}${c.info ? icon('info', 12) : ''}</span>
    <div class="tp-snap__value${c.tone ? ' tp-tone-' + c.tone : ''}${small ? ' tp-snap__value--sm' : ''}">${snapValue(c)}</div>
  </div>`;
}

function swotCell(key, items) {
  const m = SWOT_META[key];
  return `<div class="tp-swot__cell tp-swot__cell--${m.tone}">
    <span class="tp-swot__head">${icon(m.icon, 16)} ${key}</span>
    <ul class="tp-swot__list">${items.map(i => `<li>${i}</li>`).join('')}</ul>
  </div>`;
}

/* Pre-calibration review (multi-stage appraisal feeding the nomination).
   Stages (Self → E1 → E2 → Reviewer) are tabs; each carries its own ratings and
   sectioned rationale. Rendered as its own titled card under the profile banner
   (outside the AI surface). Tab/panel contract scoped via .tp-precal (panel.js).
   The "Ask AI" affordance opens an agent chat about the employee. */

/* Scaled rating chips — replaces the single "Recommended" badge with the
   per-parameter breakdown shown in the calibration employee table. */
function precalRatingChips(ratings) {
  return `<div class="tp-precal__ratings">${(ratings || []).map(r => `
    <div class="tp-rchip${r.tone ? ' tp-rchip--' + r.tone : ''}">
      <span class="tp-rchip__key">${r.label}</span>
      <span class="tp-rchip__val">${r.value}</span>
    </div>`).join('')}</div>`;
}

/* Sectioned rationale — Overall Summary, Goal Overall, Competency Overall, etc. */
function precalSections(sections) {
  return `<div class="tp-precal__secs">${(sections || []).map(s => `
    <div class="tp-precal-sec">
      <span class="tp-precal-sec__title">${s.title}</span>
      <p class="tp-precal-sec__body">${s.body}</p>
    </div>`).join('')}</div>`;
}

function precalStagePanel(st, active) {
  const p = st.person || {};
  const reviewUrl = st.reviewUrl || '#';
  return `<div class="sds-tab__panel" data-tab-panel="${st.key}" role="tabpanel"${active ? '' : ' hidden'}>
    <div class="tp-precal__by">
      ${avatar(p.initials, 32)}
      <div class="tp-precal__by-text">
        <span class="tp-precal__by-name">${p.name || '—'}</span>
        <span class="tp-precal__by-role">${p.role || ''}</span>
      </div>
      <div class="tp-precal__by-meta">
        <span class="tp-precal__by-date">Submitted ${st.date || '—'}</span>
        <a class="tp-precal__review" href="${reviewUrl}" target="_blank" rel="noopener noreferrer" title="Open this review in a new tab">Go to Review ${icon('externalLink', 14)}</a>
      </div>
    </div>
    <div class="tp-precal__rblock">
      <span class="sds-section-label">Ratings</span>
      ${precalRatingChips(st.ratings)}
    </div>
    ${precalSections(st.sections)}
  </div>`;
}

/* Overall tab (default) — a cross-stage synthesis plus a roll-up TABLE of every
   review level (Self · E1 · E2 · Reviewer). Each row reuses the [data-tab]
   contract (panel.js), so clicking / Enter-Space switches to that stage's tab in
   place — the reviewer never leaves the profile. The last row (Reviewer) is the
   locked, final calibrated rating. */

/* Short, table-friendly stage + role labels (falls back to the stage's own
   tab / person.role when a key isn't mapped). */
const PRECAL_STAGE_LABEL = { self: 'Employee', e1: 'E1', e2: 'E2', reviewer: 'Reviewer' };
const PRECAL_STAGE_ROLE  = { self: 'Self', e1: 'L1 Manager', e2: 'L2 Manager', reviewer: 'HRBP' };

/* Pull one parameter's rating ({value, tone}) from a stage's ratings array. */
function precalRating(st, label) {
  return (st.ratings || []).find(r => (r.label || '').toLowerCase() === label.toLowerCase()) || {};
}
/* Tone-coloured value tag for a table cell (EP / CP / Ready / 1 cycle …). */
function precalRatingTag(r) {
  if (!r || r.value == null) return '<span class="tp-rtag tp-rtag--empty">—</span>';
  return `<span class="tp-rtag${r.tone ? ' tp-rtag--' + r.tone : ''}">${r.value}</span>`;
}

/* One table row per review level; the whole <tr> carries [data-tab] so a click
   (or Enter/Space — see panel.js keydown) jumps to that stage's tab. */
function precalOverallRow(st, isFinal) {
  const p = st.person || {};
  const stage = PRECAL_STAGE_LABEL[st.key] || st.tab || '';
  const role  = PRECAL_STAGE_ROLE[st.key] || p.role || '';
  const lock  = isFinal ? '<span class="tp-rtable__lock" title="Ratings locked for calibration">Locked</span>' : '';
  return `<tr class="tp-rtable__row${isFinal ? ' is-final' : ''}" data-tab="${st.key}" tabindex="0" role="button" aria-label="Open the ${st.tab} review">
    <td class="tp-rtable__stage">
      <span class="tp-rtable__stage-name">${stage}${lock}</span>
      <span class="tp-rtable__stage-role">${role}</span>
    </td>
    <td class="tp-rtable__person"><span class="tp-rtable__person-in">${avatar(p.initials, 24)}<span class="tp-rtable__person-name">${p.name || '—'}</span></span></td>
    <td>${precalRatingTag(precalRating(st, 'Goal'))}</td>
    <td>${precalRatingTag(precalRating(st, 'Competency'))}</td>
    <td>${precalRatingTag(precalRating(st, 'Overall'))}</td>
    <td>${precalRatingTag(precalRating(st, 'Promotion'))}</td>
  </tr>`;
}

function precalOverallPanel(pc, stages) {
  const finalStage = stages[stages.length - 1] || {};
  const summary = (pc.overall && pc.overall.summary)
    || ((finalStage.sections || []).find(s => /overall summary/i.test(s.title)) || {}).body
    || 'Synthesis across all review stages.';
  const rows = stages.map((st, i) => precalOverallRow(st, i === stages.length - 1)).join('');

  return `<div class="sds-tab__panel" data-tab-panel="overall" role="tabpanel">
    <div class="tp-precal__overall">
      <div class="tp-precal-sec">
        <span class="tp-precal-sec__title">Overall review summary</span>
        <p class="tp-precal-sec__body">${summary}</p>
      </div>
      <div class="tp-precal__rtable-block">
        <span class="sds-section-label">Ratings across review levels</span>
        <div class="tp-rtable-scroll">
          <table class="sds-table sds-table--bordered tp-rtable">
            <thead>
              <tr>
                <th>Stage &middot; Role</th>
                <th>Person</th>
                <th>Goal Overall</th>
                <th>Competency Overall</th>
                <th>Overall Performance</th>
                <th>Promotion Recommendation</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
    </div>
  </div>`;
}

function buildPreCalBody(e) {
  const pc = e.preCalReview || {};
  const stages = pc.stages || [];
  if (!stages.length) return '<p class="tp-muted">No pre-calibration review submitted.</p>';

  const tabs = `<button class="sds-tab is-active" type="button" role="tab" data-tab="overall">Overall</button>`
    + stages.map(st =>
        `<button class="sds-tab" type="button" role="tab" data-tab="${st.key}">${st.tab}</button>`
      ).join('');
  const panels = precalOverallPanel(pc, stages)
    + stages.map(st => precalStagePanel(st, false)).join('');
  const at = pc.attachment;
  const attach = at ? `<div class="tp-precal__attach">
    <span class="sds-section-label">Attached report</span>
    <div class="sds-attachment">
      <span class="sds-attachment__type">${(at.name.split('.').pop() || 'FILE').toUpperCase()}</span>
      <div class="sds-attachment__body">
        <span class="sds-attachment__name">${at.name}</span>
        <span class="sds-attachment__meta">${at.size} &nbsp;·&nbsp; Submitted with calibration</span>
      </div>
      <span class="sds-attachment__actions">
        <button class="sds-icon-btn" type="button" title="Download report">${icon('download', 16)}</button>
      </span>
    </div>
  </div>` : '';

  return `<div class="tp-precal">
    <div class="sds-tabs" role="tablist">${tabs}</div>
    ${panels}
    ${attach}
  </div>`;
}

function renderL1Card(e) {
  const pc = e.preCalReview || {};
  const title = `Pre calibration review${pc.reviewName ? `<span class="tp-precal-rev">${pc.reviewName}</span>` : ''}`;
  /* Ask AI lives inside the accordion header <button>, so it must NOT be a real
     button (nested-button is invalid). panel.js intercepts [data-ask-ai] before
     the accordion-toggle handler, so clicking it won't collapse the section. */
  const askAI = `<span class="tp-askai" role="button" tabindex="0" data-ask-ai title="Ask AI about this employee">${icon('sparkle', 16)}<span>Ask AI</span></span>`;
  return accordion({
    id: 'precal-review',
    title,
    icon: 'star',
    body: buildPreCalBody(e),
    open: true,
    action: askAI,
  });
}

function render(e) {
  const snapshot = e.snapshot.map(snapCard).join('');
  const swot = Object.entries(e.swot).map(([k, v]) => swotCell(k, v)).join('');
  const readiness = e.futureReadiness.map(r => `
    <div class="tp-readiness__item">
      <span class="tp-readiness__lead">${r.lead}</span>
      <p class="tp-readiness__body">${r.body}</p>
      <span class="tp-readiness__src">${pill(`${icon('document', 12)} ${r.sources} sources`)}</span>
    </div>`).join('');

  return `
  <div class="tp-ai sds-ai-surface">
    <div class="sds-tabs" role="tablist">
      <button class="sds-tab is-active" type="button" role="tab" data-tab="snapshot">Employee Snapshot</button>
      <button class="sds-tab" type="button" role="tab" data-tab="swot">SWOT Analysis</button>
      <button class="sds-tab" type="button" role="tab" data-tab="readiness">Future Readiness</button>
    </div>

    <div class="sds-tab__panel" data-tab-panel="snapshot" role="tabpanel">
      <div class="tp-snap-grid">${snapshot}</div>
    </div>
    <div class="sds-tab__panel" data-tab-panel="swot" role="tabpanel" hidden>
      <div class="tp-swot">${swot}</div>
    </div>
    <div class="sds-tab__panel" data-tab-panel="readiness" role="tabpanel" hidden>
      <div class="tp-readiness">${readiness}</div>
    </div>
  </div>`;
}

const TPS = (window.TPS = window.TPS || {});
TPS.AISection = render;
TPS.L1Rationale = renderL1Card;
})();
