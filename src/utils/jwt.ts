const DEFAULT_REFRESH_BUFFER_MS = 60_000;

export function parseJwtExpMs(token: string): number | null {
  try {
    const clean = (token || '').trim();
    const parts = clean.split('.');
    if (parts.length !== 3 || !parts[1]) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (base64.length % 4)) % 4;
    const padded = base64 + '='.repeat(padLen);
    const decoded =
      typeof atob === 'function'
        ? atob(padded)
        : Buffer.from(padded, 'base64').toString('utf8');
    const payload = JSON.parse(decoded);
    const exp = Number(payload?.exp);
    return Number.isFinite(exp) && exp > 0 ? exp * 1000 : null;
  } catch (e) {
    console.warn('JWT expiry parse notice:', e);
    return null;
  }
}

export function isJwtExpiringSoon(
  token: string,
  bufferMs = DEFAULT_REFRESH_BUFFER_MS,
  nowMs = Date.now()
): boolean {
  if (!token || !token.trim()) return true;
  const expMs = parseJwtExpMs(token);
  if (expMs === null) return false;
  return nowMs + bufferMs >= expMs;
}
