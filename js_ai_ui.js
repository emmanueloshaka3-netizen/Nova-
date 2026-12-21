import { esc } from '../core/util.js';

// Small shared pieces that show which AI is answering. The styles are injected from here on
// purpose, so this step needs no change to index.html or the CSS files.
export const MODE_NAMES = { auto: 'Automatic', offline: 'Offline', online: 'Online' };

const CSS = `
.ai-strip{display:flex;flex-wrap:wrap;align-items:center;gap:var(--s2) var(--s3);padding:var(--s2) var(--s4);font-size:var(--t-xs);color:var(--text-2);border-bottom:1px solid var(--border);min-height:32px}
.ai-strip strong{color:var(--text);font-weight:600}
.ai-dot{width:8px;height:8px;border-radius:50%;background:var(--accent);flex:none}
.ai-strip.local .ai-dot{background:var(--accent-2)}
.ai-note{color:var(--warning);flex-basis:100%}
.prov{display:inline-block;font-size:var(--t-xs);color:var(--text-2);margin:0 0 var(--s2) var(--s2)}
.ai-strip:empty{display:none}`;

export function ensureAIStyles() {
  if (typeof document === 'undefined' || document.getElementById('nova-ai-ui')) return;
  const s = document.createElement('style');
  s.id = 'nova-ai-ui';
  s.textContent = CSS;
  document.head.append(s);
}
ensureAIStyles();

export function switchNote(reason) {
  if (reason === 'network') return 'No connection, so NOVA answered on this device.';
  if (reason === 'rate_limit') return "The cloud's free limit was reached, so NOVA answered on this device.";
  return 'The cloud was not responding, so NOVA answered on this device.';
}

export function paintStrip(el, { kind, label, model, mode, note }) {
  if (!el) return;
  el.className = `ai-strip ${kind}`;
  el.innerHTML = `<span class="ai-dot" aria-hidden="true"></span><span><strong>${esc(label)}</strong> · ${esc(model)}</span>`
    + `<span>${esc(MODE_NAMES[mode] || 'Automatic')} mode</span>${note ? `<span class="ai-note">${esc(note)}</span>` : ''}`;
}

// What the badge should say before a message is sent, from the current mode and status.
export async function predictState(orchestrator) {
  const d = await orchestrator.describe();
  const cloud = { kind: 'cloud', ...d.cloudInfo, mode: d.mode };
  const local = { kind: 'local', ...d.localInfo, mode: d.mode };
  if (d.mode === 'offline') return { ...local, note: d.local.ready ? '' : 'No on-device model is installed yet.' };
  if (d.mode === 'online') return cloud;
  if (!d.online && d.local.ready) return { ...local, note: 'No connection.' };
  return cloud;
}

export const providerLabel = (m) => (m.provider ? `${m.provider === 'local' ? 'On-device AI' : 'Cloud AI'}${m.model ? ` · ${m.model}` : ''}` : '');
