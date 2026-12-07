import { icon } from '../components/icons.js';
import { formDialog } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { navigate } from '../core/router.js';
import { esc, timeAgo } from '../core/util.js';
import * as projects from '../core/projectstore.js';

const LABEL = { active: 'Active', paused: 'Paused', done: 'Done' };

export default {
  title: 'Projects',
  render(el, params) {
    let filter = 'all';
    el.innerHTML = `<div class="stack">
      <div class="list-head"><h1>Projects</h1><button class="btn" data-new>${icon('plus')}<span>New project</span></button></div>
      <div class="segmented four" role="group" aria-label="Filter projects">
        ${['all', 'active', 'paused', 'done'].map((f) => `<label><input type="radio" name="pf" value="${f}" ${f === 'all' ? 'checked' : ''}><span>${f[0].toUpperCase() + f.slice(1)}</span></label>`).join('')}
      </div>
      <div class="stack" id="list"></div></div>`;
    const list = el.querySelector('#list');

    function draw() {
      const rows = projects.all().filter((p) => filter === 'all' || p.status === filter);
      if (!rows.length) {
        const none = !projects.all().length;
        list.innerHTML = `<div class="empty"><h2>${none ? 'No projects yet' : 'Nothing here'}</h2><p class="muted">${none ? 'A project keeps related chats, files and instructions together.' : 'No projects match this filter.'}</p></div>`;
        return;
      }
      list.innerHTML = rows.map((p) => `<a class="card proj-card" href="#/project?id=${p.id}">
        <div class="proj-card-top"><strong>${esc(p.name)}</strong><span class="status ${p.status}">${LABEL[p.status]}</span></div>
        ${p.desc ? `<p class="muted">${esc(p.desc)}</p>` : ''}
        <span class="muted small">${p.chatIds.length} chats · ${p.files.length} files · ${timeAgo(p.updated)}</span></a>`).join('');
    }

    async function newProject() {
      const v = await formDialog({ title: 'New project', confirmLabel: 'Create', fields: projects.projectFields() });
      if (!v) return;
      const p = projects.create(v);
      toast('Project created', 'success');
      navigate(`/project?id=${p.id}`);
    }

    el.querySelectorAll('input[name="pf"]').forEach((r) => r.addEventListener('change', () => { filter = r.value; draw(); }));
    el.querySelector('[data-new]').onclick = newProject;
    draw();
    if (params.new === '1') { history.replaceState(null, '', '#/projects'); newProject(); }
  },
};
