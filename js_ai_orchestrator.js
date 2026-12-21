import { AIError, FALLBACK_KINDS, normaliseMode } from './types.js';

// Chooses which AI answers each message.
//   online : cloud only. Never switches to on-device by itself.
//   offline: on-device only. The cloud is never called (no message, no health ping).
//   auto   : cloud first. If the cloud cannot answer (no connection, timeout, server trouble or
//            its free limit) BEFORE any word arrived, and an on-device model is ready, that model
//            answers instead. Authentication errors are never hidden.
export function createOrchestrator({ cloud, local, getMode, isOnline = () => true }) {
  const offlineMessage = (s) => (s.reason === 'model_missing'
    ? 'On-device AI is selected, but no model is installed yet. Switch to Automatic or Online in Settings.'
    : s.message || 'On-device AI is not ready.');

  async function streamReply(history, { signal, onToken, onStatus, onProvider } = {}) {
    const mode = normaliseMode(getMode());
    let tokens = 0;
    const counted = (t) => { tokens += 1; onToken?.(t); };

    const use = async (provider, extra = {}) => {
      const info = provider.info();
      onProvider?.({ ...info, mode, ...extra });
      const result = await provider.stream(history, { signal, onToken: counted, onStatus });
      return { ...result, provider: info.id, model: info.model, label: info.label, mode, fellBack: Boolean(extra.fellBack) };
    };

    if (mode === 'offline') {
      const s = await local.status();
      if (!s.ready) throw new AIError('model_missing', offlineMessage(s), { provider: 'local' });
      return use(local);
    }
    if (mode === 'online') return use(cloud);

    const localStatus = await local.status().catch(() => ({ ready: false }));
    if (!isOnline() && localStatus.ready) return use(local, { fellBack: true, reason: 'network' });
    try {
      return await use(cloud);
    } catch (err) {
      const canFallBack = err instanceof AIError && FALLBACK_KINDS.includes(err.kind) && tokens === 0 && localStatus.ready;
      if (!canFallBack) {
        if (err instanceof AIError) err.canUseLocal = Boolean(localStatus.ready);
        throw err;
      }
      return use(local, { fellBack: true, reason: err.kind });
    }
  }

  return {
    streamReply,
    // Everything Settings and the badge need to describe the current situation.
    async describe() {
      const mode = normaliseMode(getMode());
      const [c, l] = await Promise.all([cloud.status().catch(() => ({ ready: false })), local.status().catch(() => ({ ready: false }))]);
      return { mode, online: isOnline(), cloud: c, local: l, cloudInfo: cloud.info(), localInfo: local.info() };
    },
    // Never contacts the cloud in Offline mode.
    warmUp() {
      if (normaliseMode(getMode()) !== 'offline') cloud.warmUp?.();
    },
  };
}
