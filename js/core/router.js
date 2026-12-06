// Hash router: #/home, #/chat?id=abc ... Works on GitHub Pages and inside Capacitor.
const routes = new Map();

export function register(path, screen) { routes.set(path, screen); }
export function navigate(path) { location.hash = path; }

export function currentRoute() {
  const raw = location.hash.slice(1) || '/home';
  const [path, query = ''] = raw.split('?');
  return { path, params: Object.fromEntries(new URLSearchParams(query)) };
}

export function startRouter(outlet, onChange) {
  const render = () => {
    const { path, params } = currentRoute();
    const screen = routes.get(path) ?? routes.get('/home');
    outlet.className = 'view'; // screens may add their own classes; reset between screens
    outlet.replaceChildren();
    try {
      screen.render(outlet, params);
    } catch (err) {
      console.error(err);
      outlet.textContent = 'This screen could not load. Go back and try again.';
    }
    outlet.scrollTop = 0;
    void outlet.offsetWidth; // restart the transition
    outlet.classList.add('enter');
    outlet.focus({ preventScroll: true });
    document.title = (screen.title ? screen.title + ' · ' : '') + 'NOVA';
    onChange(path);
  };
  addEventListener('hashchange', render);
  render();
}
