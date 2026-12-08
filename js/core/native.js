import { closeDrawer } from '../components/drawer.js';

// Extra behaviour when NOVA runs inside the Android app (Capacitor). Does nothing in a normal browser.
export function initNative() {
  const cap = window.Capacitor;
  if (!cap?.isNativePlatform?.()) return;
  document.documentElement.classList.add('native');

  // Keep the status and navigation bar icons readable in both themes.
  const syncBars = () => {
    try { cap.Plugins?.SystemBars?.setStyle({ style: document.documentElement.dataset.theme === 'light' ? 'LIGHT' : 'DARK' }); } catch { /* optional */ }
  };
  syncBars();
  new MutationObserver(syncBars).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // Android back button: close the drawer, then go back, and leave the app from Home.
  cap.Plugins?.App?.addListener('backButton', () => {
    if (document.querySelector('dialog[open]')) return;
    if (document.body.classList.contains('drawer-open')) return closeDrawer();
    if (!location.hash || location.hash === '#/home') cap.Plugins.App.exitApp();
    else history.back();
  });
}
