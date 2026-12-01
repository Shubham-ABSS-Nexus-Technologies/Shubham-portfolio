/**
 * Cloudflare Worker Entrypoint for shubham.abssnexus.in
 * Routes /api/* calls to modular API handlers and serves static portfolio assets via env.ASSETS.
 */

import * as healthFn from './functions/api/health.js';
import * as authFn from './functions/api/auth.js';
import * as publicConfigFn from './functions/api/public-config.js';
import * as submitFn from './functions/api/submit.js';
import * as adminOverviewFn from './functions/api/admin/overview.js';
import * as adminInquiriesFn from './functions/api/admin/inquiries.js';
import * as adminBookingsFn from './functions/api/admin/bookings.js';
import * as adminContentFn from './functions/api/admin/content.js';
import * as adminAiKbFn from './functions/api/admin/ai-kb.js';

const API_ROUTES = {
  '/api/health': healthFn,
  '/api/auth': authFn,
  '/api/public-config': publicConfigFn,
  '/api/submit': submitFn,
  '/api/admin/overview': adminOverviewFn,
  '/api/admin/inquiries': adminInquiriesFn,
  '/api/admin/bookings': adminBookingsFn,
  '/api/admin/content': adminContentFn,
  '/api/admin/ai-kb': adminAiKbFn
};

const METHOD_MAP = {
  GET: 'onRequestGet',
  POST: 'onRequestPost',
  PUT: 'onRequestPut',
  PATCH: 'onRequestPatch',
  DELETE: 'onRequestDelete'
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const mod = API_ROUTES[url.pathname];

    if (mod) {
      const handlerName = METHOD_MAP[request.method];
      const handler = handlerName && mod[handlerName];
      if (!handler) {
        return new Response(JSON.stringify({ error: 'Method not allowed' }), {
          status: 405,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      return handler({ request, env, ctx });
    }

    if (env && env.ASSETS) {
      const assetRes = await env.ASSETS.fetch(request);
      if (url.pathname === '/admin' || url.pathname === '/admin.html') {
        const headers = new Headers(assetRes.headers);
        headers.set('X-Frame-Options', 'DENY');
        headers.set('X-Content-Type-Options', 'nosniff');
        headers.set('X-Robots-Tag', 'noindex, nofollow');
        headers.set('Cache-Control', 'no-store');
        return new Response(assetRes.body, {
          status: assetRes.status,
          statusText: assetRes.statusText,
          headers
        });
      }
      return assetRes;
    }

    return new Response('Static assets binding (ASSETS) not configured.', { status: 500 });
  }
};
