/**
 * The bridge reads local files, writes renders and starts AI CLIs, so only the studio itself may call it
 * from a browser. Without this check any web page open on this computer could drive it.
 *
 * "The studio itself" means the bridge's own port: other local apps (http://localhost:8080…) are refused.
 * With --dev the Vite server is allowed too.
 *
 * Terminals, MCP and scripts send no Origin header and are not affected.
 * More origins (forks, self-hosted copies): BLOXTHUMB_ALLOWED_ORIGINS="https://me.github.io,https://…"
 */
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);
const HOSTED_STUDIO = 'https://andreagiro102-blip.github.io';
const DEV_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173'];

export function parseAllowedOrigins(value = process.env.BLOXTHUMB_ALLOWED_ORIGINS, { dev = false } = {}) {
  const extra = String(value || '')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean);
  return new Set([HOSTED_STUDIO, ...(dev ? DEV_ORIGINS : []), ...extra]);
}

/** `hostHeader` is the address the caller used, so a remapped port (docker -p 8080:3847) still matches. */
export function isAllowedOrigin(origin, allowed, hostHeader) {
  if (!origin) return true;
  if (allowed.has(origin)) return true;
  try {
    const url = new URL(origin);
    const own = new URL(`http://${hostHeader}`);
    return url.protocol === 'http:' && LOCAL_HOSTS.has(url.hostname) && LOCAL_HOSTS.has(own.hostname) && url.port === own.port;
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
    if (isLocalHost(req.headers.host, allowed) && isAllowedOrigin(req.headers.origin, allowed, req.headers.host)) return next();
    return res.status(403).json({
      ok: false,
      error: 'Origin not allowed. Add it to BLOXTHUMB_ALLOWED_ORIGINS if this is your own copy of the studio.',
    });
  };
}
