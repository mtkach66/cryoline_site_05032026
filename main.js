(function () {
  'use strict';

  window.TC_CONFIG = window.TC_CONFIG || {
    ymId: 114867903,
    leadEndpoint: 'https://api.techno-core.pro/lead'
  };

  // ── UTM PERSISTENCE ────────────────────────────────────────────────────
  const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  function saveCurrentUtm() {
    try {
      const params = new URLSearchParams(window.location.search);
      const found = {};
      UTM_KEYS.forEach((k) => {
        const val = params.get(k);
        if (val && !val.includes('{') && !val.includes('}')) {
          found[k] = val;
        }
      });
      if (Object.keys(found).length > 0) {
        sessionStorage.setItem('tc_utm', JSON.stringify(found));
      }
    } catch (_) {}
  }

  function getSavedUtm() {
    try {
      const raw = sessionStorage.getItem('tc_utm');
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  saveCurrentUtm();

  const root = document.documentElement;
  const themeBtn = document.getElementById('themeToggle');
  const burger = document.getElementById('burger');
  const mobileMenu = document.getElementById('mobileMenu');
  const progressBar = document.getElementById('scrollProgress');
  const toastEl = document.getElementById('toast');

  function trackGoal(name, params) {
    try {
      if (window.TC_CONFIG.ymId && typeof window.ym === 'function') {
        window.ym(window.TC_CONFIG.ymId, 'reachGoal', name, params || {});
      }
    } catch (_) {}
  }

  // ── THEME TOGGLE ───────────────────────────────────────────────────────
  function getEffectiveTheme() {
    const explicit = root.getAttribute('data-theme');
    if (explicit === 'dark' || explicit === 'light') return explicit;
    const isMobileDark =
      window.matchMedia('(max-width: 768px) and (prefers-color-scheme: dark)').matches;
    return isMobileDark ? 'dark' : 'light';
  }

  const savedTheme = localStorage.getItem('tc_theme');
  if (savedTheme === 'dark' || savedTheme === 'light') {
    root.setAttribute('data-theme', savedTheme);
  }

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = getEffectiveTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      localStorage.setItem('tc_theme', next);
    });
  }

  // ── MOBILE MENU ────────────────────────────────────────────────────────
  function closeMenu() {
    if (!mobileMenu || !burger) return;
    mobileMenu.classList.remove('open');
    burger.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
  }

  if (burger && mobileMenu) {
    burger.addEventListener('click', () => {
      const isOpen = mobileMenu.classList.toggle('open');
      burger.classList.toggle('open', isOpen);
      burger.setAttribute('aria-expanded', String(isOpen));
    });

    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });
  }

  // ── SCROLL PROGRESS & ACTIVE NAV LINK ──────────────────────────────────
  function updateProgress() {
    if (!progressBar) return;
    const doc = document.documentElement;
    const maxScroll = doc.scrollHeight - window.innerHeight;
    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    progressBar.style.transform = `scaleX(${ratio})`;
  }

  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress, { passive: true });
  updateProgress();

  const navLinks = Array.from(document.querySelectorAll('.nav-links a'));
  const observedSections = navLinks
    .map((a) => {
      const href = a.getAttribute('href') || '';
      return href.startsWith('#') ? document.querySelector(href) : null;
    })
    .filter(Boolean);

  if (observedSections.length > 0 && 'IntersectionObserver' in window) {
    const navObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = '#' + entry.target.id;
            navLinks.forEach((link) => {
              link.classList.toggle('active', link.getAttribute('href') === id);
            });
          }
        });
      },
      { rootMargin: '-30% 0px -55% 0px', threshold: 0 }
    );
    observedSections.forEach((sec) => navObs.observe(sec));
  }

  // ── REVEAL ANIMATION WITH STAGGER ──────────────────────────────────────
  const revealItems = Array.from(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window) {
    const revealObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            revealObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );

    revealItems.forEach((el, idx) => {
      if (!el.style.getPropertyValue('--reveal-delay')) {
        el.style.setProperty('--reveal-delay', `${(idx % 4) * 55}ms`);
      }
      revealObs.observe(el);
    });
  } else {
    revealItems.forEach((el) => el.classList.add('visible'));
  }

  // ── PROJECTS ACCORDION & TABS ──────────────────────────────────────────
  document.querySelectorAll('.project-row').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.project-item');
      if (!item) return;
      const isOpen = item.classList.contains('open');

      document.querySelectorAll('.project-item.open').forEach((other) => {
        other.classList.remove('open');
        const otherBtn = other.querySelector('.project-row');
        if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
      });

      if (!isOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  document.querySelectorAll('.exp-tab').forEach((tabBtn) => {
    tabBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const item = tabBtn.closest('.project-item');
      const targetKey = tabBtn.getAttribute('data-tab');
      if (!item || !targetKey) return;

      item.querySelectorAll('.exp-tab').forEach((t) => t.classList.remove('active'));
      tabBtn.classList.add('active');

      item.querySelectorAll('.exp-pane').forEach((pane) => {
        pane.classList.toggle('active', pane.getAttribute('data-pane') === targetKey);
      });
    });
  });

  // ── FAQ ACCORDION ──────────────────────────────────────────────────────
  document.querySelectorAll('.faq-q').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      if (!item) return;
      const isOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item.open').forEach((other) => {
        other.classList.remove('open');
        const otherBtn = other.querySelector('.faq-q');
        if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
      });
      if (!isOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  // ── LIGHTBOX WITH GALLERY NAVIGATION ───────────────────────────────────
  const lightbox = document.getElementById('lightbox');
  const lbStage = document.getElementById('lightboxStage');
  const lbCaption = document.getElementById('lightboxCaption');
  const lbPrev = document.getElementById('lightboxPrev');
  const lbNext = document.getElementById('lightboxNext');
  const lbClose = document.getElementById('lightboxClose');

  let galleryItems = [];
  let galleryIdx = 0;

  function renderGalleryItem() {
    if (!lbStage || !galleryItems[galleryIdx]) return;
    const item = galleryItems[galleryIdx];
    const fullWebp = item.getAttribute('data-full-webp');
    const fullJpg = item.getAttribute('data-full-jpg');
    const title = item.getAttribute('data-title') || '';

    lbStage.innerHTML = '';
    const picture = document.createElement('picture');
    if (fullWebp) {
      const source = document.createElement('source');
      source.srcset = fullWebp;
      source.type = 'image/webp';
      picture.appendChild(source);
    }
    const img = document.createElement('img');
    img.src = fullJpg || fullWebp || '';
    img.alt = title;
    picture.appendChild(img);
    lbStage.appendChild(picture);

    if (lbCaption) {
      lbCaption.textContent = `${title} (${galleryIdx + 1} / ${galleryItems.length})`;
    }
  }

  function openLightbox(thumb) {
    if (!lightbox) return;
    const pane = thumb.closest('.exp-pane') || document;
    galleryItems = Array.from(pane.querySelectorAll('.hmi-thumb'));
    galleryIdx = Math.max(0, galleryItems.indexOf(thumb));
    renderGalleryItem();
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
  }

  function stepLightbox(delta) {
    if (!galleryItems.length) return;
    galleryIdx = (galleryIdx + delta + galleryItems.length) % galleryItems.length;
    renderGalleryItem();
  }

  document.querySelectorAll('.hmi-thumb').forEach((thumb) => {
    thumb.addEventListener('click', () => openLightbox(thumb));
    thumb.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLightbox(thumb);
      }
    });
  });

  if (lbPrev) lbPrev.addEventListener('click', () => stepLightbox(-1));
  if (lbNext) lbNext.addEventListener('click', () => stepLightbox(1));
  if (lbClose) lbClose.addEventListener('click', closeLightbox);

  if (lightbox) {
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (!lightbox || !lightbox.classList.contains('open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') stepLightbox(-1);
    if (e.key === 'ArrowRight') stepLightbox(1);
  });

  // ── CLIPBOARD COPY + TOAST ─────────────────────────────────────────────
  let toastTimer = null;
  function showToast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
  }

  async function copyText(value) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = value;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    }
  }

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.getAttribute('data-copy');
      const label = btn.getAttribute('data-copy-msg') || 'Скопировано в буфер обмена';
      const goal = btn.getAttribute('data-goal');
      if (!value) return;
      await copyText(value);
      showToast(label);
      if (goal) trackGoal(goal);
    });
  });

  // ── ANALYTICS GOALS ────────────────────────────────────────────────────
  function bindAnalyticsLinks(scope) {
    const rootEl = scope || document;
    rootEl.querySelectorAll('a[href^="tel:"]').forEach((a) => {
      a.addEventListener('click', () => trackGoal('click_phone'));
    });
    rootEl.querySelectorAll('a[href^="mailto:"]').forEach((a) => {
      a.addEventListener('click', () => trackGoal('click_email'));
    });
    rootEl.querySelectorAll('a[href*="max.ru"]').forEach((a) => {
      a.addEventListener('click', () => trackGoal('click_max'));
    });
  }

  bindAnalyticsLinks(document);

  // ── LEAD FORM ──────────────────────────────────────────────────────────
  function ensureHoneypot(form) {
    if (form.querySelector('[name="website"]')) return;
    const hp = document.createElement('input');
    hp.type = 'text';
    hp.name = 'website';
    hp.className = 'tc-hp';
    hp.tabIndex = -1;
    hp.autocomplete = 'off';
    hp.setAttribute('aria-hidden', 'true');
    form.appendChild(hp);
  }

  function bindLeadForm(form) {
    if (!form || form.dataset.tcBound === '1') return;
    form.dataset.tcBound = '1';
    ensureHoneypot(form);

    const statusBox = form.querySelector('.form-status');
    const submitBtn = form.querySelector('button[type="submit"]');

    function setStatus(html, isError) {
      if (!statusBox) return;
      statusBox.innerHTML = html;
      statusBox.classList.toggle('error', Boolean(isError));
      statusBox.classList.add('visible');
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nameVal = (form.querySelector('[name="name"]')?.value || '').trim();
      const contactVal = (form.querySelector('[name="contact"]')?.value || '').trim();
      const platformVal = (form.querySelector('[name="platform"]')?.value || '').trim();
      const messageVal = (form.querySelector('[name="message"]')?.value || '').trim();
      const consent = form.querySelector('[name="consent"]');

      if (!contactVal || !messageVal) {
        setStatus('Укажите телефон или email и кратко опишите задачу.', true);
        return;
      }
      if (consent && !consent.checked) {
        setStatus('Подтвердите согласие на обработку персональных данных.', true);
        return;
      }

      const summary = [
        `Заявка с сайта techno-core.pro (${form.getAttribute('data-page') || 'Главная'})`,
        `Имя / компания: ${nameVal || 'не указано'}`,
        `Контакт: ${contactVal}`,
        `Платформа ПЛК: ${platformVal || 'не выбрана'}`,
        `Задача: ${messageVal}`
      ].join('\n');

      if (window.TC_CONFIG.leadEndpoint) {
        if (submitBtn) submitBtn.disabled = true;
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timerId = controller ? setTimeout(() => controller.abort(), 12000) : null;
        try {
          const websiteVal = (form.querySelector('[name="website"]')?.value || '').trim();
          const resp = await fetch(window.TC_CONFIG.leadEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller ? controller.signal : undefined,
            body: JSON.stringify({
              name: nameVal,
              contact: contactVal,
              platform: platformVal,
              message: messageVal,
              page: window.location.href,
              pageTitle: form.getAttribute('data-page') || document.title,
              utm: getSavedUtm(),
              website: websiteVal
            })
          });
          if (!resp.ok) throw new Error('HTTP ' + resp.status);
          trackGoal('form_submit');
          form.reset();
          setStatus('Заявка отправлена. Ответим в рабочее время по указанному контакту.', false);
          return;
        } catch (_) {
          // Fallback to mailto + copy below
        } finally {
          if (timerId) clearTimeout(timerId);
          if (submitBtn) submitBtn.disabled = false;
        }
      }

      await copyText(summary);
      trackGoal('form_submit');

      const subject = encodeURIComponent(`Заявка на проект ПЛК — ${platformVal || 'ТЕХНО.Core'}`);
      const body = encodeURIComponent(summary);
      const mailHref = `mailto:tretyakov@m8082848.ru?subject=${subject}&body=${body}`;

      setStatus(
        `Текст заявки скопирован в буфер обмена. ` +
          `<a href="${mailHref}" style="color:var(--accent);text-decoration:underline;">Открыть в почте</a> ` +
          `или <a href="https://max.ru/id660405199942_biz" target="_blank" rel="noopener" style="color:var(--accent);text-decoration:underline;">отправить в MAX</a>.`,
        false
      );

      const anchor = document.createElement('a');
      anchor.href = mailHref;
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    });
  }

  document.querySelectorAll('.lead-form').forEach(bindLeadForm);

  // ── FLOATING LEAD WIDGET (EMAIL + MAX) ─────────────────────────────────
  function detectDefaultPlatform() {
    const p = window.location.pathname || '/';
    if (p.includes('migration-siemens')) return 'Перенос с Siemens';
    if (p.includes('regul-astra-ide')) return 'Regul / Astra.IDE';
    if (p.includes('siemens-tia-portal')) return 'Siemens TIA Portal';
    if (p.includes('codesys-owen-ekf')) return 'Codesys 3.5 / ОВЕН / EKF';
    if (p.includes('plc-recovery')) return 'Восстановление без исходников';
    if (p.includes('hmi-scada') || p.includes('eplan-schemes')) return 'HMI / SCADA / EPLAN';
    return 'Перенос с Siemens';
  }

  function mountLeadWidget() {
    if (!document.body || document.getElementById('tcChatFab')) return;

    const fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'tcChatFab';
    fab.className = 'tc-chat-fab';
    fab.setAttribute('aria-expanded', 'false');
    fab.setAttribute('aria-controls', 'tcChatPanel');
    fab.innerHTML =
      '<span class="tc-chat-fab-dot" aria-hidden="true"></span>' +
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>' +
      '</svg>' +
      '<span>Написать инженеру</span>';

    const panel = document.createElement('aside');
    panel.id = 'tcChatPanel';
    panel.className = 'tc-chat-panel';
    panel.setAttribute('aria-hidden', 'true');
    panel.setAttribute('aria-label', 'Форма обратной связи');

    const pageLabel = `Виджет — ${document.title || 'Главная'}`;
    panel.innerHTML =
      '<div class="tc-chat-head">' +
        '<div>' +
          '<div class="tc-chat-title">Связаться с инженером</div>' +
          '<div class="tc-chat-sub">Заявка сразу придёт на почту и в MAX</div>' +
        '</div>' +
        '<button type="button" class="tc-chat-close" aria-label="Закрыть форму">&times;</button>' +
      '</div>' +
      '<div class="tc-chat-body">' +
        `<form class="lead-form" data-page="${pageLabel.replace(/"/g, '&quot;')}" novalidate>` +
          '<div class="form-grid">' +
            '<div class="form-field">' +
              '<label for="tcWidgetName">Имя / предприятие</label>' +
              '<input id="tcWidgetName" name="name" type="text" placeholder="Например, Иван, главный инженер">' +
            '</div>' +
            '<div class="form-field">' +
              '<label for="tcWidgetContact">Телефон или Email</label>' +
              '<input id="tcWidgetContact" name="contact" type="text" required placeholder="+7 ... или почта">' +
            '</div>' +
            '<div class="form-field">' +
              '<label for="tcWidgetPlatform">Платформа ПЛК</label>' +
              '<select id="tcWidgetPlatform" name="platform">' +
                '<option value="Перенос с Siemens">Перенос с Siemens (STEP 7 / TIA Portal)</option>' +
                '<option value="Regul / Astra.IDE">Regul RX (Astra.IDE)</option>' +
                '<option value="Siemens TIA Portal">Siemens TIA Portal / STEP 7</option>' +
                '<option value="Codesys 3.5 / ОВЕН / EKF">Codesys 3.5 / ОВЕН / EKF PRO-Logic</option>' +
                '<option value="Восстановление без исходников">Восстановление алгоритма без исходников</option>' +
                '<option value="HMI / SCADA / EPLAN">HMI / SCADA или схемы EPLAN P8</option>' +
              '</select>' +
            '</div>' +
            '<div class="form-field">' +
              '<label for="tcWidgetMessage">Краткое описание задачи</label>' +
              '<textarea id="tcWidgetMessage" name="message" required placeholder="Модель контроллера, что нужно разработать или перенести"></textarea>' +
            '</div>' +
          '</div>' +
          '<label class="form-checkbox">' +
            '<input type="checkbox" name="consent" checked>' +
            '<span>Согласен с <a href="/privacy/">политикой обработки персональных данных</a></span>' +
          '</label>' +
          '<div class="form-actions">' +
            '<button type="submit" class="btn-primary">Отправить заявку</button>' +
          '</div>' +
          '<div class="form-status" aria-live="polite"></div>' +
        '</form>' +
      '</div>' +
      '<div class="tc-chat-foot">' +
        '<span>Прямая связь:</span>' +
        '<a href="https://max.ru/id660405199942_biz" target="_blank" rel="noopener">MAX</a>' +
        '<a href="mailto:tretyakov@m8082848.ru">tretyakov@m8082848.ru</a>' +
        '<a href="tel:+79222094545">+7 (922) 209-45-45</a>' +
      '</div>';

    document.body.appendChild(fab);
    document.body.appendChild(panel);

    const platformSelect = panel.querySelector('#tcWidgetPlatform');
    if (platformSelect) platformSelect.value = detectDefaultPlatform();

    const closeBtn = panel.querySelector('.tc-chat-close');
    const widgetForm = panel.querySelector('.lead-form');
    bindAnalyticsLinks(panel);
    bindLeadForm(widgetForm);

    function setOpen(next) {
      panel.classList.toggle('open', next);
      panel.setAttribute('aria-hidden', String(!next));
      fab.setAttribute('aria-expanded', String(next));
      if (next) {
        const contactInput = panel.querySelector('[name="contact"]');
        if (contactInput) setTimeout(() => contactInput.focus(), 60);
      }
    }

    fab.addEventListener('click', (e) => {
      e.stopPropagation();
      setOpen(!panel.classList.contains('open'));
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', () => setOpen(false));
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && panel.classList.contains('open')) {
        setOpen(false);
      }
    });

    document.addEventListener('click', (e) => {
      if (!panel.classList.contains('open')) return;
      if (!panel.contains(e.target) && !fab.contains(e.target)) {
        setOpen(false);
      }
    });
  }

  mountLeadWidget();

  // ── COOKIE NOTICE ──────────────────────────────────────────────────────
  const cookieBar = document.getElementById('cookieBar');
  const cookieBtn = document.getElementById('cookieAccept');
  if (cookieBar && !localStorage.getItem('tc_cookies_ok')) {
    cookieBar.classList.add('visible');
    if (cookieBtn) {
      cookieBtn.addEventListener('click', () => {
        localStorage.setItem('tc_cookies_ok', '1');
        cookieBar.classList.remove('visible');
      });
    }
  }
})();
