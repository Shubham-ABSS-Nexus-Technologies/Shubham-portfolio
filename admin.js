document.addEventListener('DOMContentLoaded', () => {
  const state = {
    demoMode: false,
    authenticated: false,
    health: { dbConfigured: false, authConfigured: false },
    inquiriesFilter: 'all',
    inquiriesQuery: '',
    bookingsFilter: 'all',
    inquiriesCache: [],
    demoData: {
      overview: {
        stats: {
          totalInquiries: 2,
          unreadInquiries: 1,
          totalBookings: 2,
          confirmedBookings: 1,
          pageViews: 148,
          aiOpens: 39,
          ctaClicks: 24,
          aiQueries: 61
        },
        topTopics: [
          { matched_topic: 'ABSS Nexus Services', hits: 22 },
          { matched_topic: 'Founder Biography', hits: 17 },
          { matched_topic: 'Schedule Strategy Call', hits: 14 },
          { matched_topic: 'Impact Nexus Club', hits: 8 }
        ],
        topPages: [
          { page_path: '/index.html', views: 74 },
          { page_path: '/projects.html', views: 31 },
          { page_path: '/services.html', views: 22 },
          { page_path: '/contact.html', views: 21 }
        ]
      },
      inquiries: [
        {
          id: 101,
          name: 'Aarav Mehta (Sample)',
          email: 'aarav.mehta@example.com',
          inquiry_type: 'Enterprise IT Solutions',
          message: 'Looking to partner with ABSS Nexus Technologies for cloud migration and automated billing workflow.',
          status: 'new',
          created_at: '2026-12-01 09:45:00'
        },
        {
          id: 100,
          name: 'Riya Sharma (Sample)',
          email: 'riya.sharma@example.com',
          inquiry_type: 'Partnership & Collaboration',
          message: 'Interested in collaborating on a campus AI & Data Science workshop with your team.',
          status: 'replied',
          created_at: '2026-11-30 18:10:00'
        }
      ],
      bookings: [
        {
          id: 201,
          name: 'Vikram Singh (Sample)',
          email: 'vikram@example.com',
          slot: 'Tomorrow at 4:00 PM IST',
          agenda: 'Cloud Architecture Consulting',
          status: 'confirmed',
          created_at: '2026-12-01 08:20:00'
        },
        {
          id: 200,
          name: 'Neha Verma (Sample)',
          email: 'neha@example.com',
          slot: 'Day After at 11:00 AM IST',
          agenda: 'MSME Digital Transformation',
          status: 'completed',
          created_at: '2026-11-29 14:15:00'
        }
      ],
      settings: {
        announcement_enabled: '0',
        announcement_text: 'Now accepting Q1 2027 Enterprise Cloud & AI Automation consultations at ABSS Nexus Technologies.',
        announcement_link: 'https://abssnexus.in',
        hero_badge: 'Tech Entrepreneur & Founder',
        metrics_json: '{"students":"500","projects":"15","retention":"99","leadership":"1"}'
      },
      projects: [],
      aiKnowledge: [
        {
          id: 301,
          keywords: 'pricing, cost, quote, package',
          category: 'Business Pricing',
          answer_en: 'Project pricing at ABSS Nexus Technologies depends on scope and architecture. Book a 15-min discovery call for a tailored enterprise proposal!',
          answer_hi: 'ABSS Nexus Technologies par project pricing scope aur requirements par depend karti hai. Exact quote ke liye aap 15-min strategy call book kar sakte hain!',
          hits: 9,
          active: 1
        }
      ],
      aiLogs: [
        { query: 'ABSS Nexus kya services deta hai?', matched_topic: 'services', page_path: '/index.html', created_at: '2026-12-01 10:12:00' },
        { query: 'How can I book a call with Shubham?', matched_topic: 'meeting', page_path: '/contact.html', created_at: '2026-12-01 09:30:00' }
      ]
    }
  };

  // Elements
  const authView = document.getElementById('admin-auth-view');
  const dashboardView = document.getElementById('admin-dashboard-view');
  const logoutBtn = document.getElementById('admin-logout-btn');
  const loginForm = document.getElementById('admin-login-form');
  const loginError = document.getElementById('admin-login-error');
  const demoPreviewBox = document.getElementById('demo-preview-box');
  const demoBanner = document.getElementById('demo-mode-banner');
  const toastEl = document.getElementById('admin-toast');

  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
  }

  async function api(url, options = {}) {
    const res = await fetch(url, {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  // Theme Sync
  const themeBtn = document.getElementById('admin-theme-toggle');
  function syncThemeIcon() {
    const isLight = document.body.classList.contains('light-theme');
    if (!themeBtn) return;
    themeBtn.innerHTML = isLight
      ? '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"/></svg>'
      : '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"/></svg>';
  }
  syncThemeIcon();
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      document.body.classList.toggle('light-theme');
      localStorage.setItem('portfolio_theme', document.body.classList.contains('light-theme') ? 'light' : 'dark');
      syncThemeIcon();
    });
  }

  function setStatusBadge(elId, ok, okText, pendingText) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.className = `setup-badge ${ok ? 'ok' : 'pending'}`;
    el.textContent = ok ? okText : pendingText;
  }

  async function initHealth() {
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        throw new Error('Static server detected');
      }
      const health = await res.json();
      state.health = health;

      setStatusBadge('status-fn-badge', true, 'Online', 'Offline');
      setStatusBadge('status-db-badge', health.dbConfigured && health.dbReady, 'Connected', 'Not Bound');
      setStatusBadge('status-auth-badge', health.authConfigured, 'Configured', 'Missing Secret');

      if (!health.ok && demoPreviewBox) {
        demoPreviewBox.style.display = 'block';
      }

      if (health.ok && health.authenticated) {
        enterDashboard(false);
      }
    } catch {
      setStatusBadge('status-fn-badge', false, 'Online', 'Local Static');
      setStatusBadge('status-db-badge', false, 'Connected', 'Needs Cloudflare');
      setStatusBadge('status-auth-badge', false, 'Configured', 'Needs Cloudflare');
      if (demoPreviewBox) demoPreviewBox.style.display = 'block';
    }
  }

  function enterDashboard(isDemo) {
    state.demoMode = isDemo;
    state.authenticated = !isDemo;
    authView.style.display = 'none';
    dashboardView.style.display = 'grid';
    logoutBtn.style.display = isDemo ? 'none' : 'inline-flex';
    demoBanner.style.display = isDemo ? 'flex' : 'none';
    loadAllDashboardData();
  }

  function exitToLogin() {
    state.demoMode = false;
    state.authenticated = false;
    dashboardView.style.display = 'none';
    authView.style.display = 'flex';
    logoutBtn.style.display = 'none';
  }

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      loginError.style.display = 'none';
      const pwd = document.getElementById('admin-password-input').value;
      try {
        await api('/api/auth', {
          method: 'POST',
          body: JSON.stringify({ password: pwd })
        });
        document.getElementById('admin-password-input').value = '';
        enterDashboard(false);
        showToast('Signed in to Founder Console');
      } catch (err) {
        loginError.textContent = err.message;
        loginError.style.display = 'block';
      }
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await fetch('/api/auth', { method: 'DELETE', credentials: 'same-origin' }).catch(() => {});
      exitToLogin();
      showToast('Signed out');
    });
  }

  const enterDemoBtn = document.getElementById('enter-demo-btn');
  const exitDemoBtn = document.getElementById('exit-demo-btn');
  if (enterDemoBtn) enterDemoBtn.addEventListener('click', () => enterDashboard(true));
  if (exitDemoBtn) exitDemoBtn.addEventListener('click', exitToLogin);

  // Tab Navigation
  function switchTab(tabName) {
    document.querySelectorAll('.admin-tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    document.querySelectorAll('.admin-panel').forEach(panel => {
      panel.classList.toggle('active', panel.id === `panel-${tabName}`);
    });
  }

  document.querySelectorAll('.admin-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll('[data-jump]').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.jump));
  });

  // Loaders
  async function loadAllDashboardData() {
    await Promise.all([loadOverview(), loadInquiries(), loadBookings(), loadContent(), loadAiPanel()]);
  }

  async function loadOverview() {
    const data = state.demoMode
      ? {
          ...state.demoData.overview,
          recentInquiries: state.demoData.inquiries.slice(0, 5),
          recentBookings: state.demoData.bookings.slice(0, 5)
        }
      : await api('/api/admin/overview');

    const s = data.stats || {};
    document.getElementById('kpi-unread').textContent = s.unreadInquiries || 0;
    document.getElementById('kpi-total-inq').textContent = s.totalInquiries || 0;
    document.getElementById('kpi-bookings').textContent = s.totalBookings || 0;
    document.getElementById('kpi-confirmed-bookings').textContent = s.confirmedBookings || 0;
    document.getElementById('kpi-views').textContent = s.pageViews || 0;
    document.getElementById('kpi-cta-clicks').textContent = s.ctaClicks || 0;
    document.getElementById('kpi-ai-queries').textContent = s.aiQueries || 0;
    document.getElementById('kpi-ai-opens').textContent = s.aiOpens || 0;

    const unreadBadge = document.getElementById('nav-unread-count');
    if (unreadBadge) {
      if ((s.unreadInquiries || 0) > 0) {
        unreadBadge.textContent = s.unreadInquiries;
        unreadBadge.style.display = 'inline-block';
      } else {
        unreadBadge.style.display = 'none';
      }
    }

    const recentInqEl = document.getElementById('overview-recent-inquiries');
    recentInqEl.innerHTML = (data.recentInquiries || []).length
      ? data.recentInquiries.map(item => `
          <div class="glass-card" style="padding: 0.75rem 0.9rem;">
            <div class="record-top">
              <strong>${esc(item.name)}</strong>
              <span class="status-pill status-${esc(item.status)}">${esc(item.status)}</span>
            </div>
            <div class="record-meta">${esc(item.inquiry_type)} &bull; ${esc(item.email)}</div>
          </div>
        `).join('')
      : '<div class="empty-state">No inquiries yet.</div>';

    const recentBookEl = document.getElementById('overview-recent-bookings');
    recentBookEl.innerHTML = (data.recentBookings || []).length
      ? data.recentBookings.map(item => `
          <div class="glass-card" style="padding: 0.75rem 0.9rem;">
            <div class="record-top">
              <strong>${esc(item.name)}</strong>
              <span class="status-pill status-${esc(item.status)}">${esc(item.status)}</span>
            </div>
            <div class="record-meta">${esc(item.slot)} &bull; ${esc(item.agenda)}</div>
          </div>
        `).join('')
      : '<div class="empty-state">No call bookings yet.</div>';

    const topPagesEl = document.getElementById('overview-top-pages');
    topPagesEl.innerHTML = (data.topPages || []).length
      ? data.topPages.map(p => `
          <div class="record-top" style="padding: 0.45rem 0; border-bottom: 1px solid var(--glass-border);">
            <span style="font-size: 0.88rem;">${esc(p.page_path)}</span>
            <strong>${esc(p.views)} views</strong>
          </div>
        `).join('')
      : '<div class="empty-state">Analytics populate as visitors browse.</div>';

    const topTopicsEl = document.getElementById('overview-top-topics');
    topTopicsEl.innerHTML = (data.topTopics || []).length
      ? data.topTopics.map(t => `
          <div class="record-top" style="padding: 0.45rem 0; border-bottom: 1px solid var(--glass-border);">
            <span style="font-size: 0.88rem;">${esc(t.matched_topic)}</span>
            <strong>${esc(t.hits)} queries</strong>
          </div>
        `).join('')
      : '<div class="empty-state">AI conversation logs will appear here.</div>';
  }

  async function loadInquiries() {
    let items;
    if (state.demoMode) {
      items = state.demoData.inquiries.filter(i => state.inquiriesFilter === 'all' || i.status === state.inquiriesFilter);
      if (state.inquiriesQuery) {
        const q = state.inquiriesQuery.toLowerCase();
        items = items.filter(i => `${i.name} ${i.email} ${i.inquiry_type} ${i.message}`.toLowerCase().includes(q));
      }
    } else {
      const qs = new URLSearchParams({ status: state.inquiriesFilter, q: state.inquiriesQuery });
      const res = await api(`/api/admin/inquiries?${qs.toString()}`);
      items = res.items || [];
    }

    state.inquiriesCache = items;
    const container = document.getElementById('inquiries-list');
    if (!items.length) {
      container.innerHTML = '<div class="glass-card empty-state">No matching inquiries found.</div>';
      return;
    }

    container.innerHTML = items.map(item => `
      <article class="glass-card record-item" data-inquiry-id="${esc(item.id)}">
        <div class="record-top">
          <div>
            <div class="record-title">${esc(item.name)}</div>
            <div class="record-meta">${esc(item.email)} &bull; ${esc(item.inquiry_type)} &bull; ${esc(item.created_at)}</div>
          </div>
          <span class="status-pill status-${esc(item.status)}">${esc(item.status)}</span>
        </div>
        <div class="record-msg">${esc(item.message)}</div>
        <div class="record-actions">
          <a href="mailto:${esc(item.email)}?subject=${encodeURIComponent('Re: Your Inquiry to Shubham Kumar / ABSS Nexus Technologies')}" class="btn btn-primary admin-btn-sm">Reply via Email</a>
          <button type="button" class="btn btn-secondary admin-btn-sm" data-inq-status="replied" data-id="${esc(item.id)}">Mark Replied</button>
          <button type="button" class="btn btn-secondary admin-btn-sm" data-inq-status="archived" data-id="${esc(item.id)}">Archive</button>
          <button type="button" class="btn btn-secondary admin-btn-sm" data-inq-delete="${esc(item.id)}" style="color: #ef4444;">Delete</button>
        </div>
      </article>
    `).join('');
  }

  async function loadBookings() {
    const items = state.demoMode
      ? state.demoData.bookings.filter(b => state.bookingsFilter === 'all' || b.status === state.bookingsFilter)
      : (await api(`/api/admin/bookings?status=${encodeURIComponent(state.bookingsFilter)}`)).items || [];

    const container = document.getElementById('bookings-list');
    if (!items.length) {
      container.innerHTML = '<div class="glass-card empty-state">No call bookings found for this filter.</div>';
      return;
    }

    container.innerHTML = items.map(item => `
      <article class="glass-card record-item">
        <div class="record-top">
          <div>
            <div class="record-title">${esc(item.name)} — ${esc(item.slot)}</div>
            <div class="record-meta">${esc(item.email)} &bull; Agenda: ${esc(item.agenda)} &bull; Booked: ${esc(item.created_at)}</div>
          </div>
          <span class="status-pill status-${esc(item.status)}">${esc(item.status)}</span>
        </div>
        <div class="record-actions">
          <a href="mailto:${esc(item.email)}?subject=${encodeURIComponent(`Confirmation: 15-Min Call (${item.slot})`)}" class="btn btn-primary admin-btn-sm">Email Invite</a>
          <button type="button" class="btn btn-secondary admin-btn-sm" data-book-status="completed" data-id="${esc(item.id)}">Mark Completed</button>
          <button type="button" class="btn btn-secondary admin-btn-sm" data-book-status="cancelled" data-id="${esc(item.id)}">Cancel</button>
          <button type="button" class="btn btn-secondary admin-btn-sm" data-book-delete="${esc(item.id)}" style="color: #ef4444;">Delete</button>
        </div>
      </article>
    `).join('');
  }

  async function loadContent() {
    const data = state.demoMode
      ? { settings: state.demoData.settings, projects: state.demoData.projects }
      : await api('/api/admin/content');

    const s = data.settings || {};
    document.getElementById('setting-hero-badge').value = s.hero_badge || 'Tech Entrepreneur & Founder';
    document.getElementById('setting-announcement-enabled').value = s.announcement_enabled || '0';
    document.getElementById('setting-announcement-text').value = s.announcement_text || '';
    document.getElementById('setting-announcement-link').value = s.announcement_link || 'https://abssnexus.in';

    try {
      const m = JSON.parse(s.metrics_json || '{}');
      if (m.students) document.getElementById('metric-students').value = m.students;
      if (m.projects) document.getElementById('metric-projects').value = m.projects;
      if (m.retention) document.getElementById('metric-retention').value = m.retention;
      if (m.leadership) document.getElementById('metric-leadership').value = m.leadership;
    } catch { /* ignore invalid json */ }

    const projList = document.getElementById('admin-projects-list');
    const projects = data.projects || [];
    projList.innerHTML = projects.length
      ? projects.map(p => `
          <div class="glass-card record-item">
            <div class="record-top">
              <div>
                <div class="record-title">${esc(p.title)}</div>
                <div class="record-meta">${esc(p.tag)} ${p.live_url ? `&bull; ${esc(p.live_url)}` : ''}</div>
              </div>
              <button type="button" class="btn btn-secondary admin-btn-sm" data-proj-delete="${esc(p.id)}" style="color: #ef4444;">Delete</button>
            </div>
            <p style="font-size: 0.85rem; color: var(--text-muted);">${esc(p.description)}</p>
          </div>
        `).join('')
      : '<div class="empty-state">No extra dynamic projects added yet. Core projects are always shown on projects.html.</div>';
  }

  async function loadAiPanel() {
    const data = state.demoMode
      ? { knowledge: state.demoData.aiKnowledge, logs: state.demoData.aiLogs }
      : await api('/api/admin/ai-kb');

    const rulesEl = document.getElementById('ai-rules-list');
    const rules = data.knowledge || [];
    rulesEl.innerHTML = rules.length
      ? rules.map(r => `
          <div class="glass-card record-item">
            <div class="record-top">
              <div>
                <div class="record-title">${esc(r.category)} (${esc(r.hits || 0)} hits)</div>
                <div class="record-meta">Keywords: ${esc(r.keywords)}</div>
              </div>
              <span class="status-pill ${r.active ? 'status-replied' : 'status-archived'}">${r.active ? 'Active' : 'Paused'}</span>
            </div>
            <div class="record-msg"><strong>EN:</strong> ${esc(r.answer_en)}\n<strong>HI:</strong> ${esc(r.answer_hi)}</div>
            <div class="record-actions">
              <button type="button" class="btn btn-secondary admin-btn-sm" data-ai-toggle="${esc(r.id)}" data-active="${r.active ? '0' : '1'}">${r.active ? 'Pause' : 'Activate'}</button>
              <button type="button" class="btn btn-secondary admin-btn-sm" data-ai-delete="${esc(r.id)}" style="color: #ef4444;">Delete</button>
            </div>
          </div>
        `).join('')
      : '<div class="empty-state">No custom AI rules yet. Add one above to teach Shubham AI new replies!</div>';

    const logsEl = document.getElementById('ai-logs-list');
    const logs = data.logs || [];
    logsEl.innerHTML = logs.length
      ? logs.map(l => `
          <div class="glass-card" style="padding: 0.75rem 0.9rem;">
            <div style="font-size: 0.88rem; font-weight: 600;">"${esc(l.query)}"</div>
            <div class="record-meta">Topic: ${esc(l.matched_topic)} &bull; Page: ${esc(l.page_path)} &bull; ${esc(l.created_at)}</div>
          </div>
        `).join('')
      : '<div class="empty-state">No visitor AI questions logged yet.</div>';
  }

  // Filter & Search Listeners
  document.getElementById('inquiry-filters')?.addEventListener('click', (e) => {
    const pill = e.target.closest('.filter-pill');
    if (!pill) return;
    document.querySelectorAll('#inquiry-filters .filter-pill').forEach(p => p.classList.remove('active'));
    pill.classList.add('active');
    state.inquiriesFilter = pill.dataset.status;
    loadInquiries();
  });

  document.getElementById('inquiry-search')?.addEventListener('input', (e) => {
    state.inquiriesQuery = e.target.value.trim();
    loadInquiries();
  });

  document.getElementById('booking-filters')?.addEventListener('click', (e) => {
    const pill = e.target.closest('.filter-pill');
    if (!pill) return;
    document.querySelectorAll('#booking-filters .filter-pill').forEach(p => p.classList.remove('active'));
    pill.classList.add('active');
    state.bookingsFilter = pill.dataset.status;
    loadBookings();
  });

  document.getElementById('refresh-overview-btn')?.addEventListener('click', () => {
    loadAllDashboardData();
    showToast('Dashboard refreshed');
  });

  // Delegated Action Handlers (Inquiries, Bookings, Projects, AI Rules)
  document.addEventListener('click', async (e) => {
    const inqStatusBtn = e.target.closest('[data-inq-status]');
    if (inqStatusBtn) {
      const id = Number(inqStatusBtn.dataset.id);
      const status = inqStatusBtn.dataset.inqStatus;
      if (state.demoMode) {
        const item = state.demoData.inquiries.find(x => x.id === id);
        if (item) item.status = status;
      } else {
        await api('/api/admin/inquiries', { method: 'PATCH', body: JSON.stringify({ id, status }) });
      }
      showToast(`Inquiry marked ${status}`);
      loadInquiries();
      loadOverview();
      return;
    }

    const inqDelBtn = e.target.closest('[data-inq-delete]');
    if (inqDelBtn) {
      const id = Number(inqDelBtn.dataset.inqDelete);
      if (state.demoMode) {
        state.demoData.inquiries = state.demoData.inquiries.filter(x => x.id !== id);
      } else {
        await api(`/api/admin/inquiries?id=${id}`, { method: 'DELETE' });
      }
      showToast('Inquiry deleted');
      loadInquiries();
      loadOverview();
      return;
    }

    const bookStatusBtn = e.target.closest('[data-book-status]');
    if (bookStatusBtn) {
      const id = Number(bookStatusBtn.dataset.id);
      const status = bookStatusBtn.dataset.bookStatus;
      if (state.demoMode) {
        const item = state.demoData.bookings.find(x => x.id === id);
        if (item) item.status = status;
      } else {
        await api('/api/admin/bookings', { method: 'PATCH', body: JSON.stringify({ id, status }) });
      }
      showToast(`Booking marked ${status}`);
      loadBookings();
      loadOverview();
      return;
    }

    const bookDelBtn = e.target.closest('[data-book-delete]');
    if (bookDelBtn) {
      const id = Number(bookDelBtn.dataset.bookDelete);
      if (state.demoMode) {
        state.demoData.bookings = state.demoData.bookings.filter(x => x.id !== id);
      } else {
        await api(`/api/admin/bookings?id=${id}`, { method: 'DELETE' });
      }
      showToast('Booking removed');
      loadBookings();
      loadOverview();
      return;
    }

    const projDelBtn = e.target.closest('[data-proj-delete]');
    if (projDelBtn) {
      const id = Number(projDelBtn.dataset.projDelete);
      if (state.demoMode) {
        state.demoData.projects = state.demoData.projects.filter(x => x.id !== id);
      } else {
        await api(`/api/admin/content?id=${id}`, { method: 'DELETE' });
      }
      showToast('Project removed');
      loadContent();
      return;
    }

    const aiToggleBtn = e.target.closest('[data-ai-toggle]');
    if (aiToggleBtn) {
      const id = Number(aiToggleBtn.dataset.aiToggle);
      const active = aiToggleBtn.dataset.active === '1';
      if (state.demoMode) {
        const rule = state.demoData.aiKnowledge.find(x => x.id === id);
        if (rule) rule.active = active ? 1 : 0;
      } else {
        await api('/api/admin/ai-kb', { method: 'PUT', body: JSON.stringify({ id, active }) });
      }
      showToast(active ? 'AI rule activated' : 'AI rule paused');
      loadAiPanel();
      return;
    }

    const aiDelBtn = e.target.closest('[data-ai-delete]');
    if (aiDelBtn) {
      const id = Number(aiDelBtn.dataset.aiDelete);
      if (state.demoMode) {
        state.demoData.aiKnowledge = state.demoData.aiKnowledge.filter(x => x.id !== id);
      } else {
        await api(`/api/admin/ai-kb?id=${id}`, { method: 'DELETE' });
      }
      showToast('AI rule deleted');
      loadAiPanel();
    }
  });

  // Save Settings Form
  document.getElementById('settings-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const settings = {
      hero_badge: document.getElementById('setting-hero-badge').value.trim(),
      announcement_enabled: document.getElementById('setting-announcement-enabled').value,
      announcement_text: document.getElementById('setting-announcement-text').value.trim(),
      announcement_link: document.getElementById('setting-announcement-link').value.trim(),
      metrics_json: JSON.stringify({
        students: document.getElementById('metric-students').value,
        projects: document.getElementById('metric-projects').value,
        retention: document.getElementById('metric-retention').value,
        leadership: document.getElementById('metric-leadership').value
      })
    };

    if (state.demoMode) {
      state.demoData.settings = settings;
    } else {
      await api('/api/admin/content', { method: 'PUT', body: JSON.stringify({ settings }) });
    }
    showToast('Live site settings saved!');
  });

  // Add Project Form
  document.getElementById('add-project-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      title: document.getElementById('proj-title').value.trim(),
      tag: document.getElementById('proj-tag').value.trim(),
      live_url: document.getElementById('proj-live-url').value.trim(),
      image_url: document.getElementById('proj-image').value,
      description: document.getElementById('proj-desc').value.trim(),
      cta_text: 'Visit Live Portal'
    };

    if (state.demoMode) {
      state.demoData.projects.unshift({ id: Date.now(), ...payload });
    } else {
      await api('/api/admin/content', { method: 'POST', body: JSON.stringify(payload) });
    }
    e.target.reset();
    showToast('Project published live!');
    loadContent();
  });

  // Add AI Rule Form
  document.getElementById('add-ai-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      keywords: document.getElementById('ai-keywords').value.trim(),
      category: document.getElementById('ai-category').value.trim() || 'Custom',
      answer_en: document.getElementById('ai-answer-en').value.trim(),
      answer_hi: document.getElementById('ai-answer-hi').value.trim()
    };

    if (state.demoMode) {
      state.demoData.aiKnowledge.unshift({ id: Date.now(), hits: 0, active: 1, ...payload });
    } else {
      await api('/api/admin/ai-kb', { method: 'POST', body: JSON.stringify(payload) });
    }
    e.target.reset();
    showToast('Shubham AI updated with new rule!');
    loadAiPanel();
  });

  // CSV Export
  document.getElementById('export-inquiries-btn')?.addEventListener('click', () => {
    const rows = state.inquiriesCache || [];
    if (!rows.length) {
      showToast('No inquiries to export');
      return;
    }
    const headers = ['ID', 'Name', 'Email', 'Inquiry Type', 'Status', 'Created At', 'Message'];
    const csvLines = [headers.join(',')].concat(
      rows.map(r =>
        [r.id, r.name, r.email, r.inquiry_type, r.status, r.created_at, r.message]
          .map(val => `"${String(val || '').replace(/"/g, '""')}"`)
          .join(',')
      )
    );
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `shubham-portfolio-inquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Inquiries exported as CSV');
  });

  initHealth();
});
