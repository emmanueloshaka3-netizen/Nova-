import { save } from '../core/store.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// DEMO ONLY. No account is created and no password is stored or sent anywhere.
// Real sign-in arrives with Supabase Auth in the backend phase.
export function auth(root) {
  return new Promise((resolve) => {
    let mode = 'signup';
    const draw = () => {
      const up = mode === 'signup';
      root.innerHTML = `<div class="ob auth">
        <h1 tabindex="-1">${up ? 'Create your account' : 'Welcome back'}</h1>
        <div class="notice" role="note"><strong>Demo mode.</strong> No real account is created. Your details stay on this device and the password is never saved.</div>
        <div class="segmented two" role="tablist">
          <label><input type="radio" name="mode" value="signup" ${up ? 'checked' : ''}><span>Create account</span></label>
          <label><input type="radio" name="mode" value="login" ${up ? '' : 'checked'}><span>Log in</span></label>
        </div>
        <form class="stack" novalidate>
          ${up ? '<div class="field"><label for="a-name">Name</label><input id="a-name" autocomplete="name" maxlength="60"></div>' : ''}
          <div class="field"><label for="a-email">Email</label><input id="a-email" type="email" inputmode="email" autocomplete="email" maxlength="120"></div>
          <div class="field"><label for="a-pass">Password (8+ characters)</label><input id="a-pass" type="password" autocomplete="${up ? 'new-password' : 'current-password'}" maxlength="128"></div>
          <p class="form-error" id="a-err" role="alert"></p>
          <button class="btn block" type="submit">${up ? 'Create account' : 'Log in'}</button>
        </form>
        <button class="link-btn" data-guest>Continue as guest</button>
      </div>`;
      root.querySelector('h1').focus({ preventScroll: true });
      root.querySelectorAll('input[name="mode"]').forEach((r) => r.addEventListener('change', () => { mode = r.value; draw(); }));
      root.querySelector('[data-guest]').onclick = () => { save('session', { mode: 'guest' }); resolve(); };
      root.querySelector('form').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = root.querySelector('#a-name')?.value.trim() ?? '';
        const email = root.querySelector('#a-email').value.trim();
        const pass = root.querySelector('#a-pass').value;
        const err = root.querySelector('#a-err');
        if (up && !name) return (err.textContent = 'Enter your name.');
        if (!EMAIL.test(email)) return (err.textContent = 'Enter a valid email address.');
        if (pass.length < 8) return (err.textContent = 'Use at least 8 characters for the password.');
        save('session', { mode: 'demo', name: name || email.split('@')[0], email }); // password is never stored
        resolve();
      });
    };
    draw();
  });
      }
