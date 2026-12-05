/** History-based router — clean URLs (/about instead of /#/about).
 *  Vite dev server handles SPA fallback; production needs a redirect rule. */

const routes = {};
let cleanup = null;

export function register(pattern, handler) {
  routes[pattern] = handler;
}

export function setCleanup(fn) {
  cleanup = fn;
}

export function navigate(path) {
  history.pushState(null, '', path);
  resolve();
}

function resolve() {
  if (cleanup) {
    cleanup();
    cleanup = null;
  }

  const path = window.location.pathname || '/';
  const roomMatch = path.match(/^\/room\/([A-Za-z0-9]+)$/);

  document.body?.classList.toggle('is-room', !!roomMatch);

  if (roomMatch) {
    routes['/room/:id']?.(roomMatch[1]);
    return;
  }

  if (routes[path]) {
    routes[path]();
    return;
  }

  routes['/']?.();
}

function isSpaRoute(href) {
  const pathname = href.split(/[?#]/)[0];
  if (pathname === '/' || pathname === '/about') return true;
  if (/^\/room\/[A-Za-z0-9]+$/.test(pathname)) return true;
  return false;
}

export function start() {
  window.addEventListener('popstate', resolve);
  // Handle link clicks for SPA navigation
  if (typeof document !== 'undefined') {
    document.addEventListener('click', (e) => {
      if (e.defaultPrevented) return;
      if (e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target.closest('a[href]');
      if (!link) return;
      if (link.target && link.target !== '_self') return;
      if (link.hasAttribute('download')) return;
      const href = link.getAttribute('href');
      // Let external links and hash links pass through
      if (!href || href.startsWith('http') || href.startsWith('#')) return;
      // Let static files (e.g. /llms.txt) and unknown paths do a full
      // browser navigation instead of SPA handling.
      if (!isSpaRoute(href)) return;
      e.preventDefault();
      navigate(href);
    });
  }
  resolve();
}
