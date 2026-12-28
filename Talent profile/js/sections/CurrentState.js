/* Current State — self reflection, assessments, goals, talent indicators. */
(function(){
function reflectionBlock(r) {
  const chips = r.items.map(it => `<div class="tp-reflect__chip">
    ${icon(it.icon, 20)}
    <span class="tp-reflect__label">${it.label}</span>
    <span class="tp-reflect__sub">${it.sub}</span>
  </div>`).join('');
  return `<div class="tp-block">
    ${subhead('Self Reflection')}
    <p class="tp-prose">${r.summary}</p>
    <div class="tp-reflect">${chips}</div>
  </div>`;
}

function assessmentsBlock(rows) {
  const body = rows.map(x => `<tr>
    <td>${x.name}</td><td>${badge(x.overall, 'info')}</td><td>${badge(x.harmonised, 'info')}</td><td>${x.on}</td>
  </tr>`).join('');
  return `<div class="tp-block">
    ${subhead('Assessments', viewAll())}
    <table class="sds-table sds-table--bordered">
      <thead><tr><th>Assessment</th><th>Overall</th><th>Harmonised</th><th>Completed</th></tr></thead>
      <tbody>${body}</tbody>
    </table>
  </div>`;
}

function goalsBlock(g) {
  const stats = `<div class="tp-grid-4">${g.stats.map(statCard).join('')}</div>`;
  const rows = g.goals.map(x => `<tr>
    <td>${x.title}</td><td>${badge(x.status, x.tone)}</td><td>${x.score}</td><td>${x.achievement}</td><td>${x.weightage}</td>
  </tr>`).join('');
  return `<div class="tp-block">
    ${subhead('Goals & Achievements')}
    ${stats}
    <table class="sds-table sds-table--bordered">
      <thead><tr><th>Goal</th><th>Status</th><th>Score</th><th>Achieved</th><th>Weight</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </div>`;
}

function indicatorsBlock(ind) {
  const grid = ind.map(x => {
    let v;
    if (x.type === 'doc') v = `<a class="tp-doc-link">${icon('document', 14)} ${x.value}</a>`;
    else if (x.tone) v = badge(x.value, x.tone);
    else v = x.value;
    return field(x.label, v);
  }).join('');
  return `<div class="tp-block">${subhead('Talent Indicators')}<div class="sds-detail-grid">${grid}</div></div>`;
}

function render(e) {
  const body = `<div class="tp-stack">
    ${reflectionBlock(e.reflection)}
    <hr class="sds-divider">
    ${assessmentsBlock(e.assessments)}
    <hr class="sds-divider">
    ${goalsBlock(e.goalPlan)}
    <hr class="sds-divider">
    ${indicatorsBlock(e.talentIndicators)}
  </div>`;
  return accordion({ id: 'current-state', title: 'Current State', icon: 'target', body, open: false });
}

(window.TPS = window.TPS || {}).CurrentState = render;
})();
