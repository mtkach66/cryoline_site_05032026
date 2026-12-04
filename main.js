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
        if (val) found[k] = val;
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
  document.querySelectorAll('a[href^="tel:"]').forEach((a) => {
    a.addEventListener('click', () => trackGoal('click_phone'));
  });
  document.querySelectorAll('a[href^="mailto:"]').forEach((a) => {
    a.addEventListener('click', () => trackGoal('click_email'));
  });
  document.querySelectorAll('a[href*="max.ru"]').forEach((a) => {
    a.addEventListener('click', () => trackGoal('click_max'));
  });

  const prevJivoOpen = window.jivo_onOpen;
  window.jivo_onOpen = function () {
    trackGoal('jivo_open');
    if (typeof prevJivoOpen === 'function') prevJivoOpen();
  };

  // ── LEAD FORM ──────────────────────────────────────────────────────────
  document.querySelectorAll('.lead-form').forEach((form) => {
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
  });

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
