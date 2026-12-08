import { load, save } from './store.js';
import { uid } from './util.js';
import { getPrefs, setPref } from './prefs.js';

// Nothing is ever saved here automatically. Every memory is added by the user.
let items = load('memories', []);
const persist = () => save('memories', items);

export const enabled = () => getPrefs().memoryEnabled;
export const setEnabled = (v) => setPref('memoryEnabled', v);
export const list = (cat, projectId) =>
  items.filter((m) => m.cat === cat && (projectId === undefined || m.projectId === projectId)).sort((a, b) => b.updated - a.updated);
export const count = () => items.length;

export function add({ cat, text, projectId = null }) {
  const m = { id: uid(), cat, text, projectId, created: Date.now(), updated: Date.now() };
  items.push(m); persist(); return m;
}
export function update(id, text) { const m = items.find((x) => x.id === id); m.text = text; m.updated = Date.now(); persist(); }
export function remove(id) { items = items.filter((m) => m.id !== id); persist(); }
export function clear(cat, projectId) { items = items.filter((m) => !(m.cat === cat && (projectId === undefined || m.projectId === projectId))); persist(); }
