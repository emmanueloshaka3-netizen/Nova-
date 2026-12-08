import { esc, timeAgo } from '../core/util.js';
import * as store from '../core/artifactstore.js';

export default {
  title: 'Artifacts',
  render(el) {
    let q = '', type = 'all';
    el.innerHTML = `<div class="stack"><div class="list-head"><h1>Artifacts</h1><a class="btn" href="#/create">New</a></div>
      <div class="field"><label class="sr-only" for="aq">Search artifacts</label><input id="aq" type="search" placeholder="Search artifacts" autocomplete="off"></div>
      <div class="pill-row" role="radiogroup" aria-label="Type">${[['all', 'All'], ...Object.entries(store.TYPES).map(([k, v]) => [k, v.label])].map(([v, l]) =>
        `<label class="pill"><input type="radio" name="type" value="${v}" ${v === 'all' ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
      <div class="stack" id="list"></div></div>`;
    const list = el.querySelector('#list');
    function draw() {
      const rows = store.all().filter((a) => (type === 'all' || a.type === type) && (!q || a.title.toLowerCase().includes(q)));
      list.innerHTML = rows.length ? rows.map((a) => `<a class="card proj-card" href="#/artifact?id=${a.id}">
        <div class="proj-card-top"><strong>${esc(a.title)}</strong><span class="status active">${store.TYPES[a.type].label}</span></div>
        <span class="muted small">Edited ${timeAgo(a.updated)} · ${a.versions.length} earlier version${a.versions.length === 1 ? '' : 's'}</span></a>`).join('')
        : `<div class="empty"><h2>${store.all().length ? 'Nothing found' : 'No artifacts yet'}</h2><p class="muted">${store.all().length ? 'Try a different search or type.' : 'Documents, pages, diagrams, tables and charts you make appear here.'}</p><a class="btn" href="#/create">Create one</a></div>`;
    }
    el.querySelector('#aq').addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); draw(); });
    el.querySelectorAll('input[name="type"]').forEach((r) => r.addEventListener('change', () => { type = r.value; draw(); }));
    draw();
  },
};
