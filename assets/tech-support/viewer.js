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

  var button = document.createElement('button');
  button.type = 'button';
  button.className = 'ts-zoom-open';
  button.textContent = 'Enlarge page';
  button.addEventListener('click', function () { open(button); });
  pages[pages.length - 1].insertAdjacentElement('afterend', button);
  pages.forEach(function (page) {
    page.addEventListener('click', function () { open(button); });
  });
})();
