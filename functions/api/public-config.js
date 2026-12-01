import { json } from '../_lib/http.js';
import { getDb } from '../_lib/db.js';

export async function onRequestGet({ env }) {
  const db = await getDb(env);
  if (!db) {
    return json({ configured: false, settings: {}, projects: [], aiKnowledge: [] });
  }

  try {
    const [settingsRes, projectsRes, aiRes] = await Promise.all([
      db.prepare('SELECT key, value FROM site_settings').all(),
      db.prepare('SELECT id, title, tag, description, image_url, live_url, cta_text, secondary_url, secondary_text FROM projects WHERE active = 1 ORDER BY sort_order ASC, id DESC').all(),
      db.prepare('SELECT id, keywords, category, answer_en, answer_hi FROM ai_knowledge WHERE active = 1 ORDER BY id DESC').all()
    ]);

    const settings = {};
    for (const row of settingsRes.results || []) {
      settings[row.key] = row.value;
    }

    return json({
      configured: true,
      settings,
      projects: projectsRes.results || [],
      aiKnowledge: aiRes.results || []
    });
  } catch (err) {
    return json({ configured: false, error: err.message, settings: {}, projects: [], aiKnowledge: [] }, 500);
  }
}
