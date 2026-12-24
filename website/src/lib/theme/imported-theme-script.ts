/**
 * The Rift demo's pre-paint script: a visitor's own look (imported-theme.ts) is on the
 * page before anything of the demo is drawn, so a reload never flashes another theme.
 * The hook repeats it once the page is live, and holds it from there.
 */

import { IMPORTED_FONT_ATTR, IMPORTED_THEME_KEY, IMPORTED_THEME_ON_KEY } from "./brand";

export const importedThemeScript = `
(function () {
  try {
    if (localStorage.getItem('${IMPORTED_THEME_ON_KEY}') !== '1') return;
    var theme = JSON.parse(localStorage.getItem('${IMPORTED_THEME_KEY}'));
    if (!theme || !theme.source) return;
    var style = document.createElement('style');
    style.id = '${IMPORTED_THEME_KEY}';
    style.textContent = theme.css;
    document.head.appendChild(style);
    theme.fonts.forEach(function (href) {
      var link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.setAttribute('${IMPORTED_FONT_ATTR}', '');
      document.head.appendChild(link);
    });
    document.documentElement.setAttribute('data-brand', theme.id);
  } catch (e) {}
})();
`;
