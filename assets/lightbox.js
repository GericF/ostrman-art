/* ==========================================================================
   Ostrman Art - lightbox.js
   Vanilla JS, bez biblioteka. Povećani prikaz slika u galeriji.

   Radi na svakoj listi s atributom data-lightbox-group: svaki link
   s data-lightbox-item otvara se u lightboxu (href = velika slika,
   data-caption = opis). Bez JavaScripta link samo otvori sliku.

   Upravljanje: strelice lijevo/desno, Esc, klik izvan slike,
   na mobitelu povlačenje prstom lijevo/desno.
   ========================================================================== */
(function () {
  'use strict';

  var box, img, caption, counter, btnPrev, btnNext, btnClose;
  var items = [];
  var index = 0;
  var lastFocus = null;
  var touchX = null;

  var ICONS = {
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>',
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"></path></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"></path></svg>'
  };

  function build(labels) {
    box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', labels.dialog);
    box.innerHTML =
      '<div class="lightbox__top">' +
        '<span class="lightbox__counter" aria-live="polite"></span>' +
        '<button class="lightbox__btn lightbox__btn--close" type="button" aria-label="' + labels.close + '">' + ICONS.close + '</button>' +
      '</div>' +
      '<div class="lightbox__stage">' +
        '<button class="lightbox__btn lightbox__btn--prev" type="button" aria-label="' + labels.prev + '">' + ICONS.prev + '</button>' +
        '<img class="lightbox__img" alt="">' +
        '<button class="lightbox__btn lightbox__btn--next" type="button" aria-label="' + labels.next + '">' + ICONS.next + '</button>' +
      '</div>' +
      '<p class="lightbox__caption"></p>';
    document.body.appendChild(box);

    img = box.querySelector('.lightbox__img');
    caption = box.querySelector('.lightbox__caption');
    counter = box.querySelector('.lightbox__counter');
    btnPrev = box.querySelector('.lightbox__btn--prev');
    btnNext = box.querySelector('.lightbox__btn--next');
    btnClose = box.querySelector('.lightbox__btn--close');

    btnClose.addEventListener('click', close);
    btnPrev.addEventListener('click', function () { show(index - 1); });
    btnNext.addEventListener('click', function () { show(index + 1); });

    // Klik na tamnu pozadinu (ne na sliku ni gumb) zatvara
    box.addEventListener('click', function (event) {
      if (event.target === box || event.target.classList.contains('lightbox__stage')) close();
    });

    img.addEventListener('load', function () { img.classList.remove('is-loading'); });

    // Povlačenje prstom
    box.addEventListener('touchstart', function (event) {
      touchX = event.touches.length === 1 ? event.touches[0].clientX : null;
    }, {passive: true});
    box.addEventListener('touchend', function (event) {
      if (touchX === null) return;
      var dx = event.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(dx) > 48) show(index + (dx < 0 ? 1 : -1));
    });
  }

  function preload(i) {
    if (items[i]) { var p = new Image(); p.src = items[i].href; }
  }

  function show(i) {
    if (i < 0 || i >= items.length) return;
    index = i;
    var link = items[i];
    var thumb = link.querySelector('img');
    if (img.getAttribute('src') !== link.href) {
      img.classList.add('is-loading');
      img.src = link.href;
    }
    img.alt = thumb ? thumb.alt : '';
    caption.textContent = link.dataset.caption || '';
    counter.textContent = (i + 1) + ' / ' + items.length;
    btnPrev.hidden = i === 0;
    btnNext.hidden = i === items.length - 1;
    preload(i + 1);
    preload(i - 1);
  }

  function open(link) {
    var group = link.closest('[data-lightbox-group]');
    if (!box) {
      build({
        close: group.dataset.labelClose || 'Close',
        prev: group.dataset.labelPrev || 'Previous',
        next: group.dataset.labelNext || 'Next',
        dialog: group.dataset.labelDialog || 'Image'
      });
    }
    items = Array.prototype.slice.call(group.querySelectorAll('[data-lightbox-item]'));
    lastFocus = link;
    show(items.indexOf(link));
    document.documentElement.classList.add('lightbox-open');
    box.classList.add('is-open');
    btnClose.focus();
  }

  function close() {
    if (!box || !box.classList.contains('is-open')) return;
    box.classList.remove('is-open');
    document.documentElement.classList.remove('lightbox-open');
    if (lastFocus) lastFocus.focus();
  }

  document.addEventListener('click', function (event) {
    var link = event.target.closest('[data-lightbox-item]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    open(link);
  });

  document.addEventListener('keydown', function (event) {
    if (!box || !box.classList.contains('is-open')) return;
    if (event.key === 'Escape') { close(); }
    else if (event.key === 'ArrowLeft') { show(index - 1); }
    else if (event.key === 'ArrowRight') { show(index + 1); }
    else if (event.key === 'Tab') {
      // Fokus ostaje unutar lightboxa
      var focusable = [btnClose, btnPrev, btnNext].filter(function (b) { return !b.hidden; });
      var pos = focusable.indexOf(document.activeElement);
      event.preventDefault();
      var next = event.shiftKey ? pos - 1 : pos + 1;
      focusable[(next + focusable.length) % focusable.length].focus();
    }
  });
})();
