import { getClock } from './clock.js';

// Date and time facts for the ON-DEVICE model, built entirely on this phone (no server).
// Mirrors the cloud path so "what time is it?" also works offline.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const pad = (n) => String(n).padStart(2, '0');
const offText = (m) => `UTC${m < 0 ? '-' : '+'}${pad(Math.floor(Math.abs(m) / 60))}:${pad(Math.abs(m) % 60)}`;

function partsIn(instant, timeZone) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
  const p = Object.fromEntries(f.formatToParts(new Date(instant)).filter((x) => x.type !== 'literal').map((x) => [x.type, Number(x.value)]));
  const offsetMin = Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(instant / 1000) * 1000) / 60000);
  return { y: p.year, mo: p.month, d: p.day, h: p.hour, mi: p.minute, offsetMin };
}
function partsFixed(instant, offsetMin) {
  const dt = new Date(instant + offsetMin * 60000);
  return { y: dt.getUTCFullYear(), mo: dt.getUTCMonth() + 1, d: dt.getUTCDate(), h: dt.getUTCHours(), mi: dt.getUTCMinutes(), offsetMin };
}
const dateText = (p) => `${DAYS[new Date(Date.UTC(p.y, p.mo - 1, p.d)).getUTCDay()]}, ${p.d} ${MONTHS[p.mo - 1]} ${p.y}`;
const shift = (p, n) => { const dt = new Date(Date.UTC(p.y, p.mo - 1, p.d + n)); return { y: dt.getUTCFullYear(), mo: dt.getUTCMonth() + 1, d: dt.getUTCDate() }; };
const t24 = (p) => `${pad(p.h)}:${pad(p.mi)}`;
const t12 = (p) => `${p.h % 12 || 12}:${pad(p.mi)} ${p.h < 12 ? 'AM' : 'PM'}`;

export function buildLocalTimeBlock(clock = getClock(), now = Date.now()) {
  const instant = Number.isFinite(clock?.epochMs) ? clock.epochMs : now;
  let here = null, zoneName = '';
  if (typeof clock?.timeZone === 'string' && clock.timeZone) {
    try { here = partsIn(instant, clock.timeZone); zoneName = clock.timeZone; } catch { here = null; }
  }
  if (!here && Number.isInteger(clock?.utcOffsetMinutes) && Math.abs(clock.utcOffsetMinutes) <= 14 * 60) {
    here = partsFixed(instant, clock.utcOffsetMinutes);
    zoneName = offText(clock.utcOffsetMinutes);
  }
  if (!here) { here = partsFixed(instant, 0); zoneName = 'UTC (time zone unknown)'; }
  const utc = partsFixed(instant, 0);
  return [
    'CURRENT DATE AND TIME (from this device):',
    `- Local time: ${t24(here)} (${t12(here)}) on ${dateText(here)}`,
    `- Time zone: ${zoneName}, ${offText(here.offsetMin)}`,
    `- UTC: ${t24(utc)} on ${dateText(utc)}`,
    `- Yesterday: ${dateText(shift(here, -1))}. Tomorrow: ${dateText(shift(here, 1))}.`,
    'Treat this as the true current date and time and never say you cannot access it.',
    'For other places, work out the time from their UTC offset only if you know it reliably, and say it is approximate.',
  ].join('\n');
}
