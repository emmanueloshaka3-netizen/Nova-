import { icon } from '../components/icons.js';
import { viewHTML, exportText } from '../components/artifactview.js';
import { confirmDialog, formDialog } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { navigate } from '../core/router.js';
import { esc, timeAgo } from '../core/util.js';
import { downloadText, copyText } from '../core/download.js';
import * as store from '../core/artifactstore.js';
import * as chats from '../core/chatstore.js';

export default {
  title: 'Artifact',
  render(el, params) {
    let id = params.id;
    if (params.new && store.TYPES[params.new]) {
      id = store.create(params.new).id;
      history.replaceState(null, '', `#/artifact?id=${id}`);
    }
    if (!store.get(id)) {
      el.innerHTML = '<div class="empty"><h1>Artifact not found</h1><p class="muted">It may have been deleted.</p><a class="btn" href="#/artifacts">Back to artifacts</a></div>';
      return;
    }
    el.innerHTML = `<div class="stack">
      <div class="proj-head"><a class="icon-btn" href="#/artifacts" aria-label="Back to artifacts">${icon('back')}</a>
        <div class="proj-title"><h1></h1><span class="status active"></span></div>
        <button class="icon-btn" data-rename aria-label="Rename">${icon('pencil')}</button>
        <button class="icon-btn" data-del aria-label="Delete artifact">${icon('trash')}</button></div>
      <div class="segmented" role="group" aria-label="Mode"><label><input type="radio" name="mode" value="view" checked><span>View</span></label><label><input type="radio" name="mode" value="edit"><span>Edit</span></label></div>
      <div class="stack" id="stage"></div>
      <div class="file-actions"><button data-dl>Download</button><button data-copy>Copy</button><button data-share>Share</button><button data-hist>History</button><button data-ask>Improve with NOVA</button></div>
      <div id="hist" class="stack" hidden></div>
      <p class="muted small">Prototype: you build artifacts yourself. "Improve with NOVA" opens a chat.</p></div>`;
    const $ = (s) => el.querySelector(s);
    const art = () => store.get(id);
    let mode = 'view', dirty = false;

    function head() { $('.proj-title h1').textContent = art().title; $('.status').textContent = store.TYPES[art().type].label; }
    function draw() {
      const a = art();
      head();
      if (mode === 'view') {
        $('#stage').innerHTML = `<div class="view-box">${viewHTML(a.type, a.content)}</div><p class="muted small">Viewing. Switch to Edit to make changes.</p>`;
      } else {
        $('#stage').innerHTML = `<p class="muted small">${esc(store.TYPES[a.type].hint)}</p>
          <label class="sr-only" for="ta">Content</label><textarea id="ta" class="art-ta" spellcheck="false" rows="14"></textarea>
          <div class="file-actions"><button class="btn" data-save>Save</button><button data-discard>Discard changes</button><span class="muted small" id="state">No changes</span></div>`;
        $('#ta').value = a.content; dirty = false;
        $('#ta').addEventListener('input', () => { dirty = true; $('#state').textContent = 'Unsaved changes'; });
      }
    }
    function drawHistory() {
      const h = $('#hist'), a = art();
      h.hidden = !h.hidden;
      h.innerHTML = a.versions.length ? `<h2>Earlier versions</h2>` + a.versions.map((v, i) => `<div class="list-row"><span class="list-main"><strong>${timeAgo(v.ts)}</strong><span class="muted small">${esc(v.content.slice(0, 60).replace(/\s+/g, ' '))}</span></span><button class="icon-btn" data-restore="${i}" aria-label="Restore this version">${icon('refresh')}</button></div>`).join('')
        : '<p class="muted">No earlier versions yet. Each save keeps the previous one.</p>';
    }

    el.querySelectorAll('input[name="mode"]').forEach((r) => r.addEventListener('change', async () => {
      if (r.value === 'view' && dirty && !(await confirmDialog({ title: 'Discard unsaved changes?', message: 'Your edits have not been saved.', confirmLabel: 'Discard', danger: true }))) {
        el.querySelector('input[name="mode"][value="edit"]').checked = true; return;
      }
      mode = r.value; draw();
    }));

    el.firstElementChild.addEventListener('click', async (e) => {
      const b = (a) => e.target.closest(`[${a}]`);
      const a = art();
      if (b('data-save')) { store.saveContent(id, $('#ta').value); dirty = false; $('#state').textContent = 'Saved'; toast('Saved', 'success'); }
      if (b('data-discard')) draw();
      if (b('data-restore')) { store.restore(id, +b('data-restore').dataset.restore); toast('Version restored', 'success'); drawHistory(); drawHistory(); draw(); }
      if (b('data-hist')) drawHistory();
      if (b('data-dl')) { const t = store.TYPES[a.type]; downloadText(`${a.title.replace(/[^\w-]+/g, '-').toLowerCase() || 'artifact'}.${t.ext}`, exportText(a.type, a.content), t.mime); }
      if (b('data-copy')) toast(await copyText(a.content) ? 'Copied' : 'Copy is not available here.', 'success');
      if (b('data-share')) {
        if (navigator.share) { try { await navigator.share({ title: a.title, text: a.content }); } catch { /* cancelled */ } }
        else toast((await copyText(a.content)) ? 'Sharing is not available here, so it was copied.' : 'Sharing is not available here.');
      }
      if (b('data-ask')) {
        const c = chats.create(`Improve: ${a.title}`.slice(0, 48));
        chats.addMessage(c.id, { role: 'user', text: `Improve this ${store.TYPES[a.type].label.toLowerCase()}: ${a.title}` });
        navigate(`/chat?id=${c.id}&reply=1`);
      }
      if (b('data-rename')) {
        const v = await formDialog({ title: 'Rename artifact', fields: [{ name: 't', label: 'Title', value: a.title, required: true, maxlength: 80 }] });
        if (v) { store.rename(id, v.t); head(); }
      }
      if (b('data-del') && await confirmDialog({ title: 'Delete this artifact?', message: 'This cannot be undone.', confirmLabel: 'Delete', danger: true })) {
        store.remove(id); toast('Artifact deleted'); navigate('/artifacts');
      }
    });
    draw();
  },
};
        
