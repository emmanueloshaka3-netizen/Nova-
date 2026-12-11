import { esc } from '../core/util.js';
import { highlight } from './highlight.js';

// Small, safe Markdown subset: paragraphs, lists, headings, **bold**, `code`, fenced code.
// All text is escaped first, so model output can never inject HTML.
function codeBlock(part) {
  const nl = part.indexOf('\n');
  const lang = (nl < 0 ? part : part.slice(0, nl)).trim().slice(0, 20) || 'code';
  const code = nl < 0 ? '' : part.slice(nl + 1).replace(/\n$/, '');
  return `<div class="code"><div class="code-head"><span>${esc(lang)}</span><button type="button" data-copy-code>Copy</button></div><pre><code>${highlight(code, lang.toLowerCase())}</code></pre></div>`;
}

const inline = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s](?:[^*]*[^*\s])?)\*(?!\*)/g, '$1<em>$2</em>');

function blocks(text) {
  return text.split(/\n{2,}/).map((b) => {
    b = b.trim();
    if (!b) return '';
    const lines = b.split('\n');
    if (lines.every((l) => /^\s*[-*] /.test(l))) return '<ul>' + lines.map((l) => `<li>${inline(l.replace(/^\s*[-*] /, ''))}</li>`).join('') + '</ul>';
    if (lines.every((l) => /^\s*\d+[.)] /.test(l))) return '<ol>' + lines.map((l) => `<li>${inline(l.replace(/^\s*\d+[.)] /, ''))}</li>`).join('') + '</ol>';
    if (/^#{1,3} /.test(b)) return `<h3>${inline(b.replace(/^#{1,3} /, ''))}</h3>`;
    return `<p>${lines.map(inline).join('<br>')}</p>`;
  }).join('');
}

export function renderMarkdown(src) {
  return String(src).split('```').map((p, i) => (i % 2 ? codeBlock(p) : blocks(p))).join('');
}
