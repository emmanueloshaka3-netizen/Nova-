import { initTheme, setPref } from './core/theme.js';
import { applyTextSize } from './core/prefs.js';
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
import files from './screens/files.js';
import memory from './screens/memory.js';
import studio from './screens/studio.js';
import create from './screens/create.js';
import artifacts from './screens/artifacts.js';
import artifact from './screens/artifact.js';
import research from './screens/research.js';

initTheme();
applyTextSize();

// Screens. Each is { title, render(el) }. Stubs are replaced stage by stage.
register('/home', home);
register('/chats', chats);
register('/chat', chat);
register('/projects', projectsList);
register('/project', projectPage);
register('/create', create);
register('/settings', settings);
register('/artifacts', artifacts);
register('/artifact', artifact);
register('/research', research);
register('/studio', studio);
register('/files', files);
register('/memory', memory);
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
  const TAB = { '/chat': '/chats', '/project': '/projects', '/artifact': '/create', '/artifacts': '/create', '/studio': '/create', '/research': '/create' };
  const DRAWER = { '/chat': '/chats', '/project': '/projects', '/artifact': '/artifacts' };
  markActive(tabbar, TAB[path] || path); // detail screens belong to a tab
  markDrawer(DRAWER[path] || path);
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
