/** Persistencia de destino post-login/registro (solo rutas relativas internas). */

const STORAGE_KEY = 'auth_redirect_next';
const SCROLL_KEY = 'auth_redirect_scroll';

const SKIP_RETURN_PATHS = new Set(['/', '/login', '/register']);

export function isSafeInternalPath(path: string | null | undefined): path is string {
  if (!path) return false;
  const value = path.trim();
  if (!value.startsWith('/')) return false;
  if (value.startsWith('//') || value.startsWith('/\\')) return false;
  if (value.includes('://') || value.includes('\\')) return false;
  try {
    const decoded = decodeURIComponent(value);
    if (!decoded.startsWith('/') || decoded.startsWith('//') || decoded.startsWith('/\\')) return false;
    if (decoded.includes('://') || decoded.includes('\\')) return false;
  } catch {
    return false;
  }
  return true;
}

/** Ruta a la que tiene sentido volver (no home ni pantallas de auth). */
export function isReturnablePath(path: string | null | undefined): path is string {
  if (!isSafeInternalPath(path)) return false;
  const pathname = path.split(/[?#]/)[0] || '/';
  return !SKIP_RETURN_PATHS.has(pathname);
}

export function shouldRememberReturnPath(pathname: string): boolean {
  return !SKIP_RETURN_PATHS.has(pathname);
}

export function locationReturnPath(location: { pathname: string; search: string; hash: string }): string {
  return `${location.pathname}${location.search}${location.hash}`;
}

export function setAuthRedirect(path: string, scrollY?: number): void {
  if (!isReturnablePath(path)) return;
  try {
    sessionStorage.setItem(STORAGE_KEY, path);
    const pathname = path.split(/[?#]/)[0];
    if (path.includes('#')) {
      sessionStorage.removeItem(SCROLL_KEY);
    } else if (typeof scrollY === 'number' && Number.isFinite(scrollY) && scrollY > 0) {
      sessionStorage.setItem(SCROLL_KEY, JSON.stringify({ pathname, y: Math.round(scrollY) }));
    }
  } catch {
    /* ignore quota / private mode */
  }
}

/** Descarta el scroll pendiente si el regreso usa un hash (la posición la marca el ancla). */
export function discardReturnScroll(pathname: string): void {
  try {
    const raw = sessionStorage.getItem(SCROLL_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as { pathname?: string };
    if (parsed.pathname === pathname) sessionStorage.removeItem(SCROLL_KEY);
  } catch {
    /* ignore */
  }
}

/** Scroll guardado para esta ruta. Lo consume una sola vez al volver. */
export function takeReturnScroll(pathname: string): number | null {
  try {
    const raw = sessionStorage.getItem(SCROLL_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { pathname?: string; y?: number };
    if (parsed.pathname !== pathname || typeof parsed.y !== 'number') return null;
    sessionStorage.removeItem(SCROLL_KEY);
    return parsed.y;
  } catch {
    return null;
  }
}

export function peekAuthRedirect(): string | null {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    return isReturnablePath(stored) ? stored : null;
  } catch {
    return null;
  }
}

function queryReturnPath(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const redirect = params.get('redirect');
    const next = params.get('next');
    if (isReturnablePath(redirect)) return redirect;
    if (isReturnablePath(next)) return next;
  } catch {
    /* ignore */
  }
  return null;
}

/** `?redirect=`, `?next=` (compat) o `state.from`. No usa storage. */
export function readReturnPath(stateFrom?: string | null): string | null {
  const fromQuery = queryReturnPath();
  if (fromQuery) return fromQuery;
  if (isReturnablePath(stateFrom)) return stateFrom;
  return null;
}

export function clearAuthRedirect(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(SCROLL_KEY);
  } catch {
    /* ignore */
  }
}

/** Lee el destino y limpia el storage. Sin destino válido → dashboard. */
export function consumeAuthRedirect(fallback = '/dashboard', stateFrom?: string | null): string {
  const fromQuery = queryReturnPath();

  let fromStorage: string | null = null;
  try {
    fromStorage = sessionStorage.getItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    fromStorage = null;
  }

  if (fromQuery) return fromQuery;
  if (isReturnablePath(stateFrom)) return stateFrom;
  if (isReturnablePath(fromStorage)) return fromStorage;
  try {
    sessionStorage.removeItem(SCROLL_KEY);
  } catch {
    /* ignore */
  }
  return fallback;
}

export function withRedirect(base: '/login' | '/register', returnPath: string | null | undefined): string {
  if (!isReturnablePath(returnPath)) return base;
  return `${base}?redirect=${encodeURIComponent(returnPath)}`;
}

export function buildLoginUrl(nextPath: string, scrollY?: number): string {
  setAuthRedirect(nextPath, scrollY);
  return withRedirect('/login', nextPath);
}

export function buildRegisterUrl(nextPath: string, scrollY?: number): string {
  setAuthRedirect(nextPath, scrollY);
  return withRedirect('/register', nextPath);
}

export function buildCreditsIntentPath(packageId?: string, extra?: Record<string, string>): string {
  const params = new URLSearchParams(extra);
  if (packageId) params.set('package', packageId);
  const q = params.toString();
  return q ? `/creditos?${q}` : '/creditos';
}
