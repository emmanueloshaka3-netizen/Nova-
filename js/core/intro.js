import { load, save } from './store.js';
import { splash } from '../screens/splash.js';
import { onboarding } from '../screens/onboarding.js';
import { auth } from '../screens/auth.js';

// Runs splash -> onboarding -> auth on top of the app. Onboarding shows once, or on demand (#/welcome).
export async function runIntro({ force = false, skipSplash = false } = {}) {
  const app = document.querySelector('.app');
  const root = document.createElement('div');
  root.className = 'intro';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', 'Welcome to NOVA');
  document.body.append(root);
  app.inert = true;
  try {
    if (!skipSplash) await splash(root);
    if (force || !load('onboarded', false)) {
      await onboarding(root);
      await auth(root);
      save('onboarded', true);
    }
  } finally {
    app.inert = false;
    root.classList.add('leave');
    setTimeout(() => root.remove(), 260);
  }
}
