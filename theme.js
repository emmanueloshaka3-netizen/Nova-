const KEY = 'nova.theme';
const query = matchMedia('(prefers-color-scheme: light)');
const COLORS = { dark: '#080D18', light: '#F4F7FB' };

export function getPref() {
  try { return localStorage.getItem(KEY) || 'dark'; } catch { return 'dark'; }
}

function apply(pref) {
  const theme = pref === 'system' ? (query.matches ? 'light' : 'dark') : pref;
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COLORS[theme]);
}

export function setPref(pref) {
  try { localStorage.setItem(KEY, pref); } catch { /* ignore */ }
  apply(pref);
}

export function initTheme() {
  apply(getPref());
  query.addEventListener('change', () => { if (getPref() === 'system') apply('system'); });
}
