import { icon } from './icons.js';

export const TABS = [
  { path: '/home', label: 'Home', icon: 'home' },
  { path: '/chats', label: 'Chats', icon: 'chats' },
  { path: '/projects', label: 'Projects', icon: 'projects' },
  { path: '/create', label: 'Create', icon: 'create' },
  { path: '/settings', label: 'Settings', icon: 'settings' },
];

export function renderTabbar(root) {
  root.innerHTML = TABS.map((t) =>
    `<a class="tab" href="#${t.path}" data-path="${t.path}">${icon(t.icon)}<span>${t.label}</span></a>`
  ).join('');
}

export function markActive(root, path) {
  root.querySelectorAll('.tab').forEach((a) => {
    if (a.dataset.path === path) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}
