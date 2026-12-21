import { API_URL } from '../config.js';
import { getPrefs } from '../core/prefs.js';
import { getClock } from '../core/clock.js';
import { createCloudProvider } from '../ai/cloud-provider.js';
import { createLocalProvider } from '../ai/local-provider.js';
import { createOrchestrator } from '../ai/orchestrator.js';
import { MOCK_TAG } from './mock-ai.js';

// The one place the rest of the app asks for an AI reply. chat.js and voice.js keep calling
// streamReply(history, { signal, onToken, onStatus }) exactly as before; the orchestrator now
// decides whether the cloud or the on-device model answers.
export const isLive = () => Boolean(API_URL);
export const AI_TAG = MOCK_TAG; // shown only on demo replies

export const cloudProvider = createCloudProvider({ apiUrl: API_URL, getPrefs, getClock });
export const localProvider = createLocalProvider();
export const orchestrator = createOrchestrator({
  cloud: cloudProvider,
  local: localProvider,
  getMode: () => getPrefs().aiMode,
  isOnline: () => typeof navigator === 'undefined' || navigator.onLine !== false,
});

export const streamReply = orchestrator.streamReply;

orchestrator.warmUp(); // skipped automatically in Offline mode
