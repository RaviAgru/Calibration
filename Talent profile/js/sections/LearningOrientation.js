/* Learning Orientation — development plans (with nested courses) + learning stats. */
(function(){
function courseRow(c) {
  return `<div class="tp-course">
    <span class="tp-course__title">${c.title}</span>
    <span class="tp-course__sub">${c.program}</span>
    <div class="tp-course__foot">
      ${progress(c.pct)}<span class="tp-course__pct">${c.pct}%</span>
      ${pill(c.tag)}${c.more ? `<span class="tp-muted">+${c.more} more</span>` : ''}
    </div>
  </div>`;
}

function planRow(p) {
  const courses = p.courses ? `<div class="tp-plan__courses">${p.courses.map(courseRow).join('')}</div>` : '';
  const pct = p.pct
    ? `<span class="tp-pool-item__pct">${progress(parseInt(p.pct, 10))}<span>${p.pct}</span></span>`
    : '';
  return `<div class="tp-plan">
    <div class="tp-plan__head">
      <div class="tp-plan__name">
        <span class="tp-plan__title">${p.name}</span>
        <span class="tp-plan__sub">${p.plan} · ${p.competency} Competencies · ${p.skills} Skills</span>
      </div>
      ${pct}
      ${badge(p.status, p.tone === 'neutral' ? '' : p.tone)}
    </div>
    ${courses}
  </div>`;
}

function learningBlock(l) {
  const stats = `<div class="tp-grid-4">${l.stats.map(statCard).join('')}</div>`;
  const courses = l.courses.map(c => `<div class="tp-course">
    <span class="tp-course__title">${c.title}</span>
    <div class="tp-course__foot">${progress(c.pct)}<span class="tp-course__pct">${c.pct}%</span></div>
    <div class="tp-tag-row">${c.tags.map(t => pill(t)).join('')}</div>
  </div>`).join('');
  return `<div class="tp-block">
    ${subhead('Learning')}
    ${stats}
    <div class="tp-course-grid">${courses}</div>
  </div>`;
}

function render(e) {
  const plans = e.developmentPlan.map(planRow).join('');
  const body = `<div class="tp-stack">
    <div class="tp-block">${subhead('Development Plan')}<div>${plans}</div></div>
    <hr class="sds-divider">
    ${learningBlock(e.learnings)}
  </div>`;
  return accordion({ id: 'learning', title: 'Learning Orientation', icon: 'graduation', body, open: false });
}

(window.TPS = window.TPS || {}).LearningOrientation = render;
})();
