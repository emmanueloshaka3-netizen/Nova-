import { load, save } from './store.js';
import { uid } from './util.js';
import { SEED_CHATS } from '../data/mock.js';

// Chats live in this device's localStorage for now. Seeded with clearly labelled sample chats.
let chats = load('chats', null);
if (!Array.isArray(chats)) { chats = structuredClone(SEED_CHATS); persist(); }

function persist() { save('chats', chats); }

export const all = () => [...chats].sort((a, b) => b.updated - a.updated);
export const get = (id) => chats.find((c) => c.id === id);

export function create(title = 'New chat') {
  const c = { id: uid(), title, saved: false, created: Date.now(), updated: Date.now(), messages: [] };
  chats.push(c); persist(); return c;
}
export function addMessage(id, m) {
  const c = get(id);
  const msg = { id: uid(), ts: Date.now(), ...m };
  c.messages.push(msg); c.updated = Date.now(); persist(); return msg;
}
export function truncate(id, fromIndex) { const c = get(id); c.messages = c.messages.slice(0, fromIndex); persist(); }
export function patchMessage(id, mid, patch) { Object.assign(get(id).messages.find((m) => m.id === mid), patch); persist(); }
export function rename(id, title) { get(id).title = title; persist(); }
export function toggleSaved(id) { const c = get(id); c.saved = !c.saved; persist(); return c.saved; }
export function remove(id) { chats = chats.filter((c) => c.id !== id); persist(); }
