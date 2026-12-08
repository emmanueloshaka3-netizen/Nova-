import * as chats from './chatstore.js';
import * as projects from './projectstore.js';
import * as files from './filestore.js';
import * as memory from './memorystore.js';

const PREFIX = 'nova.';
const keys = () => Object.keys(localStorage).filter((k) => k.startsWith(PREFIX));

// Downloads everything NOVA keeps on this device as one JSON file. Passwords are never stored.
export function exportData() {
  const data = {};
  keys().forEach((k) => { try { data[k.slice(PREFIX.length)] = JSON.parse(localStorage.getItem(k)); } catch { data[k] = localStorage.getItem(k); } });
  const blob = new Blob([JSON.stringify({ exported: new Date().toISOString(), data }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'nova-data.json';
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function resetAll() { keys().forEach((k) => localStorage.removeItem(k)); }

export function usage() {
  const all = chats.all();
  const bytes = keys().reduce((n, k) => n + (k.length + (localStorage.getItem(k) || '').length) * 2, 0);
  return {
    chats: all.length, messages: all.reduce((n, c) => n + c.messages.length, 0),
    projects: projects.all().length, files: files.all().length, memories: memory.count(), kb: Math.max(1, Math.round(bytes / 1024)),
  };
}
