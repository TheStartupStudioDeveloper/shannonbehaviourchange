/* Shannon Behaviour Change: motion layer (GSAP 3 + ScrollTrigger; Salient handles scrolling).
   One file for the whole site: every feature checks its markup exists first.
   In WordPress: salient-child/js/sbc.js, enqueued after GSAP. */
(() => {
  const root = document.documentElement;
  const unwipe = () => root.classList.remove('wiping');
  if (!window.gsap || !window.ScrollTrigger) { unwipe(); return; }
  gsap.registerPlugin(ScrollTrigger);

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const split = el => {
    el.innerHTML = [...el.textContent].map(c => '<i>' + (c === ' ' ? '&nbsp;' : c) + '</i>').join('');
    return [...el.children];
  };

  // #region smooth
  // No smooth-scroll library: Salient handles scrolling natively. (lenis kept as null so nothing else changes.)
  const lenis = null;
  // #endregion

  // #region transition
  // Page transition: the page fades to yellow, the next page fades in from yellow.
  // (Salient 18 has a native Page Transition option; this is the custom version.)
  const wipe = $('.wipe');
  if (wipe) {
    if (root.classList.contains('wiping')) {
      gsap.set(wipe, { opacity: 1 });
      unwipe();
      gsap.to(wipe, { opacity: 0, duration: reduce ? 0 : 0.6, ease: 'power2.out', delay: 0.05 });
    }
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname || !/\.html?$|\/$/.test(url.pathname)) return;
      e.preventDefault();
      try { sessionStorage.setItem('sbc-wipe', '1'); } catch (_) {}
      gsap.fromTo(wipe, { opacity: 0 }, {
        opacity: 1, duration: reduce ? 0 : 0.4, ease: 'power2.in', onComplete: () => { location.href = url.href; }
      });
    });
    addEventListener('pageshow', e => { if (e.persisted) gsap.set(wipe, { opacity: 0 }); });
  }
  // #endregion

  // #region hero
  // Home entrance, played as one title sequence on load:
  //  1. full-screen yellow, the words arrive on beats: CHANGE, / OR / ELSE.
  //  2. the yellow contracts to its band and the first tiles extend down into the space
  //  3. logo, nav and captions arrive last.
  // Scrolling, a key or a tap during the intro fast-forwards it.
  const hh = $('.hero');
  const tiles = $$('.tile');
  let heroParts = null;
  if (hh) {
    const h1 = $('h1', hh);
    const first = split($('.first', h1)), commaEl = $('.comma', h1), comma = split(commaEl);
    const fg = split($('.forgood', h1)), oe = split($('.orelse', h1));
    heroParts = { first, comma, commaEl, fg, oe };
    if (reduce) hh.classList.add('static');
    else gsap.set(fg, { yPercent: 150 });
  }

  // Scroll swap: the band pins and OR ELSE. drops out for FOR GOOD.
  // Switched off for now, so the headline stays as CHANGE, OR ELSE. after the intro.
  // Set to true to bring the swap back.
  const SWAP_ON_SCROLL = false;
  const setupScroll = () => {
    if (hh && !reduce && SWAP_ON_SCROLL) {
      const { comma, commaEl, fg, oe } = heroParts;
      gsap.timeline({ scrollTrigger: { trigger: hh, start: 'top top', end: '+=80%', scrub: 0.7, pin: hh.closest('.stage') || hh, anticipatePin: 1, snap: { snapTo: [0, 1], duration: { min: 0.3, max: 0.7 }, delay: 0.15, ease: 'power2.inOut' } } })
        .fromTo(oe, { yPercent: 0, rotate: 0 }, { yPercent: 150, rotate: 6, stagger: 0.03, duration: 0.5, ease: 'power2.in', immediateRender: false })
        .fromTo(comma, { yPercent: 0 }, { yPercent: 150, duration: 0.35, ease: 'power2.in', immediateRender: false }, '<')
        .to(commaEl, { width: 0, duration: 0.35, ease: 'power2.in' }, '<')
        .to(fg, { yPercent: 0, stagger: 0.04, duration: 0.5, ease: 'power3.out' }, '-=0.15');
    }
    ScrollTrigger.refresh();
  };

  if (hh && !reduce) {
    const { first, comma, oe } = heroParts;
    const hdr = $('.hdr', hh.parentElement);
    const band = hh.offsetHeight;
    const shown = tiles.filter(t => t.getBoundingClientRect().top < innerHeight);
    shown.forEach(t => { t.dataset.shown = '1'; });
    const caps = shown.map(t => $('.cap', t)).filter(Boolean);
    if (lenis) lenis.stop(); else document.body.style.overflow = 'hidden';
    scrollTo(0, 0);

    gsap.set(hh, { height: innerHeight });
    const mosaic = $('.mosaic');
    if (mosaic) gsap.set(mosaic, { clipPath: 'inset(0 0 100% 0)' });
    gsap.set([...first, ...comma, ...oe], { yPercent: 150 });
    if (hdr) gsap.set(hdr, { opacity: 0, y: -16 });
    gsap.set(caps, { opacity: 0, y: 24 });

    const skip = () => intro.timeScale(6);
    const SPEED = 1.25; // overall intro speed
    const intro = gsap.timeline({
      delay: 0.1,
      onComplete: () => {
        gsap.set(hh, { clearProps: 'height' });
        if (lenis) lenis.start(); else document.body.style.overflow = '';
        removeEventListener('wheel', skip); removeEventListener('touchstart', skip); removeEventListener('keydown', skip);
        setupScroll();
      }
    })
      .to(first, { yPercent: 0, duration: 0.8, ease: 'power4.out', stagger: 0.03 })
      .to(comma, { yPercent: 0, duration: 0.5, ease: 'back.out(2)' }, '-=0.35')
      .to(oe.slice(0, 2), { yPercent: 0, duration: 0.7, ease: 'power4.out', stagger: 0.04 }, '+=0.02')
      .to(oe.slice(2), { yPercent: 0, duration: 0.7, ease: 'power4.out', stagger: 0.04 }, '-=0.3')
      .to(hh, { height: band, duration: 1, ease: 'power4.inOut' }, '+=0.05')
      .to(mosaic || {}, { clipPath: 'inset(0 0 0% 0)', duration: 0.9, ease: 'power3.inOut', clearProps: 'clipPath' }, '<0.2')
      .to(hdr || {}, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }, '-=0.55')
      .to(caps, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out', stagger: 0.04 }, '<');
    intro.timeScale(SPEED);
    addEventListener('wheel', skip, { passive: true }); addEventListener('touchstart', skip, { passive: true }); addEventListener('keydown', skip);
  } else {
    setupScroll();
  }
  // #endregion

  // #region mosaic
  // Moving tiles: a tile with data-loop="clip.mp4" plays a short muted loop over its image, GIF style.
  // In WordPress the clip comes from a per-project "tile video" field; Salient's Portfolio element still
  // renders the grid and featured image. The clip only loads when the tile is near the screen and
  // pauses when it leaves. Reduced-motion users keep the still image.
  const loops = $$('.tile[data-loop]');
  if (loops.length && !reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(({ target: tile, isIntersecting }) => {
      let v = $('video', tile);
      if (isIntersecting && !v) {
        v = document.createElement('video');
        Object.assign(v, { muted: true, loop: true, playsInline: true, autoplay: true, preload: 'auto' });
        v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
        v.addEventListener('playing', () => v.classList.add('on'), { once: true });
        v.src = tile.dataset.loop;
        $('.pic', tile).append(v);
      }
      if (!v) return;
      if (isIntersecting) v.play().catch(() => {}); else v.pause();
    }), { rootMargin: '200px 0px' });
    loops.forEach(t => io.observe(t));
  }
  // #endregion

  // #region reveal
  // Headings rise word by word as they enter, like Salient's Split Line Heading element.
  $$('[data-reveal]').forEach(el => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map(w => '<span class="wm"><span class="wi">' + w + '</span></span>').join(' ');
    if (reduce) return;
    gsap.from($$('.wi', el), { yPercent: 110, duration: 0.9, ease: 'power3.out', stagger: 0.06, scrollTrigger: { trigger: el, start: 'top 88%' } });
  });
  // #endregion

  // #region casehero
  // Case hero: the photo settles from a slow zoom, the title rises line by line,
  // then on scroll the photo sinks (parallax) and dims while the title lifts away.
  const ch = $('.c-hero');
  if (ch) {
    const bg = $('.bg', ch), lines = $$('.ln > span', ch);
    if (!reduce) {
      gsap.from(bg, { scale: 1.18, duration: 2.4, ease: 'power3.out' });
      gsap.from(lines, { yPercent: 110, duration: 1.1, ease: 'power4.out', stagger: 0.12, delay: 0.35 });
      gsap.timeline({ scrollTrigger: { trigger: ch, start: 'top top', end: 'bottom top', scrub: true } })
        .to(bg, { yPercent: 22, ease: 'none' }, 0)
        .to($('.shade', ch), { opacity: 0.45, ease: 'none' }, 0)
        .to($('hgroup', ch), { yPercent: -60, opacity: 0, ease: 'none' }, 0)
        .to($('.mouse', ch), { opacity: 0, ease: 'none', duration: 0.2 }, 0);
    }
  }
  // #endregion

  // #region lines
  // Paragraphs and labels fade up as they enter.
  if (!reduce) {
    $$('[data-up]').forEach(el => {
      gsap.from(el.children.length ? el.children : el, {
        y: 28, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08,
        scrollTrigger: { trigger: el, start: 'top 88%' }
      });
    });
  }
  // #endregion

  // #region film
  // Self-hosted TVC (Salient Video Player element behaviour).
  // Press play: the button fades, native controls appear and the film plays. When it ends it resets to the poster.
  const film = $('.c-film');
  if (film) {
    const frame = $('.frame', film), play = $('.play', film), video = $('video', film);
    play.addEventListener('click', () => {
      film.classList.add('playing');
      video.controls = true;
      video.play().catch(() => {});
      video.focus();
    });
    video.addEventListener('ended', () => {
      film.classList.remove('playing');
      video.controls = false;
      video.load();               // back to the poster frame
      play.focus();
    });
  }
  // #endregion

  // #region ooh
  // Campaign images fade up as they enter, like Salient's image "Fade In From Bottom" animation.
  if (!reduce) $$('.ooh').forEach(box => gsap.from(box, { y: 50, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: box, start: 'top 88%' } }));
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
    e.preventDefault();
    $('output', f.parentElement).textContent = 'Thanks. In the build this goes to the mailing list.';
  }));
  // #endregion

  if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());
})();
