/**
 * Shared HTTP & input sanitization helpers for Cloudflare Pages Functions.
 */

export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      ...extraHeaders
    }
  });
}

export async function parseJsonBody(request, maxBytes = 65536) {
  const raw = await request.text();
  if (!raw) return {};
  if (raw.length > maxBytes) {
    const err = new Error('Payload too large');
    err.status = 413;
    throw err;
  }
  try {
    return JSON.parse(raw);
  } catch {
    const err = new Error('Invalid JSON payload');
    err.status = 400;
    throw err;
  }
}

export function cleanText(value, maxLen = 500, fallback = '') {
  if (value === undefined || value === null) return fallback;
  return String(value).trim().slice(0, maxLen);
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}
