import { json, parseJsonBody } from '../_lib/http.js';
import { getDb } from '../_lib/db.js';
import {
  verifyAdminPassword,
  createSessionCookie,
  clearSessionCookie,
  isAuthenticated
} from '../_lib/auth.js';

const MAX_ATTEMPTS = 5;
const WINDOW_SEC = 15 * 60; // 15 minutes
const LOCKOUT_SEC = 15 * 60; // 15-minute lockout after 5 wrong tries
const memoryRateMap = new Map();

async function getClientIpHash(request) {
  const rawIp =
    request.headers.get('CF-Connecting-IP') ||
    (request.headers.get('X-Forwarded-For') || '').split(',')[0].trim() ||
    'unknown';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`auth-rl:${rawIp}`));
  return Array.from(new Uint8Array(digest))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 32);
}

async function getRateState(db, ipHash, nowSec) {
  if (db) {
    const row = await db
      .prepare('SELECT failures, locked_until, updated_at FROM auth_rate_limits WHERE ip_hash = ?')
      .bind(ipHash)
      .first();
    if (!row) return { failures: 0, locked_until: 0 };
    if (row.locked_until > nowSec) return row;
    if (nowSec - row.updated_at > WINDOW_SEC) return { failures: 0, locked_until: 0 };
    return row;
  }
  const mem = memoryRateMap.get(ipHash);
  if (!mem) return { failures: 0, locked_until: 0 };
  if (mem.locked_until > nowSec) return mem;
  if (nowSec - mem.updated_at > WINDOW_SEC) return { failures: 0, locked_until: 0 };
  return mem;
}

async function recordFailure(db, ipHash, currentFailures, nowSec) {
  const failures = currentFailures + 1;
  const lockedUntil = failures >= MAX_ATTEMPTS ? nowSec + LOCKOUT_SEC : 0;

  if (db) {
    await db
      .prepare(
        `INSERT INTO auth_rate_limits (ip_hash, failures, locked_until, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(ip_hash) DO UPDATE SET
           failures = excluded.failures,
           locked_until = excluded.locked_until,
           updated_at = excluded.updated_at`
      )
      .bind(ipHash, failures, lockedUntil, nowSec)
      .run();
  } else {
    memoryRateMap.set(ipHash, { failures, locked_until: lockedUntil, updated_at: nowSec });
  }

  return { failures, lockedUntil };
}

async function clearFailures(db, ipHash) {
  if (db) {
    await db.prepare('DELETE FROM auth_rate_limits WHERE ip_hash = ?').bind(ipHash).run();
  }
  memoryRateMap.delete(ipHash);
}

export async function onRequestGet({ request, env }) {
  const authenticated = await isAuthenticated(request, env);
  return json({
    authenticated,
    authConfigured: Boolean(env && env.ADMIN_PASSWORD),
    dbConfigured: Boolean(env && env.DB)
  });
}

export async function onRequestPost({ request, env }) {
  if (!env || !env.ADMIN_PASSWORD) {
    return json({ error: 'Access unavailable.' }, 503);
  }

  const db = await getDb(env).catch(() => null);
  const ipHash = await getClientIpHash(request);
  const nowSec = Math.floor(Date.now() / 1000);

  const rl = await getRateState(db, ipHash, nowSec);
  if (rl.locked_until > nowSec) {
    const waitMin = Math.max(1, Math.ceil((rl.locked_until - nowSec) / 60));
    return json(
      { error: `Too many attempts. Wait ${waitMin}m.` },
      429,
      { 'Retry-After': String(rl.locked_until - nowSec) }
    );
  }

  try {
    const body = await parseJsonBody(request, 4096);
    const password = typeof body.password === 'string' ? body.password : '';
    const valid = await verifyAdminPassword(password, env);

    if (!valid) {
      const updated = await recordFailure(db, ipHash, rl.failures || 0, nowSec);
      if (updated.lockedUntil > nowSec) {
        return json(
          { error: 'Too many attempts. Wait 15m.' },
          429,
          { 'Retry-After': String(LOCKOUT_SEC) }
        );
      }
      return json({ error: 'Invalid passcode.' }, 401);
    }

    await clearFailures(db, ipHash);
    const cookie = await createSessionCookie(request, env);
    return json({ ok: true, authenticated: true }, 200, { 'Set-Cookie': cookie });
  } catch (err) {
    return json({ error: err.message || 'Sign in failed.' }, err.status || 400);
  }
}

export async function onRequestDelete({ request }) {
  return json(
    { ok: true, authenticated: false },
    200,
    { 'Set-Cookie': clearSessionCookie(request) }
  );
}
