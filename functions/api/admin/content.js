import { json, parseJsonBody, cleanText } from '../../_lib/http.js';
import { getDb } from '../../_lib/db.js';
import { requireAdmin } from '../../_lib/auth.js';

const ALLOWED_SETTING_KEYS = new Set([
  'announcement_enabled',
  'announcement_text',
  'announcement_link',
  'hero_badge',
  'metrics_json'
]);

export async function onRequestGet({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  const db = await getDb(env);
  const [settingsRes, projectsRes] = await Promise.all([
    db.prepare('SELECT key, value, updated_at FROM site_settings').all(),
    db.prepare('SELECT * FROM projects ORDER BY sort_order ASC, id DESC').all()
  ]);

  const settings = {};
  for (const row of settingsRes.results || []) {
    settings[row.key] = row.value;
  }

  return json({ settings, projects: projectsRes.results || [] });
}

export async function onRequestPut({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  const db = await getDb(env);
  try {
    const body = await parseJsonBody(request, 16384);
    const settings = body.settings || {};
    const statements = [];

    for (const [key, val] of Object.entries(settings)) {
      if (!ALLOWED_SETTING_KEYS.has(key)) continue;
      const valueStr = typeof val === 'string' ? cleanText(val, 2000) : JSON.stringify(val);
      statements.push(
        db
          .prepare(
            "INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')"
          )
          .bind(key, valueStr)
      );
    }

    if (statements.length > 0) {
      await db.batch(statements);
    }

    return json({ ok: true });
  } catch (err) {
    return json({ error: err.message }, err.status || 400);
  }
}

export async function onRequestPost({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  const db = await getDb(env);
  try {
    const body = await parseJsonBody(request, 16384);
    const title = cleanText(body.title, 120);
    const tag = cleanText(body.tag, 120, 'Enterprise Solution');
    const description = cleanText(body.description, 600);
    const imageUrl = cleanText(body.image_url, 250, 'assets/proj_portfolio.png');
    const liveUrl = cleanText(body.live_url, 250, '');
    const ctaText = cleanText(body.cta_text, 60, 'Visit Live Portal');
    const secondaryUrl = cleanText(body.secondary_url, 250, 'contact.html');
    const secondaryText = cleanText(body.secondary_text, 60, 'Inquire Solutions');

    if (!title || !description) {
      return json({ error: 'Project title and description are required.' }, 400);
    }

    const res = await db
      .prepare(
        'INSERT INTO projects (title, tag, description, image_url, live_url, cta_text, secondary_url, secondary_text) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .bind(title, tag, description, imageUrl, liveUrl, ctaText, secondaryUrl, secondaryText)
      .run();

    const created = await db
      .prepare('SELECT * FROM projects WHERE id = ?')
      .bind(res.meta?.last_row_id)
      .first();

    return json({ item: created }, 201);
  } catch (err) {
    return json({ error: err.message }, err.status || 400);
  }
}

export async function onRequestDelete({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  const db = await getDb(env);
  const url = new URL(request.url);
  const id = Number(url.searchParams.get('id'));
  if (!Number.isInteger(id) || id <= 0) {
    return json({ error: 'Valid project id required.' }, 400);
  }

  await db.prepare('DELETE FROM projects WHERE id = ?').bind(id).run();
  return json({ ok: true, id });
}
