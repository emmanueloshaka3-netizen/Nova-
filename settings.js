import { getPref, setPref } from '../core/theme.js';
import { toast } from '../components/toast.js';

const OPTIONS = [['dark', 'Dark'], ['light', 'Light'], ['system', 'System']];

export default {
  title: 'Settings',
  render(el) {
    const current = getPref();
    el.innerHTML = `<div class="stack">
      <h1>Settings</h1>
      <section class="card stack" aria-labelledby="appearance-h">
        <h2 id="appearance-h">Appearance</h2>
        <fieldset style="border:0;padding:0;margin:0">
          <legend class="muted" style="padding:0 0 8px">Theme</legend>
          <div class="segmented">${OPTIONS.map(([v, l]) =>
            `<label><input type="radio" name="theme" value="${v}" ${v === current ? 'checked' : ''}><span>${l}</span></label>`).join('')}
          </div>
        </fieldset>
      </section>
      <p class="muted">Profile, personality, privacy and usage arrive in stage 5.</p>
    </div>`;
    el.querySelectorAll('input[name="theme"]').forEach((input) =>
      input.addEventListener('change', () => { setPref(input.value); toast(`Theme set to ${input.value}`, 'success'); }));
  },
};
