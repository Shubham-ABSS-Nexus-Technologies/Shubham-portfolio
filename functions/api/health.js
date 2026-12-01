import { json } from '../_lib/http.js';
import { getDb } from '../_lib/db.js';
import { isAuthenticated } from '../_lib/auth.js';

export async function onRequestGet({ request, env }) {
  const dbConfigured = Boolean(env && env.DB);
  const authConfigured = Boolean(env && env.ADMIN_PASSWORD);
  let dbReady = false;

  if (dbConfigured) {
    try {
      await getDb(env);
      dbReady = true;
    } catch {
      dbReady = false;
    }
  }

  const authenticated = authConfigured ? await isAuthenticated(request, env) : false;

  return json({
    ok: dbConfigured && dbReady && authConfigured,
    dbConfigured,
    dbReady,
    authConfigured,
    authenticated
  });
}
