/* Panel header — sticky 56px bar with title + actions + close.
   Markup contract: [data-panel-close] closes the panel; [data-panel-back] (embedded only) returns to the host panel underneath (both handled in panel.js). */
(function(){
function render() {
  return `
  <header class="tp-header">
    ${window.TP_HAS_BACK ? `<button class="sds-icon-btn tp-header__back" type="button" title="Back" data-panel-back aria-label="Back">${icon('chevronLeft', 20)}</button>` : ''}
    <span class="tp-header__title">Talent Profile</span>
    <button class="sds-icon-btn" type="button" title="Download profile" data-action="download">${icon('download', 20)}</button>
    <button class="sds-icon-btn" type="button" title="More options" data-action="more">${icon('kebab', 20)}</button>
    <button class="sds-icon-btn" type="button" title="Close" data-panel-close aria-label="Close panel">${icon('close', 20)}</button>
  </header>`;
}

(window.TPS = window.TPS || {}).PanelHeader = render;
})();
