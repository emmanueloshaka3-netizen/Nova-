import { initTheme, setPref } from './core/theme.js';
import { register, startRouter } from './core/router.js';
import { runIntro } from './core/intro.js';
import { icon } from './components/icons.js';
import { logoMark } from './components/logo.js';
import { renderTabbar, markActive } from './components/nav.js';
import { initDrawer, openDrawer, markDrawer } from './components/drawer.js';
import { comingScreen } from './screens/stub.js';
import settings from './screens/settings.js';
import home from './screens/home.js';
import chats from './screens/chats.js';
import chat from './screens/chat.js';
import projectsList from './screens/projects.js';
import projectPage from './screens/project.js';

initTheme();

// Screens. Each is { title, render(el) }. Stubs are replaced stage by stage.
register('/home', home);
register('/chats', chats);
register('/chat', chat);
register('/projects', projectsList);
register('/project', projectPage);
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
    <div class="brand">${logoMark()}<span>NOVA</span></div><span class="spacer"></span>${themeButton()}`;
}
renderTopbar();
topbar.addEventListener('click', (e) => {
  if (e.target.closest('#menu-btn')) openDrawer();
  if (e.target.closest('#theme-btn')) {
    setPref(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
    renderTopbar();
  }
});

// Navigation
const tabbar = document.getElementById('tabbar');
renderTabbar(tabbar);
initDrawer(document.getElementById('drawer-root'));

startRouter(document.getElementById('view'), (path) => {
  const tab = path === '/chat' ? '/chats' : path === '/project' ? '/projects' : path; // detail screens belong to their tab
  markActive(tabbar, tab);
  markDrawer(tab);
  renderTopbar();
});

// Launch: splash, then onboarding the first time. Visit #/welcome to replay it.
let intro = false;
async function launch(opts) {
  if (intro) return;
  intro = true;
  await runIntro(opts);
  intro = false;
}
function checkWelcome() {
  if (location.hash === '#/welcome') {
    history.replaceState(null, '', '#/home');
    launch({ force: true, skipSplash: true });
    return true;
  }
  return false;
}
addEventListener('hashchange', checkWelcome);
if (!checkWelcome()) launch();
