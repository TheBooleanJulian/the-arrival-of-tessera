/**
 * Markup for the title wordmark shown by the shell's main menu. The shell inserts this as HTML into
 * its heading and adds its own aria-label. The layered letters are decorative, so the visual copies
 * used by the Tessera anomaly effect are drawn with CSS pseudo-elements from `data-text`.
 */
export const TITLE_LOGO_HTML = [
  '<span class="title-logo" aria-hidden="true">',
  '<span class="title-logo__kicker">The Arrival of</span>',
  '<span class="title-logo__tessera" data-text="TESSERA">TESSERA</span>',
  '</span>',
].join('');
