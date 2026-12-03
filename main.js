(function () {
  'use strict';

  const root = document.documentElement;
  const themeBtn = document.getElementById('themeToggle');
  const burger = document.getElementById('burger');
  const mobileMenu = document.getElementById('mobileMenu');
  const progressBar = document.getElementById('scrollProgress');
  const toastEl = document.getElementById('toast');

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
    .map((a) => document.querySelector(a.getAttribute('href')))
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

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.getAttribute('data-copy');
      const label = btn.getAttribute('data-copy-msg') || 'Скопировано в буфер обмена';
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
        showToast(label);
      } catch (_) {
        const ta = document.createElement('textarea');
        ta.value = value;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showToast(label);
      }
    });
  });
})();
