import { json, parseJsonBody } from '../_lib/http.js';
import {
  verifyAdminPassword,
  createSessionCookie,
  clearSessionCookie,
  isAuthenticated
} from '../_lib/auth.js';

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
    return json(
      { error: 'ADMIN_PASSWORD secret is missing in Cloudflare Worker Variables and Secrets.' },
      503
    );
  }

  try {
    const body = await parseJsonBody(request, 4096);
    const password = typeof body.password === 'string' ? body.password : '';
    const valid = await verifyAdminPassword(password, env);
    if (!valid) {
      return json({ error: 'Invalid founder passcode.' }, 401);
    }

    const cookie = await createSessionCookie(request, env);
    return json(
      { ok: true, authenticated: true },
      200,
      { 'Set-Cookie': cookie }
    );
  } catch (err) {
    return json({ error: err.message || 'Login failed' }, err.status || 400);
  }
}

export async function onRequestDelete({ request }) {
  return json(
    { ok: true, authenticated: false },
    200,
    { 'Set-Cookie': clearSessionCookie(request) }
  );
}
