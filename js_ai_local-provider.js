import { AIError } from './types.js';

// On-device AI. STATUS: PLANNED. In this milestone no engine exists, so the provider honestly
// reports "no model installed". The native engine (milestone M3) plugs in through setEngine().
// An engine is an object: { model, status() -> {ready, reason?, message?}, stream(history, opts) }.
export function createLocalProvider({ engine = null } = {}) {
  let current = engine;
  return {
    info: () => ({ id: 'local', kind: 'local', label: 'On-device AI', model: current?.model || 'No model installed' }),
    setEngine(next) { current = next; },
    async status() {
      if (!current) return { ready: false, reason: 'model_missing', message: 'No on-device model is installed yet.' };
      return current.status();
    },
    async stream(history, opts) {
      if (!current) throw new AIError('model_missing', 'No on-device model is installed yet.', { provider: 'local' });
      return current.stream(history, opts);
    },
  };
}
