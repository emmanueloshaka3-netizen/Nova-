import { getPref as getTheme, setPref as setTheme } from '../core/theme.js';
import { getPrefs, setPref } from '../core/prefs.js';
import { load, save } from '../core/store.js';
import { toast } from '../components/toast.js';
import { confirmDialog, formDialog } from '../components/modal.js';
import { esc } from '../core/util.js';
import * as chats from '../core/chatstore.js';
import { exportData, resetAll, usage } from '../core/datatools.js';
import { orchestrator } from '../services/ai.js';
import { normaliseMode } from '../ai/types.js';

const MODES = [['auto', 'Automatic'], ['offline', 'Offline'], ['online', 'Online']];
const MODE_HELP = {
  auto: 'Uses cloud AI when available. If the cloud is unreachable, slow or over its limit, NOVA switches to on-device AI and tells you. Needs a downloaded on-device model to switch.',
  offline: 'Uses only on-device AI. Nothing you type is sent to the cloud.',
  online: 'Uses only cloud AI. NOVA never switches to on-device AI by itself.',
};
const THEMES = [['dark', 'Dark'], ['light', 'Light'], ['system', 'System']];
const SIZES = [['small', 'Small'], ['default', 'Default'], ['large', 'Large']];
const STYLES = [['professional', 'Professional'], ['friendly', 'Friendly'], ['analytical', 'Analytical'], ['creative', 'Creative'], ['concise', 'Concise'], ['detailed', 'Detailed'], ['custom', 'Custom']];
const LENGTHS = [['short', 'Short'], ['balanced', 'Balanced'], ['detailed', 'Detailed']];
const FORMATS = [['plain', 'Plain'], ['auto', 'Auto'], ['structured', 'Structured']];
const LANGS = [['en', 'English'], ['es', 'Spanish'], ['fr', 'French'], ['pt', 'Portuguese'], ['ar', 'Arabic'], ['hi', 'Hindi'], ['sw', 'Swahili']];

const seg = (name, opts, cur) => `<div class="segmented" style="grid-template-columns:repeat(${opts.length},1fr)" role="radiogroup">
  ${opts.map(([v, l]) => `<label><input type="radio" name="${name}" value="${v}" ${v === cur ? 'checked' : ''} ${name === 'theme' ? '' : `data-pref="${name}"`}><span>${l}</span></label>`).join('')}</div>`;
const pills = (name, opts, cur) => `<div class="pill-row wrap" role="radiogroup">
  ${opts.map(([v, l]) => `<label class="pill"><input type="radio" name="${name}" value="${v}" ${v === cur ? 'checked' : ''} data-pref="${name}"><span>${l}</span></label>`).join('')}</div>`;
const toggle = (key, label, desc, on) => `<label class="switch-row"><span><strong>${label}</strong><span class="muted small">${desc}</span></span>
  <input type="checkbox" role="switch" data-pref="${key}" ${on ? 'checked' : ''}></label>`;

export default {
  title: 'Settings',
  render(el) {
    const p = getPrefs(), s = load('session', null), u = usage();
    const mode = s?.mode === 'demo' ? 'Demo account' : s?.mode === 'guest' ? 'Guest' : 'Not signed in';
    const name = s?.name || 'Guest';
    el.innerHTML = `<div class="stack"><h1>Settings</h1>
      <section class="card stack"><h2>Profile</h2>
        <div class="profile"><div class="avatar-lg" aria-hidden="true">${esc(name[0].toUpperCase())}</div><div><strong>${esc(name)}</strong><span class="muted">${esc(s?.email || mode)}</span></div></div>
        <p class="muted small">${mode}. Details stay on this device.</p>
        ${s?.mode === 'demo' ? '<button class="btn ghost" data-edit-profile>Edit profile</button>' : ''}</section>

      <section class="card stack"><h2>Appearance</h2>
        <div><p class="muted small">Theme</p>${seg('theme', THEMES, getTheme())}</div>
        <div><p class="muted small">Text size</p>${seg('textSize', SIZES, p.textSize)}</div>
        <div class="field"><label for="lang">Reply language</label><select id="lang" data-pref="language">${LANGS.map(([v, l]) => `<option value="${v}" ${v === p.language ? 'selected' : ''}>${l}</option>`).join('')}</select>
          <p class="muted small">The app itself is in English. This is saved for when NOVA is connected.</p></div></section>

      <section class="card stack"><h2>AI mode</h2>
        ${seg('aiMode', MODES, normaliseMode(p.aiMode))}
        <p class="muted small" id="mode-help">${MODE_HELP[normaliseMode(p.aiMode)]}</p>
        <div id="ai-status" class="stack" style="gap:4px"><p class="muted small">Checking…</p></div>
        <p class="muted small">On-device AI is not installed yet. Until it is, Offline mode cannot answer and Automatic mode behaves like Online.</p></section>

      <section class="card stack"><h2>AI personality</h2>
        ${pills('personality', STYLES, p.personality)}
        <div class="field" id="custom-wrap" ${p.personality === 'custom' ? '' : 'hidden'}><label for="cp">Describe the personality you want</label>
          <textarea id="cp" rows="3" maxlength="400" data-pref="customPersonality">${esc(p.customPersonality)}</textarea></div>
        <div><p class="muted small">Response length</p>${seg('length', LENGTHS, p.length)}</div>
        <div><p class="muted small">Format</p>${seg('format', FORMATS, p.format)}</div>
        <div class="field"><label for="ci">Custom instructions</label><textarea id="ci" rows="4" maxlength="1500" data-pref="instructions" placeholder="For example: explain things step by step.">${esc(p.instructions)}</textarea></div>
        <p class="muted small">Saved on this device and sent with your messages when NOVA replies. NOVA is designed to say when it is unsure and to point out mistaken assumptions.</p></section>

      <section class="card stack"><h2>Memory</h2>
        ${toggle('memoryEnabled', 'Memory', 'NOVA only remembers what you add.', p.memoryEnabled)}
        <a class="btn ghost" href="#/memory">Review what NOVA remembers</a></section>

      <section class="card stack"><h2>Notifications</h2>
        ${toggle('notifyUpdates', 'Product updates', 'News about new features.', p.notifyUpdates)}
        ${toggle('notifyReminders', 'Reminders', 'Nudges about your projects.', p.notifyReminders)}
        <p class="muted small">Saved for later. NOVA does not send notifications yet.</p></section>

      <section class="card stack"><h2>Privacy and data</h2>
        <p class="muted small">In this prototype everything stays on your device. Nothing is sent anywhere, and passwords are never saved.</p>
        <button class="btn ghost" data-export>Export my data</button>
        <button class="btn ghost danger-text" data-clear-chats>Clear all chats</button>
        <button class="btn ghost danger-text" data-reset>Delete all app data</button></section>

      <section class="card stack"><h2>Usage on this device</h2>
        <div class="stat-grid">${[['Chats', u.chats], ['Messages', u.messages], ['Projects', u.projects], ['Files', u.files], ['Memories', u.memories], ['Storage', `${u.kb} KB`]].map(([l, v]) => `<div class="stat"><strong>${v}</strong><span class="muted small">${l}</span></div>`).join('')}</div>
        <p class="muted small">AI usage is not measured here yet. The server limits how many messages each person can send.</p></section>

      <section class="card stack"><h2>Account</h2>
        <button class="btn ghost" data-signout>Sign out</button>
        <p class="muted small">Your chats and projects stay on this device after signing out.</p></section></div>`;

    const $ = (x) => el.querySelector(x);
    el.firstElementChild.addEventListener('change', (e) => {
      const t = e.target;
      if (t.name === 'theme') { setTheme(t.value); toast(`Theme: ${t.value}`, 'success'); return; }
      const key = t.dataset.pref;
      if (!key) return;
      setPref(key, t.type === 'checkbox' ? t.checked : t.value);
      if (key === 'personality') $('#custom-wrap').hidden = t.value !== 'custom';
      if (key === 'aiMode') { $('#mode-help').textContent = MODE_HELP[normaliseMode(t.value)]; showStatus(); }
      toast('Saved', 'success');
    });

    function showStatus() {
      orchestrator.describe().then((d) => {
        const box = el.querySelector('#ai-status');
        if (!box) return;
        const cloud = d.cloud.demo ? 'Demo replies only (no server set)' : d.cloud.ready ? `Ready (${d.cloudInfo.model})` : 'Unavailable while offline';
        const local = d.local.ready ? `Ready (${d.localInfo.model})` : d.local.message || 'No model installed';
        box.innerHTML = `<p class="muted small">Connection: ${d.online ? 'online' : 'offline'} (reported by your device)</p><p class="muted small">Cloud AI: ${cloud}</p><p class="muted small">On-device AI: ${local}</p>`;
      }).catch(() => {});
    }
    showStatus();

    $('[data-edit-profile]')?.addEventListener('click', async () => {
      const v = await formDialog({ title: 'Edit profile', fields: [
        { name: 'name', label: 'Name', value: s.name, required: true, maxlength: 60 },
        { name: 'email', label: 'Email', value: s.email, required: true, maxlength: 120 }] });
      if (!v) return;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) return toast('Enter a valid email address.', 'error');
      save('session', { ...s, ...v });
      toast('Profile updated', 'success');
      el.replaceChildren(); this.render(el);
    });
    $('[data-export]').onclick = () => { exportData(); toast('Your data was downloaded', 'success'); };
    $('[data-clear-chats]').onclick = async () => {
      if (await confirmDialog({ title: 'Clear all chats?', message: 'Every conversation will be deleted. This cannot be undone.', confirmLabel: 'Clear all', danger: true })) {
        chats.all().forEach((c) => chats.remove(c.id)); toast('All chats cleared'); location.reload();
      }
    };
    $('[data-reset]').onclick = async () => {
      if (await confirmDialog({ title: 'Delete all app data?', message: 'Chats, projects, files, memories and settings on this device will be erased. This cannot be undone.', confirmLabel: 'Delete everything', danger: true })) {
        resetAll(); location.hash = '#/home'; location.reload();
      }
    };
    $('[data-signout]').onclick = async () => {
      if (await confirmDialog({ title: 'Sign out?', message: 'You will return to the welcome screen.', confirmLabel: 'Sign out' })) {
        save('session', null); location.hash = '#/welcome';
      }
    };
  },
};
