// Hash router: #/home, #/chats ... Works on GitHub Pages and inside Capacitor.
const routes = new Map();

export function register(path, screen) { routes.set(path, screen); }
export function navigate(path) { location.hash = path; }
export function currentPath() { return location.hash.slice(1) || '/home'; }

export function startRouter(outlet, onChange) {
  const render = () => {
    const path = currentPath();
    const screen = routes.get(path) ?? routes.get('/home');
    outlet.replaceChildren();
    try {
      screen.render(outlet);
    } catch (err) {
      console.error(err);
      outlet.textContent = 'This screen could not load. Go back and try again.';
    }
    outlet.scrollTop = 0;
    outlet.classList.remove('enter');
    void outlet.offsetWidth; // restart the transition
    outlet.classList.add('enter');
    outlet.focus({ preventScroll: true });
    document.title = (screen.title ? screen.title + ' · ' : '') + 'NOVA';
    onChange(path);
  };
  addEventListener('hashchange', render);
  render();
}
