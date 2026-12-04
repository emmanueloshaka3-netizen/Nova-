import { initTheme, getPref, setPref } from './core/theme.js';
import { register, startRouter } from './core/router.js';
import { icon, novaMark } from './components/icons.js';
import { renderTabbar, markActive } from './components/nav.js';
import { initDrawer, openDrawer, markDrawer } from './components/drawer.js';
import { comingScreen } from './screens/stub.js';
import settings from './screens/settings.js';

initTheme();

// Screens. Each is { title, render(el) }. Stubs are replaced stage by stage.
register('/home', comingScreen({ title: 'Home', icon: 'home', text: 'Your dashboard with the message composer and quick actions.', stage: 3 }));
register('/chats', comingScreen({ title: 'Chats', icon: 'chats', text: 'Conversation history and saved chats.', stage: 3 }));
register('/projects', comingScreen({ title: 'Projects', icon: 'projects', text: 'Long-term workspaces with their own files and instructions.', stage: 4 }));
register('/create', comingScreen({ title: 'Create', icon: 'create', text: 'Start an artifact, a coding session or a research task.', stage: 6 }));
register('/settings', settings);
register('/artifacts', comingScreen({ title: 'Artifacts', icon: 'layers', text: 'Documents, pages and diagrams NOVA has made.', stage: 6 }));
register('/research', comingScreen({ title: 'Research', icon: 'search', text: 'Sources, findings and reports.', stage: 6 }));
register('/studio', comingScreen({ title: 'Coding studio', icon: 'code', text: 'Editor, file explorer and preview.', stage: 6 }));
register('/files', comingScreen({ title: 'Files', icon: 'file', text: 'Uploads, previews and analysis.', stage: 5 }));
register('/memory', comingScreen({ title: 'Memory', icon: 'brain', text: 'See, edit and delete what NOVA remembers.', stage: 5 }));
register('/voice', comingScreen({ title: 'Voice', icon: 'mic', text: 'Talk with NOVA hands-free.', stage: 7 }));

// Top bar
const topbar = document.getElementById('topbar');
function themeButton() {
  const light = document.documentElement.dataset.theme === 'light';
  return `<button class="icon-btn" id="theme-btn" aria-label="Switch to ${light ? 'dark' : 'light'} theme">${icon(light ? 'moon' : 'sun')}</button>`;
}
function renderTopbar() {
  topbar.innerHTML = `<button class="icon-btn" id="menu-btn" aria-label="Open library">${icon('menu')}</button>
    <div class="brand">${novaMark}<span>NOVA</span></div><span class="spacer"></span>${themeButton()}`;
}
renderTopbar();
topbar.addEventListener('click', (e) => {
  if (e.target.closest('#menu-btn')) openDrawer();
  if (e.target.closest('#theme-btn')) {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    setPref(next);
    renderTopbar();
  }
});

// Navigation
const tabbar = document.getElementById('tabbar');
renderTabbar(tabbar);
initDrawer(document.getElementById('drawer-root'));

startRouter(document.getElementById('view'), (path) => {
  markActive(tabbar, path);
  markDrawer(path);
  renderTopbar(); // keeps the theme icon in sync if theme changed in Settings
});
