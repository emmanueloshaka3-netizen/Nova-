import { icon } from '../components/icons.js';
import { renderMarkdown } from '../components/markdown.js';
import { confirmDialog, formDialog } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { navigate } from '../core/router.js';
import { esc, timeAgo } from '../core/util.js';
import { downloadText, copyText } from '../core/download.js';
import * as store from '../core/researchstore.js';
import * as chats from '../core/chatstore.js';

const SOURCE_FIELDS = (s = {}) => [
  { name: 'title', label: 'Title', value: s.title || '', required: true, maxlength: 140 },
  { name: 'url', label: 'Link (optional, https://…)', value: s.url || '', maxlength: 300 },
  { name: 'author', label: 'Author or publisher', value: s.author || '', maxlength: 80 },
  { name: 'year', label: 'Year', value: s.year || '', maxlength: 4 },
  { name: 'note', label: 'Note', type: 'textarea', rows: 2, value: s.note || '', maxlength: 400 },
];
const validSource = (v) => (v.url && !/^https?:\/\//i.test(v.url) ? 'The link must start with http:// or https://' : v.year && !/^\d{4}$/.test(v.year) ? 'Year must be four digits, like 2024.' : '');

function list(el, params) {
  el.innerHTML = `<div class="stack"><div class="list-head"><h1>Research</h1><button class="btn" data-new>${icon('plus')}<span>New</span></button></div>
    <p class="muted small">A notebook for sources and findings. NOVA does not search the web yet, so you add what you find.</p><div class="stack" id="list"></div></div>`;
  const draw = () => {
    const rows = store.all();
    el.querySelector('#list').innerHTML = rows.length ? rows.map((r) => `<a class="card proj-card" href="#/research?id=${r.id}"><strong>${esc(r.topic)}</strong>
      <span class="muted small">${r.sources.length} sources · ${r.findings.length} findings · ${timeAgo(r.updated)}</span></a>`).join('')
      : '<div class="empty"><h2>No research yet</h2><p class="muted">Start with a topic you want to understand.</p></div>';
  };
  async function create() {
    const v = await formDialog({ title: 'New research', confirmLabel: 'Start', fields: [{ name: 't', label: 'Topic or question', required: true, maxlength: 120 }] });
    if (v) navigate(`/research?id=${store.create(v.t).id}`);
  }
  el.querySelector('[data-new]').onclick = create;
  draw();
  if (params.new === '1') { history.replaceState(null, '', '#/research'); create(); }
}

function detail(el, id) {
  el.innerHTML = `<div class="stack">
    <div class="proj-head"><a class="icon-btn" href="#/research" aria-label="Back to research">${icon('back')}</a><div class="proj-title"><h1></h1></div>
      <button class="icon-btn" data-rename aria-label="Rename topic">${icon('pencil')}</button><button class="icon-btn" data-del aria-label="Delete research">${icon('trash')}</button></div>
    <section class="card stack" id="progress"></section>
    <div class="segmented" role="group" aria-label="Sections">${[['sources', 'Sources'], ['findings', 'Findings'], ['report', 'Report']].map(([v, l], i) => `<label><input type="radio" name="tab" value="${v}" ${i ? '' : 'checked'}><span>${l}</span></label>`).join('')}</div>
    <div class="stack" id="pane"></div></div>`;
  const $ = (s) => el.querySelector(s);
  const r = () => store.get(id);
  let tab = 'sources';

  const link = (s) => (s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a>` : esc(s.title));
  const views = {
    sources: (x) => `<button class="btn" data-addsrc>${icon('plus')}<span>Add source</span></button>
      ${x.sources.map((s) => `<div class="card stack"><strong>${link(s)}</strong><p class="muted small">${esc(store.citation(s))}</p>${s.note ? `<p class="pre">${esc(s.note)}</p>` : ''}
        <div class="file-actions"><button data-editsrc="${s.id}">Edit</button><button class="danger-text" data-delsrc="${s.id}">Remove</button></div></div>`).join('') || '<div class="empty"><p class="muted">No sources yet. Add the pages, books or papers you use.</p></div>'}`,
    findings: (x) => {
      const key = x.findings.filter((f) => f.key);
      return `<button class="btn" data-addfind>${icon('plus')}<span>Add finding</span></button>
        ${key.length ? `<section class="card stack"><h2>Key insights</h2>${key.map((f) => `<p class="pre">★ ${esc(f.text)}</p>`).join('')}</section>` : ''}
        ${x.findings.map((f) => `<div class="list-row mem-item"><span class="list-main"><span>${esc(f.text)}</span></span>
          <button class="icon-btn ${f.key ? 'on' : ''}" data-star="${f.id}" aria-pressed="${f.key}" aria-label="Mark as key insight">${icon('bookmark')}</button>
          <button class="icon-btn" data-delfind="${f.id}" aria-label="Delete finding">${icon('trash')}</button></div>`).join('') || '<div class="empty"><p class="muted">No findings yet. Write down what you learn.</p></div>'}`;
    },
    report: (x) => `<div class="file-actions"><button class="btn" data-build>${x.report ? 'Rebuild report' : 'Build report'}</button>${x.report ? '<button data-copy>Copy</button><button data-dl>Download .md</button>' : ''}<button data-ask>Ask NOVA (demo)</button></div>
      ${x.report ? `<div class="md doc card">${renderMarkdown(x.report)}</div>` : '<div class="empty"><p class="muted">Build a report from your sources and findings.</p></div>'}
      <p class="muted small">The report is assembled from your notes with a template. It is not written by AI. Everything is saved on this device automatically.</p>`,
  };

  function draw() {
    const x = r();
    $('.proj-title h1').textContent = x.topic;
    const steps = [['Topic set', true], ['Add a source', x.sources.length > 0], ['Add a finding', x.findings.length > 0], ['Build the report', !!x.report]];
    const done = steps.filter((s) => s[1]).length;
    $('#progress').innerHTML = `<h2>Progress: ${done} of 4</h2><progress max="4" value="${done}" aria-label="Research progress"></progress>
      <ul class="steps">${steps.map(([l, ok]) => `<li class="${ok ? 'ok' : ''}">${ok ? '✓' : '○'} ${l}</li>`).join('')}</ul>`;
    $('#pane').innerHTML = views[tab](x);
  }

  el.querySelectorAll('input[name="tab"]').forEach((i) => i.addEventListener('change', () => { tab = i.value; draw(); }));
  el.firstElementChild.addEventListener('click', async (e) => {
    const b = (a) => e.target.closest(`[${a}]`);
    const x = r();
    const sourceForm = async (title, s) => {
      const v = await formDialog({ title, fields: SOURCE_FIELDS(s) });
      if (!v) return null;
      const bad = validSource(v);
      if (bad) { toast(bad, 'error'); return null; }
      return v;
    };
    if (b('data-addsrc')) { const v = await sourceForm('Add source'); if (v) { store.addSource(id, v); draw(); } }
    if (b('data-editsrc')) { const sid = b('data-editsrc').dataset.editsrc; const v = await sourceForm('Edit source', x.sources.find((s) => s.id === sid)); if (v) { store.updateSource(id, sid, v); draw(); } }
    if (b('data-delsrc')) { store.removeSource(id, b('data-delsrc').dataset.delsrc); toast('Source removed'); draw(); }
    if (b('data-addfind')) {
      const v = await formDialog({ title: 'Add finding', fields: [{ name: 't', label: 'What did you learn?', type: 'textarea', rows: 3, required: true, maxlength: 400 }] });
      if (v) { store.addFinding(id, v.t); draw(); }
    }
    if (b('data-star')) { store.toggleKey(id, b('data-star').dataset.star); draw(); }
    if (b('data-delfind')) { store.removeFinding(id, b('data-delfind').dataset.delfind); draw(); }
    if (b('data-build')) {
      if (x.report && !(await confirmDialog({ title: 'Rebuild the report?', message: 'The current report will be replaced.', confirmLabel: 'Rebuild' }))) return;
      store.buildReport(id); draw(); toast('Report built', 'success');
    }
    if (b('data-copy')) toast((await copyText(x.report)) ? 'Report copied' : 'Copy is not available here.', 'success');
    if (b('data-dl')) downloadText(`${x.topic.replace(/[^\w-]+/g, '-').toLowerCase() || 'research'}.md`, x.report, 'text/markdown');
    if (b('data-ask')) {
      const c = chats.create(`Research: ${x.topic}`.slice(0, 48));
      chats.addMessage(c.id, { role: 'user', text: `Research this topic for me: ${x.topic}` });
      navigate(`/chat?id=${c.id}&reply=1`);
    }
    if (b('data-rename')) { const v = await formDialog({ title: 'Rename topic', fields: [{ name: 't', label: 'Topic', value: x.topic, required: true, maxlength: 120 }] }); if (v) { store.rename(id, v.t); draw(); } }
    if (b('data-del') && await confirmDialog({ title: 'Delete this research?', message: 'Its sources, findings and report will be removed.', confirmLabel: 'Delete', danger: true })) {
      store.remove(id); toast('Research deleted'); navigate('/research');
    }
  });
  draw();
}

export default {
  title: 'Research',
  render(el, params) {
    if (params.id && store.get(params.id)) detail(el, params.id);
    else if (params.id) el.innerHTML = '<div class="empty"><h1>Research not found</h1><a class="btn" href="#/research">Back to research</a></div>';
    else list(el, params);
  },
};
