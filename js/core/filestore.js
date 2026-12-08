import { load, save } from './store.js';
import { uid } from './util.js';

// Only file DETAILS are kept (name, size, type, a short text preview). The files
// themselves are never stored or uploaded in this prototype.
const EXT = {
  pdf: 'pdf', png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', webp: 'image', svg: 'image',
  doc: 'doc', docx: 'doc', txt: 'doc', md: 'doc', rtf: 'doc', odt: 'doc',
  js: 'code', ts: 'code', py: 'code', html: 'code', css: 'code', json: 'code', java: 'code', c: 'code', cpp: 'code', sh: 'code', xml: 'code',
  xls: 'sheet', xlsx: 'sheet', csv: 'sheet', ods: 'sheet',
};
const TEXT_EXT = new Set(['txt', 'md', 'csv', 'json', 'js', 'ts', 'py', 'html', 'css', 'xml', 'sh', 'c', 'cpp', 'java']);
export const KINDS = { pdf: 'PDF', image: 'IMG', doc: 'DOC', code: 'CODE', sheet: 'XLS', other: 'FILE' };

const ext = (name) => name.split('.').pop().toLowerCase();
export function kindOf(name, type = '') {
  if (type.startsWith('image/')) return 'image';
  return EXT[ext(name)] || 'other';
}

let files = load('files', []);
const persist = () => save('files', files);
const previews = new Map(); // images shown this session only, never saved

export const all = () => [...files];
export const get = (id) => files.find((f) => f.id === id);
export const getPreview = (id) => previews.get(id);

export function add(file, textPreview = '') {
  const meta = { id: uid(), name: file.name, type: file.type, size: file.size, kind: kindOf(file.name, file.type), added: Date.now(), label: '', textPreview };
  files.push(meta); persist();
  if (meta.kind === 'image') previews.set(meta.id, URL.createObjectURL(file));
  return meta;
}
export function update(id, patch) { Object.assign(get(id), patch); persist(); }
export function remove(id) {
  const url = previews.get(id);
  if (url) { URL.revokeObjectURL(url); previews.delete(id); }
  files = files.filter((f) => f.id !== id); persist();
}

// Reads the file on this device with real progress. Resolves with a short text preview, if any.
export function readFile(file, onProgress) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    r.onerror = () => reject(r.error);
    r.onload = () => {
      onProgress(100);
      const text = file.type.startsWith('text/') || TEXT_EXT.has(ext(file.name))
        ? new TextDecoder().decode(new Uint8Array(r.result, 0, Math.min(1500, r.result.byteLength))) : '';
      resolve(text);
    };
    r.readAsArrayBuffer(file);
  });
}
