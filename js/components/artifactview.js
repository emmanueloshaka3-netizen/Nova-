import { esc } from '../core/util.js';
import { renderMarkdown } from './markdown.js';

// Turns an artifact's text into something viewable. Charts and diagrams are drawn as SVG.
// forExport = true uses fixed colours so the saved SVG looks right anywhere.
const pal = (x) => (x
  ? { bg: '#080D18', card: '#131F32', text: '#F2F6FC', line: '#8493A8', accent: '#35D9F5' }
  : { bg: 'none', card: 'var(--card)', text: 'var(--text)', line: 'var(--text-2)', accent: 'var(--accent)' });

export function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

export function tableHTML(text) {
  const rows = parseCsv(text);
  if (!rows.length) return '<p class="muted">Nothing to show yet.</p>';
  const [head, ...body] = rows;
  return `<div class="table-wrap"><table><thead><tr>${head.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
    <tbody>${body.map((r) => `<tr>${head.map((_, i) => `<td>${esc(r[i] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

export function chartSVG(text, forExport = false) {
  const C = pal(forExport);
  const rows = parseCsv(text).slice(1, 25).map((r) => [r[0] ?? '', parseFloat(r[1])]).filter((r) => Number.isFinite(r[1]));
  if (!rows.length) return '<p class="muted">Add rows like <code>Mon,4</code> to see a chart.</p>';
  const max = Math.max(...rows.map((r) => r[1]), 1);
  const bw = 36, gap = 14, h = 160, w = rows.length * (bw + gap) + gap;
  const bars = rows.map(([l, v], i) => {
    const bh = Math.max(2, (Math.max(v, 0) / max) * h), x = gap + i * (bw + gap);
    return `<rect x="${x}" y="${h + 10 - bh}" width="${bw}" height="${bh}" rx="4" fill="${C.accent}"/>
      <text x="${x + bw / 2}" y="${h + 6 - bh}" font-size="10" text-anchor="middle" fill="${C.text}">${esc(String(v))}</text>
      <text x="${x + bw / 2}" y="${h + 26}" font-size="10" text-anchor="middle" fill="${C.line}">${esc(l.slice(0, 8))}</text>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h + 36}" width="100%" role="img" aria-label="Bar chart"><rect width="${w}" height="${h + 36}" fill="${C.bg}"/>${bars}</svg>`;
}

export function diagramSVG(text, forExport = false) {
  const C = pal(forExport);
  const edges = [], names = new Set();
  text.split('\n').forEach((line) => {
    const parts = line.split('->').map((p) => p.trim().slice(0, 22)).filter(Boolean);
    parts.forEach((p) => names.add(p));
    for (let i = 0; i < parts.length - 1; i++) edges.push([parts[i], parts[i + 1]]);
  });
  if (!names.size) return '<p class="muted">Write a path like <code>Start -&gt; Plan -&gt; Build</code>.</p>';
  const level = Object.fromEntries([...names].map((n) => [n, 0]));
  for (let k = 0; k < names.size; k++) edges.forEach(([a, b]) => { if (level[b] < level[a] + 1 && level[a] < names.size) level[b] = level[a] + 1; });
  const cols = {};
  [...names].forEach((n) => (cols[level[n]] ??= []).push(n));
  const NW = 112, NH = 40, GX = 48, GY = 20, pos = {};
  Object.entries(cols).forEach(([l, ns]) => ns.forEach((n, i) => { pos[n] = [l * (NW + GX) + 10, i * (NH + GY) + 10]; }));
  const W = (Math.max(...Object.keys(cols)) + 1) * (NW + GX) - GX + 20;
  const H = Math.max(...Object.values(cols).map((c) => c.length)) * (NH + GY) - GY + 20;
  const lines = edges.map(([a, b]) => `<line x1="${pos[a][0] + NW}" y1="${pos[a][1] + NH / 2}" x2="${pos[b][0] - 4}" y2="${pos[b][1] + NH / 2}" stroke="${C.line}" stroke-width="1.5" marker-end="url(#ar)"/>`).join('');
  const boxes = [...names].map((n) => `<rect x="${pos[n][0]}" y="${pos[n][1]}" width="${NW}" height="${NH}" rx="8" fill="${C.card}" stroke="${C.accent}"/>
    <text x="${pos[n][0] + NW / 2}" y="${pos[n][1] + NH / 2 + 4}" font-size="12" text-anchor="middle" fill="${C.text}">${esc(n)}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Diagram"><defs><marker id="ar" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0L8 4L0 8z" fill="${C.line}"/></marker></defs><rect width="${W}" height="${H}" fill="${C.bg}"/>${lines}${boxes}</svg>`;
}

export function pageFrame(html) {
  return `<iframe class="page-frame" sandbox="allow-scripts" title="Page preview" srcdoc="${esc(html)}"></iframe>`;
}

export function viewHTML(type, content) {
  if (type === 'doc') return `<div class="md doc">${renderMarkdown(content)}</div>`;
  if (type === 'page') return pageFrame(content);
  if (type === 'table') return tableHTML(content);
  if (type === 'chart') return chartSVG(content);
  return diagramSVG(content);
}
export const exportText = (type, content) => (type === 'chart' ? chartSVG(content, true) : type === 'diagram' ? diagramSVG(content, true) : content);
