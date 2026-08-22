const TOKEN_KEY = 'token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

/**
 * Returns headers object with Authorization bearer token attached.
 * Merges with any additional headers passed in.
 */
export function authHeaders(extra = {}) {
  const token = getToken();
  const headers = { ...extra };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

/**
 * Drop-in replacement for fetch that automatically attaches the auth token.
 * On localhost (same-origin), cookies work fine so credentials are included.
 * On production (cross-site), we skip credentials to avoid Chrome's third-party
 * cookie blocking — the Authorization header handles auth instead.
 */
export async function fetchWithAuth(url, options = {}) {
  const token = getToken();
  const headers = { ...(options.headers || {}) };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Only include credentials on same-origin (localhost dev).
  // Cross-site credentials trigger Chrome's third-party cookie blocking.
  const isSameOrigin = url.startsWith('/') || url.startsWith(window.location.origin);

  return fetch(url, {
    ...options,
    credentials: isSameOrigin ? 'include' : 'omit',
    headers,
  });
}
