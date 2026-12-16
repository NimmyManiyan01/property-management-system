import { createServer, request as upstreamRequest } from 'node:http';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const contractPath = new URL('../docs/api/openapi.json', import.meta.url);
const staffKey = process.env.KAIZEN_STAFF_GATE_KEY ?? '';
const staffEnabled = /^[a-f0-9]{64}$/.test(staffKey);
const cookieName = 'kaizen_staff_gate';
const lifetime = 8 * 60 * 60;
const frontendPort = 3100;
const springPort = 8080;
const staffSharedApi = new Set([
  '/api/v1/auth/csrf', '/api/v1/auth/me', '/api/v1/auth/logout',
]);
const hopHeaders = new Set([
  'connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization',
  'te', 'trailer', 'transfer-encoding', 'upgrade',
]);

function onRoute(path, base) {
  return path === base || path.startsWith(base + '/');
}

function staffApi(path) {
  return onRoute(path, '/api/v1/auth/staff') || onRoute(path, '/api/v1/staff');
}

function secureEqual(a, b) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function signExpiry(expires) {
  return createHmac('sha256', staffKey).update('kaizen-staff:' + expires).digest('base64url');
}

function hasStaffGate(req) {
  const cookie = (req.headers.cookie ?? '').split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(cookieName + '='));
  const parts = cookie?.slice(cookieName.length + 1).split('.') ?? [];
  if (parts.length !== 2) return false;
  const [expires, signature] = parts;

  return /^\d+$/.test(expires)
    && Number(expires) > Math.floor(Date.now() / 1000)
    && secureEqual(signature, signExpiry(expires));
}

function notFound(res) {
  res.writeHead(404, {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store',
  }).end('<!doctype html><html lang="en"><head><title>Page not found</title></head><body><h1>404 — Page not found</h1></body></html>');
}

function forward(req, res, target, port, staff) {
  const headers = {};
  for (const [name, value] of Object.entries(req.headers)) {
    if (hopHeaders.has(name) || name.startsWith('x-forwarded-') || name.startsWith('x-kaizen-')) continue;
    headers[name] = value;
  }

  headers['x-forwarded-host'] = req.headers.host;
  headers['x-forwarded-proto'] = 'http';

  if (staff && port === springPort) headers['x-kaizen-staff-gateway'] = staffKey;
  if (staff && port === frontendPort) headers['x-kaizen-private-view'] = staffKey;

  const upstream = upstreamRequest({
    hostname: '127.0.0.1',
    port,
    method: req.method,
    path: target.pathname + target.search,
    headers,
  }, (reply) => {
    const forwarded = Object.fromEntries(Object.entries(reply.headers)
      .filter(([name]) => !hopHeaders.has(name)));

    if (staff || port === springPort) forwarded['cache-control'] = 'no-store';
    res.writeHead(reply.statusCode ?? 502, forwarded);
    reply.on('error', () => res.destroy());
    reply.pipe(res);
  });

  upstream.setTimeout(30_000, () => upstream.destroy());
  upstream.on('error', () => {
    if (res.headersSent) return res.destroy();
    res.writeHead(502, { 'content-type': 'application/problem+json', 'cache-control': 'no-store' });
    res.end(JSON.stringify({
      detail: port === springPort ? 'Start the Kaizen Spring Boot API on port 8080.' : 'Start Next.js on port 3100.',
    }));
  });

  req.on('aborted', () => upstream.destroy());
  req.pipe(upstream);
}

async function unlock(req, res) {
  if (req.method !== 'POST') return notFound(res);
  let body = '';
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1024) return notFound(res);
    body += chunk.toString('utf8');
  }

  if (!secureEqual(new URLSearchParams(body).get('key') ?? '', staffKey)) return notFound(res);

  const expires = Math.floor(Date.now() / 1000) + lifetime;
  res.writeHead(303, {
    location: '/staff',
    'set-cookie': cookieName + '=' + expires + '.' + signExpiry(expires)
      + '; Path=/; Max-Age=' + lifetime + '; HttpOnly; SameSite=Strict',
    'cache-control': 'no-store',
  }).end();
}

function dispatch(privateSide) {
  return async (req, res) => {
    try {
      const target = new URL(req.url, 'http://127.0.0.1');
      const path = decodeURIComponent(target.pathname);
      const api = onRoute(path, '/api/v1');

      if (privateSide) {
        if (req.headers.host !== '127.0.0.1:3001') return notFound(res);
        if (path === '/staff/access') {
          if (req.method === 'GET' || req.method === 'HEAD') {
            return forward(req, res, target, frontendPort, true);
          }
          return await unlock(req, res);
        }
        if (onRoute(path, '/_next')) return forward(req, res, target, frontendPort, false);
        if (!hasStaffGate(req)) return notFound(res);
        if (api) {
          if (staffApi(path) || staffSharedApi.has(path)) {
            return forward(req, res, target, springPort, true);
          }
          return notFound(res);
        }
        if (path === '/staff') return forward(req, res, target, frontendPort, true);
        return notFound(res);
      }

      if (onRoute(path, '/staff') || staffApi(path)) return notFound(res);
      if (path === '/openapi.json' && (req.method === 'GET' || req.method === 'HEAD')) {
        const document = await readFile(contractPath);
        res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
        return res.end(req.method === 'HEAD' ? undefined : document);
      }
      return forward(req, res, target, api ? springPort : frontendPort, false);
    } catch {
      if (res.headersSent) return res.destroy();
      return notFound(res);
    }
  };
}

createServer(dispatch(false)).listen(3000, '127.0.0.1', () => {
  console.log('Public gateway: http://localhost:3000');
});

if (staffEnabled) {
  createServer(dispatch(true)).listen(3001, '127.0.0.1', () => {
    console.log('Private staff gateway: http://127.0.0.1:3001/staff/access');
  });
} else {
  console.log('Staff gateway disabled. Set KAIZEN_STAFF_GATE_KEY to your existing 64-character hexadecimal key.');
}
