// Tiny persisted store. Later stages keep chats, projects and memories here.
// Storage can fail (private mode, quota), so every access is guarded.
const PREFIX = 'nova.';
const listeners = new Set();

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch { return fallback; }
}

export function save(key, value) {
  try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch { /* ignore */ }
  listeners.forEach((fn) => fn(key, value));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
