import { json, parseJsonBody, cleanText } from '../../_lib/http.js';
import { getDb } from '../../_lib/db.js';
import { requireAdmin } from '../../_lib/auth.js';

const VALID_BOOKING_STATUSES = new Set(['confirmed', 'completed', 'cancelled']);

export async function onRequestGet({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  const db = await getDb(env);
  const url = new URL(request.url);
  const status = cleanText(url.searchParams.get('status'), 20);

  let rows;
  if (status && status !== 'all' && VALID_BOOKING_STATUSES.has(status)) {
    rows = await db
      .prepare('SELECT * FROM bookings WHERE status = ? ORDER BY id DESC LIMIT 200')
      .bind(status)
      .all();
  } else {
    rows = await db
      .prepare('SELECT * FROM bookings ORDER BY id DESC LIMIT 200')
      .all();
  }

  return json({ items: rows.results || [] });
}

export async function onRequestPatch({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  const db = await getDb(env);
  try {
    const body = await parseJsonBody(request, 8192);
    const id = Number(body.id);
    if (!Number.isInteger(id) || id <= 0) {
      return json({ error: 'Valid booking id required.' }, 400);
    }

    const status = cleanText(body.status, 20);
    const notes = cleanText(body.admin_notes, 1000);

    if (status && !VALID_BOOKING_STATUSES.has(status)) {
      return json({ error: 'Invalid booking status.' }, 400);
    }

    if (status && body.admin_notes !== undefined) {
      await db
        .prepare('UPDATE bookings SET status = ?, admin_notes = ? WHERE id = ?')
        .bind(status, notes, id)
        .run();
    } else if (status) {
      await db
        .prepare('UPDATE bookings SET status = ? WHERE id = ?')
        .bind(status, id)
        .run();
    } else if (body.admin_notes !== undefined) {
      await db
        .prepare('UPDATE bookings SET admin_notes = ? WHERE id = ?')
        .bind(notes, id)
        .run();
    }

    const updated = await db.prepare('SELECT * FROM bookings WHERE id = ?').bind(id).first();
    return json({ item: updated });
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
    return json({ error: 'Valid booking id required.' }, 400);
  }

  await db.prepare('DELETE FROM bookings WHERE id = ?').bind(id).run();
  return json({ ok: true, id });
}
