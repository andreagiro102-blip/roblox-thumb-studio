import crypto from 'node:crypto';

/**
 * Host and Origin checks only stop browsers: any other program can send the headers it likes. So as soon as
 * the bridge listens beyond this computer (HOST=0.0.0.0) callers must also know a token.
 *
 * Browsers get it once from the link printed at startup and keep it in a cookie, because <img> and
 * EventSource cannot send headers. The CLI and MCP send BLOXTHUMB_TOKEN as a Bearer header.
 */
const MIN_LENGTH = 16;

export function isLoopbackHost(host) {
  return host === 'localhost' || host === '::1' || /^127(\.\d{1,3}){3}$/.test(host);
}

/** Returns the token to require, or '' when none is needed. BLOXTHUMB_TOKEN=off is a deliberate opt-out. */
export function resolveAccessToken(env = process.env) {
  const configured = String(env.BLOXTHUMB_TOKEN || '').trim();
  if (configured.toLowerCase() === 'off') return '';
  if (configured) {
    if (configured.length < MIN_LENGTH) throw new Error(`BLOXTHUMB_TOKEN must have at least ${MIN_LENGTH} characters.`);
    return configured;
  }
  return isLoopbackHost(env.HOST || '127.0.0.1') ? '' : crypto.randomBytes(24).toString('base64url');
}

export function loginUrl(baseUrl, token) {
  return token ? `${baseUrl}/api/login?token=${encodeURIComponent(token)}` : baseUrl;
}

/** Headers for the CLI and MCP. */
export function tokenHeaders(env = process.env) {
  const token = String(env.BLOXTHUMB_TOKEN || '').trim();
  return token && token.toLowerCase() !== 'off' ? { Authorization: `Bearer ${token}` } : {};
}

const digest = (value) => crypto.createHash('sha256').update(String(value)).digest();

function readCookie(header, name) {
  const entry = String(header || '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return entry ? entry.slice(name.length + 1) : '';
}

export function accessGuard(token, port) {
  if (!token) return (_req, _res, next) => next();
  // Cookies ignore the port: two studios on one computer would otherwise overwrite each other's
  const cookie = `bloxthumb_${port}`;
  const expected = digest(token);
  const matches = (value) => crypto.timingSafeEqual(digest(value), expected);
  // The cookie holds a hash, so the token itself is never stored in the browser
  const session = digest(`session:${token}`).toString('base64url');

  return (req, res, next) => {
    if (req.method === 'GET' && req.path === '/api/login' && matches(req.query.token || '')) {
      res.setHeader('Set-Cookie', `${cookie}=${session}; HttpOnly; SameSite=Strict; Path=/`);
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Referrer-Policy', 'no-referrer');
      return res.redirect('/');
    }
    const bearer = /^Bearer (.+)$/.exec(req.headers.authorization || '')?.[1] || '';
    const sent = readCookie(req.headers.cookie, cookie);
    if (matches(bearer) || crypto.timingSafeEqual(digest(sent), digest(session))) return next();
    const error = 'Access token required. Open the link printed when the bridge started, or set BLOXTHUMB_TOKEN for the CLI and MCP.';
    res.status(401);
    return req.path.startsWith('/api') ? res.json({ ok: false, error }) : res.type('text').send(error);
  };
}
