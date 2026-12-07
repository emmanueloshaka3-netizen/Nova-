import { load, save } from './store.js';
import { uid } from './util.js';

// Projects live in this device's localStorage for now. Seeded with two clearly labelled samples.
const ago = (m) => Date.now() - m * 60000;
const SEED = [
  { id: 'seedp1', name: 'Sample: Final-year thesis', desc: 'Notes, sources and drafts', status: 'active',
    instructions: 'Use a formal academic tone. Keep answers short and name your sources.',
    created: ago(4000), updated: ago(2880), chatIds: ['seed1'], files: [], activity: [{ ts: ago(4000), text: 'Project created' }] },
  { id: 'seedp2', name: 'Sample: Portfolio website', desc: 'Pages, copy and design ideas', status: 'paused',
    instructions: '', created: ago(9000), updated: ago(7000), chatIds: [], files: [], activity: [{ ts: ago(9000), text: 'Project created' }] },
];

let projects = load('projects', null);
if (!Array.isArray(projects)) { projects = structuredClone(SEED); persist(); }
function persist() { save('projects', projects); }

// Field schema shared by the "new" and "edit" forms (rendered by formDialog).
export const projectFields = (p = {}) => [
  { name: 'name', label: 'Name', value: p.name || '', required: true, maxlength: 60 },
  { name: 'desc', label: 'Description', type: 'textarea', rows: 2, value: p.desc || '', maxlength: 200 },
  { name: 'instructions', label: 'Instructions for NOVA', type: 'textarea', rows: 4, value: p.instructions || '', maxlength: 1000 },
];

const touch = (p, text) => { p.updated = Date.now(); p.activity.push({ ts: Date.now(), text }); persist(); };

export const all = () => [...projects].sort((a, b) => b.updated - a.updated);
export const get = (id) => projects.find((p) => p.id === id);

export function create({ name, desc = '', instructions = '' }) {
  const p = { id: uid(), name, desc, instructions, status: 'active', created: Date.now(), updated: Date.now(), chatIds: [], files: [], activity: [{ ts: Date.now(), text: 'Project created' }] };
  projects.push(p); persist(); return p;
}
export function update(id, patch) { const p = get(id); Object.assign(p, patch); touch(p, 'Details edited'); }
export function setStatus(id, status) { const p = get(id); p.status = status; touch(p, `Status set to ${status}`); }
export function addChat(id, chatId) { const p = get(id); p.chatIds.push(chatId); touch(p, 'Chat added'); }
export function addFiles(id, files) {
  const p = get(id);
  files.forEach((f) => p.files.push({ id: uid(), name: f.name, type: f.type, size: f.size, added: Date.now() }));
  touch(p, `${files.length} file${files.length === 1 ? '' : 's'} added`);
}
export function removeFile(id, fid) { const p = get(id); const f = p.files.find((x) => x.id === fid); p.files = p.files.filter((x) => x.id !== fid); touch(p, `File removed: ${f?.name ?? ''}`); }
export function remove(id) { projects = projects.filter((p) => p.id !== id); persist(); }
