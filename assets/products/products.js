/* Products page: segment/standard tabs and search. */
(function () {
  var el = function (id) { return document.getElementById(id); };
  var lists = [el('segments'), el('standards')], input = el('query');
  var tabs = [].slice.call(document.querySelectorAll('.switch button'));
  var clean = function (v) { return v.toLowerCase().replace(/ü/g, 'u').replace(/[^a-z0-9]/g, ''); };
  var mode = 0, loading = false;
  var corpus = lists.map(function (list) {
    return [].map.call(list.children, function (n) { return clean(n.textContent); });
  });

  // Part numbers and series names per segment, fetched on first use of the search box.
  function loadIndex() {
    if (loading) return;
    loading = true;
    fetch('/assets/products/search-index.json?v=2')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (index) {
        index.forEach(function (row, i) { corpus[0][i] += '|' + row.split('|').map(clean).join('|'); });
        if (input.value) filter(true);
      })
      .catch(function () { loading = false; });
  }

  function filter(auto) {
    var q = clean(input.value);
    var totals = lists.map(function (list, j) {
      return [].reduce.call(list.children, function (t, node, i) {
        node.hidden = corpus[j][i].indexOf(q) === -1;
        return t + (node.hidden ? 0 : 1);
      }, 0);
    });
    if (auto && !totals[mode] && totals[1 - mode]) mode = 1 - mode;
    lists.forEach(function (list, j) {
      list.hidden = j !== mode;
      tabs[j].setAttribute('aria-pressed', String(j === mode));
    });
    var n = totals[mode];
    el('qty').textContent = n + ' ' + (mode ? 'standard' : 'segment') + (n === 1 ? '' : 's');
    el('empty').hidden = !!n;
    el('message').textContent = totals[1 - mode]
      ? 'Matches are available under ' + tabs[1 - mode].textContent + '.'
      : 'No matches found. Try a shorter name or part number.';
  }

  tabs.forEach(function (b) {
    b.addEventListener('click', function () { mode = Number(b.getAttribute('data-mode')); filter(false); });
  });
  input.addEventListener('focus', loadIndex);
  input.addEventListener('input', function () { loadIndex(); filter(true); });
  document.querySelector('.pr .reset').addEventListener('click', function () { input.value = ''; filter(false); input.focus(); });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault(); input.focus(); input.scrollIntoView({ block: 'center' });
    }
  });
  if (new URLSearchParams(location.search).get('view') === 'standard') mode = 1;
  filter(false);
})();
