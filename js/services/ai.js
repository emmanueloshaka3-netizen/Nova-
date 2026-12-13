import { API_URL } from '../config.js';
import { getPrefs } from '../core/prefs.js';
import { getClock } from '../core/clock.js';
import { streamReply as demoReply, MOCK_TAG } from './mock-ai.js';

// Talks to the NOVA server, which holds the AI key. Falls back to demo replies when no server is set.
export const isLive = () => Boolean(API_URL);
export const AI_TAG = MOCK_TAG; // shown only on demo replies

// Free servers go to sleep. Poking /health at launch starts waking it early.
if (API_URL) fetch(`${API_URL}/health`).catch(() => {});

// NOVA cannot read file contents yet, so tell it only the file names and say so.
const withFiles = (m) => (m.files?.length
  ? `${m.text}\n\n[Attached files (their contents are not available to you): ${m.files.map((f) => f.name).join(', ')}]`
  : m.text);

// history: the chat's messages, oldest first, ending with the user's latest message.
export async function streamReply(history, { signal, onToken, onStatus }) {
  if (!isLive()) {
    const last = [...history].reverse().find((m) => m.role === 'user')?.text || '';
    return demoReply(last, { signal, onToken });
  }
  const p = getPrefs();
  const body = {
    messages: history.map((m) => ({ role: m.role, text: withFiles(m) })),
    clock: getClock(), // fresh device date, time and time zone for every message
    prefs: { personality: p.personality, length: p.length, format: p.format, language: p.language, customPersonality: p.customPersonality, instructions: p.instructions },
  };
  const began = Date.now();
  let ticker;
  const slow = setTimeout(() => {
    const say = () => onStatus?.(`Still working (${Math.round((Date.now() - began) / 1000)}s). The server may be waking up, which can take a minute the first time, or the AI is busy…`);
    say(); ticker = setInterval(say, 1000);
  }, 6000);
  let out = '';
  try {
    const res = await fetch(`${API_URL}/api/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
    if (!res.ok) {
      let msg = 'NOVA could not reply. Try again.';
      try { msg = (await res.json()).error || msg; } catch { /* keep default */ }
      throw new Error(msg);
    }
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const line = buf.slice(0, i).split('\n').find((l) => l.startsWith('data:'));
        buf = buf.slice(i + 2);
        if (!line) continue;
        let ev; try { ev = JSON.parse(line.slice(5)); } catch { continue; }
        if (ev.t) { if (!out) { clearTimeout(slow); clearInterval(ticker); } out += ev.t; onToken(ev.t); } else if (ev.error) throw new Error(ev.error);
      }
    }
    return { text: out, stopped: false };
  } catch (e) {
    if (signal?.aborted) return { text: out, stopped: true };
    if (e instanceof TypeError) throw new Error('Could not reach the NOVA server. Check your internet connection.');
    throw e;
  } finally { clearTimeout(slow); clearInterval(ticker); }
      }
