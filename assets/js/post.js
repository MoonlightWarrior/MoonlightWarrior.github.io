/* A post: where the reader is in the contents, copy buttons, formulas and comments. */
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const body = $('#body'), toc = $('#toc');

  /* ---------- contents ---------- */
  if (toc) {
    const slim = matchMedia('(max-width:899px)');
    slim.addEventListener('change', () => { toc.open = !slim.matches; });
    const links = new Map($$('a', toc).map(a => [decodeURIComponent(a.hash.slice(1)), a]));
    const heads = [...links.keys()].map(id => document.getElementById(id)).filter(Boolean);
    const LINE = 48; // a heading is current once it passes this line; a followed link stops at 24
    let now = null;
    const mark = () => {
      let h = null;
      for (const x of heads) if (x.getBoundingClientRect().top < LINE) h = x;
      if (h === now) return;
      if (now) links.get(now.id).removeAttribute('aria-current');
      now = h;
      if (!h) return;
      const a = links.get(h.id), box = $('ol', toc);
      a.setAttribute('aria-current', 'location');
      if (!slim.matches && box.scrollHeight > box.clientHeight) { // a long list follows the reader
        const y = a.offsetTop - box.offsetTop;
        if (y < box.scrollTop + 40 || y > box.scrollTop + box.clientHeight - 80) box.scrollTo({ top: y - box.clientHeight / 2, behavior: calm.matches ? 'auto' : 'smooth' });
      }
    };
    const io = new IntersectionObserver(mark, { rootMargin: `-${LINE}px 0px 0px 0px`, threshold: [0, 1] });
    [...body.children].forEach(x => io.observe(x));
  }

  /* ---------- copy ---------- */
  $$('.box', body).forEach(box => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'copy'; b.setAttribute('aria-label', '코드 복사');
    b.append($('#i-copy').content.cloneNode(true));
    box.append(b);
    b.addEventListener('click', async () => {
      const text = $('code', box).textContent.replace(/\n$/, '');
      try { await navigator.clipboard.writeText(text); } catch (e) {
        const a = document.createElement('textarea');
        a.value = text; a.style.cssText = 'position:fixed;opacity:0';
        document.body.append(a); a.select();
        const ok = document.execCommand('copy');
        a.remove(); b.focus({ preventScroll: true });
        if (!ok) return;
      }
      b.classList.add('done'); b.setAttribute('aria-label', '복사했습니다');
      clearTimeout(b.wait);
      b.wait = setTimeout(() => { b.classList.remove('done'); b.setAttribute('aria-label', '코드 복사'); }, 1800);
    });
  });

  /* ---------- formulas ---------- */
  if (window.renderMathInElement) {
    renderMathInElement(document.querySelector('.col'), {
      delimiters: [{ left: '$$', right: '$$', display: true }, { left: '\\[', right: '\\]', display: true }, { left: '\\(', right: '\\)', display: false }, { left: '$', right: '$', display: false }],
      ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'option'],
      throwOnError: false, strict: false,
    });
    $$('.katex-display', body).forEach(x => { if (x.scrollWidth > x.clientWidth) x.tabIndex = 0; });
  }

  /* ---------- comments: giscus, fetched when the reader comes near them ---------- */
  const talk = $('#comments');
  if (talk) {
    const theme = () => isDark() ? 'transparent_dark' : 'light';
    new IntersectionObserver((seen, io) => {
      if (!seen.some(x => x.isIntersecting)) return;
      io.disconnect();
      const s = document.createElement('script'), d = talk.dataset;
      const set = { repo: d.repo, 'repo-id': d.repoId, category: d.category, 'category-id': d.categoryId, mapping: 'pathname', strict: '0', 'reactions-enabled': '1', 'emit-metadata': '0', 'input-position': 'bottom', theme: theme(), lang: document.documentElement.lang || 'ko' };
      for (const k in set) s.setAttribute('data-' + k, set[k]);
      s.src = 'https://giscus.app/client.js'; s.crossOrigin = 'anonymous'; s.async = true;
      talk.append(s);
    }, { rootMargin: '600px 0px' }).observe(talk);
    onTheme.push(() => {
      const f = $('iframe.giscus-frame');
      if (f) f.contentWindow.postMessage({ giscus: { setConfig: { theme: theme() } } }, 'https://giscus.app');
    });
  }
}
