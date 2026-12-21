import { AIError, kindFromStatus } from './types.js';
import { streamReply as demoReply } from '../services/mock-ai.js';

// NOVA cannot read file contents yet, so tell the model only the file names and say so.
const withFiles = (m) => (m.files?.length
  ? `${m.text}\n\n[Attached files (their contents are not available to you): ${m.files.map((f) => f.name).join(', ')}]`
  : m.text);

// Cloud AI: talks to the NOVA server, which holds the AI key. With no server address set it
// falls back to the built-in demo replies, exactly as before.
export function createCloudProvider({ apiUrl, fetchImpl, getPrefs, getClock }) {
  const doFetch = (...args) => (fetchImpl || globalThis.fetch)(...args);

  return {
    info: () => ({ id: 'cloud', kind: 'cloud', label: 'Cloud AI', model: apiUrl ? 'Gemini' : 'Demo replies' }),

    async status() {
      if (!apiUrl) return { ready: true, demo: true };
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ready: false, reason: 'offline' };
      return { ready: true };
    },

    // Free servers sleep; a ping at launch starts waking them. Carries no message content.
    warmUp() {
      if (apiUrl) doFetch(`${apiUrl}/health`).catch(() => {});
    },

    async stream(history, { signal, onToken, onStatus }) {
      if (!apiUrl) {
        const last = [...history].reverse().find((m) => m.role === 'user')?.text || '';
        return { ...(await demoReply(last, { signal, onToken })), demo: true };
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
        say();
        ticker = setInterval(say, 1000);
      }, 6000);
      let out = '';
      try {
        const res = await doFetch(`${apiUrl}/api/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
        if (!res.ok) {
          let msg = 'NOVA could not reply. Try again.';
          try { msg = (await res.json()).error || msg; } catch { /* keep the default */ }
          throw new AIError(kindFromStatus(res.status), msg, { provider: 'cloud', retryable: res.status >= 500 || res.status === 429 });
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
            if (ev.t) {
              if (!out) { clearTimeout(slow); clearInterval(ticker); }
              out += ev.t;
              onToken(ev.t);
            } else if (ev.error) throw new AIError('server', ev.error, { provider: 'cloud' });
          }
        }
        return { text: out, stopped: false };
      } catch (e) {
        if (signal?.aborted) return { text: out, stopped: true };
        if (e instanceof AIError) throw e;
        if (e instanceof TypeError) throw new AIError('network', 'Could not reach the NOVA server. Check your internet connection.', { provider: 'cloud', retryable: true });
        throw new AIError('server', e?.message || 'Something went wrong.', { provider: 'cloud' });
      } finally {
        clearTimeout(slow);
        clearInterval(ticker);
      }
    },
  };
}
