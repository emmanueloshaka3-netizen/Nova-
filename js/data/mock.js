// SAMPLE DATA ONLY. Replaced by real data from the backend later.
const ago = (min) => Date.now() - min * 60000;
const F = '```';

export const SEED_CHATS = [
  {
    id: 'seed1', title: 'Sample: How do closures work?', saved: true, created: ago(1500), updated: ago(1440),
    messages: [
      { id: 's1a', role: 'user', text: 'How do closures work in JavaScript?', ts: ago(1500) },
      { id: 's1b', role: 'ai', mock: true, ts: ago(1499), text: [
        'A **closure** is a function that remembers the variables from the place where it was created.',
        '', F + 'javascript', 'function counter() {', '  let count = 0; // private to counter()', '  return () => ++count;', '}', 'const next = counter();', 'next(); // 1', 'next(); // 2', F, '',
        'The inner function keeps access to `count` even after `counter()` has finished running.'].join('\n') },
    ],
  },
  {
    id: 'seed2', title: 'Sample: Study plan for exams', saved: false, created: ago(300), updated: ago(240),
    messages: [
      { id: 's2a', role: 'user', text: 'Make me a simple 3-day revision plan.', ts: ago(300) },
      { id: 's2b', role: 'ai', mock: true, ts: ago(299), text: ['A simple plan:', '', '- **Day 1:** read through notes and list weak topics', '- **Day 2:** practise past questions on those topics', '- **Day 3:** timed mock test, then review mistakes'].join('\n') },
    ],
  },
];

export const MOCK_PROJECTS = [
  { id: 'p1', name: 'Final-year thesis', desc: 'Notes, sources and drafts' },
  { id: 'p2', name: 'Portfolio website', desc: 'Pages, copy and design ideas' },
];
        
