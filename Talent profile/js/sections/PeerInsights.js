/* Peer Insights — peer feedback summary, 360° process, recognitions & award. */
(function(){
const fbList = arr => `<ul class="tp-fb-list">${arr.map(i => `<li>${i}</li>`).join('')}</ul>`;

function feedbackBlock(fb) {
  return `<div class="tp-block">
    ${subhead('Peer Feedback')}
    <div class="sds-alert sds-alert--info">${icon('sparkle', 16)}<span>${fb.summary}</span></div>
    <div class="tp-fb-cols">
      <div class="tp-fb-col">
        <span class="tp-fb-col__head">${icon('thumbsUp', 16, 'tp-tone-success')} Strengths</span>
        ${fbList(fb.strengths)}
      </div>
      <div class="tp-fb-col">
        <span class="tp-fb-col__head">${icon('target', 16, 'tp-tone-warning')} Areas to develop</span>
        ${fbList(fb.development)}
      </div>
    </div>
  </div>`;
}

function msfBlock(m) {
  return `<div class="tp-block">
    ${subhead('360° Feedback')}
    <div class="sds-card">
      <div class="tp-block">
        <span class="tp-fb-col__head">${icon('users', 16)} ${m.title}<span class="tp-muted"> · ${m.date}</span></span>
        <p class="tp-prose">${m.body}</p>
      </div>
    </div>
  </div>`;
}

function recognitionBlock(recs, award) {
  const chips = recs.map(r => `<span class="tp-recog">
    ${icon(r.icon, 16, 'tp-tone-' + r.tone)} ${r.label}${r.count ? ' ' + badge(r.count, 'count') : ''}
  </span>`).join('');
  return `<div class="tp-block">
    ${subhead('Recognitions & Awards')}
    <div class="tp-recog-row">${chips}</div>
    <div class="tp-award">
      <span class="tp-award__icon">${icon('trophy', 24)}</span>
      <div>
        <div class="tp-award__title">${award.title}</div>
        <div class="tp-award__quote">${award.quote}</div>
      </div>
    </div>
  </div>`;
}

function render(e) {
  const body = `<div class="tp-stack">
    ${feedbackBlock(e.peerFeedback)}
    <hr class="sds-divider">
    ${msfBlock(e.msf)}
    <hr class="sds-divider">
    ${recognitionBlock(e.recognitions, e.award)}
  </div>`;
  return accordion({ id: 'peer-insights', title: 'Peer Insights', icon: 'users', body, open: false });
}

(window.TPS = window.TPS || {}).PeerInsights = render;
})();
