/* Strips of pictures. The strip is a scroller, so a finger or a touchpad turns it without any help; this adds buttons, the arrow keys and the position. */
document.querySelectorAll('.slides').forEach(box => {
  const strip = box.querySelector('.strip'), slides = [...strip.children], n = slides.length;
  if (n < 2) return;
  let at = 0, riding = 0, near = false;

  const turn = document.createElement('div'), place = document.createElement('span');
  const [left, right] = document.querySelector('#i-turn').content.cloneNode(true).children;
  const button = (icon, name, by) => {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-label', name); b.append(icon);
    b.addEventListener('click', () => go(at + by));
    return b;
  };
  turn.className = 'turn';
  place.setAttribute('role', 'status');
  turn.append(button(left, '이전 사진', -1), place, button(right, '다음 사진', 1));
  box.append(turn);

  function now(i) {
    at = i;
    place.textContent = `${at + 1} / ${n}`;
    ahead();
  }
  function ahead() { // the neighbours are fetched in advance, so that a turn never shows an empty frame
    if (near) for (const k of [at, at + 1, at + 2, at - 1]) slides[(k + n) % n].querySelector('img').loading = 'eager';
  }
  new IntersectionObserver((seen, io) => {
    if (seen.some(x => x.isIntersecting)) { near = true; ahead(); io.disconnect(); }
  }, { rootMargin: '600px 0px' }).observe(box);
  function go(i) {
    const far = i < 0 || i >= n || Math.abs(i - at) > 1; // round the end, or a leap: no long ride past every picture
    now((i + n) % n);
    riding = performance.now() + 700;
    strip.scrollTo({ left: at * strip.clientWidth, behavior: far || calm.matches ? 'instant' : 'smooth' });
  }

  // turned by hand: the picture that fills the strip is the current one
  const io = new IntersectionObserver(seen => {
    if (performance.now() < riding) return;
    for (const s of seen) if (s.intersectionRatio > .6) now(slides.indexOf(s.target));
  }, { root: strip, threshold: .61 });
  slides.forEach(s => io.observe(s));

  strip.tabIndex = 0;
  strip.setAttribute('role', 'group');
  strip.setAttribute('aria-label', `사진 ${n}장. 왼쪽과 오른쪽 화살표 키로 넘깁니다`);
  box.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault(); go(to);
  });
  new ResizeObserver(() => { riding = performance.now() + 200; strip.scrollTo({ left: at * strip.clientWidth, behavior: 'instant' }); }).observe(strip);
  now(0);
});
