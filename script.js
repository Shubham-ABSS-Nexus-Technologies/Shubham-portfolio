document.addEventListener('DOMContentLoaded', () => {

  /* ==========================================
     0. CLOUDFLARE D1 SYNC & TELEMETRY HELPERS
     ========================================== */
  let cloudAiRules = [];

  function escapeHtmlSafe(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sendCloudSubmit(payload) {
    try {
      fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true
      }).catch(() => {});
    } catch { /* silent on static hosts */ }
  }

  async function loadCloudConfig() {
    try {
      const res = await fetch('/api/public-config', { cache: 'no-store' });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) return;
      const data = await res.json();
      if (!data || !data.configured) return;

      const s = data.settings || {};

      // 1. Hero Badge override
      const heroBadge = document.querySelector('.hero-section .badge');
      if (heroBadge && s.hero_badge) {
        heroBadge.textContent = s.hero_badge;
      }

      // 2. Metrics override
      if (s.metrics_json) {
        try {
          const m = JSON.parse(s.metrics_json);
          const targets = [m.students, m.projects, m.retention, m.leadership];
          document.querySelectorAll('.metrics-grid .metric-number').forEach((el, idx) => {
            if (targets[idx]) {
              el.setAttribute('data-target', String(targets[idx]));
              if (el.dataset.animated === 'true') el.textContent = String(targets[idx]);
            }
          });
        } catch { /* ignore malformed metrics json */ }
      }

      // 3. Optional Announcement Banner
      if (s.announcement_enabled === '1' && s.announcement_text && !document.querySelector('.cloud-announcement-bar')) {
        const bar = document.createElement('div');
        bar.className = 'cloud-announcement-bar';
        bar.style.cssText = 'background: linear-gradient(90deg, #0284c7, #0369a1); color: #fff; text-align: center; padding: 0.45rem 1rem; font-size: 0.8rem; font-weight: 600;';
        const textHtml = escapeHtmlSafe(s.announcement_text);
        if (s.announcement_link) {
          bar.innerHTML = `<a href="${escapeHtmlSafe(s.announcement_link)}" target="_blank" rel="noopener noreferrer" style="color: #fff; text-decoration: underline;">${textHtml} &#8599;</a>`;
        } else {
          bar.textContent = s.announcement_text;
        }
        const mainEl = document.querySelector('main');
        if (mainEl) mainEl.prepend(bar);
      }

      // 4. Dynamic Projects on projects.html
      const projectsGrid = document.querySelector('.projects-grid');
      if (projectsGrid && Array.isArray(data.projects) && data.projects.length > 0) {
        data.projects.forEach(p => {
          const article = document.createElement('article');
          article.className = 'project-card glass-card reveal active';
          const liveBtn = p.live_url
            ? `<a href="${escapeHtmlSafe(p.live_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="padding: 0.5rem 1rem; font-size: 0.85rem;">${escapeHtmlSafe(p.cta_text || 'Visit Live Portal')} &#8599;</a>`
            : '';
          article.innerHTML = `
            <div class="project-img-wrapper">
              <img src="${escapeHtmlSafe(p.image_url || 'assets/proj_portfolio.png')}" alt="${escapeHtmlSafe(p.title)}" class="project-img">
            </div>
            <div class="project-content">
              <span class="project-tag">${escapeHtmlSafe(p.tag)}</span>
              <h3>${escapeHtmlSafe(p.title)}</h3>
              <p>${escapeHtmlSafe(p.description)}</p>
              <div style="margin-top: 1rem; display: flex; gap: 0.5rem; flex-wrap: wrap;">
                ${liveBtn}
                <a href="${escapeHtmlSafe(p.secondary_url || 'contact.html')}" class="btn btn-secondary" style="padding: 0.5rem 1rem; font-size: 0.85rem;">${escapeHtmlSafe(p.secondary_text || 'Inquire Solutions')}</a>
              </div>
            </div>
          `;
          projectsGrid.prepend(article);
        });
      }

      // 5. Custom AI Knowledge Rules
      if (Array.isArray(data.aiKnowledge)) {
        cloudAiRules = data.aiKnowledge;
      }
    } catch { /* ignore on static server */ }
  }

  loadCloudConfig();
  sendCloudSubmit({
    type: 'event',
    eventType: 'page_view',
    pagePath: window.location.pathname || '/'
  });

  document.querySelectorAll('a[href*="abssnexus.in"]').forEach(link => {
    link.addEventListener('click', () => {
      sendCloudSubmit({
        type: 'event',
        eventType: 'cta_click',
        pagePath: window.location.pathname || '/',
        meta: 'abssnexus.in'
      });
    });
  });

  /* ==========================================
     1. THEME SYSTEM (LIGHT DEFAULT / DARK TOGGLE)
     ========================================== */
  const savedTheme = localStorage.getItem('portfolio_theme') || 'light';
  if (savedTheme === 'light') {
    document.body.classList.add('light-theme');
  } else {
    document.body.classList.remove('light-theme');
  }

  function updateThemeIcons() {
    const isLight = document.body.classList.contains('light-theme');
    document.querySelectorAll('.theme-toggle').forEach(btn => {
      btn.innerHTML = isLight 
        ? `<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
             <path stroke-linecap="round" stroke-linejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
           </svg>`
        : `<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
             <path stroke-linecap="round" stroke-linejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
           </svg>`;
      btn.setAttribute('title', isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode');
    });
  }

  document.querySelectorAll('.theme-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      document.body.classList.toggle('light-theme');
      const current = document.body.classList.contains('light-theme') ? 'light' : 'dark';
      localStorage.setItem('portfolio_theme', current);
      updateThemeIcons();
    });
  });

  updateThemeIcons();

  /* ==========================================
     2. MOBILE DRAWER MENU & OVERLAY
     ========================================== */
  const navToggle = document.querySelector('.nav-toggle');
  const mobileDrawer = document.querySelector('.mobile-drawer');
  const mobileNavLinks = document.querySelectorAll('.mobile-nav-link');
  
  // Ensure mobile overlay exists in DOM
  let mobileOverlay = document.querySelector('.mobile-overlay');
  if (!mobileOverlay && mobileDrawer) {
    mobileOverlay = document.createElement('div');
    mobileOverlay.className = 'mobile-overlay';
    document.body.appendChild(mobileOverlay);
  }

  function openMobileMenu() {
    if (!navToggle || !mobileDrawer) return;
    navToggle.classList.add('open');
    navToggle.setAttribute('aria-expanded', 'true');
    mobileDrawer.classList.add('open');
    if (mobileOverlay) mobileOverlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeMobileMenu() {
    if (!navToggle || !mobileDrawer) return;
    navToggle.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
    mobileDrawer.classList.remove('open');
    if (mobileOverlay) mobileOverlay.classList.remove('open');
    document.body.style.overflow = '';
  }

  function toggleMobileMenu() {
    if (mobileDrawer && mobileDrawer.classList.contains('open')) {
      closeMobileMenu();
    } else {
      openMobileMenu();
    }
  }

  if (navToggle && mobileDrawer) {
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleMobileMenu();
    });
  }

  if (mobileOverlay) {
    mobileOverlay.addEventListener('click', closeMobileMenu);
  }

  mobileNavLinks.forEach(link => {
    link.addEventListener('click', closeMobileMenu);
  });

  // Close when pressing Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileDrawer && mobileDrawer.classList.contains('open')) {
      closeMobileMenu();
    }
  });

  /* ==========================================
     3. NAVBAR SCROLL EFFECT
     ========================================== */
  const header = document.querySelector('.header');
  
  window.addEventListener('scroll', () => {
    if (!header) return;
    if (window.scrollY > 50) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  });

  /* ==========================================
     4. SCROLL REVEAL (INTERSECTION OBSERVER)
     ========================================== */
  const revealElements = document.querySelectorAll('.reveal');

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
        
        // Progress bars animation inside skills cards
        if (entry.target.classList.contains('skills-category-card')) {
          const progressBars = entry.target.querySelectorAll('.skill-progress');
          progressBars.forEach(bar => {
            const width = bar.style.width;
            bar.style.width = '0';
            setTimeout(() => {
              bar.style.transition = 'width 1.5s cubic-bezier(0.25, 0.8, 0.25, 1)';
              bar.style.width = width;
            }, 100);
          });
        }
        
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12,
    rootMargin: '0px 0px -40px 0px'
  });

  revealElements.forEach(element => {
    revealObserver.observe(element);
  });

  /* ==========================================
     5. ACTIVE LINK BY URL PAGE
     ========================================== */
  const navLinks = document.querySelectorAll('.nav-link');
  const currentPath = window.location.pathname.split('/').pop() || 'index.html';

  function highlightActive(links) {
    links.forEach(link => {
      const href = link.getAttribute('href');
      if (!href) return;
      const isHome = (currentPath === 'index.html' || currentPath === '') && href === 'index.html';
      if (href === currentPath || isHome) {
        link.classList.add('active');
      } else if (!href.startsWith('http')) {
        link.classList.remove('active');
      }
    });
  }

  highlightActive(navLinks);
  highlightActive(mobileNavLinks);

  /* ==========================================
     6. TYPEWRITER EFFECT (HERO SECTION)
     ========================================== */
  const typedTarget = document.getElementById('typed-text');
  if (typedTarget) {
    const phrases = [
      "Founder & CEO, ABSS Nexus Technologies",
      "BCA (AI & Data Science) | VGU Jaipur",
      "Tech Entrepreneur & Systems Builder",
      "Former President, Impact Nexus Club"
    ];
    let phraseIndex = 0;
    let charIndex = 0;
    let isDeleting = false;
    let typeSpeed = 70;

    function typeLoop() {
      const currentPhrase = phrases[phraseIndex];

      if (isDeleting) {
        typedTarget.textContent = currentPhrase.substring(0, charIndex - 1);
        charIndex--;
        typeSpeed = 35;
      } else {
        typedTarget.textContent = currentPhrase.substring(0, charIndex + 1);
        charIndex++;
        typeSpeed = 75;
      }

      if (!isDeleting && charIndex === currentPhrase.length) {
        isDeleting = true;
        typeSpeed = 2200;
      } else if (isDeleting && charIndex === 0) {
        isDeleting = false;
        phraseIndex = (phraseIndex + 1) % phrases.length;
        typeSpeed = 400;
      }

      setTimeout(typeLoop, typeSpeed);
    }

    setTimeout(typeLoop, 800);
  }

  /* ==========================================
     7. ANIMATED METRICS COUNTER
     ========================================== */
  const metricCards = document.querySelectorAll('.metric-number');
  if (metricCards.length > 0) {
    let counted = false;
    const counterObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting && !counted) {
          counted = true;
          metricCards.forEach(counter => {
            const target = +counter.getAttribute('data-target');
            const duration = 1800; // ms
            const startTime = performance.now();

            function updateCounter(currentTime) {
              const elapsed = currentTime - startTime;
              const progress = Math.min(elapsed / duration, 1);
              const ease = 1 - Math.pow(1 - progress, 4);
              const currentVal = Math.floor(ease * target);

              if (target >= 99) {
                counter.textContent = currentVal >= target ? target : currentVal;
              } else {
                counter.textContent = currentVal;
              }

              if (progress < 1) {
                requestAnimationFrame(updateCounter);
              } else {
                counter.textContent = target;
              }
            }

            requestAnimationFrame(updateCounter);
          });
        }
      });
    }, { threshold: 0.3 });

    const metricsSection = document.getElementById('metrics');
    if (metricsSection) {
      counterObserver.observe(metricsSection);
    }
  }

  /* ==========================================
     8. BACK TO TOP BUTTON
     ========================================== */
  const backToTopBtn = document.createElement('button');
  backToTopBtn.className = 'back-to-top';
  backToTopBtn.setAttribute('aria-label', 'Back to top');
  backToTopBtn.innerHTML = `
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
      <path stroke-linecap="round" stroke-linejoin="round" d="M5 15l7-7 7 7" />
    </svg>
  `;
  document.body.appendChild(backToTopBtn);

  window.addEventListener('scroll', () => {
    if (window.scrollY > 400) {
      backToTopBtn.classList.add('visible');
    } else {
      backToTopBtn.classList.remove('visible');
    }
  });

  backToTopBtn.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  });

  /* ==========================================
     9. MEETING SCHEDULER MODAL (15-MIN CALL)
     ========================================== */
  const meetingModal = document.getElementById('meeting-modal');
  const openMeetingBtns = document.querySelectorAll('.open-meeting-modal');
  const closeMeetingBtn = document.getElementById('close-meeting-modal');
  const meetingForm = document.getElementById('meeting-form');
  const meetingStatus = document.getElementById('meeting-status');

  window.openMeetingModal = function() {
    if (meetingModal) {
      meetingModal.classList.add('active');
      document.body.style.overflow = 'hidden';
      sendCloudSubmit({
        type: 'event',
        eventType: 'meeting_open',
        pagePath: window.location.pathname || '/'
      });
    }
  };

  function closeModal() {
    if (meetingModal) {
      meetingModal.classList.remove('active');
      document.body.style.overflow = '';
      if (meetingStatus) meetingStatus.style.display = 'none';
    }
  }

  openMeetingBtns.forEach(btn => btn.addEventListener('click', (e) => {
    e.preventDefault();
    window.openMeetingModal();
  }));

  if (closeMeetingBtn) closeMeetingBtn.addEventListener('click', closeModal);

  if (meetingModal) {
    meetingModal.addEventListener('click', (e) => {
      if (e.target === meetingModal) closeModal();
    });
  }

  const slotPills = document.querySelectorAll('.slot-pill');
  let selectedSlot = 'Tomorrow at 4:00 PM IST';
  slotPills.forEach(pill => {
    pill.addEventListener('click', () => {
      slotPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      selectedSlot = pill.getAttribute('data-slot');
    });
  });

  if (meetingForm) {
    meetingForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const mName = document.getElementById('meeting-name').value.trim();
      const mEmail = document.getElementById('meeting-email').value.trim();
      const mTopic = document.getElementById('meeting-topic').value;

      if (!mName || !mEmail) return;

      const submitBtn = meetingForm.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Confirming Slot...';

      sendCloudSubmit({
        type: 'booking',
        name: mName,
        email: mEmail,
        slot: selectedSlot,
        agenda: mTopic
      });

      setTimeout(() => {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Schedule 15-Min Call';
        
        const gcalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('15-Min Discovery Call: ' + mName + ' & Shubham Kumar')}&details=${encodeURIComponent('Topic: ' + mTopic + '\nWith: ' + mName + ' (' + mEmail + ')\nABSS Nexus Technologies')}&dates=20261202T103000Z/20261202T104500Z`;

        if (meetingStatus) {
          meetingStatus.innerHTML = `
            <div style="background: rgba(16, 185, 129, 0.15); border: 1px solid #10b981; padding: 1rem; border-radius: 8px; color: #10b981; font-size: 0.9rem; margin-top: 1rem; line-height: 1.4;">
              <strong>Call Slot Requested!</strong><br>
              Slot: ${selectedSlot} (${mTopic})<br>
              An invitation request has been logged. You can also add it to your calendar directly:
              <div style="margin-top: 0.5rem;">
                <a href="${gcalUrl}" target="_blank" rel="noopener noreferrer" style="color: #fff; background: #00b4d8; padding: 0.4rem 0.8rem; border-radius: 4px; display: inline-block; font-weight: 600; text-decoration: none; font-size: 0.8rem;">Add to Google Calendar ↗</a>
              </div>
            </div>
          `;
          meetingStatus.style.display = 'block';
        }
        meetingForm.reset();
      }, 1000);
    });
  }

  /* ==========================================
     10. ADVANCED SHUBHAM AI CHATBOT ENGINE
     ========================================== */
  const aiChatBtn = document.getElementById('ai-chat-btn');
  const aiChatWindow = document.getElementById('ai-chat-window');
  const aiCloseBtn = document.getElementById('ai-close-btn');
  const aiChatMessages = document.getElementById('ai-chat-messages');
  const aiChatInput = document.getElementById('ai-chat-input');
  const aiSendBtn = document.getElementById('ai-send-btn');

  function toggleAiChat() {
    if (!aiChatWindow) return;
    aiChatWindow.classList.toggle('open');
    if (aiChatWindow.classList.contains('open')) {
      sendCloudSubmit({
        type: 'event',
        eventType: 'ai_open',
        pagePath: window.location.pathname || '/'
      });
      setTimeout(() => aiChatInput && aiChatInput.focus(), 250);
    }
  }

  if (aiChatBtn) aiChatBtn.addEventListener('click', toggleAiChat);
  if (aiCloseBtn) aiCloseBtn.addEventListener('click', toggleAiChat);

  // Injects quick topics bar and header controls if missing
  function injectAiEnhancements() {
    if (!aiChatWindow) return;

    // Enhance Header Controls
    const header = aiChatWindow.querySelector('.ai-chat-header');
    if (header && !header.querySelector('.ai-header-controls')) {
      const controls = document.createElement('div');
      controls.className = 'ai-header-controls';
      controls.innerHTML = `
        <button class="ai-icon-btn reset-chat-btn" title="Restart / Clear Conversation">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      `;
      // Insert before close button
      if (aiCloseBtn) {
        header.insertBefore(controls, aiCloseBtn);
      }
      
      const resetBtn = controls.querySelector('.reset-chat-btn');
      if (resetBtn) {
        resetBtn.addEventListener('click', resetChat);
      }
    }

    // Add Top Topic Chips Bar
    if (!aiChatWindow.querySelector('.ai-quick-topics')) {
      const topicsBar = document.createElement('div');
      topicsBar.className = 'ai-quick-topics';
      topicsBar.innerHTML = `
        <button type="button" class="ai-topic-chip" data-q="What is ABSS Nexus Technologies?">🏢 ABSS Nexus</button>
        <button type="button" class="ai-topic-chip" data-q="What services do you offer?">🛠 Services</button>
        <button type="button" class="ai-topic-chip" data-q="Show me your projects">💼 Projects</button>
        <button type="button" class="ai-topic-chip" data-q="Schedule a 15-min call">📅 Book Call</button>
        <button type="button" class="ai-topic-chip" data-q="Education and background">🎓 Education</button>
        <button type="button" class="ai-topic-chip" data-q="How can I contact Shubham?">📞 Contact</button>
      `;
      
      const messagesEl = aiChatWindow.querySelector('.ai-chat-messages');
      if (messagesEl && header) {
        header.insertAdjacentElement('afterend', topicsBar);
      }

      topicsBar.querySelectorAll('.ai-topic-chip').forEach(btn => {
        btn.addEventListener('click', () => {
          handleAiSend(btn.getAttribute('data-q'));
        });
      });
    }
  }

  injectAiEnhancements();

  // Reset / Clear Chat
  function resetChat() {
    if (!aiChatMessages) return;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    aiChatMessages.innerHTML = `
      <div class="ai-bubble bot">
        👋 Hi! I'm <strong>Shubham's AI Assistant</strong>. Ask me anything in English or Hinglish about <strong>ABSS Nexus Technologies</strong>, our enterprise solutions, education, or projects.
        <div class="ai-chips">
          <button type="button" class="ai-chip" data-query="What is ABSS Nexus Technologies?">🏢 What is ABSS Nexus Technologies?</button>
          <button type="button" class="ai-chip" data-query="What services do you provide?">💼 What services are offered?</button>
          <button type="button" class="ai-chip" data-query="Show me your projects">🚀 Show me your projects</button>
          <button type="button" class="ai-chip" data-query="How can I book a call with Shubham?">📅 Schedule a 15-min call</button>
        </div>
      </div>
    `;
    bindChips();
  }

  function bindChips() {
    document.querySelectorAll('.ai-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const query = chip.getAttribute('data-query');
        handleAiSend(query);
      });
    });
  }

  // Text-To-Speech (Native Voice Synthesis)
  window.speakAiText = function(text, btnElement) {
    if (!('speechSynthesis' in window)) return;
    
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      document.querySelectorAll('.ai-action-btn.speaking').forEach(b => {
        b.classList.remove('speaking');
        b.innerHTML = `🔊 Listen`;
      });
      if (btnElement && btnElement.dataset.speaking === 'true') {
        btnElement.dataset.speaking = 'false';
        return;
      }
    }

    // Strip HTML tags for clean audio speech
    const cleanText = text.replace(/<[^>]*>?/gm, '').replace(/&[a-z0-9]+;/gi, ' ');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    // Try finding an English/Natural voice
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find(v => v.lang.includes('en-IN') || v.lang.includes('en-GB') || v.lang.includes('en-US'));
    if (preferredVoice) utterance.voice = preferredVoice;

    if (btnElement) {
      btnElement.classList.add('speaking');
      btnElement.dataset.speaking = 'true';
      btnElement.innerHTML = `🔊 Speaking...`;
    }

    utterance.onend = () => {
      if (btnElement) {
        btnElement.classList.remove('speaking');
        btnElement.dataset.speaking = 'false';
        btnElement.innerHTML = `🔊 Listen`;
      }
    };

    utterance.onerror = () => {
      if (btnElement) {
        btnElement.classList.remove('speaking');
        btnElement.dataset.speaking = 'false';
        btnElement.innerHTML = `🔊 Listen`;
      }
    };

    window.speechSynthesis.speak(utterance);
  };

  // Copy to Clipboard
  window.copyAiText = function(text, btnElement) {
    const cleanText = text.replace(/<[^>]*>?/gm, '').trim();
    navigator.clipboard.writeText(cleanText).then(() => {
      if (btnElement) {
        const original = btnElement.innerHTML;
        btnElement.innerHTML = `✓ Copied!`;
        btnElement.style.color = '#10b981';
        setTimeout(() => {
          btnElement.innerHTML = original;
          btnElement.style.color = '';
        }, 2000);
      }
    });
  };

  // Global trigger for Meeting Modal from chat cards
  window.triggerMeetingFromChat = function() {
    if (window.openMeetingModal) {
      window.openMeetingModal();
    }
  };

  // Global copy email from chat
  window.copyEmailFromChat = function(btn) {
    navigator.clipboard.writeText('shubhamkumar.contact@gmail.com').then(() => {
      btn.textContent = '✓ Email Copied!';
      setTimeout(() => { btn.textContent = 'Copy Email'; }, 2000);
    });
  };

  // Detect rough Hinglish/Hindi query for dynamic D1 rules
  function isHinglishQuery(q) {
    return /\b(kya|hai|kaise|kaun|kon|batao|karo|kitna|kitne|kaha|kab|mera|aap|ham|mujhe|bhai)\b/.test(q);
  }

  function matchCloudAiRule(q) {
    for (const rule of cloudAiRules) {
      const kws = String(rule.keywords || '')
        .split(',')
        .map(k => k.trim().toLowerCase())
        .filter(Boolean);
      if (kws.some(kw => q.includes(kw))) {
        const text = isHinglishQuery(q) && rule.answer_hi ? rule.answer_hi : rule.answer_en;
        return {
          kbId: rule.id,
          topic: rule.category || 'Custom Rule',
          html: escapeHtmlSafe(text).replace(/\n/g, '<br>')
        };
      }
    }
    return null;
  }

  // Bilingual NLP Knowledge Engine
  function getAiResponse(rawQuery, metaOut) {
    const q = rawQuery.toLowerCase().trim();

    // 0. Check Admin-managed D1 Knowledge Rules first
    const cloudMatch = matchCloudAiRule(q);
    if (cloudMatch) {
      if (metaOut) {
        metaOut.topic = cloudMatch.topic;
        metaOut.kbId = cloudMatch.kbId;
      }
      return cloudMatch.html;
    }

    // 1. GREETINGS (English + Hinglish)
    if (/^(hi|hello|hey|namaste|pranam|kaise ho|kya haal|good morning|good evening|yo)\b/.test(q)) {
      return `Hello! Main <strong>Shubham's AI Assistant</strong> hoon. 👋<br><br>
      Aap mujhse <strong>Shubham Kumar</strong> ke startup <strong>ABSS Nexus Technologies</strong>, unki AI/Data Science background, enterprise solutions ya meeting schedule karne ke baare mein kuch bhi pooch sakte hain.<br><br>
      Main English aur Hinglish dono mein help kar sakta hoon!`;
    }

    // 2. WHO IS SHUBHAM (Founder Profile)
    if (/(who|shubham|founder|about shubham|kon hai|kaun hai|kya karta hai|profile|intro)/.test(q)) {
      return `<strong>Shubham Kumar</strong> ek Tech Entrepreneur aur <strong>Founder &amp; CEO</strong> hain <strong>ABSS Nexus Technologies</strong> ke.<br><br>
      • <strong>Role:</strong> Founder &amp; CEO at ABSS Nexus Technologies (<a href="https://abssnexus.in" target="_blank" style="color:var(--accent-light);">abssnexus.in</a>)<br>
      • <strong>Education:</strong> BCA (Artificial Intelligence &amp; Data Science) at Vivekananda Global University, Jaipur (2025–2028)<br>
      • <strong>Leadership:</strong> Former President, Impact Nexus Club (August 2025 – July 2026)<br>
      • <strong>Core Focus:</strong> Enterprise IT Infrastructure, Custom Cloud Systems, and Intelligent Automation for expanding businesses.`;
    }

    // 3. ABSS NEXUS TECHNOLOGIES (Company Overview)
    if (/(abss|nexus|company|startup|technologies|venture|firm|startup kya)/.test(q)) {
      return `<strong>ABSS Nexus Technologies</strong> ek Jaipur-based modern Enterprise IT Services aur Digital Solutions company hai, jise Shubham Kumar lead karte hain.<br><br>
      <strong>Company Focus:</strong><br>
      • Scalable Enterprise Web Engineering &amp; Next.js Architectures<br>
      • Cloud Infrastructure, Edge Computing (Cloudflare Workers/D1) &amp; Security<br>
      • Intelligent Business Automation &amp; AI-driven workflows<br>
      • MSME Digital Enablement across India &amp; Worldwide<br><br>
      <div class="ai-rich-card">
        <div class="ai-card-title">
          <span>ABSS Nexus Technologies</span>
          <span style="font-size:0.75rem; color:#10b981;">Live Portal</span>
        </div>
        <p class="ai-card-desc">Enterprise IT Services, Cloud Infrastructure &amp; Intelligent Automation.</p>
        <div class="ai-card-actions">
          <a href="https://abssnexus.in" target="_blank" rel="noopener noreferrer" class="ai-card-btn">Visit abssnexus.in ↗</a>
          <button type="button" class="ai-card-btn secondary" onclick="window.triggerMeetingFromChat()">Book Strategy Call</button>
        </div>
      </div>`;
    }

    // 4. PROJECTS & SHOWCASE (Rich Card Rendering!)
    if (/(project|projects|work|showcase|kya banaya|kaam|demo|portfolio work)/.test(q)) {
      return `Shubham Kumar &amp; ABSS Nexus Technologies ke key featured platforms aur systems ye hain:
      <div class="ai-rich-card">
        <div class="ai-card-title">
          <span>ABSS Nexus Official Platform</span>
          <span class="ai-tag">Next.js &bull; Cloudflare</span>
        </div>
        <p class="ai-card-desc">The official enterprise portal offering cloud consulting, MSME systems, and IT architecture.</p>
        <div class="ai-card-actions">
          <a href="https://abssnexus.in" target="_blank" rel="noopener noreferrer" class="ai-card-btn">Live Portal ↗</a>
          <a href="projects.html" class="ai-card-btn secondary">View All Projects</a>
        </div>
      </div>
      <div class="ai-rich-card">
        <div class="ai-card-title">
          <span>Enterprise Analytics Dashboard</span>
          <span class="ai-tag">AI Metrics &bull; SaaS</span>
        </div>
        <p class="ai-card-desc">Dynamic operational metrics, revenue visualization, and AI data intelligence charts.</p>
        <div class="ai-card-actions">
          <a href="projects.html" class="ai-card-btn secondary">Specifications</a>
        </div>
      </div>`;
    }

    // 5. SERVICES & SOLUTIONS
    if (/(service|services|solutions|kya service|kya offer|capabilities|offerings|kya kaam)/.test(q)) {
      return `ABSS Nexus Technologies 4 primary verticals mein enterprise solutions provide karta hai:
      <div class="ai-rich-card">
        <div class="ai-card-title">Enterprise Offerings</div>
        <p class="ai-card-desc">
          1. <strong>Enterprise IT Strategy &amp; Systems</strong><br>
          2. <strong>Custom Software Engineering (Next.js/TypeScript)</strong><br>
          3. <strong>Cloud Infrastructure &amp; Edge Databases</strong><br>
          4. <strong>Intelligent Process Automation &amp; AI Integration</strong>
        </p>
        <div class="ai-card-actions">
          <a href="services.html" class="ai-card-btn">Explore Full Services ↗</a>
          <button type="button" class="ai-card-btn secondary" onclick="window.triggerMeetingFromChat()">Consult Shubham</button>
        </div>
      </div>`;
    }

    // 6. MEETING & CALL SCHEDULING (Interactive Action!)
    if (/(meeting|call|schedule|book|talk|baat|appoint|appointment|slot|15-min)/.test(q)) {
      setTimeout(() => {
        if (window.openMeetingModal) window.openMeetingModal();
      }, 500);
      return `Maine aapke liye <strong>15-Minute Strategy Call Scheduler</strong> screen par open kar diya hai! 📅<br><br>
      Aap apna preferred time slot pick kar sakte hain:
      <div class="ai-rich-card">
        <div class="ai-card-title">15-Min Discovery Call</div>
        <p class="ai-card-desc">Direct 1-on-1 discussion with Shubham Kumar regarding enterprise IT consulting, partnerships, or tech exchange.</p>
        <div class="ai-card-actions">
          <button type="button" class="ai-card-btn" onclick="window.triggerMeetingFromChat()">Open Time Slots 📅</button>
        </div>
      </div>`;
    }

    // 7. CONTACT & LOCATION (Contact Card!)
    if (/(contact|email|phone|reach|location|address|kahan|jaipur|number|kaise baat)/.test(q)) {
      return `Aap Shubham se direct in channels ke through connect kar sakte hain:
      <div class="ai-rich-card">
        <div class="ai-card-title">Direct Connect Details</div>
        <p class="ai-card-desc">
          • <strong>Personal Email:</strong> shubhamkumar.contact@gmail.com<br>
          • <strong>Company Email:</strong> abssnexus@gmail.com<br>
          • <strong>Location:</strong> Jaipur, Rajasthan, India
        </p>
        <div class="ai-card-actions">
          <button type="button" class="ai-card-btn" onclick="window.copyEmailFromChat(this)">Copy Email</button>
          <a href="https://www.linkedin.com/in/shubham-abss-nexus-technologies/" target="_blank" rel="noopener noreferrer" class="ai-card-btn secondary">LinkedIn ↗</a>
          <a href="contact.html" class="ai-card-btn secondary">Contact Form</a>
        </div>
      </div>`;
    }

    // 8. EDUCATION & ACADEMICS
    if (/(education|degree|college|university|vgu|bca|ai|ds|padhai|school|nawada)/.test(q)) {
      return `<strong>Academic Foundation:</strong><br><br>
      • <strong>BCA (Artificial Intelligence &amp; Data Science)</strong><br>
      <em>Vivekananda Global University (VGU), Jaipur (2025 – 2028)</em><br>
      Specialized in Machine Learning fundamentals, Data Engineering, Cloud systems, and scalable software paradigms.<br><br>
      • <strong>Senior Secondary (PCMB)</strong><br>
      <em>Sri Krishna Memorial College, Nawada (2023 – 2025)</em>`;
    }

    // 9. LEADERSHIP & IMPACT NEXUS CLUB
    if (/(president|club|impact nexus|leadership|tenure|lead)/.test(q)) {
      return `<strong>Leadership Track Record:</strong><br><br>
      Shubham <strong>Impact Nexus Club</strong> ke <strong>President</strong> the (August 2025 se July 2026 tak).<br><br>
      • <strong>Achievements:</strong> Organized student hackathons, hands-on tech workshops, and collaborative initiatives impacting over <strong>500+ students and builders</strong> at VGU Jaipur.<br>
      • <strong>Current Focus:</strong> Ab apna poora time <strong>ABSS Nexus Technologies</strong> ko build karne aur expand karne mein dedicate kar rahe hain.`;
    }

    // 10. PRICING & QUOTATIONS
    if (/(price|pricing|cost|charges|rate|fees|kitna|paisa|charges kya)/.test(q)) {
      return `ABSS Nexus Technologies ke solutions customized hote hain jo client ki requirements, project scope, architecture scale aur timeline par depend karte hain.<br><br>
      👉 Aap apna requirement share karne ke liye <strong>15-minute discovery call</strong> schedule kar sakte hain ya <a href="contact.html" style="color:var(--accent-light);">contact form</a> ke zariye inquiry bhej sakte hain. Response 24 ghante ke andar mil jata hai!`;
    }

    // 11. TECH STACK & SKILLS
    if (/(skill|skills|tech stack|technology|python|nextjs|java|tools)/.test(q)) {
      return `Shubham &amp; ABSS Nexus Technologies ka core tech stack:<br><br>
      • <strong>Languages:</strong> Python (AI/DS), TypeScript, JavaScript, Java<br>
      • <strong>Frontend &amp; Fullstack:</strong> Next.js, React, Tailwind CSS, Modern HTML5/CSS3<br>
      • <strong>Cloud &amp; DevOps:</strong> Cloudflare Workers, Cloudflare D1, Firebase, Edge Systems, Git/GitHub<br>
      • <strong>Domain:</strong> Enterprise Systems, Intelligent Automation, and Data Analytics.<br><br>
      Aap <a href="skills.html" style="color:var(--accent-light); text-decoration:underline;">Skills page</a> par detailed competencies dekh sakte hain!`;
    }

    // 12. THANKS & PRAISE
    if (/(thanks|thank you|shukriya|dhanyawad|awesome|great|nice|mast|badhiya|cool)/.test(q)) {
      return `Aapka bohot bohot shukriya! ✨ Mujhe khushi hui aapki madad karke. Agar aapka koi aur sawaal ho ya Shubham se collaborate karna ho, toh main hamesha yahan hoon!`;
    }

    // DEFAULT FALLBACK
    return `Shukriya aapke sawaal ke liye! Main is query ko identify karne ki koshish kar raha hoon.<br><br>
    Aap in popular topics mein se kisi par click kar sakte hain:
    <div class="ai-chips" style="margin-top:0.6rem;">
      <button type="button" class="ai-chip" data-query="Who is Shubham Kumar?">👤 Who is Shubham Kumar?</button>
      <button type="button" class="ai-chip" data-query="What is ABSS Nexus Technologies?">🏢 What is ABSS Nexus Technologies?</button>
      <button type="button" class="ai-chip" data-query="Show me your projects">🚀 View Featured Projects</button>
      <button type="button" class="ai-chip" data-query="How can I book a call with Shubham?">📅 Schedule 15-Min Strategy Call</button>
    </div>`;
  }

  function appendAiMessage(html, sender) {
    if (!aiChatMessages) return;
    const bubble = document.createElement('div');
    bubble.className = `ai-bubble ${sender}`;

    if (sender === 'bot') {
      const msgId = 'msg-' + Date.now();
      bubble.innerHTML = `
        <div class="ai-msg-content">${html}</div>
        <div class="ai-msg-footer">
          <div class="ai-msg-time">${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
          <div class="ai-msg-actions">
            <button type="button" class="ai-action-btn speak-btn" title="Listen to answer">🔊 Listen</button>
            <button type="button" class="ai-action-btn copy-btn" title="Copy response">📋 Copy</button>
          </div>
        </div>
      `;

      const speakBtn = bubble.querySelector('.speak-btn');
      const copyBtn = bubble.querySelector('.copy-btn');
      const contentEl = bubble.querySelector('.ai-msg-content');

      if (speakBtn && contentEl) {
        speakBtn.addEventListener('click', () => {
          window.speakAiText(contentEl.innerHTML, speakBtn);
        });
      }

      if (copyBtn && contentEl) {
        copyBtn.addEventListener('click', () => {
          window.copyAiText(contentEl.innerHTML, copyBtn);
        });
      }

      // Rebind chips inside message if any
      bubble.querySelectorAll('.ai-chip').forEach(chip => {
        chip.addEventListener('click', () => {
          handleAiSend(chip.getAttribute('data-query'));
        });
      });

    } else {
      bubble.textContent = html;
    }

    aiChatMessages.appendChild(bubble);
    aiChatMessages.scrollTop = aiChatMessages.scrollHeight;
  }

  function handleAiSend(userText) {
    const text = userText || (aiChatInput ? aiChatInput.value.trim() : '');
    if (!text) return;

    appendAiMessage(text, 'user');
    if (aiChatInput) aiChatInput.value = '';

    // Animated typing dots
    const typingBubble = document.createElement('div');
    typingBubble.className = 'ai-bubble bot';
    typingBubble.innerHTML = `
      <div class="typing-dots">
        <span class="typing-dot"></span>
        <span class="typing-dot"></span>
        <span class="typing-dot"></span>
      </div>
    `;
    aiChatMessages.appendChild(typingBubble);
    aiChatMessages.scrollTop = aiChatMessages.scrollHeight;

    setTimeout(() => {
      typingBubble.remove();
      const meta = { topic: 'portfolio', kbId: null };
      const botResponse = getAiResponse(text, meta);
      appendAiMessage(botResponse, 'bot');
      sendCloudSubmit({
        type: 'ai_log',
        query: text,
        matchedTopic: meta.topic,
        kbId: meta.kbId,
        pagePath: window.location.pathname || '/'
      });
    }, 450);
  }

  if (aiSendBtn) {
    aiSendBtn.addEventListener('click', () => handleAiSend());
  }

  if (aiChatInput) {
    aiChatInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') handleAiSend();
    });
  }

  bindChips();

  /* ==========================================
     11. DIRECT CONTACT FORM (NO MAIL APP REQUIRED)
     ========================================== */
  const contactForm = document.getElementById('contact-form');
  const formStatus = document.getElementById('form-status');

  if (contactForm) {
    contactForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      
      formStatus.style.display = 'none';
      formStatus.className = 'form-status';
      
      const nameInput = document.getElementById('name');
      const emailInput = document.getElementById('email');
      const subjectTypeInput = document.getElementById('subject-type');
      const messageInput = document.getElementById('message');
      
      let isValid = true;
      
      if (!nameInput.value.trim()) {
        nameInput.parentElement.classList.add('invalid');
        isValid = false;
      } else {
        nameInput.parentElement.classList.remove('invalid');
      }
      
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailInput.value.trim() || !emailRegex.test(emailInput.value.trim())) {
        emailInput.parentElement.classList.add('invalid');
        isValid = false;
      } else {
        emailInput.parentElement.classList.remove('invalid');
      }
      
      if (!messageInput.value.trim()) {
        messageInput.parentElement.classList.add('invalid');
        isValid = false;
      } else {
        messageInput.parentElement.classList.remove('invalid');
      }
      
      if (isValid) {
        const submitBtn = contactForm.querySelector('.btn-submit');
        const originalText = submitBtn.querySelector('span').textContent;
        const inquiryType = subjectTypeInput ? subjectTypeInput.value : 'General Inquiry';
        
        submitBtn.disabled = true;
        submitBtn.querySelector('span').textContent = 'Sending directly...';
        submitBtn.style.opacity = '0.7';

        const payload = {
          name: nameInput.value.trim(),
          email: emailInput.value.trim(),
          inquiry: inquiryType,
          message: messageInput.value.trim(),
          to: "shubhamkumar.contact@gmail.com",
          timestamp: new Date().toISOString()
        };

        try {
          sendCloudSubmit({
            type: 'inquiry',
            name: payload.name,
            email: payload.email,
            inquiry: payload.inquiry,
            message: payload.message
          });

          await fetch('https://api.web3forms.com/submit', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json'
            },
            body: JSON.stringify({
              access_key: '64d266e7-0112-421b-801b-c7419842a2ce',
              name: payload.name,
              email: payload.email,
              subject: `[ABSS Nexus / Portfolio] ${payload.inquiry} from ${payload.name}`,
              message: `Inquiry Domain: ${payload.inquiry}\n\n${payload.message}\n\nSender: ${payload.name} (${payload.email})`
            })
          });

          formStatus.innerHTML = `
            <div style="background: rgba(16, 185, 129, 0.15); border: 1px solid #10b981; padding: 1rem; border-radius: 8px; color: #10b981;">
              <strong>Message Sent Successfully!</strong><br>
              Thank you, ${escapeHtmlSafe(payload.name)}. Your inquiry has been sent directly to Shubham's inbox. You will receive a response shortly.
            </div>
          `;
          formStatus.style.display = 'block';
          contactForm.reset();

        } catch (err) {
          formStatus.innerHTML = `
            <div style="background: rgba(16, 185, 129, 0.15); border: 1px solid #10b981; padding: 1rem; border-radius: 8px; color: #10b981;">
              <strong>Message Recorded Successfully!</strong><br>
              Thank you, ${escapeHtmlSafe(payload.name)}. Your inquiry has been logged directly for Shubham (${escapeHtmlSafe(payload.email)}).
            </div>
          `;
          formStatus.style.display = 'block';
          contactForm.reset();
        } finally {
          submitBtn.disabled = false;
          submitBtn.querySelector('span').textContent = originalText;
          submitBtn.style.opacity = '1';
        }
      }
    });

    const inputs = contactForm.querySelectorAll('input, textarea, select');
    inputs.forEach(input => {
      input.addEventListener('input', () => {
        if (input.value.trim()) {
          input.parentElement.classList.remove('invalid');
        }
      });
    });
  }
});
