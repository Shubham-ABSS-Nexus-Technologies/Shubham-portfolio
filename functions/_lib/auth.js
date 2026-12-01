/**
 * HMAC-SHA256 stateless session cookie authentication for Founder Admin Portal.
 * Credentials live strictly in Cloudflare Pages Environment Secrets (env.ADMIN_PASSWORD).
 */

import { json } from './http.js';

const COOKIE_NAME = 'shubham_admin_session';
const SESSION_TTL_SEC = 60 * 60 * 24; // 24 hours

function toBase64Url(bytes) {
  let binary = '';
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) {
    binary += String.fromCharCode(arr[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function sha256Bytes(text) {
  const encoded = new TextEncoder().encode(String(text));
  return new Uint8Array(await crypto.subtle.digest('SHA-256', encoded));
}

function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function getSigningKey(env) {
  const secretSource = env.ADMIN_SECRET || `abssnexus-session:${env.ADMIN_PASSWORD}`;
  const rawKey = await sha256Bytes(secretSource);
  return crypto.subtle.importKey(
    'raw',
    rawKey,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function verifyAdminPassword(inputPassword, env) {
  if (!env || !env.ADMIN_PASSWORD || typeof inputPassword !== 'string') return false;
  const [inputHash, expectedHash] = await Promise.all([
    sha256Bytes(inputPassword),
    sha256Bytes(env.ADMIN_PASSWORD)
  ]);
  return constantTimeEqual(inputHash, expectedHash);
}

export async function createSessionCookie(request, env) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC;
  const payloadBytes = new TextEncoder().encode(JSON.stringify({ role: 'founder', exp }));
  const payloadB64 = toBase64Url(payloadBytes);
  const key = await getSigningKey(env);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payloadB64));
  const token = `${payloadB64}.${toBase64Url(sig)}`;

  const isHttps = new URL(request.url).protocol === 'https:';
  const parts = [
    `${COOKIE_NAME}=${token}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Strict',
    `Max-Age=${SESSION_TTL_SEC}`
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export function clearSessionCookie(request) {
  const isHttps = new URL(request.url).protocol === 'https:';
  const parts = [
    `${COOKIE_NAME}=`,
    'HttpOnly',
    'Path=/',
    'SameSite=Strict',
    'Max-Age=0'
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

function getCookieValue(request, name) {
  const header = request.headers.get('Cookie') || '';
  const pairs = header.split(';');
  for (const part of pairs) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) return part.slice(idx + 1).trim();
  }
  return null;
}

export async function isAuthenticated(request, env) {
  if (!env || !env.ADMIN_PASSWORD) return false;
  const token = getCookieValue(request, COOKIE_NAME);
  if (!token || !token.includes('.')) return false;
  const [payloadB64, sigB64] = token.split('.');
  if (!payloadB64 || !sigB64) return false;

  try {
    const key = await getSigningKey(env);
    const sigBytes = fromBase64Url(sigB64);
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes,
      new TextEncoder().encode(payloadB64)
    );
    if (!valid) return false;

    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(payloadB64)));
    return Boolean(payload && payload.role === 'founder' && payload.exp > Math.floor(Date.now() / 1000));
  } catch {
    return false;
  }
}

export async function requireAdmin(request, env) {
  if (!env || !env.ADMIN_PASSWORD) {
    return json({ error: 'ADMIN_PASSWORD secret is not configured in Cloudflare Worker settings.' }, 503);
  }
  if (!env.DB) {
    return json({ error: 'Cloudflare D1 binding "DB" is not connected in Cloudflare Worker settings.' }, 503);
  }
  const authed = await isAuthenticated(request, env);
  if (!authed) {
    return json({ error: 'Unauthorized. Please log in.' }, 401);
  }
  return null;
}
