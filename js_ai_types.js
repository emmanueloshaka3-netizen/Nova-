// Shared vocabulary for the AI layer: modes, error kinds and one error class.

export const AI_MODES = ['auto', 'offline', 'online'];
export const normaliseMode = (mode) => (AI_MODES.includes(mode) ? mode : 'auto');

// Error kinds: network, timeout, server, rate_limit, auth, model_missing, model_load_failed,
// out_of_memory, thermal, cancelled, unsupported.
export class AIError extends Error {
  constructor(kind, message, { provider = '', retryable = false } = {}) {
    super(message);
    this.name = 'AIError';
    this.kind = kind;
    this.provider = provider;
    this.retryable = retryable;
  }
}

// Failures that mean "the cloud cannot answer right now". In Automatic mode the on-device model
// may take over for these. Authentication problems are deliberately NOT here: they are
// configuration mistakes and must stay visible.
export const FALLBACK_KINDS = ['network', 'timeout', 'server', 'rate_limit'];

// Turns an HTTP status from the NOVA server into an error kind.
export function kindFromStatus(status) {
  if (status === 401 || status === 403) return 'auth';
  if (status === 429) return 'rate_limit';
  if (status === 408 || status === 504) return 'timeout';
  return 'server';
}
