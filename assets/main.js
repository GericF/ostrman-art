/* ==========================================================================
   Ostrman Art - main.js
   Vanilla JS, bez biblioteka. Samo dvije stvari:
   1. mobilni izbornik (hamburger)
   2. "Prikaži sve izložbe" na početnoj
   3. kopiranje e-mail adrese (gumbi s data-copy)
   Koristi delegiranje događaja, pa radi neovisno o tome kad se skripta učita.
   ========================================================================== */
(function () {
  'use strict';

  /* Kopira tekst u međuspremnik; rezerva za starije preglednike */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () { return fallbackCopy(text); });
    }
    return fallbackCopy(text);
  }

  function fallbackCopy(text) {
    var field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.className = 'visually-hidden';
    document.body.appendChild(field);
    field.select();
    document.execCommand('copy');
    document.body.removeChild(field);
    return Promise.resolve();
  }

  document.addEventListener('click', function (event) {

    /* 1. Mobilni izbornik --------------------------------------------- */
    var toggle = event.target.closest('[data-nav-toggle]');
    if (toggle) {
      var header = toggle.closest('.site-header');
      var isOpen = header.classList.toggle('nav-open');
      toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      toggle.setAttribute('aria-label', isOpen ? toggle.dataset.labelClose : toggle.dataset.labelOpen);
      return;
    }

    /* Klik na link u otvorenom izborniku zatvara izbornik */
    var navLink = event.target.closest('.nav-open .site-nav a');
    if (navLink) {
      var openHeader = navLink.closest('.site-header');
      var openToggle = openHeader.querySelector('[data-nav-toggle]');
      openHeader.classList.remove('nav-open');
      openToggle.setAttribute('aria-expanded', 'false');
      openToggle.setAttribute('aria-label', openToggle.dataset.labelOpen);
    }

    /* 3. Kopiranje e-mail adrese ------------------------------------- */
    var copyBtn = event.target.closest('[data-copy]');
    if (copyBtn) {
      copyText(copyBtn.dataset.copy).then(function () {
        var status = copyBtn.querySelector('.copy-btn__status');
        copyBtn.classList.add('is-copied');
        status.textContent = copyBtn.dataset.labelCopied;
        clearTimeout(copyBtn.copyTimer);
        copyBtn.copyTimer = setTimeout(function () {
          copyBtn.classList.remove('is-copied');
          status.textContent = '';
        }, 2000);
      });
      return;
    }

    /* 2. Prikaži sve izložbe / Prikaži manje -------------------------- */
    var exToggle = event.target.closest('[data-exhibitions-toggle]');
    if (exToggle) {
      var target = document.getElementById(exToggle.getAttribute('aria-controls'));
      var expanded = target.classList.toggle('is-expanded');
      exToggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      exToggle.querySelector('[data-label]').textContent =
        expanded ? exToggle.dataset.labelLess : exToggle.dataset.labelMore;
    }
  });

  /* Escape zatvara mobilni izbornik */
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    var openHeader = document.querySelector('.site-header.nav-open');
    if (!openHeader) return;
    var openToggle = openHeader.querySelector('[data-nav-toggle]');
    openHeader.classList.remove('nav-open');
    openToggle.setAttribute('aria-expanded', 'false');
    openToggle.setAttribute('aria-label', openToggle.dataset.labelOpen);
    openToggle.focus();
  });
})();

/* Microsoft Clarity (analitika) - main.js je na svim stranicama, pa i Clarity */
(function (c, l, a, r, i, t, y) {
  c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
  t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
  y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
})(window, document, 'clarity', 'script', 'zzmb6e4jrl');
