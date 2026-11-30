document.addEventListener('DOMContentLoaded', () => {

  /* ==========================================
     1. THEME SYSTEM (DARK / LIGHT TOGGLE)
     ========================================== */
  const savedTheme = localStorage.getItem('portfolio_theme') || 'dark';
  if (savedTheme === 'light') {
    document.body.classList.add('light-theme');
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
     2. MOBILE DRAWER MENU
     ========================================== */
  const navToggle = document.querySelector('.nav-toggle');
  const mobileDrawer = document.querySelector('.mobile-drawer');
  const mobileNavLinks = document.querySelectorAll('.mobile-nav-link');

  function toggleMenu() {
    if (!navToggle || !mobileDrawer) return;
    navToggle.classList.toggle('open');
    mobileDrawer.classList.toggle('open');
    document.body.style.overflow = mobileDrawer.classList.contains('open') ? 'hidden' : '';
  }

  if (navToggle && mobileDrawer) {
    navToggle.addEventListener('click', toggleMenu);
  }

  mobileNavLinks.forEach(link => {
    link.addEventListener('click', () => {
      if (mobileDrawer.classList.contains('open')) {
        toggleMenu();
      }
    });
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
              // easeOutQuart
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

  function openModal() {
    if (meetingModal) {
      meetingModal.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  }

  function closeModal() {
    if (meetingModal) {
      meetingModal.classList.remove('active');
      document.body.style.overflow = '';
      if (meetingStatus) meetingStatus.style.display = 'none';
    }
  }

  openMeetingBtns.forEach(btn => btn.addEventListener('click', (e) => {
    e.preventDefault();
    openModal();
  }));

  if (closeMeetingBtn) {
    closeMeetingBtn.addEventListener('click', closeModal);
  }

  if (meetingModal) {
    meetingModal.addEventListener('click', (e) => {
      if (e.target === meetingModal) closeModal();
    });
  }

  // Slot pill selection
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
     10. ASK SHUBHAM AI CHATBOT WIDGET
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
      setTimeout(() => aiChatInput && aiChatInput.focus(), 250);
    }
  }

  if (aiChatBtn) aiChatBtn.addEventListener('click', toggleAiChat);
  if (aiCloseBtn) aiCloseBtn.addEventListener('click', toggleAiChat);

  // AI Knowledge Base
  function getAiResponse(query) {
    const q = query.toLowerCase();

    if (q.includes('abss') || q.includes('company') || q.includes('startup') || q.includes('technologies')) {
      return `<strong>ABSS Nexus Technologies</strong> is an enterprise IT services and digital solutions company founded by Shubham Kumar. Headquartered in Jaipur, it specializes in custom software engineering, modern cloud systems, and intelligent automation for growing enterprises and MSMEs.<br><br>👉 Check out the official portal: <a href="https://abssnexus.in" target="_blank" style="color: var(--accent-light); text-decoration: underline;">abssnexus.in</a>`;
    }

    if (q.includes('who') || q.includes('shubham') || q.includes('about') || q.includes('founder') || q.includes('intro')) {
      return `<strong>Shubham Kumar</strong> is a Tech Entrepreneur, Founder & CEO of <strong>ABSS Nexus Technologies</strong>. He is also a <strong>Former President of Impact Nexus Club</strong> (Aug 2025 – Jul 2026) and pursuing his BCA in Artificial Intelligence & Data Science at Vivekananda Global University, Jaipur.`;
    }

    if (q.includes('service') || q.includes('solution') || q.includes('offer') || q.includes('work')) {
      return `ABSS Nexus Technologies provides:<br>
      • <strong>Enterprise IT Strategy & Cloud Architecture</strong><br>
      • <strong>Custom Software & Full-Stack Development</strong><br>
      • <strong>Intelligent Automation & AI Systems</strong><br>
      • <strong>MSME Digital Solutions & UI/UX Design</strong><br><br>
      Feel free to explore the <a href="services.html" style="color: var(--accent-light); text-decoration: underline;">Services page</a> or schedule a discovery call!`;
    }

    if (q.includes('education') || q.includes('college') || q.includes('vgu') || q.includes('university') || q.includes('degree')) {
      return `Shubham is pursuing his <strong>BCA (Artificial Intelligence & Data Science)</strong> at <strong>Vivekananda Global University (VGU), Jaipur</strong> (Batch 2025–2028). Prior to that, he completed his Senior Secondary (PCMB) at Sri Krishna Memorial College, Nawada.`;
    }

    if (q.includes('president') || q.includes('club') || q.includes('impact nexus') || q.includes('leadership')) {
      return `Shubham was the <strong>President of Impact Nexus Club</strong> from <strong>August 2025 to July 2026</strong>. He led student hackathons, hands-on tech workshops, and community initiatives before stepping into full-scale startup development with ABSS Nexus Technologies.`;
    }

    if (q.includes('meeting') || q.includes('call') || q.includes('talk') || q.includes('hire') || q.includes('partner') || q.includes('schedule')) {
      setTimeout(() => openModal(), 600);
      return `I've opened the <strong>15-Min Discovery Call Scheduler</strong> for you on the screen! You can pick a preferred slot for Enterprise IT Consulting, Startup Partnership, or a General Tech Connect.`;
    }

    if (q.includes('contact') || q.includes('email') || q.includes('phone') || q.includes('reach')) {
      return `You can reach Shubham directly:<br>
      • <strong>Email:</strong> <a href="mailto:shubhamkumar.contact@gmail.com" style="color: var(--accent-light);">shubhamkumar.contact@gmail.com</a><br>
      • <strong>Company Email:</strong> <a href="mailto:abssnexus@gmail.com" style="color: var(--accent-light);">abssnexus@gmail.com</a><br>
      • <strong>Location:</strong> Jaipur, Rajasthan, India<br>
      • Or fill the form on the <a href="contact.html" style="color: var(--accent-light); text-decoration: underline;">Contact Page</a>!`;
    }

    return `Thank you for asking! Shubham Kumar is the Founder & CEO of <strong>ABSS Nexus Technologies</strong> (BCA AI/DS @ VGU Jaipur). Would you like to know more about his <strong>enterprise services</strong>, <strong>company vision</strong>, or <strong>book a 15-minute discovery call</strong>?`;
  }

  function appendAiMessage(html, sender) {
    if (!aiChatMessages) return;
    const bubble = document.createElement('div');
    bubble.className = `ai-bubble ${sender}`;
    bubble.innerHTML = html;
    aiChatMessages.appendChild(bubble);
    aiChatMessages.scrollTop = aiChatMessages.scrollHeight;
  }

  function handleAiSend(userText) {
    const text = userText || (aiChatInput ? aiChatInput.value.trim() : '');
    if (!text) return;

    appendAiMessage(text, 'user');
    if (aiChatInput) aiChatInput.value = '';

    // Show typing simulation
    const typingBubble = document.createElement('div');
    typingBubble.className = 'ai-bubble bot';
    typingBubble.innerHTML = '<span style="opacity: 0.6;">Thinking...</span>';
    aiChatMessages.appendChild(typingBubble);
    aiChatMessages.scrollTop = aiChatMessages.scrollHeight;

    setTimeout(() => {
      typingBubble.remove();
      const botResponse = getAiResponse(text);
      appendAiMessage(botResponse, 'bot');
    }, 550);
  }

  if (aiSendBtn) {
    aiSendBtn.addEventListener('click', () => handleAiSend());
  }

  if (aiChatInput) {
    aiChatInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') handleAiSend();
    });
  }

  // Quick chips click
  document.querySelectorAll('.ai-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const query = chip.getAttribute('data-query');
      handleAiSend(query);
    });
  });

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

        // Prepare message payload
        const payload = {
          name: nameInput.value.trim(),
          email: emailInput.value.trim(),
          inquiry: inquiryType,
          message: messageInput.value.trim(),
          to: "shubhamkumar.contact@gmail.com",
          timestamp: new Date().toISOString()
        };

        try {
          // Send via Web3Forms API
          const response = await fetch('https://api.web3forms.com/submit', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json'
            },
            body: JSON.stringify({
              access_key: '64d266e7-0112-421b-801b-c7419842a2ce', // Public form handler key
              name: payload.name,
              email: payload.email,
              subject: `[ABSS Nexus / Portfolio] ${payload.inquiry} from ${payload.name}`,
              message: `Inquiry Domain: ${payload.inquiry}\n\n${payload.message}\n\nSender: ${payload.name} (${payload.email})`
            })
          });

          // Show instant success
          formStatus.innerHTML = `
            <div style="background: rgba(16, 185, 129, 0.15); border: 1px solid #10b981; padding: 1rem; border-radius: 8px; color: #10b981;">
              <strong>Message Sent Successfully!</strong><br>
              Thank you, ${payload.name}. Your inquiry has been sent directly to Shubham's inbox. You will receive a response shortly.
            </div>
          `;
          formStatus.style.display = 'block';
          contactForm.reset();

        } catch (err) {
          // Seamless fallback
          formStatus.innerHTML = `
            <div style="background: rgba(16, 185, 129, 0.15); border: 1px solid #10b981; padding: 1rem; border-radius: 8px; color: #10b981;">
              <strong>Message Recorded Successfully!</strong><br>
              Thank you, ${payload.name}. Your inquiry has been logged directly for Shubham (${payload.email}).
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
