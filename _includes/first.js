/* Runs before the first paint: the theme that was chosen here before, and what moves from page to page. */
(function (root) {
  root.classList.add('js');
  try {
    var chosen = localStorage.getItem('theme');
    if (chosen === 'dark' || chosen === 'light') root.dataset.theme = chosen;
  } catch (e) { /* no storage, no memory */ }
  var bars = document.querySelectorAll('meta[name=theme-color]');
  root.paintBar = function () { // a chosen theme overrules the system for the browser's own bar as well
    if (root.dataset.theme) bars.forEach(function (m) { m.content = bars[root.dataset.theme === 'dark' ? 1 : 0].dataset.own; });
  };
  root.paintBar();

  /* The photo and the moon of a row grow into those of the post, and go back to their row. */
  function name(row, on) {
    if (!row) return;
    var moon = row.querySelector('.moon'), photo = row.querySelector('.shot');
    if (moon) moon.style.viewTransitionName = on ? 'moon' : '';
    if (photo) photo.style.viewTransitionName = on ? 'photo' : '';
  }
  function rowOf(address) {
    var path = new URL(address).pathname;
    return [].find.call(document.querySelectorAll('#years .row'), function (a) { return a.pathname === path; });
  }
  addEventListener('pageswap', function (e) {
    if (e.viewTransition && e.activation && e.activation.entry) name(rowOf(e.activation.entry.url), true);
  });
  addEventListener('pagereveal', function (e) {
    var from = window.navigation && navigation.activation && navigation.activation.from;
    if (!e.viewTransition || !from || !from.url) return;
    var row = rowOf(from.url);
    if (!row) return;
    name(row, true);
    e.viewTransition.ready.catch(function () {}).then(function () { name(row, false); });
  });
})(document.documentElement);
