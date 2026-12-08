import { icon } from '../components/icons.js';
import { confirmDialog, formDialog } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { esc, timeAgo } from '../core/util.js';
import * as memory from '../core/memorystore.js';
import * as projects from '../core/projectstore.js';
import * as chats from '../core/chatstore.js';

const TABS = [['personal', 'Personal'], ['project', 'Project'], ['context', 'Context']];
const NOTE = '<p class="muted small">Prototype: the demo replies do not read memory yet.</p>';

export default {
  title: 'Memory',
  render(el) {
    let tab = 'personal';
    el.innerHTML = `<div class="stack"><h1>Memory</h1>
      <section class="card"><label class="switch-row" for="mem-switch"><span><strong>Memory</strong><span class="muted small" id="mem-state"></span></span>
        <input type="checkbox" role="switch" id="mem-switch"></label></section>
      <div class="segmented" role="group" aria-label="Memory type">${TABS.map(([v, l]) => `<label><input type="radio" name="tab" value="${v}" ${v === tab ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
      <div class="stack" id="pane"></div></div>`;
    const $ = (s) => el.querySelector(s);
    const pane = $('#pane'), sw = $('#mem-switch');
    sw.checked = memory.enabled();

    const item = (m) => `<div class="list-row mem-item"><span class="list-main"><span>${esc(m.text)}</span><span class="muted small">${timeAgo(m.updated)}</span></span>
      <button class="icon-btn" data-edit="${m.id}" aria-label="Edit memory">${icon('pencil')}</button>
      <button class="icon-btn" data-del="${m.id}" aria-label="Delete memory">${icon('trash')}</button></div>`;
    const addBtn = (attrs) => `<button class="btn" ${attrs} ${memory.enabled() ? '' : 'disabled'}>${icon('plus')}<span>Add memory</span></button>`;

    function draw() {
      $('#mem-state').textContent = memory.enabled() ? 'On. NOVA only remembers what you add here.' : 'Off. Nothing new can be added.';
      if (tab === 'personal') {
        const rows = memory.list('personal');
        pane.innerHTML = `<p class="muted">Things you want NOVA to know about you. Nothing is saved unless you add it.</p>${addBtn('data-add="personal"')}
          ${rows.length ? rows.map(item).join('') + '<button class="btn ghost" data-clear="personal">Delete all personal memory</button>' : '<div class="empty"><p class="muted">No personal memories yet.</p></div>'}${NOTE}`;
      } else if (tab === 'project') {
        const ps = projects.all();
        pane.innerHTML = `<p class="muted">Notes that belong to one project only.</p>` + (ps.length ? ps.map((p) => {
          const rows = memory.list('project', p.id);
          return `<section class="card stack"><h2>${esc(p.name)}</h2>${rows.map(item).join('') || '<p class="muted small">No memories for this project.</p>'}
            ${addBtn(`data-add="project" data-pid="${p.id}"`)}</section>`;
        }).join('') : '<div class="empty"><p class="muted">Create a project first.</p><a class="btn" href="#/projects?new=1">New project</a></div>') + NOTE;
      } else {
        const cs = chats.all();
        pane.innerHTML = `<p class="muted">Context is what NOVA can see inside one chat while you are talking. It is not saved as memory, and it goes when you clear or delete the chat.</p>
          ${cs.length ? cs.map((c) => `<div class="list-row"><span class="list-main"><strong>${esc(c.title)}</strong><span class="muted small">${c.messages.length} messages</span></span>
            <button class="icon-btn" data-ctx="${c.id}" aria-label="Clear context for ${esc(c.title)}">${icon('trash')}</button></div>`).join('') : '<div class="empty"><p class="muted">No chats yet.</p></div>'}`;
      }
    }

    sw.addEventListener('change', () => { memory.setEnabled(sw.checked); toast(sw.checked ? 'Memory turned on' : 'Memory turned off'); draw(); });
    el.querySelectorAll('input[name="tab"]').forEach((r) => r.addEventListener('change', () => { tab = r.value; draw(); }));
    const ask = (t, v = '') => formDialog({ title: t, fields: [{ name: 'text', label: 'Memory', type: 'textarea', rows: 3, value: v, required: true, maxlength: 300 }] });

    pane.addEventListener('click', async (e) => {
      const b = (a) => e.target.closest(`[${a}]`);
      if (b('data-add')) {
        const v = await ask('Add memory');
        if (v) { memory.add({ cat: b('data-add').dataset.add, text: v.text, projectId: b('data-add').dataset.pid || null }); toast('Memory saved', 'success'); draw(); }
      }
      if (b('data-edit')) {
        const id = b('data-edit').dataset.edit;
        const cur = [...memory.list('personal'), ...memory.list('project')].find((m) => m.id === id);
        const v = await ask('Edit memory', cur?.text);
        if (v) { memory.update(id, v.text); draw(); }
      }
      if (b('data-del')) { memory.remove(b('data-del').dataset.del); toast('Memory deleted'); draw(); }
      if (b('data-clear') && await confirmDialog({ title: 'Delete all personal memory?', message: 'This cannot be undone.', confirmLabel: 'Delete all', danger: true })) { memory.clear('personal'); draw(); }
      if (b('data-ctx') && await confirmDialog({ title: 'Clear this conversation?', message: 'Its messages will be deleted. The chat itself stays.', confirmLabel: 'Clear', danger: true })) {
        chats.truncate(b('data-ctx').dataset.ctx, 0); toast('Context cleared'); draw();
      }
    });
    draw();
  },
};
