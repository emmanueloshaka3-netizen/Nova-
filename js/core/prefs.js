import { load, save } from './store.js';

// User preferences, saved on this device. The demo replies do not use them yet;
// they are stored so the backend can send them with each message later.
const DEFAULTS = {
  textSize: 'default', language: 'en', personality: 'friendly', customPersonality: '',
  length: 'balanced', format: 'auto', instructions: '',
  memoryEnabled: true, notifyUpdates: false, notifyReminders: false,
  voiceName: '', voiceRate: 1, speakReplies: true,
  aiMode: 'auto',
};
let prefs = { ...DEFAULTS, ...load('prefs', {}) };

export const getPrefs = () => ({ ...prefs });

export function setPref(key, value) {
  prefs[key] = value;
  save('prefs', prefs);
  if (key === 'textSize') applyTextSize();
}

export function applyTextSize() {
  document.documentElement.style.fontSize = { small: '15px', default: '16px', large: '18px' }[prefs.textSize] || '16px';
}
