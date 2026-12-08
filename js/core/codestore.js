import { load, save } from './store.js';
import { uid } from './util.js';
import { langOf } from '../components/highlight.js';

// The coding studio's project files, kept on this device.
const SEED = [
  { id: 'cf1', name: 'index.html', content: '<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>My page</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <h1 id="title">Hello from the studio</h1>\n  <button id="btn">Tap me</button>\n  <script src="script.js"></script>\n</body>\n</html>\n' },
  { id: 'cf2', name: 'style.css', content: 'body {\n  font-family: system-ui, sans-serif;\n  text-align: center;\n  padding: 2rem;\n}\n\nbutton {\n  padding: 0.75rem 1.5rem;\n  font-size: 1rem;\n}\n' },
  { id: 'cf3', name: 'script.js', content: "const title = document.getElementById('title');\ndocument.getElementById('btn').addEventListener('click', () => {\n  title.textContent = 'You tapped the button!';\n  console.log('Button tapped');\n});\n" },
];
let files = load('code', null);
if (!Array.isArray(files)) { files = structuredClone(SEED); persist(); }
function persist() { save('code', files); }

export const all = () => [...files];
export const get = (id) => files.find((f) => f.id === id);
export const lang = (f) => f.lang || langOf(f.name);
export const exists = (name, exceptId) => files.some((f) => f.name.toLowerCase() === name.toLowerCase() && f.id !== exceptId);

export function add(name, content = '') { const f = { id: uid(), name, content }; files.push(f); persist(); return f; }
export function rename(id, name) { get(id).name = name; persist(); }
export function setContent(id, content) { get(id).content = content; persist(); }
export function setLang(id, l) { get(id).lang = l; persist(); }
export function remove(id) { files = files.filter((f) => f.id !== id); persist(); }
export function resetSample() { files = structuredClone(SEED); persist(); }

// Joins index.html with its CSS and JS files into one page (used for the preview and for export).
export function bundle() {
  const html = files.find((f) => f.name === 'index.html') || files.find((f) => lang(f) === 'html');
  if (!html) return null;
  let out = html.content;
  for (const f of files) {
    if (f === html) continue;
    const n = f.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (f.name.endsWith('.css')) out = out.replace(new RegExp(`<link[^>]*href=["']\\.?/?${n}["'][^>]*>`, 'gi'), () => `<style>\n${f.content}\n</style>`);
    if (f.name.endsWith('.js')) out = out.replace(new RegExp(`<script[^>]*src=["']\\.?/?${n}["'][^>]*>\\s*</script>`, 'gi'), () => `<script>\n${f.content.replace(/<\/script/gi, '<\\/script')}\n</script>`);
  }
  return out;
}
