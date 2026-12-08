import { icon } from '../components/icons.js';

const ITEMS = [
  { href: '#/artifact?new=doc', icon: 'file', label: 'Document', text: 'Write with Markdown' },
  { href: '#/artifact?new=page', icon: 'code', label: 'Web page', text: 'HTML with live preview' },
  { href: '#/artifact?new=diagram', icon: 'layers', label: 'Diagram', text: 'Draw a flow from text' },
  { href: '#/artifact?new=table', icon: 'file', label: 'Table', text: 'From CSV data' },
  { href: '#/artifact?new=chart', icon: 'create', label: 'Chart', text: 'Bar chart from CSV' },
  { href: '#/studio', icon: 'code', label: 'Code project', text: 'Editor, preview, console' },
  { href: '#/research?new=1', icon: 'search', label: 'Research', text: 'Sources and findings' },
  { href: '#/artifacts', icon: 'layers', label: 'My artifacts', text: 'Everything you made' },
];

export default {
  title: 'Create',
  render(el) {
    el.innerHTML = `<div class="stack"><h1>Create</h1><p class="muted">Pick what you want to make. NOVA cannot write these for you yet, so you build them yourself for now.</p>
      <div class="qa-grid">${ITEMS.map((i) => `<a class="qa" href="${i.href}">${icon(i.icon)}<span>${i.label}</span><span class="muted small">${i.text}</span></a>`).join('')}</div></div>`;
  },
};
