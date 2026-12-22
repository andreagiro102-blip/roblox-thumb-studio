/**
 * The bridge reads local files, writes renders and starts AI CLIs, so only the studio itself may call it
 * from a browser. Without this check any web page open on this computer could drive it.
 *
 * Terminals, MCP and scripts send no Origin header and are not affected.
 * More origins (forks, self-hosted copies): BLOXTHUMB_ALLOWED_ORIGINS="https://me.github.io,https://…"
 */
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);
const HOSTED_STUDIO = 'https://andreagiro102-blip.github.io';

export function parseAllowedOrigins(value = process.env.BLOXTHUMB_ALLOWED_ORIGINS) {
  const extra = String(value || '')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean);
  return new Set([HOSTED_STUDIO, ...extra]);
}

export function isAllowedOrigin(origin, allowed) {
  if (!origin) return true;
  if (allowed.has(origin)) return true;
  try {
    const url = new URL(origin);
    return url.protocol === 'http:' && LOCAL_HOSTS.has(url.hostname);
  } catch {
    return false; // includes "null", sent by sandboxed frames
  }
}

/** The Host check stops DNS rebinding: a hostile domain that resolves to 127.0.0.1. */
export function isLocalHost(hostHeader, allowed) {
  try {
    const { hostname } = new URL(`http://${hostHeader}`);
    return LOCAL_HOSTS.has(hostname) || [...allowed].some((o) => new URL(o).hostname === hostname);
  } catch {
    return false;
  }
}

export function originGuard(allowed = parseAllowedOrigins()) {
  return (req, res, next) => {
    if (isLocalHost(req.headers.host, allowed) && isAllowedOrigin(req.headers.origin, allowed)) return next();
    return res.status(403).json({
      ok: false,
      error: 'Origin not allowed. Add it to BLOXTHUMB_ALLOWED_ORIGINS if this is your own copy of the studio.',
    });
  };
}
