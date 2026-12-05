import { icon } from '../components/icons.js';

const SLIDES = [
  { i: 'chats', t: 'Intelligent conversations', d: 'Ask questions, think through problems and get clear, careful answers.' },
  { i: 'code', t: 'Coding assistance', d: 'Write, debug and review code in a workspace built for your phone.' },
  { i: 'search', t: 'Research', d: 'Gather sources, compare findings and turn them into reports.' },
  { i: 'file', t: 'File understanding', d: 'Bring in documents, images and spreadsheets to analyse.' },
  { i: 'projects', t: 'Project management', d: 'Keep long-term work organised with its own files, notes and memory.' },
  { i: 'create', t: 'AI-powered creativity', d: 'Create documents, pages and diagrams, then edit and share them.' },
];

export function onboarding(root) {
  return new Promise((resolve) => {
    let n = 0;
    const draw = () => {
      const s = SLIDES[n];
      const last = n === SLIDES.length - 1;
      root.innerHTML = `<div class="ob">
        <div class="ob-top"><button class="link-btn" data-skip>Skip</button></div>
        <div class="ob-body enter">
          <div class="ob-glyph">${icon(s.i)}</div>
          <h1 tabindex="-1">${s.t}</h1>
          <p class="muted">${s.d}</p>
        </div>
        <div class="dots" role="img" aria-label="Step ${n + 1} of ${SLIDES.length}">${SLIDES.map((_, k) => `<i class="${k === n ? 'on' : ''}"></i>`).join('')}</div>
        <button class="btn block" data-next>${last ? 'Get started' : 'Next'}</button>
      </div>`;
      root.querySelector('h1').focus({ preventScroll: true });
      root.querySelector('[data-skip]').onclick = () => resolve();
      root.querySelector('[data-next]').onclick = () => { if (last) resolve(); else { n += 1; draw(); } };
    };
    draw();
  });
}
