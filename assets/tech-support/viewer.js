/* Tech Support document pages: accessible topic list, current-page state and
   a full-screen view for reading the scanned sheets on small screens.
   Works on top of each page's own tsGoPage() paging. */
(function () {
  'use strict';

  /* ── Topic list heading becomes a real button ── */
  var sidebar = document.getElementById('tsDocSidebar');
  var heading = sidebar && sidebar.querySelector('h2');
  var topics = sidebar && sidebar.querySelector('.ts-doc-topics');
  if (heading && topics) {
    var narrow = window.matchMedia('(max-width: 980px)');
    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'ts-topics-btn';
    while (heading.firstChild) toggle.appendChild(heading.firstChild);
    heading.appendChild(toggle);
    heading.removeAttribute('onclick');
    topics.id = topics.id || 'tsDocTopics';
    toggle.setAttribute('aria-controls', topics.id);

    var sync = function () {
      /* On wide screens the list is always shown, so there is nothing to toggle */
      toggle.disabled = !narrow.matches;
      toggle.setAttribute('aria-expanded', String(!narrow.matches || sidebar.classList.contains('open')));
    };
    toggle.addEventListener('click', function () {
      sidebar.classList.toggle('open');
      sync();
    });
    narrow.addEventListener('change', sync);
    sync();

    var active = topics.querySelector('a.active');
    if (active) active.setAttribute('aria-current', 'page');
  }

  /* ── Pager: tell screen readers which page is showing ── */
  var pager = document.querySelector('.ts-doc-pager');
  if (pager) {
    var mark = function () {
      pager.querySelectorAll('button').forEach(function (b) {
        b.setAttribute('aria-label', 'Page ' + b.textContent.trim());
        if (b.classList.contains('current')) b.setAttribute('aria-current', 'page');
        else b.removeAttribute('aria-current');
      });
    };
    pager.addEventListener('click', mark);
    mark();
  }

  /* ── Enlarge the current sheet ── */
  var pages = document.querySelectorAll('.ts-doc-page');
  if (!pages.length || typeof HTMLDialogElement !== 'function') return;

  var dialog = document.createElement('dialog');
  dialog.className = 'ts-zoom';
  dialog.setAttribute('aria-label', 'Enlarged document page');
  dialog.innerHTML =
    '<div class="ts-zoom-bar"><p></p>' +
    '<button type="button" data-zoom="-1" aria-label="Zoom out">−</button>' +
    '<button type="button" data-zoom="1" aria-label="Zoom in">+</button>' +
    '<button type="button" data-close>Close</button></div>' +
    '<div class="ts-zoom-view" tabindex="0" data-lenis-prevent><img alt=""></div>';
  document.body.appendChild(dialog);

  var view = dialog.querySelector('.ts-zoom-view');
  var big = view.querySelector('img');
  var zoomOut = dialog.querySelector('[data-zoom="-1"]');
  var zoomIn = dialog.querySelector('[data-zoom="1"]');
  var STEPS = [1, 1.5, 2, 3, 4];
  var step = 0;
  var opener = null;

  /* Width is a multiple of the screen width; the point in the middle stays put */
  function setStep(next) {
    var x = (view.scrollLeft + view.clientWidth / 2) / (big.offsetWidth || 1);
    var y = (view.scrollTop + view.clientHeight / 2) / (big.offsetHeight || 1);
    step = Math.max(0, Math.min(STEPS.length - 1, next));
    big.style.width = STEPS[step] * 100 + '%';
    view.scrollLeft = x * big.offsetWidth - view.clientWidth / 2;
    view.scrollTop = y * big.offsetHeight - view.clientHeight / 2;
    zoomOut.disabled = step === 0;
    zoomIn.disabled = step === STEPS.length - 1;
  }

  function open(from) {
    var page = document.querySelector('.ts-doc-page.current') || pages[0];
    opener = from;
    big.src = page.currentSrc || page.src;
    big.alt = page.alt;
    dialog.querySelector('p').textContent = page.alt;
    dialog.showModal();
    /* Phones start at twice the screen width, where the small print is readable */
    setStep(window.innerWidth <= 980 ? 2 : 0);
    view.scrollLeft = 0;
    view.scrollTop = 0;
    view.focus();
  }

  dialog.addEventListener('click', function (e) {
    var zoom = e.target.closest('[data-zoom]');
    if (zoom) setStep(step + Number(zoom.dataset.zoom));
    else if (e.target.closest('[data-close]')) dialog.close();
  });
  dialog.addEventListener('close', function () {
    if (opener) opener.focus({ preventScroll: true });
  });

  /* ── PDF-style reader: toolbar on top, all sheets in one scrolling frame ── */
  var main = pages[0].parentElement;
  var reader = document.createElement('div');
  reader.className = 'ts-reader';
  reader.innerHTML =
    '<div class="ts-bar">' +
      '<div class="ts-bar-group">' +
        '<button type="button" data-go="-1" aria-label="Previous page">‹</button>' +
        '<span class="ts-count" aria-live="polite"></span>' +
        '<button type="button" data-go="1" aria-label="Next page">›</button>' +
      '</div>' +
      '<div class="ts-bar-group">' +
        '<button type="button" data-size="-1" aria-label="Zoom out">−</button>' +
        '<span class="ts-percent"></span>' +
        '<button type="button" data-size="1" aria-label="Zoom in">+</button>' +
        '<button type="button" data-fit>Fit page</button>' +
        '<button type="button" data-full>Enlarge</button>' +
      '</div>' +
    '</div>' +
    '<div class="ts-stage" tabindex="0" data-lenis-prevent></div>';
  main.insertBefore(reader, pages[0]);
  var stage = reader.querySelector('.ts-stage');
  pages.forEach(function (page) { page.loading = 'lazy'; stage.appendChild(page); });
  if (pager) pager.remove();

  var count = reader.querySelector('.ts-count');
  var percent = reader.querySelector('.ts-percent');
  var SIZES = [0.5, 0.75, 1, 1.25, 1.5, 2];
  var size = 2;          /* 100% */
  var fit = false;
  var current = 0;

  function baseWidth() { return Math.min(860, stage.clientWidth - (window.innerWidth <= 600 ? 12 : 40)); }

  function layout() {
    /* Fit page sizes every sheet by the frame height, whatever its shape */
    var width = baseWidth() * (fit ? 1 : SIZES[size]);
    stage.classList.toggle('fit', fit);
    stage.style.setProperty('--ts-w', Math.round(width) + 'px');
    stage.style.setProperty('--ts-h', (stage.clientHeight - 32) + 'px');
    percent.textContent = fit ? 'Fit' : Math.round(SIZES[size] * 100) + '%';
    reader.querySelector('[data-size="-1"]').disabled = !fit && size === 0;
    reader.querySelector('[data-size="1"]').disabled = !fit && size === SIZES.length - 1;
  }

  function show(n) {
    current = n;
    count.textContent = 'Page ' + (n + 1) + ' of ' + pages.length;
    reader.querySelector('[data-go="-1"]').disabled = n === 0;
    reader.querySelector('[data-go="1"]').disabled = n === pages.length - 1;
    pages.forEach(function (p, i) { p.classList.toggle('current', i === n); });
  }

  function go(n) {
    n = Math.max(0, Math.min(pages.length - 1, n));
    stage.scrollTop = pages[n].offsetTop - 16;
    show(n);
  }

  /* The sheet crossing the upper third of the frame is the current one */
  stage.addEventListener('scroll', function () {
    var line = stage.scrollTop + stage.clientHeight / 3;
    var n = 0;
    pages.forEach(function (p, i) { if (p.offsetTop <= line) n = i; });
    if (stage.scrollTop + stage.clientHeight >= stage.scrollHeight - 2) n = pages.length - 1;
    if (n !== current) show(n);
  }, { passive: true });

  reader.querySelector('.ts-bar').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.go) { go(current + Number(b.dataset.go)); return; }
    if (b.hasAttribute('data-full')) { open(b); return; }
    var at = current;
    if (b.dataset.size) {
      fit = false;
      size = Math.max(0, Math.min(SIZES.length - 1, size + Number(b.dataset.size)));
    } else {
      fit = true;
    }
    layout();
    go(at);
  });
  pages.forEach(function (page) {
    page.addEventListener('click', function () {
      show([].indexOf.call(pages, page));
      open(reader.querySelector('[data-full]'));
    });
  });

  window.addEventListener('resize', layout);

  var css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = '/assets/tech-support/viewer.css?v=1';
  css.onload = function () { layout(); show(current); };
  document.head.appendChild(css);
})();
