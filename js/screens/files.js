import { icon } from '../components/icons.js';
import { confirmDialog, formDialog } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { navigate } from '../core/router.js';
import { esc, timeAgo } from '../core/util.js';
import * as store from '../core/filestore.js';
import * as chats from '../core/chatstore.js';

const MAX_BYTES = 10 * 1024 * 1024;
const FILTERS = [['all', 'All'], ['pdf', 'PDFs'], ['image', 'Images'], ['doc', 'Documents'], ['code', 'Code'], ['sheet', 'Sheets'], ['other', 'Other']];
const fmt = (b) => (b < 1024 ? `${b} B` : b < 1048576 ? `${Math.round(b / 1024)} KB` : `${(b / 1048576).toFixed(1)} MB`);

export default {
  title: 'Files',
  render(el) {
    let q = '', kind = 'all', sort = 'new';
    el.innerHTML = `<div class="stack">
      <div class="list-head"><h1>Files</h1><button class="btn" data-add>${icon('plus')}<span>Add files</span></button></div>
      <input type="file" data-input multiple hidden>
      <p class="muted small">Prototype: files are read on this device only. They are not uploaded, and only their details are kept.</p>
      <div class="field"><label class="sr-only" for="fq">Search files</label><input id="fq" type="search" placeholder="Search files" autocomplete="off"></div>
      <div class="pill-row" role="radiogroup" aria-label="File type">
        ${FILTERS.map(([v, l]) => `<label class="pill"><input type="radio" name="kind" value="${v}" ${v === 'all' ? 'checked' : ''}><span>${l}</span></label>`).join('')}
      </div>
      <div class="field"><label for="fsort">Sort by</label><select id="fsort"><option value="new">Newest first</option><option value="name">Name</option><option value="size">Largest first</option></select></div>
      <div class="stack" id="uploads" style="gap:8px"></div>
      <div class="stack" id="list" style="gap:8px"></div></div>`;
    const $ = (s) => el.querySelector(s);
    const list = $('#list'), uploads = $('#uploads');

    function rowHTML(f) {
      const url = store.getPreview(f.id);
      const preview = url ? `<img src="${url}" alt="Preview of ${esc(f.name)}">`
        : f.textPreview ? `<pre class="preview">${esc(f.textPreview)}</pre>`
        : '<p class="muted small">No preview is kept after you close the app, to protect your privacy.</p>';
      return `<details class="file" data-id="${f.id}"><summary><span class="badge k-${f.kind}">${store.KINDS[f.kind]}</span>
        <span class="file-info"><strong>${esc(f.name)}</strong><span class="muted small">${fmt(f.size)} · ${timeAgo(f.added)}${f.label ? ` · ${esc(f.label)}` : ''}</span></span></summary>
        <div class="file-body">${preview}
          <div class="file-actions"><button data-act="ask">Ask NOVA</button><button data-act="sum">Summarize</button><button data-act="label">Label</button><button data-act="del" class="danger-text">Delete</button></div>
          <p class="muted small">NOVA cannot read the inside of files yet. Ask and Summarize open a chat where it only sees the file name.</p></div></details>`;
    }

    function draw() {
      const rows = store.all().filter((f) => (kind === 'all' || f.kind === kind) && (!q || `${f.name} ${f.label}`.toLowerCase().includes(q)));
      rows.sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name) : sort === 'size' ? b.size - a.size : b.added - a.added));
      if (!rows.length) {
        const none = !store.all().length;
        list.innerHTML = `<div class="empty"><h2>${none ? 'No files yet' : 'Nothing found'}</h2><p class="muted">${none ? 'Add a document, image or spreadsheet to see it here.' : 'Try a different search or filter.'}</p></div>`;
      } else list.innerHTML = rows.map(rowHTML).join('');
    }

    async function addFiles(fileList) {
      for (const file of fileList) {
        if (file.size > MAX_BYTES) { toast(`${file.name} is larger than 10 MB.`, 'error'); continue; }
        const row = document.createElement('div');
        row.className = 'up-row';
        row.innerHTML = '<span></span><progress max="100" value="0"></progress>';
        row.firstChild.textContent = `Reading ${file.name}…`;
        uploads.append(row);
        try {
          const text = await store.readFile(file, (p) => { row.querySelector('progress').value = p; });
          store.add(file, text);
          toast(`${file.name} added`, 'success');
        } catch { toast(`Could not read ${file.name}.`, 'error'); }
        row.remove();
        draw();
      }
    }

    function chatAbout(f, prompt) {
      const c = chats.create(`File: ${f.name}`.slice(0, 48));
      chats.addMessage(c.id, { role: 'user', text: prompt, files: [{ name: f.name, type: f.type, size: f.size }] });
      navigate(`/chat?id=${c.id}&reply=1`);
    }

    $('[data-add]').onclick = () => $('[data-input]').click();
    $('[data-input]').addEventListener('change', (e) => { addFiles([...e.target.files]); e.target.value = ''; });
    $('#fq').addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); draw(); });
    $('#fsort').addEventListener('change', (e) => { sort = e.target.value; draw(); });
    el.querySelectorAll('input[name="kind"]').forEach((r) => r.addEventListener('change', () => { kind = r.value; draw(); }));
    list.addEventListener('click', async (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (!act) return;
      const f = store.get(e.target.closest('.file').dataset.id);
      if (act === 'ask') chatAbout(f, `Tell me about ${f.name}`);
      if (act === 'sum') chatAbout(f, `Summarize ${f.name}`);
      if (act === 'label') {
        const v = await formDialog({ title: 'Label file', fields: [{ name: 'label', label: 'Label (for example, School)', value: f.label, maxlength: 30 }] });
        if (v) { store.update(f.id, { label: v.label }); draw(); }
      }
      if (act === 'del' && await confirmDialog({ title: 'Delete this file?', message: `${f.name} will be removed from your list.`, confirmLabel: 'Delete', danger: true })) {
        store.remove(f.id); toast('File deleted'); draw();
      }
    });
    draw();
  },
};
        
