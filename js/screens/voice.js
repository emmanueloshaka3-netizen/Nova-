import { toast } from '../components/toast.js';
import { renderMarkdown } from '../components/markdown.js';
import { navigate } from '../core/router.js';
import { esc } from '../core/util.js';
import { getPrefs, setPref } from '../core/prefs.js';
import * as chats from '../core/chatstore.js';
import { streamReply, isLive, AI_TAG, orchestrator } from '../services/ai.js';
import { paintStrip, predictState, switchNote } from '../ai/ui.js';

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const synth = window.speechSynthesis;
const LOCALE = { en: 'en-US', es: 'es-ES', fr: 'fr-FR', pt: 'pt-BR', ar: 'ar-SA', hi: 'hi-IN', sw: 'sw-KE' };
const LABEL = { idle: 'Tap the microphone to talk', listening: 'Listening…', thinking: 'Thinking…', speaking: 'Speaking…' };

// Spoken text: no code blocks or Markdown marks.
const plain = (t) => t.replace(/```[\s\S]*?```/g, ' Code is shown on screen. ').replace(/[*`#]/g, '').replace(/^\s*[-•]\s+/gm, '');

export default {
  title: 'Voice',
  render(el) {
    const p0 = getPrefs();
    el.innerHTML = `<div class="voice">
      <div class="list-head"><h1>Voice</h1>${isLive() ? '' : `<span class="tag">${AI_TAG}</span>`}</div>
      <div class="ai-strip" id="ai-strip" role="status"></div>
      <div class="orb-wrap"><div class="orb" data-state="idle" aria-hidden="true"><i></i><i></i><i></i><div class="bars"><b></b><b></b><b></b><b></b><b></b></div></div>
        <p id="vstate" role="status" aria-live="polite">${LABEL.idle}</p><p id="live" class="muted small" aria-live="polite"></p></div>
      <div class="vtrans" id="trans" aria-label="Conversation transcript"><p class="muted small" id="vhint">Your conversation appears here.</p></div>
      <div class="vcontrols">
        <button class="vbtn" data-mute aria-pressed="false">Mute voice</button>
        <button class="vmic" data-mic aria-label="Start listening" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>
        <button class="vbtn end" data-end>End</button></div>
      ${SR ? '' : '<p class="notice">Speech recognition is not available in this browser or app yet. You can type below, and NOVA can still read replies aloud.</p>'}
      <form class="vtype" id="vform"><label class="sr-only" for="vtext">Type a message</label><input id="vtext" placeholder="Or type here" autocomplete="off" maxlength="500"><button class="btn" type="submit">Send</button></form>
      <details class="card voice-settings"><summary>Voice settings</summary><div class="stack">
        <label class="switch-row"><span><strong>Speak replies</strong><span class="muted small">Read NOVA's replies aloud.</span></span><input type="checkbox" role="switch" id="speak" ${p0.speakReplies ? 'checked' : ''}></label>
        <div class="field"><label for="vsel">Voice</label><select id="vsel"></select></div>
        <div class="field"><label for="vrate">Speed: <span id="vrv">${p0.voiceRate}</span>×</label><input type="range" id="vrate" min="0.7" max="1.4" step="0.1" value="${p0.voiceRate}"></div>
        <button class="btn ghost" type="button" data-test>Test voice</button></div></details>
      <p class="muted small">${isLive() ? 'NOVA reads its replies aloud using your device voice.' : 'Prototype: replies are demo replies, so NOVA only reads out what was written in advance.'}</p></div>`;

    const $ = (s) => el.querySelector(s);
    const stripEl = $('#ai-strip');
    const showProvider = (info) => paintStrip(stripEl, { kind: info.kind, label: info.label, model: info.model, mode: info.mode, note: info.fellBack ? switchNote(info.reason) : '' });
    predictState(orchestrator).then((st) => { if (el.isConnected) paintStrip(stripEl, st); }).catch(() => {});
    const orb = $('.orb'), trans = $('#trans'), live = $('#live'), mic = $('[data-mic]');
    let state = 'idle', convId = null, recog = null, ctrl = null, muted = false;

    const setState = (s) => {
      state = s; orb.dataset.state = s; $('#vstate').textContent = LABEL[s];
      mic.setAttribute('aria-pressed', String(s === 'listening'));
      mic.setAttribute('aria-label', s === 'listening' ? 'Stop listening' : 'Start listening');
    };
    const bubble = (role, text) => {
      $('#vhint')?.remove();
      const d = document.createElement('div');
      d.className = `vb ${role}`;
      if (role === 'user') d.textContent = text; else d.innerHTML = `${isLive() ? '' : `<span class="tag">${AI_TAG}</span>`}<div class="md">${renderMarkdown(text)}</div>`;
      trans.append(d); trans.scrollTop = trans.scrollHeight;
      return d.querySelector('.md') || d;
    };

    function fillVoices() {
      const sel = $('#vsel'); if (!sel || !synth) return;
      const lang = (LOCALE[getPrefs().language] || 'en-US').slice(0, 2);
      const vs = synth.getVoices().filter((v) => v.lang.toLowerCase().startsWith(lang));
      sel.innerHTML = '<option value="">Default voice</option>' + vs.map((v) => `<option value="${esc(v.name)}" ${v.name === getPrefs().voiceName ? 'selected' : ''}>${esc(v.name)}</option>`).join('');
    }
    function speak(text) {
      const p = getPrefs();
      if (!synth || muted || !p.speakReplies) return setState('idle');
      const u = new SpeechSynthesisUtterance(plain(text));
      u.rate = p.voiceRate; u.lang = LOCALE[p.language] || 'en-US';
      const v = synth.getVoices().find((x) => x.name === p.voiceName);
      if (v) u.voice = v;
      u.onend = u.onerror = () => { if (state === 'speaking') setState('idle'); };
      synth.cancel(); setState('speaking'); synth.speak(u);
    }

    async function turn(text) {
      text = text.trim();
      if (!text || state === 'thinking') return;
      convId ??= chats.create('Voice conversation').id;
      chats.addMessage(convId, { role: 'user', text });
      bubble('user', text);
      setState('thinking');
      ctrl = new AbortController();
      const target = bubble('ai', '…');
      let out = '', r;
      try {
        r = await streamReply(chats.get(convId).messages, {
          signal: ctrl.signal,
          onProvider: showProvider,
          onToken: (t) => { out += t; target.innerHTML = renderMarkdown(out); trans.scrollTop = trans.scrollHeight; },
          onStatus: (msg) => { if (!out) target.textContent = msg; },
        });
      } catch (err) {
        ctrl = null;
        target.closest('.vb')?.remove();
        toast(err.message || 'Could not get a reply. Try again.', 'error');
        return setState('idle');
      }
      ctrl = null;
      if (out.trim()) chats.addMessage(convId, { role: 'ai', text: out, mock: Boolean(r.demo), provider: r.provider, model: r.model });
      if (r.stopped || !el.isConnected) return setState('idle');
      speak(out);
    }

    function listen() {
      if (!SR) return toast('Speech recognition is not available here. Type instead.', 'warning');
      if (recog) { recog.stop(); return; }
      synth?.cancel();
      recog = new SR();
      recog.lang = LOCALE[getPrefs().language] || navigator.language || 'en-US';
      recog.interimResults = true; recog.continuous = false;
      let finalText = '';
      recog.onresult = (e) => {
        let interim = '';
        for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) finalText += r[0].transcript; else interim += r[0].transcript; }
        live.textContent = finalText + interim;
      };
      recog.onerror = (e) => toast(e.error === 'not-allowed' ? 'Microphone permission was denied.' : e.error === 'no-speech' ? 'I did not hear anything.' : 'Listening stopped. Try again.', 'error');
      recog.onend = () => { recog = null; live.textContent = ''; if (finalText.trim()) turn(finalText); else setState('idle'); };
      try { recog.start(); setState('listening'); } catch { recog = null; }
    }

    function stopAll() { recog?.abort(); recog = null; ctrl?.abort(); synth?.cancel(); }
    const off = () => { stopAll(); removeEventListener('hashchange', off); };
    addEventListener('hashchange', off);

    mic.onclick = listen;
    $('[data-mute]').onclick = (e) => {
      muted = !muted; e.currentTarget.setAttribute('aria-pressed', String(muted)); e.currentTarget.textContent = muted ? 'Voice muted' : 'Mute voice';
      if (muted) synth?.cancel();
      if (muted && state === 'speaking') setState('idle');
    };
    $('[data-end]').onclick = () => { stopAll(); navigate(convId && chats.get(convId)?.messages.length ? `/chat?id=${convId}` : '/home'); };
    $('#vform').addEventListener('submit', (e) => { e.preventDefault(); const i = $('#vtext'); const t = i.value; i.value = ''; turn(t); });
    $('#speak').addEventListener('change', (e) => setPref('speakReplies', e.target.checked));
    $('#vsel').addEventListener('change', (e) => setPref('voiceName', e.target.value));
    $('#vrate').addEventListener('input', (e) => { $('#vrv').textContent = e.target.value; });
    $('#vrate').addEventListener('change', (e) => setPref('voiceRate', +e.target.value));
    $('[data-test]').onclick = () => {
      if (!synth) return toast('Spoken replies are not available here.', 'warning');
      const u = new SpeechSynthesisUtterance("Hello, this is NOVA's voice test."); u.rate = getPrefs().voiceRate;
      const v = synth.getVoices().find((x) => x.name === getPrefs().voiceName); if (v) u.voice = v;
      synth.cancel(); synth.speak(u);
    };
    if (synth) { fillVoices(); synth.onvoiceschanged = fillVoices; }
  },
};
