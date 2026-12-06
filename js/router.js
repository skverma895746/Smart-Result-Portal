const routes = new Map();
let onRouteChangeCallback = null;

export function registerRoute(path, handler) {
  routes.set(path, handler);
}

export function getCurrentRoute() {
  const hash = window.location.hash || '#/';
  const cleaned = hash.replace(/^#/, '');
  return cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
}

export function navigate(path) {
  const target = path.startsWith('/') ? `#${path}` : `#/${path}`;
  if (window.location.hash === target) {
    handleRouteChange();
  } else {
    window.location.hash = target;
  }
}

export function startRouter(onRouteChange) {
  onRouteChangeCallback = onRouteChange;
  window.addEventListener('hashchange', handleRouteChange);
  handleRouteChange();
}

export function handleRouteChange() {
  const path = getCurrentRoute();
  const handler = routes.get(path) || routes.get('/');
  if (onRouteChangeCallback) {
    onRouteChangeCallback(path, handler);
  }
}
