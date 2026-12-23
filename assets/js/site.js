/* Every page: the theme button, the large moon of a post, and the end of the old service worker. */
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const night = matchMedia('(prefers-color-scheme: dark)');
const isDark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : night.matches; };
const onTheme = []; // what has to be drawn again when the theme changes

const MoonMap = typeof Moon === 'object' && {
  ready: false,
  src: '/assets/img/moon-map.webp',
  load() { return this.wait || (this.wait = Moon.load(this.src).then(() => { this.ready = true; })); },
  // full relief at the quarters, none under flat light: near full moon it would saw into the limb
  relief: e => 1.6 * Math.abs(Math.sin(e * Math.PI / 180)) ** 1.5,
};

/* the theme */
document.querySelector('.theme').addEventListener('click', () => {
  const t = isDark() ? 'light' : 'dark';
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem('theme', t); } catch (e) { /* it lasts for this page then */ }
  document.documentElement.paintBar();
  onTheme.forEach(f => f());
});
night.addEventListener('change', () => onTheme.forEach(f => f()));
addEventListener('pageshow', e => { // a page that comes back from memory may have missed a change of theme
  if (!e.persisted) return;
  let t; try { t = localStorage.getItem('theme'); } catch (x) { return; }
  if (t && t !== document.documentElement.dataset.theme) { document.documentElement.dataset.theme = t; document.documentElement.paintBar(); onTheme.forEach(f => f()); }
});

/* the moon of the day a post was written */
document.querySelectorAll('.disc').forEach(box => {
  const canvas = box.querySelector('canvas'), e = +box.dataset.moon;
  if (!MoonMap) return;
  const draw = () => {
    if (!box.offsetParent) return; // a narrow window shows the small one instead
    MoonMap.load().then(() => {
      const dark = isDark(), relief = MoonMap.relief(e);
      Moon.draw(canvas, e, dark ? { tint: [238, 243, 248], earthshine: .1, gain: 1.75, relief } : { tint: [250, 251, 252], earthshine: .2, gain: 1.56, relief });
      if (!dark) { // the fine ring of the small moons, so that a full moon keeps its edge on the light page
        const c = canvas.getContext('2d'), W = canvas.width;
        c.lineWidth = W / 480 * 1.25; c.strokeStyle = 'rgba(47,61,70,.55)';
        c.beginPath(); c.arc(W / 2, W / 2, W * 317 / 640 - c.lineWidth / 2, 0, 7); c.stroke();
      }
      box.classList.add('ready');
    });
  };
  draw();
  onTheme.push(draw);
  matchMedia('(max-width:899px)').addEventListener('change', draw);
});

/* The site before this one kept its pages in a service worker cache. /sw.min.js clears that; this asks the browser to look at it now. */
if (navigator.serviceWorker && navigator.serviceWorker.controller) {
  navigator.serviceWorker.getRegistrations().then(all => all.forEach(r => r.update().catch(() => {})), () => {});
}
