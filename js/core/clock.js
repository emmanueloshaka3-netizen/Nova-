// Reads the device's current date, time and time zone. Called fresh for every message,
// so NOVA never works from a stale time. Returns null if the device cannot provide it.
export function getClock() {
  try {
    const now = new Date();
    let timeZone = '';
    try { timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* older WebView */ }
    return {
      epochMs: now.getTime(),
      timeZone,                                  // for example "Africa/Lagos"
      utcOffsetMinutes: -now.getTimezoneOffset(), // for example 60 for UTC+01:00
      local: {                                   // what the user sees on their device
        date: now.toLocaleDateString('en-GB'),
        time: now.toLocaleTimeString('en-GB', { hour12: false }),
        weekday: now.toLocaleDateString('en-GB', { weekday: 'long' }),
        month: now.toLocaleDateString('en-GB', { month: 'long' }),
        year: now.getFullYear(),
      },
    };
  } catch {
    return null;
  }
      }
