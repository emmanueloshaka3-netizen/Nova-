import { esc } from '../core/util.js';

// Small syntax highlighter. Groups: 1 comment, 2 string, 3 keyword/tag/property, 4 number/attribute.
const JS = /(\/\/.*|\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|\b(const|let|var|function|return|if|else|for|while|class|import|from|export|default|async|await|new|in|of|true|false|null|undefined|this|try|catch|throw|switch|case|break|continue|typeof)\b|\b(\d+\.?\d*)\b/g;
const PY = /(#.*)|("""[\s\S]*?"""|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|\b(def|class|import|from|return|if|elif|else|for|while|in|not|and|or|is|True|False|None|with|as|try|except|raise|lambda|pass|print|yield)\b|\b(\d+\.?\d*)\b/g;
const CSS = /(\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|([\w-]+(?=\s*:(?!:)))|(#[0-9a-fA-F]{3,8}\b|\b\d+\.?\d*(?:px|rem|em|%|vh|vw|s|ms)?\b)/g;
const HTML = /(<!--[\s\S]*?-->)|("[^"]*"|'[^']*')|(<\/?[a-zA-Z][\w-]*|\/?>)|(\s[a-zA-Z-]+(?==))/g;

const RULES = { js: JS, javascript: JS, ts: JS, typescript: JS, json: JS, py: PY, python: PY, css: CSS, html: HTML, xml: HTML, svg: HTML };
const EXT = { html: 'html', htm: 'html', css: 'css', js: 'js', mjs: 'js', ts: 'js', json: 'json', py: 'py', md: 'text', txt: 'text' };

export const LANGS = [['html', 'HTML'], ['css', 'CSS'], ['js', 'JavaScript'], ['py', 'Python'], ['json', 'JSON'], ['text', 'Text']];
export const langOf = (name) => EXT[name.split('.').pop().toLowerCase()] || 'text';

export function highlight(code, lang) {
  const re = RULES[lang];
  if (!re) return esc(code);
  let out = '', last = 0;
  for (const m of code.matchAll(re)) {
    out += esc(code.slice(last, m.index));
    const cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'k' : 'n';
    out += `<span class="tk-${cls}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(code.slice(last));
}
