import { json, parseJsonBody, cleanText } from '../../_lib/http.js';
import { getDb } from '../../_lib/db.js';
import { requireAdmin } from '../../_lib/auth.js';

export async function onRequestGet({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  const db = await getDb(env);
  const [kbRes, logsRes] = await Promise.all([
    db.prepare('SELECT * FROM ai_knowledge ORDER BY id DESC').all(),
    db.prepare('SELECT * FROM ai_logs ORDER BY id DESC LIMIT 100').all()
  ]);

  return json({
    knowledge: kbRes.results || [],
    logs: logsRes.results || []
  });
}

export async function onRequestPost({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  const db = await getDb(env);
  try {
    const body = await parseJsonBody(request, 16384);
    const keywords = cleanText(body.keywords, 300);
    const category = cleanText(body.category, 60, 'Custom');
    const answerEn = cleanText(body.answer_en, 2000);
    const answerHi = cleanText(body.answer_hi, 2000) || answerEn;

    if (!keywords || !answerEn) {
      return json({ error: 'Keywords and English answer are required.' }, 400);
    }

    const res = await db
      .prepare('INSERT INTO ai_knowledge (keywords, category, answer_en, answer_hi) VALUES (?, ?, ?, ?)')
      .bind(keywords, category, answerEn, answerHi)
      .run();

    const item = await db
      .prepare('SELECT * FROM ai_knowledge WHERE id = ?')
      .bind(res.meta?.last_row_id)
      .first();

    return json({ item }, 201);
  } catch (err) {
    return json({ error: err.message }, err.status || 400);
  }
}

export async function onRequestPut({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  const db = await getDb(env);
  try {
    const body = await parseJsonBody(request, 16384);
    const id = Number(body.id);
    if (!Number.isInteger(id) || id <= 0) {
      return json({ error: 'Valid AI rule id required.' }, 400);
    }

    if (body.active !== undefined && Object.keys(body).length === 2) {
      await db
        .prepare('UPDATE ai_knowledge SET active = ? WHERE id = ?')
        .bind(body.active ? 1 : 0, id)
        .run();
    } else {
      const keywords = cleanText(body.keywords, 300);
      const category = cleanText(body.category, 60, 'Custom');
      const answerEn = cleanText(body.answer_en, 2000);
      const answerHi = cleanText(body.answer_hi, 2000) || answerEn;
      const active = body.active === undefined ? 1 : body.active ? 1 : 0;

      await db
        .prepare('UPDATE ai_knowledge SET keywords = ?, category = ?, answer_en = ?, answer_hi = ?, active = ? WHERE id = ?')
        .bind(keywords, category, answerEn, answerHi, active, id)
        .run();
    }

    const item = await db.prepare('SELECT * FROM ai_knowledge WHERE id = ?').bind(id).first();
    return json({ item });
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
    return json({ error: 'Valid AI rule id required.' }, 400);
  }

  await db.prepare('DELETE FROM ai_knowledge WHERE id = ?').bind(id).run();
  return json({ ok: true, id });
}
