// Tests for the AI layer (provider modes, fallback rules, cloud classification, offline privacy,
// offline time block). Run with:  node --test "tests/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import { AIError, normaliseMode, kindFromStatus } from '../js/ai/types.js';
import { createOrchestrator } from '../js/ai/orchestrator.js';
import { createCloudProvider } from '../js/ai/cloud-provider.js';
import { createLocalProvider } from '../js/ai/local-provider.js';
import { buildLocalTimeBlock } from '../js/core/timeblock.js';

// ---------- helpers ----------
const history = [{ role: 'user', text: 'Hello' }];
const fake = (id, { status = { ready: true }, stream } = {}) => {
  const p = {
    calls: 0,
    info: () => ({ id, kind: id, label: id === 'cloud' ? 'Cloud AI' : 'On-device AI', model: `${id}-model` }),
    status: async () => status,
    warmUps: 0,
    warmUp() { p.warmUps += 1; },
    stream: async (h, { onToken }) => {
      p.calls += 1;
      if (stream) return stream(h, { onToken });
      onToken('hi');
      return { text: 'hi', stopped: false };
    },
  };
  return p;
};
const build = (mode, cloud, local, online = true) =>
  createOrchestrator({ cloud, local, getMode: () => mode, isOnline: () => online });
const failing = (kind) => async () => { throw new AIError(kind, `${kind} problem`); };

// ---------- modes ----------
test('online mode uses the cloud only and reports which AI answered', async () => {
  const cloud = fake('cloud'), local = fake('local');
  const seen = [];
  const r = await build('online', cloud, local).streamReply(history, { onToken() {}, onProvider: (i) => seen.push(i.id) });
  assert.equal(r.provider, 'cloud');
  assert.equal(r.model, 'cloud-model');
  assert.equal(local.calls, 0);
  assert.deepEqual(seen, ['cloud']);
});

test('online mode never switches to on-device AI, even when the cloud fails', async () => {
  const cloud = fake('cloud', { stream: failing('network') }), local = fake('local');
  await assert.rejects(build('online', cloud, local).streamReply(history, { onToken() {} }), (e) => e.kind === 'network');
  assert.equal(local.calls, 0);
});

test('offline mode uses the on-device model only', async () => {
  const cloud = fake('cloud'), local = fake('local');
  const r = await build('offline', cloud, local).streamReply(history, { onToken() {} });
  assert.equal(r.provider, 'local');
  assert.equal(cloud.calls, 0);
});

test('offline mode with no model fails clearly instead of using the cloud', async () => {
  const cloud = fake('cloud'), local = createLocalProvider();
  await assert.rejects(build('offline', cloud, local).streamReply(history, { onToken() {} }), (e) => e.kind === 'model_missing');
  assert.equal(cloud.calls, 0);
});

test('an unknown mode value is treated as automatic', async () => {
  assert.equal(normaliseMode('banana'), 'auto');
  assert.equal(normaliseMode(undefined), 'auto');
  const r = await build('banana', fake('cloud'), fake('local')).streamReply(history, { onToken() {} });
  assert.equal(r.provider, 'cloud');
});

// ---------- automatic mode ----------
test('automatic mode uses the cloud when it works', async () => {
  const cloud = fake('cloud'), local = fake('local');
  const r = await build('auto', cloud, local).streamReply(history, { onToken() {} });
  assert.equal(r.provider, 'cloud');
  assert.equal(r.fellBack, false);
  assert.equal(local.calls, 0);
});

for (const kind of ['network', 'timeout', 'server', 'rate_limit']) {
  test(`automatic mode switches to on-device AI on a ${kind} error, and says so`, async () => {
    const cloud = fake('cloud', { stream: failing(kind) }), local = fake('local');
    const events = [];
    const r = await build('auto', cloud, local).streamReply(history, { onToken() {}, onProvider: (i) => events.push([i.id, Boolean(i.fellBack), i.reason]) });
    assert.equal(r.provider, 'local');
    assert.equal(r.fellBack, true);
    assert.deepEqual(events, [['cloud', false, undefined], ['local', true, kind]]);
  });
}

test('automatic mode never hides an authentication error', async () => {
  const cloud = fake('cloud', { stream: failing('auth') }), local = fake('local');
  await assert.rejects(build('auto', cloud, local).streamReply(history, { onToken() {} }), (e) => e.kind === 'auth' && e.canUseLocal === true);
  assert.equal(local.calls, 0);
});

test('automatic mode does not switch after the cloud already sent words', async () => {
  const cloud = fake('cloud', { stream: async (h, { onToken }) => { onToken('partial'); throw new AIError('server', 'died'); } });
  const local = fake('local');
  await assert.rejects(build('auto', cloud, local).streamReply(history, { onToken() {} }), (e) => e.kind === 'server');
  assert.equal(local.calls, 0);
});

test('automatic mode keeps the cloud error when no on-device model is ready', async () => {
  const cloud = fake('cloud', { stream: failing('network') });
  await assert.rejects(build('auto', cloud, createLocalProvider()).streamReply(history, { onToken() {} }), (e) => e.kind === 'network' && e.canUseLocal === false);
});

test('automatic mode goes straight to on-device AI when the device reports no connection', async () => {
  const cloud = fake('cloud'), local = fake('local');
  const r = await build('auto', cloud, local, false).streamReply(history, { onToken() {} });
  assert.equal(r.provider, 'local');
  assert.equal(cloud.calls, 0);
});

// ---------- privacy: offline mode makes no network request at all ----------
test('offline mode makes zero network requests, including the launch health check', async () => {
  let requests = 0;
  const cloud = createCloudProvider({
    apiUrl: 'https://example.test',
    fetchImpl: async () => { requests += 1; throw new TypeError('should never be called'); },
    getPrefs: () => ({}), getClock: () => null,
  });
  const local = fake('local');
  const orchestrator = build('offline', cloud, local);
  orchestrator.warmUp();
  await orchestrator.streamReply(history, { onToken() {} });
  await orchestrator.describe();
  assert.equal(requests, 0);
});

test('offline mode with no model also makes zero network requests', async () => {
  let requests = 0;
  const cloud = createCloudProvider({
    apiUrl: 'https://example.test', fetchImpl: async () => { requests += 1; return new Response('{}'); },
    getPrefs: () => ({}), getClock: () => null,
  });
  const orchestrator = build('offline', cloud, createLocalProvider());
  orchestrator.warmUp();
  await assert.rejects(orchestrator.streamReply(history, { onToken() {} }));
  assert.equal(requests, 0);
});

test('automatic and online modes do wake the server at launch', () => {
  for (const mode of ['auto', 'online']) {
    const cloud = fake('cloud');
    build(mode, cloud, fake('local')).warmUp();
    assert.equal(cloud.warmUps, 1, mode);
  }
});

// ---------- cloud provider ----------
const sseResponse = (pieces, status = 200) => new Response(new ReadableStream({
  start(c) { const enc = new TextEncoder(); pieces.forEach((p) => c.enqueue(enc.encode(p))); c.close(); },
}), { status });
const cloudWith = (fetchImpl, extra = {}) => createCloudProvider({
  apiUrl: 'https://example.test', fetchImpl,
  getPrefs: () => ({ personality: 'friendly', language: 'en' }),
  getClock: () => ({ epochMs: 1, timeZone: 'Africa/Lagos', utcOffsetMinutes: 60 }), ...extra,
});

test('the cloud provider reassembles a stream that is cut in awkward places', async () => {
  const cloud = cloudWith(async () => sseResponse(['data: {"t":"Hel', 'lo "}\n', '\ndata: {"t":"world"}\n\n', 'data: {"done":true}\n\n']));
  const tokens = [];
  const r = await cloud.stream(history, { onToken: (t) => tokens.push(t) });
  assert.equal(r.text, 'Hello world');
  assert.deepEqual(tokens, ['Hello ', 'world']);
  assert.equal(r.stopped, false);
});

test('every request carries a fresh device clock, the preferences and a note about attached files', async () => {
  let sent;
  const cloud = cloudWith(async (url, init) => { sent = JSON.parse(init.body); return sseResponse(['data: {"t":"ok"}\n\n']); });
  await cloud.stream([{ role: 'user', text: 'Summarise', files: [{ name: 'a.pdf' }] }], { onToken() {} });
  assert.equal(sent.clock.timeZone, 'Africa/Lagos');
  assert.equal(sent.prefs.personality, 'friendly');
  assert.match(sent.messages[0].text, /Attached files .*a\.pdf/);
});

for (const [status, kind] of [[401, 'auth'], [403, 'auth'], [429, 'rate_limit'], [500, 'server'], [502, 'server'], [504, 'timeout'], [400, 'server']]) {
  test(`HTTP ${status} is reported as a ${kind} error with the server's message`, async () => {
    const cloud = cloudWith(async () => new Response(JSON.stringify({ error: 'Server said no' }), { status }));
    await assert.rejects(cloud.stream(history, { onToken() {} }), (e) => e instanceof AIError && e.kind === kind && e.message === 'Server said no' && kindFromStatus(status) === kind);
  });
}

test('a failed connection is reported as a network error', async () => {
  const cloud = cloudWith(async () => { throw new TypeError('Failed to fetch'); });
  await assert.rejects(cloud.stream(history, { onToken() {} }), (e) => e.kind === 'network' && e.retryable === true);
});

test('an error sent in the middle of a stream is reported as a server error', async () => {
  const cloud = cloudWith(async () => sseResponse(['data: {"t":"Hi"}\n\n', 'data: {"error":"The connection was interrupted. Try again."}\n\n']));
  await assert.rejects(cloud.stream(history, { onToken() {} }), (e) => e.kind === 'server');
});

test('stopping generation returns what arrived so far instead of an error', async () => {
  const ac = new AbortController();
  const cloud = cloudWith(async (url, init) => new Promise((resolve, reject) => {
    init.signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
  }));
  const p = cloud.stream(history, { onToken() {}, signal: ac.signal });
  ac.abort();
  const r = await p;
  assert.equal(r.stopped, true);
});

test('with no server address the cloud provider still gives the built-in demo replies', async () => {
  const cloud = createCloudProvider({ apiUrl: '', getPrefs: () => ({}), getClock: () => null });
  assert.equal((await cloud.status()).demo, true);
  const r = await cloud.stream([{ role: 'user', text: 'hello' }], { onToken() {} });
  assert.equal(r.demo, true);
  assert.ok(r.text.length > 20);
});

// ---------- local provider ----------
test('the on-device provider honestly reports that no model exists yet', async () => {
  const local = createLocalProvider();
  assert.deepEqual(await local.status(), { ready: false, reason: 'model_missing', message: 'No on-device model is installed yet.' });
  await assert.rejects(local.stream(history, { onToken() {} }), (e) => e.kind === 'model_missing');
  assert.equal(local.info().model, 'No model installed');
});

test('an engine can be plugged in later without changing the provider', async () => {
  const local = createLocalProvider();
  local.setEngine({ model: 'test-model', status: async () => ({ ready: true }), stream: async (h, { onToken }) => { onToken('x'); return { text: 'x', stopped: false }; } });
  assert.equal(local.info().model, 'test-model');
  assert.equal((await local.stream(history, { onToken() {} })).text, 'x');
});

// ---------- offline date and time ----------
const instant = Date.UTC(2026, 11, 11, 8, 46, 12); // Friday 11 December 2026, 08:46 UTC

test('the on-device time block is correct for a user in Nigeria', () => {
  const block = buildLocalTimeBlock({ epochMs: instant, timeZone: 'Africa/Lagos', utcOffsetMinutes: 60 });
  assert.match(block, /Local time: 09:46 \(9:46 AM\) on Friday, 11 December 2026/);
  assert.match(block, /Time zone: Africa\/Lagos, UTC\+01:00/);
  assert.match(block, /Tomorrow: Saturday, 12 December 2026/);
});

test('the on-device time block follows the device, not Nigeria', () => {
  assert.match(buildLocalTimeBlock({ epochMs: instant, timeZone: 'Asia/Tokyo', utcOffsetMinutes: 540 }), /Local time: 17:46 \(5:46 PM\)/);
  assert.match(buildLocalTimeBlock({ epochMs: instant, timeZone: 'America/New_York', utcOffsetMinutes: -300 }), /Local time: 03:46 \(3:46 AM\)/);
});

test('the on-device time block handles an invalid zone, a missing clock and midnight rollover', () => {
  assert.match(buildLocalTimeBlock({ epochMs: instant, timeZone: 'Mars/Phobos', utcOffsetMinutes: 540 }), /Local time: 17:46.*\n- Time zone: UTC\+09:00/);
  assert.match(buildLocalTimeBlock(null, instant), /time zone unknown/);
  const newYear = Date.UTC(2026, 11, 31, 23, 30, 0);
  assert.match(buildLocalTimeBlock({ epochMs: newYear, timeZone: 'Africa/Lagos', utcOffsetMinutes: 60 }), /00:30 \(12:30 AM\) on Friday, 1 January 2027.*\n.*\n.*\n- Yesterday: Thursday, 31 December 2026\. Tomorrow: Saturday, 2 January 2027\./);
});
