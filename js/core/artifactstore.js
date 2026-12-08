import { load, save } from './store.js';
import { uid } from './util.js';

// Artifacts the user creates and edits. Kept on this device. NOVA cannot generate them yet.
export const TYPES = {
  doc: { label: 'Document', ext: 'md', mime: 'text/markdown', hint: 'Markdown: # heading, **bold**, - list' },
  page: { label: 'Web page', ext: 'html', mime: 'text/html', hint: 'HTML. The preview runs in a safe sandbox.' },
  diagram: { label: 'Diagram', ext: 'svg', mime: 'image/svg+xml', hint: 'One path per line: Start -> Plan -> Build' },
  table: { label: 'Table', ext: 'csv', mime: 'text/csv', hint: 'CSV: the first row is the header' },
  chart: { label: 'Chart', ext: 'svg', mime: 'image/svg+xml', hint: 'CSV with two columns: label,value' },
};
const TEMPLATES = {
  doc: { title: 'Untitled document', content: '# Untitled document\n\nStart writing here. You can use **bold**, lists and code blocks.\n\n- First point\n- Second point\n' },
  page: { title: 'Untitled page', content: '<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>My page</title>\n  <style>body{font-family:system-ui,sans-serif;padding:2rem;text-align:center}</style>\n</head>\n<body>\n  <h1>Hello</h1>\n  <p>Edit this page in Edit mode.</p>\n</body>\n</html>\n' },
  diagram: { title: 'Untitled diagram', content: 'Idea -> Plan -> Build -> Launch\nPlan -> Review -> Build\n' },
  table: { title: 'Untitled table', content: 'Name,Role,Score\nAda,Engineer,92\nGrace,Admiral,88\nLinus,Maintainer,79\n' },
  chart: { title: 'Untitled chart', content: 'Label,Value\nMon,4\nTue,7\nWed,5\nThu,9\nFri,6\n' },
};

let items = load('artifacts', []);
const persist = () => save('artifacts', items);
export const all = () => [...items].sort((a, b) => b.updated - a.updated);
export const get = (id) => items.find((a) => a.id === id);

export function create(type) {
  const t = TEMPLATES[type];
  const a = { id: uid(), type, title: t.title, content: t.content, created: Date.now(), updated: Date.now(), versions: [] };
  items.push(a); persist(); return a;
}
// Each save keeps the previous text so earlier versions can be restored (latest 20).
export function saveContent(id, content) {
  const a = get(id);
  if (content === a.content) return;
  a.versions.unshift({ ts: Date.now(), content: a.content });
  a.versions = a.versions.slice(0, 20);
  a.content = content; a.updated = Date.now(); persist();
}
export function rename(id, title) { const a = get(id); a.title = title; a.updated = Date.now(); persist(); }
export function restore(id, index) { const a = get(id); saveContent(id, a.versions[index].content); }
export function remove(id) { items = items.filter((a) => a.id !== id); persist(); }
