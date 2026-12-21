import { icon } from '../components/icons.js';
import { logoMark } from '../components/logo.js';
import { renderMarkdown } from '../components/markdown.js';
import { createComposer } from '../components/composer.js';
import { confirmDialog, promptDialog } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { navigate } from '../core/router.js';
import { esc } from '../core/util.js';
import * as chats from '../core/chatstore.js';
import { streamReply, isLive, AI_TAG, orchestrator } from '../services/ai.js';
import { paintStrip, predictState, providerLabel, switchNote } from '../ai/ui.js';

const btn = (act, id, label, ic, pressed) =>
  `<button type="button" data-act="${act}" data-id="${id}" aria-label="${label}"${pressed === undefined ? '' : ` aria-pressed="${pressed}"`}>${icon(ic)}</button>`;

export default {
  title: 'Chat',
  render(el, params) {
    const id = params.id;
    if (!chats.get(id)) {
      el.innerHTML = `<div class="empty"><h1>Conversation not found</h1><p class="muted">It may have been deleted.</p><a class="btn" href="#/chats">Back to chats</a></div>`;
      return;
    }
    el.classList.add('flush');
    el.innerHTML = `<div class="chat">
      <div class="chat-head">
        <a class="icon-btn" href="#/chats" aria-label="Back to chats">${icon('back')}</a>
        <button class="chat-title" data-rename aria-label="Rename conversation"></button>
        <button class="icon-btn" data-save aria-label="Save conversation">${icon('bookmark')}</button>
        <button class="icon-btn" data-del aria-label="Delete conversation">${icon('trash')}</button>
      </div>
      <div class="ai-strip" id="ai-strip" role="status"></div>
      <div class="msgs" id="msgs"></div>
      <div id="composer-slot"></div>
    </div>`;

    const $ = (s) => el.querySelector(s);
    const msgsEl = $('#msgs');
    const stripEl = $('#ai-strip');
    const showProvider = (info) => paintStrip(stripEl, { kind: info.kind, label: info.label, model: info.model, mode: info.mode, note: info.fellBack ? switchNote(info.reason) : '' });
    let busy = false, ctrl = null, editing = null, pinned = true;

    msgsEl.addEventListener('scroll', () => { pinned = msgsEl.scrollHeight - msgsEl.scrollTop - msgsEl.clientHeight < 80; });
    const stick = () => { if (pinned) msgsEl.scrollTop = msgsEl.scrollHeight; };

    const chat = () => chats.get(id);
    const header = () => {
      $('[data-rename]').textContent = chat().title;
      const s = $('[data-save]');
      s.classList.toggle('on', chat().saved);
      s.setAttribute('aria-pressed', String(chat().saved));
    };

    const userHTML = (m, retry) => {
      if (editing === m.id) {
        return `<div class="msg user editing"><textarea class="edit-ta" rows="3" aria-label="Edit message">${esc(m.text)}</textarea>
          <div class="modal-actions"><button class="btn ghost" data-act="cancel">Cancel</button><button class="btn" data-act="resend" data-id="${m.id}">Save and resend</button></div></div>`;
      }
      const files = (m.files || []).map((f) => `<span class="chip">${icon('file')}<span>${esc(f.name)}</span></span>`).join('');
      return `<div class="msg user"><div class="bubble">${esc(m.text)}${files ? `<div class="chips">${files}</div>` : ''}</div>
        <div class="actions">${btn('edit', m.id, 'Edit message', 'pencil')}${retry ? `${btn('retry', m.id, 'Try again', 'refresh')}<span class="muted small" style="align-self:center">No reply yet. Tap to try again.</span>` : ''}</div></div>`;
    };
    const aiHTML = (m, last) => `<div class="msg ai"><span class="avatar">${logoMark()}</span><div class="ai-body">
      ${m.mock ? `<span class="tag">${AI_TAG}</span>` : ''}${m.provider ? `<span class="prov">${esc(providerLabel(m))}</span>` : ''}<div class="md">${renderMarkdown(m.text)}</div>
      <div class="actions">${btn('copy', m.id, 'Copy response', 'copy')}${last ? btn('regen', m.id, 'Regenerate response', 'refresh') : ''}
      ${btn('up', m.id, 'Good response', 'up', m.fb === 'up')}${btn('down', m.id, 'Poor response', 'down', m.fb === 'down')}</div></div></div>`;

    function render() {
      const ms = chat().messages;
      const lastAi = [...ms].reverse().find((m) => m.role === 'ai')?.id;
      msgsEl.innerHTML = ms.length
        ? ms.map((m, i) => (m.role === 'user' ? userHTML(m, i === ms.length - 1 && !busy) : aiHTML(m, m.id === lastAi && !busy))).join('')
        : `<div class="empty"><h2>Start the conversation</h2><p class="muted">${isLive() ? 'Type a message below to start.' : 'Type a message below. Replies are demo replies until NOVA is connected to a backend.'}</p></div>`;
      header();
      stick();
    }

    async function reply() {
      busy = true; composer.setBusy(true); pinned = true;
      ctrl = new AbortController();
      const stop = () => { ctrl?.abort(); removeEventListener('hashchange', stop); };
      addEventListener('hashchange', stop);
      render();
      const holder = document.createElement('div');
      holder.className = 'msg ai';
      holder.innerHTML = `<span class="avatar">${logoMark()}</span><div class="ai-body">${isLive() ? '' : `<span class="tag">${AI_TAG}</span>`}
        <div class="md"><span class="typing" role="status" aria-label="NOVA is typing"><i></i><i></i><i></i></span></div></div>`;
      msgsEl.append(holder); stick();
      const mdEl = holder.querySelector('.md');
      let text = '';
      try {
        const r = await streamReply(chat().messages, {
          signal: ctrl.signal,
          onProvider: showProvider,
          onToken: (t) => { text += t; mdEl.innerHTML = renderMarkdown(text); stick(); },
          onStatus: (msg) => { if (!text) mdEl.innerHTML = `<span class="typing" aria-hidden="true"><i></i><i></i><i></i></span><p class="muted small">${esc(msg)}</p>`; },
        });
        text = r.text;
        if (text.trim()) chats.addMessage(id, { role: 'ai', text, mock: Boolean(r.demo), provider: r.provider, model: r.model });
      } catch (err) {
        console.error(err);
        toast(err.message || 'Could not generate a reply. Try again.', 'error');
      } finally {
        removeEventListener('hashchange', stop);
        busy = false; ctrl = null; composer.setBusy(false);
        if (el.isConnected) render();
      }
    }

    const composer = createComposer({
      placeholder: 'Message NOVA',
      onSend({ text, files }) {
        if (busy) return;
        chats.addMessage(id, { role: 'user', text, files });
        if (chat().title === 'New chat' && text) chats.rename(id, text.slice(0, 48));
        reply();
      },
      onStop() { ctrl?.abort(); },
    });
    $('#composer-slot').replaceWith(composer.el);

    msgsEl.addEventListener('click', async (e) => {
      const codeBtn = e.target.closest('[data-copy-code]');
      if (codeBtn) {
        try { await navigator.clipboard.writeText(codeBtn.closest('.code').querySelector('pre').textContent); toast('Code copied', 'success'); }
        catch { toast('Copy is not available here.', 'error'); }
        return;
      }
      const b = e.target.closest('[data-act]');
      if (!b || busy) return;
      const mid = b.dataset.id;
      const ms = chat().messages;
      const idx = ms.findIndex((m) => m.id === mid);
      switch (b.dataset.act) {
        case 'copy':
          try { await navigator.clipboard.writeText(ms[idx].text); toast('Response copied', 'success'); }
          catch { toast('Copy is not available here.', 'error'); }
          break;
        case 'regen': chats.truncate(id, idx); reply(); break;
        case 'retry': reply(); break;
        case 'up': case 'down': {
          const v = b.dataset.act;
          chats.patchMessage(id, mid, { fb: ms[idx].fb === v ? null : v });
          render();
          if (ms[idx].fb) toast('Thanks for the feedback', 'success');
          break;
        }
        case 'edit': editing = mid; render(); msgsEl.querySelector('.edit-ta')?.focus(); break;
        case 'cancel': editing = null; render(); break;
        case 'resend': {
          const text = msgsEl.querySelector('.edit-ta').value.trim();
          if (!text) return toast('A message cannot be empty.', 'error');
          const files = ms[idx].files;
          editing = null;
          chats.truncate(id, idx);
          chats.addMessage(id, { role: 'user', text, files });
          reply();
          break;
        }
      }
    });

    $('[data-rename]').onclick = async () => {
      const t = await promptDialog({ title: 'Rename conversation', label: 'Title', value: chat().title });
      if (t) { chats.rename(id, t); header(); }
    };
    $('[data-save]').onclick = () => { toast(chats.toggleSaved(id) ? 'Saved' : 'Removed from saved'); header(); };
    $('[data-del]').onclick = async () => {
      if (await confirmDialog({ title: 'Delete this conversation?', message: 'This cannot be undone.', confirmLabel: 'Delete', danger: true })) {
        ctrl?.abort(); chats.remove(id); navigate('/chats');
      }
    };

    render();
    predictState(orchestrator).then((st) => { if (el.isConnected) paintStrip(stripEl, st); }).catch(() => {});
    // Arrived from Home with a first message that still needs a reply.
    const ms = chat().messages;
    if (params.reply === '1' && ms.at(-1)?.role === 'user') {
      history.replaceState(null, '', `#/chat?id=${id}`);
      reply();
    }
  },
};
