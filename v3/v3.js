/* Shannon Behaviour Change: prototype version 3 motion layer.
   GSAP 3 + ScrollTrigger only (no smooth-scroll library; Salient handles scrolling). Every feature checks its markup exists first.
   In WordPress: salient-child/js/sbc-v2.js, enqueued after GSAP. */
(() => {
  const root = document.documentElement;
  if (!window.gsap || !window.ScrollTrigger) { root.classList.remove('wiping'); return; }
  gsap.registerPlugin(ScrollTrigger);

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // Wrap each letter in <i> (inside a no-wrap word span) so letters animate but lines still break between words
  const split = el => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map(w => '<span class="wd">' + [...w].map(c => '<i>' + c + '</i>').join('') + '</span>').join(' ');
    return $$('i', el);
  };
  root.classList.add(reduce ? 'no-motion' : 'motion');

  // #region smooth
  // No smooth-scroll library: Salient handles scrolling natively. (lenis kept as null so nothing else changes.)
  const lenis = null;
  // #endregion

  // #region transition
  // Yellow panel wipes between pages (Salient 18 also has a native Page Transition option).
  const wipe = $('.wipe');
  if (wipe) {
    if (root.classList.contains('wiping')) {
      gsap.set(wipe, { scaleY: 1, transformOrigin: '50% 0%' });
      root.classList.remove('wiping');
      gsap.to(wipe, { scaleY: 0, duration: reduce ? 0 : 0.8, ease: 'power4.inOut', delay: 0.05 });
    }
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname || !/\.html?$|\/$/.test(url.pathname)) return;
      e.preventDefault();
      try { sessionStorage.setItem('sbc-wipe', '1'); } catch (_) {}
      gsap.fromTo(wipe, { scaleY: 0, transformOrigin: '50% 100%' }, {
        scaleY: 1, duration: reduce ? 0 : 0.6, ease: 'power4.inOut', onComplete: () => { location.href = url.href; }
      });
    });
    addEventListener('pageshow', e => { if (e.persisted) gsap.set(wipe, { scaleY: 0 }); });
  }
  // #endregion

  // #region hero
  // Hype reel behind CHANGE (headline size in 3A, huge in 3B). The hero pins; the word lifts (and shrinks in 3B), its comma rises in,
  // FOR GOOD. rises underneath, and the page scrubs from the reel to yellow.
  const hero = $('.hero');
  if (hero && $('.swap', hero)) {
    const word = $('.first', hero);
    const letters = split(word);
    const comma = letters.pop();
    const inn = split($('.good', hero));
    const [subA, subB] = $$('.subs > p', hero);
    $('.good', hero).style.visibility = 'visible';
    if (reduce) {
      $('h1', hero).classList.add('ready');
      gsap.set(hero, { backgroundColor: '#dae200', color: '#0b0b0b' });
      gsap.set($$('.reel, .shade', hero), { opacity: 0 });
      gsap.set(subA, { opacity: 0 }); gsap.set(subB, { opacity: 1 });
    } else {
      // Opening size: as wide as the page margins allow, capped so it never fills a short screen
      // data-open="small" (3A) keeps CHANGE at its final size, so it only lifts
      const big = () => hero.dataset.open === 'small' ? 1 : Math.min($('h1', hero).clientWidth / comma.offsetLeft, innerHeight * 0.62 / word.offsetHeight);
      const drop = () => $('.swap', hero).offsetHeight;   // sits on the second line until FOR GOOD. needs it
      gsap.set(inn, { yPercent: 110 });
      gsap.set(comma, { yPercent: 110 });   // waits below the line, hidden by the word's mask
      gsap.set(letters, { yPercent: 110 });
      const intro = gsap.to(letters, { yPercent: 0, stagger: 0.05, duration: 1.1, ease: 'power4.out', paused: true });
      gsap.timeline({
        scrollTrigger: {
          trigger: hero, start: 'top top', end: '+=140%', scrub: 0.8, pin: true, invalidateOnRefresh: true,
          snap: { snapTo: [0, 1], duration: { min: 0.3, max: 0.8 }, delay: 0.15, ease: 'power2.inOut' },   // never rests half-changed
          onUpdate: self => { if (self.progress > 0.01) intro.progress(1); }   // scrolling early finishes the rise
        }
      })
        .fromTo(word, { scale: big, y: drop, transformOrigin: '0% 100%' }, { scale: 1, y: 0, duration: 0.7, ease: 'power2.inOut' }, 0)
        .fromTo(comma, { yPercent: 110 }, { yPercent: 0, duration: 0.35, ease: 'power2.out', immediateRender: false }, 0.55)
        .fromTo(inn, { yPercent: 110 }, { yPercent: 0, stagger: 0.04, duration: 0.45, ease: 'power2.out', immediateRender: false }, 0.6)
        .to(hero, { backgroundColor: '#dae200', color: '#0b0b0b', duration: 0.8, ease: 'none' }, 0)
        .to($$('.reel, .shade', hero), { opacity: 0, duration: 0.8, ease: 'none' }, 0)
        .to(subA, { opacity: 0, y: -12, duration: 0.3 }, 0.1)
        .fromTo(subB, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.3 }, 0.8)
        .to($('.scroll-cue', hero), { opacity: 0, ease: 'none', duration: 0.2 }, 0);
      // Revealed once the font has loaded, so the opening size is measured correctly
      Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 1500))]).then(() => {
        ScrollTrigger.refresh();
        $('h1', hero).classList.add('ready');
        intro.delay(0.1).play();
      });
    }
  }
  // #endregion

  // #region reel
  // Showreel on phones: muted + playsinline lets it autoplay. If the phone still blocks it (iPhone Low Power Mode),
  // the poster shows and the reel starts on the first touch. It pauses once the hero is off screen to save battery.
  const reel = $('.hero .reel');
  if (reel && !reduce) {
    reel.muted = true;
    const tryPlay = () => reel.play().catch(() => {});
    let seen = true;
    tryPlay();
    ['touchend', 'click', 'keydown'].forEach(ev => addEventListener(ev, () => { if (seen && reel.paused) tryPlay(); }, { passive: true }));
    document.addEventListener('visibilitychange', () => { if (!document.hidden && seen) tryPlay(); });
    new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; seen ? tryPlay() : reel.pause(); }).observe(hero);
  }
  // #endregion

  // #region equation
  // behaviour learning + emotional connection = inspired change.
  // 3A: words ink in as you scroll (as the statement block in V2), then the answer gets its yellow underline.
  // 3B: a static grid tile (CSS only, no animation).
  const eq = $('.eq h2');
  if (eq && !reduce) {
    const words = [], ul = $('.ul', eq);
    const wrap = node => [...node.childNodes].forEach(n => {
      if (n.nodeType !== 3) return wrap(n);
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(t => {
        if (!t.trim()) { frag.append(t); return; }
        const s = document.createElement('span'); s.className = 'w'; s.textContent = t; frag.append(s); words.push(s);
      });
      n.replaceWith(frag);
    });
    wrap(eq);
    ScrollTrigger.create({
      trigger: eq, start: 'top 88%', end: 'center 58%',
      onUpdate: self => {
        const n = Math.round(self.progress * words.length);
        words.forEach((w, i) => w.classList.toggle('lit', i < n));
        ul.classList.toggle('lit', n === words.length);
      }
    });
  }
  // #endregion

  // #region options
  // Prototype only: case study pages send people back to whichever option (3A or 3B) they came from.
  try {
    if (root.querySelector('body.home')) sessionStorage.setItem('sbc-v3-home', /3b\.html$/.test(location.pathname) ? '3b.html' : 'index.html');
    else if (sessionStorage.getItem('sbc-v3-home') === '3b.html') $$('a[href^="index.html"]').forEach(a => a.setAttribute('href', a.getAttribute('href').replace('index.html', '3b.html')));
  } catch (_) {}
  // #endregion

  // #region feature
  // Featured case study: the photo drifts inside its frame, the copy rises in.
  const feat = $('.feat');
  if (feat && !reduce) {
    gsap.fromTo($('.feat-pic img', feat), { yPercent: -8, scale: 1.12 }, {
      yPercent: 8, scale: 1.02, ease: 'none', scrollTrigger: { trigger: feat, start: 'top bottom', end: 'bottom top', scrub: true }
    });
    gsap.from($('.feat-txt', feat).children, {
      y: 40, opacity: 0, stagger: 0.1, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: feat, start: 'top 70%' }
    });
  }
  // #endregion

  // #region work
  // Masonry tiles: a still until hovered, then a yellow wipe reveals the muted loop (lazy loaded).
  // On touch screens the tile in view plays. Filters show one category at a time.
  const tiles = $$('.grid .tile');
  tiles.filter(t => t.dataset.video).forEach(tile => {
    const media = document.createElement('div'); media.className = 'media';
    const v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    media.append(v); tile.querySelector('img').after(media);
    let timer;
    const play = () => { clearTimeout(timer); if (!v.src) v.src = tile.dataset.video; v.play().catch(() => {}); tile.classList.add('on'); };
    const stop = () => { tile.classList.remove('on'); timer = setTimeout(() => v.pause(), 700); };
    tile.addEventListener('pointerenter', play); tile.addEventListener('pointerleave', stop);
    tile.addEventListener('focus', play); tile.addEventListener('blur', stop);
    tile.sbc = { play, stop };
  });
  if (!fine) {
    const io = new IntersectionObserver(es => es.forEach(e => e.target.sbc && (e.isIntersecting ? e.target.sbc.play() : e.target.sbc.stop())), { threshold: 0.7 });
    tiles.forEach(t => t.sbc && io.observe(t));
  }
  // #endregion

  // #region capabilities
  // How we work: lights up the row under the mouse. CSS :hover does most of it, but browsers
  // don't re-check hover while the page scrolls under a still mouse, so this tracks it on scroll too.
  const capRows = $$('.cap-row');
  if (capRows.length && fine) {
    let mx = -1, my = -1, ticking = false;
    const check = () => {
      ticking = false;
      const el = mx < 0 ? null : document.elementFromPoint(mx, my);
      const row = el && el.closest('.cap-row');
      capRows.forEach(r => r.classList.toggle('on', r === row));
    };
    const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(check); } };
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; queue(); }, { passive: true });
    addEventListener('scroll', queue, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { mx = -1; queue(); });
  }
  // #endregion

  // #region count
  // Numbers count up once when they scroll into view: <b data-count="17000" data-suffix="+">.
  $$('[data-count]').forEach(el => {
    const end = parseFloat(el.dataset.count), suffix = el.dataset.suffix || '', prefix = el.dataset.prefix || '';
    const dp = (el.dataset.count.split('.')[1] || '').length;
    const show = n => { el.textContent = prefix + n.toLocaleString('en-AU', { minimumFractionDigits: dp, maximumFractionDigits: dp }) + suffix; };
    if (reduce || prefix) return show(end);   // "1 in 6" style stats stay fixed
    const o = { n: 0 }; show(0);
    gsap.to(o, { n: end, duration: 1.8, ease: 'power2.out', onUpdate: () => show(o.n), scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });
  // #endregion

  // #region statement
  // The XD statement: words ink in one by one as you scroll; key phrases get a yellow underline.
  const st = $('.statement p');
  if (st) {
    const words = [];
    const walk = (node, hl) => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(t => {
          if (!t) return;
          if (/^\s+$/.test(t)) { frag.append(t); return; }
          const s = document.createElement('span'); s.className = 'w' + (hl ? ' hl' : ''); s.textContent = t;
          frag.append(s); words.push(s);
        });
        n.replaceWith(frag);
      } else walk(n, hl || n.hasAttribute('data-hl'));
    });
    walk(st, false);
    if (reduce) words.forEach(w => { w.style.color = '#0b0b0b'; w.classList.add('lit'); });
    else ScrollTrigger.create({
      trigger: st, start: 'top 80%', end: 'bottom 45%', scrub: true,
      onUpdate: self => {
        const n = Math.round(self.progress * words.length);
        words.forEach((w, i) => { const on = i < n; w.style.color = on ? '#0b0b0b' : ''; w.classList.toggle('lit', on); });
      }
    });
  }
  // #endregion

  // #region reveal
  // Headings rise word by word as they enter, like Salient's Split Line Heading element.
  $$('[data-reveal]').forEach(el => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map(w => '<span class="wm"><span class="wi">' + w.replace('EOM’s', 'EOM<span class="lc">’s</span>') + '</span></span>').join(' ');   // keeps the s in EOM’s lowercase
    if (reduce) return;
    gsap.from($$('.wi', el), { yPercent: 110, duration: 0.9, ease: 'power3.out', stagger: 0.06, scrollTrigger: { trigger: el, start: 'top 88%' } });
  });
  // #endregion

  // #region fades
  // Cards and stats fade up as they enter (Salient column animations).
  if (!reduce) $$('.think-card, .stat, .cta p, .cta .btn').forEach(el => gsap.from(el, { y: 36, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } }));
  // #endregion

  // #region casehero
  const ch = $('.c-hero');
  if (ch && !reduce) {
    gsap.from($('.bg', ch), { scale: 1.18, duration: 2.4, ease: 'power3.out' });
    gsap.from($$('.ln > span', ch), { yPercent: 110, duration: 1.1, ease: 'power4.out', stagger: 0.12, delay: 0.3 });
    gsap.timeline({ scrollTrigger: { trigger: ch, start: 'top top', end: 'bottom top', scrub: true } })
      .to($('.bg', ch), { yPercent: 20, ease: 'none' }, 0);
  }
  // #endregion

  // #region stack
  // Stacked image cards use CSS position: sticky (Salient 18 Sticky Content Section, stacking).
  // Each card flips up from its bottom edge as it scrolls in.
  const stack = $('.stack');
  if (stack && !reduce) {
    $$('.card', stack).forEach(card => gsap.fromTo(card,
      { rotateX: -38, y: 80, opacity: 0.4 },
      { rotateX: 0, y: 0, opacity: 1, ease: 'power2.out', scrollTrigger: { trigger: card, start: 'top bottom', end: 'top 45%', scrub: 0.6 } }));
  }
  // #endregion

  // #region film
  // Self-hosted film: Salient-style play button; native controls appear once playing; resets at the end.
  $$('.film').forEach(film => {
    const play = $('.play', film), video = $('video', film);
    play.addEventListener('click', () => { film.classList.add('playing'); video.controls = true; video.play().catch(() => {}); video.focus(); });
    video.addEventListener('ended', () => { film.classList.remove('playing'); video.controls = false; video.load(); play.focus(); });
  });
  // #endregion


  // #region cursor
  // A small yellow dot follows the mouse and grows slightly over links and buttons. Mouse and trackpad only.
  const cur = $('.cursor');
  if (cur && fine && !reduce) {
    root.classList.add('has-cursor');
    const xTo = gsap.quickTo(cur, 'x', { duration: 0.25, ease: 'power3' });
    const yTo = gsap.quickTo(cur, 'y', { duration: 0.25, ease: 'power3' });
    addEventListener('pointermove', e => { xTo(e.clientX); yTo(e.clientY); cur.classList.remove('hide'); });
    document.addEventListener('pointerover', e => cur.classList.toggle('big', !!e.target.closest('a, button, [role="button"], label, input, select, textarea')));
    document.documentElement.addEventListener('pointerleave', () => cur.classList.add('hide'));
  }
  // #endregion

  // #region menu
  // Mobile menu: the Menu button opens a full-screen overlay; Escape or a link closes it.
  $$('.menu-btn').forEach(btn => {
    const nav = btn.nextElementSibling, home = btn.parentElement;
    const set = open => {
      // While open the nav lives on <body>, so no animated parent can trap the fixed overlay
      if (open) { document.body.append(nav); nav.classList.add('overlay'); document.body.append(btn); }
      else { home.append(btn); home.append(nav); nav.classList.remove('overlay'); }
      root.classList.toggle('menu-open', open);
      btn.setAttribute('aria-expanded', open); btn.textContent = open ? 'Close' : 'Menu';
      document.body.style.overflow = open ? 'hidden' : '';
    };
    btn.addEventListener('click', () => set(!root.classList.contains('menu-open')));
    nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => set(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { set(false); btn.focus(); } });
  });
  // #endregion

  // #region subscribe
  $$('.f-sub form').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault(); $('output', f.parentElement).textContent = 'Thanks. In the build this goes to the mailing list.';
  }));
  // #endregion

  if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());
})();
