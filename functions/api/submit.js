import { json, parseJsonBody, cleanText, isValidEmail } from '../_lib/http.js';
import { getDb } from '../_lib/db.js';

export async function onRequestPost({ request, env }) {
  const db = await getDb(env);
  if (!db) {
    return json({ stored: false, reason: 'db_not_bound' }, 200);
  }

  try {
    const body = await parseJsonBody(request, 16384);
    const type = cleanText(body.type, 32);

    if (type === 'inquiry') {
      const name = cleanText(body.name, 120);
      const email = cleanText(body.email, 160);
      const inquiryType = cleanText(body.inquiry || body.inquiry_type, 100, 'General');
      const message = cleanText(body.message, 3000);
      if (!name || !isValidEmail(email) || !message) {
        return json({ error: 'Name, valid email, and message are required.' }, 400);
      }

      const res = await db
        .prepare('INSERT INTO inquiries (name, email, inquiry_type, message) VALUES (?, ?, ?, ?)')
        .bind(name, email, inquiryType, message)
        .run();

      return json({ stored: true, id: res.meta?.last_row_id || null });
    }

    if (type === 'booking') {
      const name = cleanText(body.name, 120);
      const email = cleanText(body.email, 160);
      const slot = cleanText(body.slot, 120);
      const agenda = cleanText(body.agenda, 160, 'Executive Discovery');
      if (!name || !isValidEmail(email) || !slot) {
        return json({ error: 'Name, valid email, and preferred slot are required.' }, 400);
      }

      const res = await db
        .prepare('INSERT INTO bookings (name, email, slot, agenda) VALUES (?, ?, ?, ?)')
        .bind(name, email, slot, agenda)
        .run();

      return json({ stored: true, id: res.meta?.last_row_id || null });
    }

    if (type === 'ai_log') {
      const query = cleanText(body.query, 500);
      const matchedTopic = cleanText(body.matchedTopic || body.matched_topic, 80, 'general');
      const pagePath = cleanText(body.pagePath || body.page_path, 120, '/');
      if (!query) return json({ stored: false }, 200);

      await db
        .prepare('INSERT INTO ai_logs (query, matched_topic, page_path) VALUES (?, ?, ?)')
        .bind(query, matchedTopic, pagePath)
        .run();

      if (body.kbId) {
        const kbId = Number(body.kbId);
        if (Number.isInteger(kbId) && kbId > 0) {
          await db.prepare('UPDATE ai_knowledge SET hits = hits + 1 WHERE id = ?').bind(kbId).run();
        }
      }

      return json({ stored: true });
    }

    if (type === 'event') {
      const eventType = cleanText(body.eventType || body.event_type, 50);
      const pagePath = cleanText(body.pagePath || body.page_path, 120, '/');
      const meta = cleanText(body.meta, 200);
      const allowed = new Set(['page_view', 'cta_click', 'ai_open', 'meeting_open']);
      if (!allowed.has(eventType)) {
        return json({ error: 'Unsupported event type.' }, 400);
      }

      await db
        .prepare('INSERT INTO analytics_events (event_type, page_path, meta) VALUES (?, ?, ?)')
        .bind(eventType, pagePath, meta)
        .run();

      return json({ stored: true });
    }

    return json({ error: 'Invalid submission type.' }, 400);
  } catch (err) {
    return json({ error: err.message || 'Failed to save entry' }, err.status || 400);
  }
}
