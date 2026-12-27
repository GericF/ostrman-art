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

/* ==========================================================================
   Privola za kolačiće (Microsoft Clarity Consent API v2)
   Clarity se učitava odmah, ali bez kolačića (u EU je to zadano ponašanje).
   Kolačiće postavlja tek kad posjetitelj klikne "Prihvati".
   Odabir se pamti u pregledniku; "Postavke kolačića" u footeru ga mijenja.
   ========================================================================== */
(function () {
  'use strict';

  var KEY = 'oa-cookie-consent'; // 'granted' | 'denied'
  var lang = (document.documentElement.lang || 'hr').slice(0, 2);

  var TEXT = {
    hr: {
      title: 'Kolačići',
      body: 'Koristimo Microsoft Clarity da vidimo kako posjetitelji koriste stranicu (npr. koje stranice gledaju i gdje klikaju). Za to su potrebni kolačići. Ništa se ne koristi za oglase.',
      more: 'Više o Clarityju',
      accept: 'Prihvati',
      reject: 'Odbij',
      settings: 'Postavke kolačića'
    },
    en: {
      title: 'Cookies',
      body: 'We use Microsoft Clarity to see how visitors use the site (for example which pages they view and where they click). This requires cookies. Nothing is used for advertising.',
      more: 'More about Clarity',
      accept: 'Accept',
      reject: 'Decline',
      settings: 'Cookie settings'
    }
  };
  var T = TEXT[lang] || TEXT.hr;

  function read() {
    try { return window.localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function store(value) {
    try { window.localStorage.setItem(KEY, value); } catch (e) { /* privatni način rada */ }
  }

  function tell(value) {
    if (typeof window.clarity !== 'function') return;
    window.clarity('consentv2', {ad_Storage: 'denied', analytics_Storage: value});
    if (value === 'denied') window.clarity('consent', false); // briše postojeće Clarity kolačiće
  }

  var banner = null;

  function close() {
    if (!banner) return;
    banner.hidden = true;
  }

  function choose(value) {
    store(value);
    tell(value);
    close();
  }

  function open() {
    if (!banner) {
      banner = document.createElement('section');
      banner.className = 'cookie-banner';
      banner.setAttribute('role', 'region');
      banner.setAttribute('aria-label', T.title);
      banner.innerHTML =
        '<p class="cookie-banner__title">' + T.title + '</p>' +
        '<p class="cookie-banner__text">' + T.body + ' ' +
          '<a href="https://learn.microsoft.com/clarity/setup-and-installation/cookie-list" target="_blank" rel="noopener">' + T.more + '</a></p>' +
        '<div class="cookie-banner__actions">' +
          '<button type="button" class="btn btn--secondary btn--small" data-consent="denied">' + T.reject + '</button>' +
          '<button type="button" class="btn btn--primary btn--small" data-consent="granted">' + T.accept + '</button>' +
        '</div>';
      banner.addEventListener('click', function (event) {
        var button = event.target.closest('[data-consent]');
        if (button) choose(button.dataset.consent);
      });
      document.body.appendChild(banner);
    }
    banner.hidden = false;
    var primary = banner.querySelector('[data-consent="granted"]');
    if (primary && document.activeElement && document.activeElement.hasAttribute('data-cookie-settings')) primary.focus();
  }

  // Link "Postavke kolačića" u footeru (dodaje se na svaku stranicu)
  function addSettingsLink() {
    var bottom = document.querySelector('.site-footer__bottom');
    if (!bottom || bottom.querySelector('[data-cookie-settings]')) return;
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'cookie-settings-link';
    button.setAttribute('data-cookie-settings', '');
    button.textContent = T.settings;
    button.addEventListener('click', open);
    bottom.appendChild(button);
  }

  function init() {
    addSettingsLink();
    var saved = read();
    if (saved === 'granted' || saved === 'denied') {
      if (saved === 'granted') tell('granted'); // potvrdi privolu na svakoj stranici
    } else {
      open();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
