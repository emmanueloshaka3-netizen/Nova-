export function toast(message, type = 'info', ms = 3200) {
  const host = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message; // textContent, never innerHTML, for safety
  host.append(el);
  setTimeout(() => el.remove(), ms);
}
