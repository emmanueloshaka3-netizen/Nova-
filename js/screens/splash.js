import { logoMark } from '../components/logo.js';

// Fixed seed, so the background is identical on every launch and costs almost nothing.
function neural() {
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pts = Array.from({ length: 16 }, () => [rnd() * 100, rnd() * 100]);
  let lines = '', dots = '';
  pts.forEach((p, i) => {
    dots += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r=".7" style="animation-delay:${(i * 0.2).toFixed(1)}s"/>`;
    pts.slice(i + 1).forEach((q) => {
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 30) lines += `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}"/>`;
    });
  });
  return `<svg class="neural" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${lines}${dots}</svg>`;
}

export function splash(root) {
  return new Promise((resolve) => {
    root.innerHTML = `${neural()}
      <div class="splash">
        <div class="logo-lg">${logoMark()}</div>
        <div class="word">NOVA</div>
        <div class="loadbar" role="progressbar" aria-label="Loading NOVA"></div>
      </div>`;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(resolve, reduce ? 500 : 1600);
  });
}
