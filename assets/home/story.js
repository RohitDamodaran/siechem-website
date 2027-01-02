// "Our Story" photo gallery on the Home page
(function () {
  var root = document.querySelector('.sc-story');
  if (!root) return;
  var photos = root.querySelectorAll('.shot img');
  var box = root.querySelector('dialog');
  var large = box.querySelector('img');
  var buttons = box.querySelectorAll('button');
  var index = 0, start = 0;
  function show(n) {
    index = (n + photos.length) % photos.length;
    large.src = photos[index].src;
    large.alt = photos[index].alt;
    box.querySelector('.count').textContent = (index + 1) + ' / ' + photos.length;
    box.querySelector('.caption').textContent = large.alt;
  }
  Array.prototype.forEach.call(photos, function (img, i) {
    img.parentElement.addEventListener('click', function () { show(i); box.showModal(); });
  });
  buttons[0].addEventListener('click', function () { box.close(); });
  buttons[1].addEventListener('click', function () { show(index - 1); });
  buttons[2].addEventListener('click', function () { show(index + 1); });
  box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
  box.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') show(index - 1);
    if (e.key === 'ArrowRight') show(index + 1);
  });
  large.addEventListener('touchstart', function (e) { start = e.touches[0].clientX; }, { passive: true });
  large.addEventListener('touchend', function (e) {
    var d = start - e.changedTouches[0].clientX;
    if (Math.abs(d) > 45) show(index + (d > 0 ? 1 : -1));
  }, { passive: true });
})();
