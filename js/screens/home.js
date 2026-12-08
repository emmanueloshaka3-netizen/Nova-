import { icon } from '../components/icons.js';
import { createComposer } from '../components/composer.js';
import * as chats from '../core/chatstore.js';
import { load } from '../core/store.js';
import { navigate } from '../core/router.js';
import { esc, greeting, timeAgo } from '../core/util.js';
import * as projects from '../core/projectstore.js';

const ACTIONS = [
  { id: 'ask', label: 'Ask NOVA', icon: 'chats' },
  { id: 'code', label: 'Write code', icon: 'code' },
  { id: 'research', label: 'Research a topic', icon: 'search' },
  { id: 'doc', label: 'Analyze a document', icon: 'file' },
  { id: 'artifact', label: 'Create an artifact', icon: 'create' },
  { id: 'project', label: 'Start a project', icon: 'projects' },
];
const IDEAS = ['Explain how neural networks learn', 'Plan a week of study', 'Review my code for bugs'];

export default {
  title: 'Home',
  render(el) {
    const name = load('session', null)?.name || '';
    const recent = chats.all().slice(0, 3);
    const recentProjects = projects.all().slice(0, 2);
    el.innerHTML = `<div class="home">
      <section class="hello">
        <h1>${greeting()}${name ? `, <span class="grad">${esc(name)}</span>` : ''}</h1>
        <p class="muted">I'm NOVA. Ask me anything, or pick a place to start.</p>
      </section>
      <div id="composer-slot"></div>
      <section aria-label="Quick actions"><div class="qa-grid">
        ${ACTIONS.map((a) => `<button class="qa" data-qa="${a.id}">${icon(a.icon)}<span>${a.label}</span></button>`).join('')}
      </div></section>
      <section><h2>Recent conversations</h2><div class="stack" style="gap:8px">
        ${recent.length ? recent.map((c) => `<a class="list-row" href="#/chat?id=${c.id}"><span class="list-main"><strong>${esc(c.title)}</strong><span class="muted">${timeAgo(c.updated)}</span></span></a>`).join('') : '<p class="muted">No conversations yet. Send a message to start one.</p>'}
      </div></section>
      <section><h2>Recent projects</h2><div class="proj-row">
        ${recentProjects.length ? recentProjects.map((p) => `<a class="card proj" href="#/project?id=${p.id}"><strong>${esc(p.name)}</strong><span class="muted">${esc(p.desc)}</span></a>`).join('') : '<p class="muted">No projects yet. Tap “Start a project” above.</p>'}
      </div></section>
      <section><h2>Suggested</h2><div class="chips">
        ${IDEAS.map((t) => `<button class="chip chip-btn" data-idea="${esc(t)}">${esc(t)}</button>`).join('')}
      </div></section>
    </div>`;

    const composer = createComposer({
      placeholder: 'Ask NOVA anything…', rows: 3,
      onSend({ text, files }) {
        const c = chats.create(text.slice(0, 48) || 'New chat');
        chats.addMessage(c.id, { role: 'user', text, files });
        navigate(`/chat?id=${c.id}&reply=1`);
      },
    });
    el.querySelector('#composer-slot').replaceWith(composer.el);

    const prefill = { code: 'Help me write code that ', research: 'Research this topic for me: ' };
    el.firstElementChild.addEventListener('click', (e) => {
      const qa = e.target.closest('[data-qa]')?.dataset.qa;
      if (qa === 'ask') composer.focus();
      else if (prefill[qa]) composer.setValue(prefill[qa]);
      else if (qa === 'doc') composer.pickFile();
      else if (qa === 'artifact') navigate('/create');
      else if (qa === 'project') navigate('/projects?new=1');
      const idea = e.target.closest('[data-idea]')?.dataset.idea;
      if (idea) composer.setValue(idea);
    });
  },
};
