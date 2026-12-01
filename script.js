// RAG-Diary portfolio: small progressive-enhancement script (no dependencies)
(() => {
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  // mobile navigation
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'ปิดเมนู' : 'เปิดเมนู');
    });
    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // The document library runs 2,800px on a phone. Start it collapsed there and open on
  // wider screens; without JS the `open` attribute keeps every row visible.
  const docHalves = document.querySelectorAll('details.doc-half');
  if (docHalves.length) {
    const narrow = window.matchMedia('(max-width: 720px)');
    const syncHalves = () => docHalves.forEach((half) => { half.open = !narrow.matches; });
    syncHalves();
    narrow.addEventListener('change', syncHalves);
  }

  // in-page navigation without touching the address bar.
  // The site is one page, so a menu click should scroll, not append #section to the URL.
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    const id = link.getAttribute('href').slice(1);
    if (!id) return;
    if (link.classList.contains('skip-link')) return; // the skip link must move focus, not just scroll
    link.addEventListener('click', (event) => {
      const target = document.getElementById(id);
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView();
    });
  });

  // reveal on scroll
  const revealTargets = document.querySelectorAll(
    '.section-head, .role-card, .method-card, .shot-card, .diagram, .doc-group, .honest-note, .contact-card, .metric'
  );
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && 'IntersectionObserver' in window) {
    revealTargets.forEach((el) => el.classList.add('reveal'));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          // A jump (an anchor in the nav, or the back button) can land past an element
          // before the observer ever sees it intersect, which would leave it invisible
          // for the rest of the visit. Anything already above the viewport counts as seen.
          const passed = entry.boundingClientRect.bottom < 0;
          if (entry.isIntersecting || passed) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );
    revealTargets.forEach((el) => io.observe(el));
  }

  // diagram lightbox
  const dialog = document.getElementById('lightbox');
  const dialogImg = document.getElementById('lightbox-img');
  if (dialog && dialogImg) {
    document.querySelectorAll('.diagram').forEach((btn) => {
      btn.addEventListener('click', () => {
        const full = btn.getAttribute('data-full');
        const img = btn.querySelector('img');
        if (!full) return;
        dialogImg.src = full;
        dialogImg.alt = img ? img.alt : '';
        dialog.showModal();
      });
    });
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
    const closeBtn = dialog.querySelector('.lightbox-close');
    if (closeBtn) closeBtn.addEventListener('click', () => dialog.close());
  }
})();

// inline PDF reader for the document list
(() => {
  const modal = document.getElementById('pdf-modal');
  const frame = document.getElementById('pdf-modal-frame');
  const title = document.getElementById('pdf-modal-title');
  const external = document.getElementById('pdf-modal-external');
  const close = document.getElementById('pdf-modal-close');
  if (!modal || !frame) return;

  const open = (href, label) => {
    frame.src = href + '#view=FitH';
    title.textContent = label || 'เอกสาร';
    external.href = href;
    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    close.focus();
  };
  const shut = () => {
    modal.classList.remove('is-open');
    frame.src = 'about:blank';
    document.body.style.overflow = '';
  };

  document.querySelectorAll('.doc-link').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      const row = link.closest('.doc-row');
      const code = row ? row.querySelector('.doc-code')?.textContent : '';
      const name = row ? row.querySelector('.doc-name')?.textContent : '';
      open(link.getAttribute('href'), `${code} ${name}`.trim());
    });
  });

  close.addEventListener('click', shut);
  modal.addEventListener('click', (event) => {
    if (event.target === modal) shut();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && modal.classList.contains('is-open')) shut();
  });
})();

// demo credentials: one click copies, the label confirms it worked
(() => {
  const buttons = document.querySelectorAll('[data-copy]');
  if (!buttons.length) return;

  buttons.forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.getAttribute('data-copy') || '';
      const doneLabel = btn.getAttribute('data-copied-label') || 'Copied';
      const original = btn.textContent;
      try {
        await navigator.clipboard.writeText(value);
        btn.textContent = doneLabel;
        btn.disabled = true;
        setTimeout(() => {
          btn.textContent = original;
          btn.disabled = false;
        }, 1800);
      } catch {
        // Clipboard blocked (older browser, no permission): the value is on screen
        // and selectable, so say so instead of pretending the copy happened.
        btn.textContent = btn.getAttribute('data-failed-label') || 'Select the text';
      }
    });
  });
})();
