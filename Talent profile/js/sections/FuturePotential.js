/* Future Potential — career path, skills, successors, talent pool & succession. */
(function(){
function dots(n, total = 5) {
  let s = '<span class="tp-dots">';
  for (let i = 0; i < total; i++) s += `<i class="${i < n ? 'is-on' : ''}"></i>`;
  return s + '</span>';
}

function careerBlock(roles) {
  const cards = roles.map(r => `<div class="tp-rolecard${r.active ? ' tp-rolecard--active' : ''}">
    <span class="tp-rolecard__name">${r.name}</span>
    <span class="tp-rolecard__meta">${r.meta}</span>
    ${r.match ? badge(r.match, 'info') : (r.active ? badge('Current Role', 'success') : '')}
  </div>`).join('');
  return `<div class="tp-block">${subhead('Career Path')}<div class="tp-rolecards">${cards}</div></div>`;
}

function skillsBlock(skills, other) {
  const rows = skills.map(s => `<tr>
    <td>${s.name}</td><td>${dots(s.current)}</td><td>${dots(s.expected)}</td><td>${s.endorsements}</td><td>${s.updated}</td>
  </tr>`).join('');
  const pills = other.map(s => pill(s)).join('');
  return `<div class="tp-block">
    ${subhead('Skills', viewAll())}
    <table class="sds-table sds-table--bordered">
      <thead><tr><th>Skill</th><th>Current</th><th>Expected</th><th>Endorsements</th><th>Updated</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <span class="sds-section-label">Other Skills</span>
    <div class="tp-tag-row">${pills}</div>
  </div>`;
}

function successorBlock(successors) {
  const cards = successors.map(s => `<div class="tp-person-row">
    ${avatar(s.initials, 32)}
    <div class="tp-person-row__body">
      <span class="tp-person-row__name">${s.name}</span>
      <span class="tp-person-row__meta">${s.tenure} · ${s.pos} · ${s.rank}</span>
    </div>
  </div>`).join('');
  return `<div class="tp-block">${subhead('Potential Successors')}<div class="tp-successor-grid">${cards}</div></div>`;
}

function successionBlock(pools, succession) {
  const poolRows = pools.map(p => `<div class="tp-pool-item">
    <span class="tp-pool-item__name">${p.name}</span>
    ${p.pct != null ? `<span class="tp-pool-item__pct">${progress(p.pct)}<span>${p.pct}%</span></span>` : ''}
    ${p.status ? badge(p.status, p.tone || (p.status === 'Graduated' ? 'success' : '')) : ''}
  </div>`).join('');
  const succRows = succession.map(s => `<div class="tp-pool-item">
    ${s.head ? icon('sitemap', 16) : avatar(s.initials, 24)}
    <span class="tp-pool-item__name">${s.name}</span>
    <span class="tp-muted">${s.meta || ''}</span>
    ${s.status ? badge(s.status, s.tone || 'warning') : ''}
  </div>`).join('');
  return `<div class="tp-block">
    ${subhead('Talent Pools')}
    <div>${poolRows}</div>
    ${subhead('Succession Plan')}
    <div>${succRows}</div>
  </div>`;
}

function render(e) {
  const body = `<div class="tp-stack">
    ${careerBlock(e.careerRoles)}
    <hr class="sds-divider">
    ${skillsBlock(e.skills, e.otherSkills)}
    <hr class="sds-divider">
    ${successorBlock(e.successors)}
    <hr class="sds-divider">
    ${successionBlock(e.talentPool, e.succession)}
  </div>`;
  return accordion({ id: 'future-potential', title: 'Future Potential', icon: 'rocket', body, open: false });
}

(window.TPS = window.TPS || {}).FuturePotential = render;
})();
