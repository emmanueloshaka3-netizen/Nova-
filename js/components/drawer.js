import { icon } from './icons.js';

const GROUPS = [
  { title: 'Conversations', items: [
    { path: '/chats', label: 'History', icon: 'chats' },
    { path: '/chats?saved', label: 'Saved', icon: 'bookmark' },
  ]},
  { title: 'Workspace', items: [
    { path: '/projects', label: 'Projects', icon: 'projects' },
    { path: '/artifacts', label: 'Artifacts', icon: 'layers' },
    { path: '/research', label: 'Research history', icon: 'search' },
    { path: '/studio', label: 'Coding studio', icon: 'code' },
  ]},
  { title: 'Library', items: [
    { path: '/files', label: 'Files', icon: 'file' },
    { path: '/memory', label: 'Memory', icon: 'brain' },
    { path: '/voice', label: 'Voice', icon: 'mic' },
  ]},
];

let root, lastFocus;

export function initDrawer(host) {
  root = host;
  root.innerHTML = `
    <div class="drawer-scrim" data-close></div>
    <aside class="drawer" id="drawer" aria-label="Library" tabindex="-1">
      <div class="drawer-head"><strong>Library</strong>
        <button class="icon-btn" data-close aria-label="Close library">${icon('close')}</button></div>
      ${GROUPS.map((g) => `<section class="drawer-group"><h3>${g.title}</h3>
        ${g.items.map((i) => `<a class="drawer-link" href="#${i.path.split('?')[0]}" data-path="${i.path.split('?')[0]}">${icon(i.icon)}<span>${i.label}</span></a>`).join('')}
      </section>`).join('')}
    </aside>`;
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]') || e.target.closest('.drawer-link')) closeDrawer();
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });
}

export function openDrawer() {
  lastFocus = document.activeElement;
  document.body.classList.add('drawer-open');
  root.classList.add('drawer-open');
  root.querySelector('.drawer').focus();
}

export function closeDrawer() {
  if (!root.classList.contains('drawer-open')) return;
  root.classList.remove('drawer-open');
  document.body.classList.remove('drawer-open');
  lastFocus?.focus?.();
}

export function markDrawer(path) {
  root.querySelectorAll('.drawer-link').forEach((a) => {
    if (a.dataset.path === path) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}
