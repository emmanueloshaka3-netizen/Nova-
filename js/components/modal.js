import { esc } from '../core/util.js';

function open(html) {
  const d = document.createElement('dialog');
  d.className = 'modal';
  d.innerHTML = html;
  document.body.append(d);
  d.addEventListener('close', () => setTimeout(() => d.remove(), 0));
  d.showModal(); // native dialog: focus trap and Esc come built in
  return d;
}

export function confirmDialog({ title, message, confirmLabel = 'Confirm', danger = false }) {
  return new Promise((resolve) => {
    const d = open(`<h2>${esc(title)}</h2><p class="muted" style="margin-top:8px">${esc(message)}</p>
      <div class="modal-actions"><button class="btn ghost" data-no>Cancel</button><button class="btn ${danger ? 'danger' : ''}" data-yes>${esc(confirmLabel)}</button></div>`);
    d.querySelector('[data-no]').onclick = () => d.close('no');
    d.querySelector('[data-yes]').onclick = () => d.close('yes');
    d.addEventListener('close', () => resolve(d.returnValue === 'yes'));
  });
}

export function promptDialog({ title, label, value = '', confirmLabel = 'Save' }) {
  return formDialog({ title, confirmLabel, fields: [{ name: 'v', label, value, required: true, maxlength: 80 }] })
    .then((r) => (r ? r.v : null));
}

// Generic form. fields: [{ name, label, type: 'text'|'textarea', value, required, maxlength, rows }]
// Resolves with { name: value } (trimmed), or null if cancelled.
export function formDialog({ title, fields, confirmLabel = 'Save' }) {
  return new Promise((resolve) => {
    let result = null;
    const body = fields.map((f, i) => {
      const attrs = `id="fd-${i}" maxlength="${f.maxlength || 200}"${f.required ? ' required' : ''}`;
      const input = f.type === 'textarea' ? `<textarea ${attrs} rows="${f.rows || 3}"></textarea>` : `<input ${attrs}>`;
      return `<div class="field"><label for="fd-${i}">${esc(f.label)}${f.required ? ' *' : ''}</label>${input}</div>`;
    }).join('');
    const d = open(`<form method="dialog" class="stack"><h2>${esc(title)}</h2>${body}
      <p class="form-error" role="alert"></p>
      <div class="modal-actions"><button type="button" class="btn ghost" data-no>Cancel</button><button class="btn" type="submit">${esc(confirmLabel)}</button></div></form>`);
    fields.forEach((f, i) => { d.querySelector(`#fd-${i}`).value = f.value || ''; });
    d.querySelector('#fd-0').focus();
    d.querySelector('[data-no]').onclick = () => d.close();
    d.querySelector('form').addEventListener('submit', (e) => {
      const values = Object.fromEntries(fields.map((f, i) => [f.name, d.querySelector(`#fd-${i}`).value.trim()]));
      const missing = fields.find((f) => f.required && !values[f.name]);
      if (missing) { e.preventDefault(); d.querySelector('.form-error').textContent = `${missing.label} is required.`; return; }
      result = values;
    });
    d.addEventListener('close', () => resolve(result));
  });
}
