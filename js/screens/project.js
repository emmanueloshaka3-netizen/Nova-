import { icon } from '../components/icons.js';
import { confirmDialog, formDialog } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { navigate } from '../core/router.js';
import { esc, timeAgo } from '../core/util.js';
import * as projects from '../core/projectstore.js';
import * as chats from '../core/chatstore.js';

const STATUS = { active: 'Active', paused: 'Paused', done: 'Done' };
const MAX_BYTES = 10 * 1024 * 1024;
const fmt = (b) => (b < 1024 ? `${b} B` : b < 1048576 ? `${Math.round(b / 1024)} KB` : `${(b / 1048576).toFixed(1)} MB`);

export default {
  title: 'Project',
  render(el, params) {
    const id = params.id;
    if (!projects.get(id)) {
      el.innerHTML = `<div class="empty"><h1>Project not found</h1><p class="muted">It may have been deleted.</p><a class="btn" href="#/projects">Back to projects</a></div>`;
      return;
    }
    el.innerHTML = `<div class="stack">
      <div class="proj-head">
        <a class="icon-btn" href="#/projects" aria-label="Back to projects">${icon('back')}</a>
        <div class="proj-title"><h1></h1><span class="status"></span></div>
        <button class="icon-btn" data-edit aria-label="Edit project">${icon('pencil')}</button>
        <button class="icon-btn" data-del aria-label="Delete project">${icon('trash')}</button>
      </div>
      <div class="segmented four" role="group" aria-label="Project sections">
        ${[['overview', 'Overview'], ['chats', 'Chats'], ['files', 'Files'], ['activity', 'Activity']].map(([v, l], i) =>
          `<label><input type="radio" name="tab" value="${v}" ${i ? '' : 'checked'}><span>${l}</span></label>`).join('')}
      </div>
      <div id="pane" class="stack"></div></div>`;

    const $ = (s) => el.querySelector(s);
    const pane = $('#pane');
    let tab = 'overview';
    const proj = () => projects.get(id);

    function head() {
      const p = proj();
      $('.proj-title h1').textContent = p.name;
      const s = $('.status');
      s.className = `status ${p.status}`;
      s.textContent = STATUS[p.status];
    }

    const views = {
      overview(p) {
        return `<section class="card stack"><h2>About</h2>${p.desc ? `<p class="pre">${esc(p.desc)}</p>` : '<p class="muted">No description yet. Use the pencil to add one.</p>'}</section>
          <section class="card stack"><h2>Instructions</h2>${p.instructions ? `<p class="pre">${esc(p.instructions)}</p>` : '<p class="muted">No instructions yet.</p>'}
            <p class="muted small">Saved with the project. The demo replies do not use them yet.</p></section>
          <section class="card stack"><h2>Status</h2><div class="segmented" role="group" aria-label="Project status">
            ${Object.entries(STATUS).map(([v, l]) => `<label><input type="radio" name="status" value="${v}" ${p.status === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></section>`;
      },
      chats(p) {
        const rows = p.chatIds.map((cid) => chats.get(cid)).filter(Boolean);
        return `<button class="btn" data-newchat>${icon('plus')}<span>New chat in this project</span></button>
          ${rows.length ? rows.map((c) => `<a class="list-row" href="#/chat?id=${c.id}"><span class="list-main"><strong>${esc(c.title)}</strong><span class="muted">${timeAgo(c.updated)}</span></span></a>`).join('')
            : '<div class="empty"><p class="muted">No chats in this project yet.</p></div>'}`;
      },
      files(p) {
        return `<button class="btn" data-addfile>${icon('plus')}<span>Add files</span></button>
          <input type="file" data-file-input multiple hidden>
          <p class="muted small">Prototype: files are listed here but not uploaded or analysed yet.</p>
          ${p.files.length ? p.files.map((f) => `<div class="list-row"><span class="list-main file-main">${icon('file')}<span><strong>${esc(f.name)}</strong><span class="muted small">${fmt(f.size)}</span></span></span>
            <button class="icon-btn" data-rmfile="${f.id}" aria-label="Remove ${esc(f.name)}">${icon('trash')}</button></div>`).join('')
            : '<div class="empty"><p class="muted">No files yet.</p></div>'}`;
      },
      activity(p) {
        return `<ul class="act-list">${[...p.activity].reverse().map((a) => `<li><span>${esc(a.text)}</span><span class="muted small">${timeAgo(a.ts)}</span></li>`).join('')}</ul>`;
      },
    };

    function draw() { head(); pane.innerHTML = views[tab](proj()); }

    el.querySelectorAll('input[name="tab"]').forEach((r) => r.addEventListener('change', () => { tab = r.value; draw(); }));

    pane.addEventListener('change', (e) => {
      if (e.target.name === 'status') { projects.setStatus(id, e.target.value); head(); toast(`Status: ${STATUS[e.target.value]}`, 'success'); }
      if (e.target.matches('[data-file-input]')) {
        const ok = [];
        for (const f of e.target.files) {
          if (f.size > MAX_BYTES) toast(`${f.name} is larger than 10 MB.`, 'error'); else ok.push(f);
        }
        if (ok.length) { projects.addFiles(id, ok); draw(); }
      }
    });
    pane.addEventListener('click', (e) => {
      if (e.target.closest('[data-newchat]')) {
        const c = chats.create('New chat');
        projects.addChat(id, c.id);
        navigate(`/chat?id=${c.id}`);
      }
      if (e.target.closest('[data-addfile]')) pane.querySelector('[data-file-input]').click();
      const rm = e.target.closest('[data-rmfile]')?.dataset.rmfile;
      if (rm) { projects.removeFile(id, rm); draw(); toast('File removed'); }
    });

    $('[data-edit]').onclick = async () => {
      const v = await formDialog({ title: 'Edit project', fields: projects.projectFields(proj()) });
      if (v) { projects.update(id, v); draw(); toast('Project updated', 'success'); }
    };
    $('[data-del]').onclick = async () => {
      const ok = await confirmDialog({ title: 'Delete this project?', message: 'Its chats stay in your Chats list. This cannot be undone.', confirmLabel: 'Delete', danger: true });
      if (ok) { projects.remove(id); toast('Project deleted'); navigate('/projects'); }
    };
    draw();
  },
};
