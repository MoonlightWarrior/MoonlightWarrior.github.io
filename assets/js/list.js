/* The front page: tonight's moon over the water, the filter and the search. The list itself is in the page already; this only shows and hides rows. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const short = matchMedia('(max-width:699px)');
const years = $('#years'), none = $('#none'), count = $('#count'), field = $('#q'), wipe = $('#wipe'), head = $('#posts'), tally = $('#found'); // tally: without a filter row the number of hits stands where the place stood
const esc = Find.esc;

const posts = $$('.row', years).map(a => {
  const strong = $('strong', a), small = $('small', a), c = $('.c', a);
  return { a, li: a.closest('li'), year: a.closest('.year'), strong, small, c, path: a.pathname, title: strong.textContent, description: small.textContent, cat: c ? c.textContent : '', labels: c ? [c.textContent] : [], text: '',
    moon: { e: +a.dataset.moon, say: $('title', a).textContent } };
});

/* ---------- the moon ----------
   Tonight: today's date in Korea at 21:00, the hour that every date of a post is computed for. On a row it turns to that night, and back. */
const big = $('#moon');
const TONIGHT = (() => {
  const day = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), e = Moon.elongation(new Date(day + 'T21:00:00+09:00'));
  return { e, say: '오늘 밤의 달. ' + Moon.phase(e) };
})();
let angle = TONIGHT.e, shown = TONIGHT, frame = 0, seen = true, back = 0;
function sky(e) { // the canvas lies on the photograph with mix-blend-mode screen, so what is dark on the moon is sky
  if (!MoonMap.ready) return;
  const s = Math.round(big.clientWidth * Math.min(3, Math.max(2, devicePixelRatio || 1)));
  if (!s) return;
  if (big.width !== s) big.width = big.height = s;
  const relief = MoonMap.relief(e);
  Moon.draw(big, ((e % 360) + 360) % 360, isDark() ? { tint: [246, 247, 249], earthshine: .012, gain: 1.95, relief } : { tint: [255, 254, 250], earthshine: 0, gain: 2.1, relief: relief * .7 });
}
const label = t => { big.setAttribute('aria-label', t.say); big.title = t.say; };
function turn(t) {
  if (t === shown) return;
  shown = t; label(t); cancelAnimationFrame(frame);
  const from = angle, way = ((t.e - from + 540) % 360) - 180;
  if (calm.matches || !MoonMap.ready || !seen) { angle = t.e; sky(angle); return; }
  const start = performance.now();
  const step = now => {
    const k = Math.min(1, (now - start) / 600);
    angle = from + way * (1 - (1 - k) ** 5); sky(angle);
    if (k < 1) frame = requestAnimationFrame(step); else angle = t.e;
  };
  frame = requestAnimationFrame(step);
}
label(TONIGHT);
MoonMap.load().then(() => { sky(angle); big.classList.add('ready'); });
onTheme.push(() => sky(angle));
new IntersectionObserver(r => { seen = r[0].isIntersecting; if (!seen) turn(TONIGHT); }).observe(big);
new ResizeObserver(() => sky(angle)).observe(big);
const over = e => { const row = e.target.closest('.row'); if (row && seen) { clearTimeout(back); turn(posts.find(p => p.a === row).moon); } };
const home = () => { clearTimeout(back); back = setTimeout(() => turn(TONIGHT), 120); };
years.addEventListener('pointerover', e => e.pointerType !== 'touch' && over(e));
years.addEventListener('pointerleave', home);
years.addEventListener('focusin', e => e.target.matches(':focus-visible') && over(e));
years.addEventListener('focusout', home);

/* ---------- filter and search ---------- */
const filters = $$('.filter a');
let cat = '', query = '', composing = false, later = 0, tell = 0, texts = null;

// the text of the posts comes with the first search
const fetchTexts = () => texts || (texts = fetch('/search.json').then(r => r.json()).then(all => {
  for (const x of all) { const p = posts.find(p => p.path === x.url); if (p) { p.text = x.text; p.labels = x.labels; } }
}).catch(() => { texts = null; }));

const address = () => {
  const q = new URLSearchParams();
  if (cat) q.set('c', cat);
  if (query.trim()) q.set('q', query.trim());
  return location.pathname + (q.size || q.toString() ? '?' + q : '');
};

function list() {
  const words = query.trim() ? Find.words(query, composing) : null;
  const lead = short.matches ? 12 : Math.max(8, Math.min(34, Math.round((innerWidth - 560) / 19)));
  const found = new Map(posts.map(p => [p, words ? Find.look(p, words, lead) : { line: '' }]));
  const fits = p => found.get(p) && (!cat || p.cat === cat);
  let n = 0;
  for (const p of posts) {
    const f = found.get(p), on = !!fits(p);
    p.li.hidden = !on; n += on;
    if (!on) continue;
    p.strong.innerHTML = Find.mark(p.title, words);
    // a label is named only when it is what was looked for
    const tags = words && !f.line ? p.labels.filter(l => (!p.c || l !== p.cat) && words.some(r => r.test(l) && !r.test(p.title) && !r.test(p.description))) : [];
    p.small.innerHTML = Find.mark(f.line || p.description, words) + tags.map(l => `<span class="tag nb">${Find.mark(l, words)}</span>`).join('');
    p.small.classList.toggle('from', !!f.line);
    if (p.c) p.c.innerHTML = Find.mark(p.cat, words);
  }
  for (const y of new Set(posts.map(p => p.year))) y.hidden = !posts.some(p => p.year === y && !p.li.hidden);
  for (const a of filters) {
    const c = a.dataset.c, k = posts.filter(p => found.get(p) && (!c || p.cat === c)).length;
    $('.num', a).textContent = k;
    a.classList.toggle('nil', !k);
    if (c === cat) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    a.href = '/' + (c || query.trim() ? '?' + new URLSearchParams({ ...(c && { c }), ...(query.trim() && { q: query.trim() }) }) : '');
  }
  const elsewhere = posts.filter(p => found.get(p)).length;
  none.hidden = n > 0;
  if (!n) none.innerHTML = `${cat ? esc(cat) + '에는 ' : ''}‘<b>${esc(query.trim())}</b>’에 맞는 글이 없습니다.${elsewhere ? ` <a href="/?${esc(String(new URLSearchParams({ q: query.trim() })))}" data-c="">전체에서 ${elsewhere}편 보기</a>` : ''}`;
  wipe.hidden = !field.value;
  if (tally) { tally.hidden = !words; tally.previousElementSibling.hidden = !!words; tally.textContent = `글 ${n}편`; }
  clearTimeout(tell);
  if (words || cat) tell = setTimeout(() => { count.textContent = `글 ${n}편`; }, 600); else count.textContent = '';
}

/* a shorter list must not pull the page away under the reader: it keeps enough height for the present scroll position */
let aim = null, aimed = 0;
function hold(y, smooth) {
  years.style.minHeight = '';
  const miss = y + innerHeight - document.documentElement.scrollHeight;
  if (miss > 0) years.style.minHeight = years.offsetHeight + miss + 'px';
  if (smooth && !calm.matches) { aim = y; clearTimeout(aimed); aimed = setTimeout(() => { aim = null; }, 700); scrollTo({ top: y, behavior: 'smooth' }); } else scrollTo(0, y);
}
const top0 = () => Math.round(head.getBoundingClientRect().top + scrollY);
function renew(reveal) { // reveal: when the list is still below the fold, bring it up so that the result can be seen
  const y = aim ?? scrollY, top = top0();
  list();
  if (aim === null && reveal && top - y > innerHeight * .45) hold(top, true); else hold(y, aim !== null);
}
const keep = () => { clearTimeout(later); if (address() !== location.pathname + location.search) history.replaceState(history.state, '', address()); }; // the address follows the word, so Back from a post finds it again
function typed() {
  query = field.value;
  if (query.trim()) fetchTexts().then(() => query.trim() && renew(false));
  renew(!!query.trim());
  clearTimeout(later); later = setTimeout(keep, 250);
}
field.addEventListener('focus', fetchTexts, { once: true });
field.addEventListener('compositionstart', () => { composing = true; });
field.addEventListener('compositionend', () => { composing = false; typed(); });
field.addEventListener('input', e => { composing = !!e.isComposing; typed(); });
field.addEventListener('keydown', e => {
  if (e.isComposing || e.keyCode === 229) return;
  if (e.key === 'Escape' && field.value) { e.preventDefault(); field.value = ''; typed(); }
  if (e.key === 'ArrowDown') { const p = posts.find(p => !p.li.hidden); if (p) { e.preventDefault(); p.a.focus(); } }
});
$('#find').addEventListener('submit', e => { e.preventDefault(); if (matchMedia('(pointer:coarse)').matches) field.blur(); });
wipe.addEventListener('click', () => { field.value = ''; typed(); field.focus(); });
short.addEventListener('change', list);

// a category is a place of its own in the history; typing is not
document.addEventListener('click', e => {
  const a = e.target.closest('.filter a, .none a');
  if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault(); keep();
  if (a.dataset.c !== cat) { cat = a.dataset.c; history.pushState(null, '', address()); }
  renew(true);
  if (a.closest('.none')) $('.filter [aria-current]').focus({ preventScroll: true });
});
function read() {
  const q = new URLSearchParams(location.search), c = q.get('c') || '';
  cat = filters.some(a => a.dataset.c === c) ? c : '';
  query = q.get('q') || '';
  if (field.value.trim() !== query) field.value = query;
}
addEventListener('popstate', () => { read(); renew(false); });

/* coming back to a list that was filtered or searched: the same rows, then the same place. The whole list is left to the browser, which remembers the place by itself */
addEventListener('pagehide', () => {
  keep();
  const cut = cat || query.trim();
  history.replaceState(cut ? { y: scrollY } : null, '');
  if (!cut) history.scrollRestoration = 'auto';
});
read();
if (cat || query) {
  const y = history.state && typeof history.state.y === 'number' ? history.state.y : null;
  if (y !== null) history.scrollRestoration = 'manual';
  const place = () => hold(y ?? top0()); // a link to a category or a search opens at the list
  list(); place();
  if (query) fetchTexts().then(() => { list(); place(); });
}
