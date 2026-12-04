import { icon } from '../components/icons.js';

// Honest placeholder for screens that arrive in a later stage.
export function comingScreen({ title, icon: name, text, stage }) {
  return {
    title,
    render(el) {
      el.innerHTML = `<div class="empty">
        <div class="glyph">${icon(name)}</div>
        <h1>${title}</h1>
        <p class="muted">${text}</p>
        <p class="muted">Planned for stage ${stage}.</p>
      </div>`;
    },
  };
}
