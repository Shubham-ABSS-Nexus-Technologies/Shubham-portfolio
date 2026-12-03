import { json } from '../../_lib/http.js';
import { getDb } from '../../_lib/db.js';
import { requireAdmin } from '../../_lib/auth.js';

export async function onRequestGet({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  const db = await getDb(env);
  const [
    inqTotal,
    inqUnread,
    bookTotal,
    bookConfirmed,
    uniqueVisitors,
    pageViews,
    aiOpens,
    ctaClicks,
    aiQueriesCount,
    recentInquiries,
    recentBookings,
    topTopics,
    recentEvents,
    visitorIps
  ] = await Promise.all([
    db.prepare('SELECT COUNT(*) AS count FROM inquiries').first(),
    db.prepare("SELECT COUNT(*) AS count FROM inquiries WHERE status = 'new'").first(),
    db.prepare('SELECT COUNT(*) AS count FROM bookings').first(),
    db.prepare("SELECT COUNT(*) AS count FROM bookings WHERE status = 'confirmed'").first(),
    db.prepare('SELECT COUNT(*) AS count FROM visitor_ips').first(),
    db.prepare("SELECT COUNT(*) AS count FROM analytics_events WHERE event_type = 'page_view'").first(),
    db.prepare("SELECT COUNT(*) AS count FROM analytics_events WHERE event_type = 'ai_open'").first(),
    db.prepare("SELECT COUNT(*) AS count FROM analytics_events WHERE event_type = 'cta_click'").first(),
    db.prepare('SELECT COUNT(*) AS count FROM ai_logs').first(),
    db.prepare('SELECT id, name, email, inquiry_type, status, created_at FROM inquiries ORDER BY id DESC LIMIT 5').all(),
    db.prepare('SELECT id, name, email, slot, agenda, status, created_at FROM bookings ORDER BY id DESC LIMIT 5').all(),
    db.prepare('SELECT matched_topic, COUNT(*) AS hits FROM ai_logs GROUP BY matched_topic ORDER BY hits DESC LIMIT 6').all(),
    db.prepare("SELECT page_path, COUNT(*) AS views FROM analytics_events WHERE event_type = 'page_view' GROUP BY page_path ORDER BY views DESC LIMIT 6").all(),
    db.prepare('SELECT ip_address, country, city, open_count, last_page, first_seen, last_seen FROM visitor_ips ORDER BY open_count DESC, last_seen DESC LIMIT 50').all()
  ]);

  return json({
    stats: {
      totalInquiries: inqTotal?.count || 0,
      unreadInquiries: inqUnread?.count || 0,
      totalBookings: bookTotal?.count || 0,
      confirmedBookings: bookConfirmed?.count || 0,
      uniqueVisitors: uniqueVisitors?.count || 0,
      pageViews: pageViews?.count || 0,
      aiOpens: aiOpens?.count || 0,
      ctaClicks: ctaClicks?.count || 0,
      aiQueries: aiQueriesCount?.count || 0
    },
    recentInquiries: recentInquiries.results || [],
    recentBookings: recentBookings.results || [],
    topTopics: topTopics.results || [],
    topPages: recentEvents.results || [],
    visitorIps: visitorIps.results || []
  });
}
