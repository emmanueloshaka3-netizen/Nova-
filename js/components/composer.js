import { icon } from './icons.js';
import { toast } from './toast.js';

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_FILES = 5;

// Message box shared by Home and Chat. Attachments are shown but not uploaded yet.
export function createComposer({ placeholder = 'Message NOVA', rows = 1, onSend, onStop }) {
  const el = document.createElement('div');
  el.className = 'composer';
  el.innerHTML = `<div class="composer-box">
      <div class="chips" data-chips hidden></div>
      <label class="sr-only" for="msg-input">Message</label>
      <textarea id="msg-input" rows="${rows}" placeholder="${placeholder}" maxlength="8000"></textarea>
      <div class="composer-bar">
        <button type="button" class="icon-btn" data-attach aria-label="Attach file">${icon('clip')}</button>
        <button type="button" class="icon-btn" data-image aria-label="Attach image">${icon('image')}</button>
        <button type="button" class="icon-btn" data-mic aria-label="Dictate with your voice" aria-pressed="false">${icon('mic')}</button>
        <span class="spacer"></span>
        <button type="button" class="send" data-send aria-label="Send message" disabled>${icon('send')}</button>
      </div>
    </div>
    <input type="file" data-file multiple hidden>
    <input type="file" data-img accept="image/*" multiple hidden>`;

  const $ = (s) => el.querySelector(s);
  const ta = $('textarea'), sendBtn = $('[data-send]'), chips = $('[data-chips]');
  let files = [], busy = false, rec = null;

  function update() {
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 144) + 'px';
    sendBtn.disabled = !busy && !ta.value.trim() && !files.length;
    sendBtn.innerHTML = icon(busy ? 'stop' : 'send');
    sendBtn.setAttribute('aria-label', busy ? 'Stop generating' : 'Send message');
  }

  function drawChips() {
    chips.replaceChildren();
    chips.hidden = !files.length;
    files.forEach((f, i) => {
      const chip = document.createElement('span');
      chip.className = 'chip';
      if (f.url) { const img = document.createElement('img'); img.src = f.url; img.alt = ''; chip.append(img); }
      const name = document.createElement('span');
      name.textContent = f.file.name;
      const rm = document.createElement('button');
      rm.type = 'button'; rm.className = 'chip-x'; rm.setAttribute('aria-label', `Remove ${f.file.name}`); rm.textContent = '×';
      rm.onclick = () => { if (f.url) URL.revokeObjectURL(f.url); files.splice(i, 1); drawChips(); update(); };
      chip.append(name, rm);
      chips.append(chip);
    });
    if (files.length) {
      const note = document.createElement('p');
      note.className = 'chip-note';
      note.textContent = 'Prototype: files are shown here but not uploaded or analysed yet.';
      chips.append(note);
    }
  }

  function addFiles(list) {
    for (const file of list) {
      if (files.length >= MAX_FILES) { toast(`You can attach up to ${MAX_FILES} files.`, 'warning'); break; }
      if (file.size > MAX_BYTES) { toast(`${file.name} is larger than 10 MB.`, 'error'); continue; }
      files.push({ file, url: file.type.startsWith('image/') ? URL.createObjectURL(file) : null });
    }
    drawChips(); update();
  }

  function send() {
    if (busy) return onStop?.();
    const text = ta.value.trim();
    if (!text && !files.length) return;
    const payload = { text, files: files.map(({ file }) => ({ name: file.name, type: file.type, size: file.size })) };
    files.forEach((f) => f.url && URL.revokeObjectURL(f.url));
    files = []; ta.value = ''; drawChips(); update();
    onSend(payload);
  }

  function toggleMic() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const mic = $('[data-mic]');
    if (!SR) return toast('Voice dictation is not supported in this browser.', 'warning');
    if (rec) { rec.stop(); return; }
    rec = new SR();
    rec.lang = navigator.language || 'en-US';
    rec.interimResults = false;
    rec.onresult = (e) => { ta.value = (ta.value + ' ' + e.results[0][0].transcript).trim(); update(); };
    rec.onerror = (e) => toast(e.error === 'not-allowed' ? 'Microphone permission was denied.' : 'Dictation stopped. Try again.', 'error');
    rec.onend = () => { rec = null; mic.setAttribute('aria-pressed', 'false'); mic.classList.remove('on'); };
    try { rec.start(); mic.setAttribute('aria-pressed', 'true'); mic.classList.add('on'); } catch { rec = null; }
  }

  ta.addEventListener('input', update);
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } });
  sendBtn.onclick = send;
  $('[data-attach]').onclick = () => $('[data-file]').click();
  $('[data-image]').onclick = () => $('[data-img]').click();
  $('[data-mic]').onclick = toggleMic;
  el.querySelectorAll('input[type=file]').forEach((inp) => inp.addEventListener('change', () => { addFiles([...inp.files]); inp.value = ''; }));
  update();

  return {
    el,
    setBusy(b) { busy = b; update(); },
    setValue(v) { ta.value = v; update(); ta.focus(); },
    focus() { ta.focus(); },
    pickFile() { $('[data-file]').click(); },
  };
        }
    
