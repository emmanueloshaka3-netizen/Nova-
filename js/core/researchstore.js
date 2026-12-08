import { load, save } from './store.js';
import { uid } from './util.js';

// Research notebooks the user fills in. Nothing is searched or fetched yet.
let items = load('research', []);
const persist = () => save('research', items);
const touch = (r) => { r.updated = Date.now(); persist(); };

export const all = () => [...items].sort((a, b) => b.updated - a.updated);
export const get = (id) => items.find((r) => r.id === id);

export function create(topic) {
  const r = { id: uid(), topic, sources: [], findings: [], report: '', created: Date.now(), updated: Date.now() };
  items.push(r); persist(); return r;
}
export function rename(id, topic) { const r = get(id); r.topic = topic; touch(r); }
export function remove(id) { items = items.filter((r) => r.id !== id); persist(); }
export function addSource(id, s) { const r = get(id); r.sources.push({ id: uid(), ...s }); touch(r); }
export function updateSource(id, sid, s) { const r = get(id); Object.assign(r.sources.find((x) => x.id === sid), s); touch(r); }
export function removeSource(id, sid) { const r = get(id); r.sources = r.sources.filter((x) => x.id !== sid); touch(r); }
export function addFinding(id, text) { const r = get(id); r.findings.push({ id: uid(), text, key: false }); touch(r); }
export function toggleKey(id, fid) { const r = get(id); const f = r.findings.find((x) => x.id === fid); f.key = !f.key; touch(r); }
export function removeFinding(id, fid) { const r = get(id); r.findings = r.findings.filter((x) => x.id !== fid); touch(r); }

export const citation = (s) => `${s.author || 'Unknown author'} (${s.year || 'n.d.'}). ${s.title}.${s.url ? ` ${s.url}` : ''}`;

// Builds a plain report from what the user entered. This is a template, not AI writing.
export function buildReport(id) {
  const r = get(id);
  const key = r.findings.filter((f) => f.key);
  const lines = [`# ${r.topic}`, ''];
  lines.push('## Key insights', '', ...(key.length ? key.map((f) => `- ${f.text}`) : ['- None marked yet']), '');
  lines.push('## Findings', '', ...(r.findings.length ? r.findings.map((f) => `- ${f.text}`) : ['- None added yet']), '');
  lines.push('## Sources', '', ...(r.sources.length ? r.sources.map((s, i) => `${i + 1}. ${citation(s)}`) : ['1. None added yet']));
  r.report = lines.join('\n'); touch(r);
  return r.report;
}
