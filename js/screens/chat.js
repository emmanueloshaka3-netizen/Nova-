import { icon } from '../components/icons.js';
import { confirmDialog } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { navigate } from '../core/router.js';
import { esc, timeAgo } from '../core/util.js';
import * as chats from '../core/chatstore.js';

export default {
  title: 'Chats',
  render(el) {
    let query = '', filter = 'all';
    el.innerHTML = `<div class="stack">
      <div class="list-head"><h1>Chats</h1><button class="btn" data-new>${icon('plus')}<span>New chat</span></button></div>
      <div class="field"><label class="sr-only" for="q">Search chats</label><input id="q" type="search" placeholder="Search conversations" autocomplete="off"></div>
      <div class="segmented two">
        <label><input type="radio" name="f" value="all" checked><span>All</span></label>
        <label><input type="radio" name="f" value="saved"><span>Saved</span></label>
      </div>
      <div class="stack" id="list" style="gap:8px"></div></div>`;
    const list = el.querySelector('#list');

    function draw() {
      const q = query.toLowerCase();
      const rows = chats.all().filter((c) =>
        (filter === 'all' || c.saved) &&
        (!q || c.title.toLowerCase().includes(q) || c.messages.some((m) => m.text.toLowerCase().includes(q))));
      if (!rows.length) {
        const none = !chats.all().length;
        list.innerHTML = `<div class="empty"><h2>${none ? 'No conversations yet' : 'Nothing found'}</h2><p class="muted">${none ? 'Start a new chat to see it here.' : 'Try a different search or filter.'}</p></div>`;
        return;
      }
      list.innerHTML = rows.map((c) => {
        const last = (c.messages.at(-1)?.text || 'No messages yet').replace(/[*`#]/g, '').replace(/\s+/g, ' ');
        return `<div class="list-row"><a class="list-main" href="#/chat?id=${c.id}"><strong>${esc(c.title)}</strong>
          <span class="muted">${esc(last.slice(0, 60))} · ${timeAgo(c.updated)}</span></a>
          <button class="icon-btn ${c.saved ? 'on' : ''}" data-save="${c.id}" aria-pressed="${c.saved}" aria-label="Save conversation">${icon('bookmark')}</button>
          <button class="icon-btn" data-del="${c.id}" aria-label="Delete conversation">${icon('trash')}</button></div>`;
      }).join('');
    }

    el.querySelector('#q').addEventListener('input', (e) => { query = e.target.value; draw(); });
    el.querySelectorAll('input[name="f"]').forEach((r) => r.addEventListener('change', () => { filter = r.value; draw(); }));
    el.querySelector('[data-new]').onclick = () => navigate(`/chat?id=${chats.create().id}`);
    list.addEventListener('click', async (e) => {
      const s = e.target.closest('[data-save]')?.dataset.save;
      if (s) { chats.toggleSaved(s); draw(); return; }
      const d = e.target.closest('[data-del]')?.dataset.del;
      if (d && await confirmDialog({ title: 'Delete this conversation?', message: 'This cannot be undone.', confirmLabel: 'Delete', danger: true })) {
        chats.remove(d); toast('Conversation deleted'); draw();
      }
    });
    draw();
  },
};
    
