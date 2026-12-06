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
  return new Promise((resolve) => {
    let result = null;
    const d = open(`<form method="dialog" class="stack"><h2>${esc(title)}</h2>
      <div class="field"><label for="pd-in">${esc(label)}</label><input id="pd-in" maxlength="80"></div>
      <div class="modal-actions"><button type="button" class="btn ghost" data-no>Cancel</button><button class="btn" type="submit">${esc(confirmLabel)}</button></div></form>`);
    const input = d.querySelector('#pd-in');
    input.value = value;
    input.select();
    d.querySelector('[data-no]').onclick = () => d.close();
    d.querySelector('form').addEventListener('submit', () => { result = input.value.trim() || null; });
    d.addEventListener('close', () => resolve(result));
  });
}
