/* Bamboo Brook: everything that answers to the scroll, the pointer and the keys. */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const range = (p, a, b) => clamp((p - a) / (b - a));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };

  const thrifty = !!(navigator.connection && navigator.connection.saveData);
  const live = !calm && !thrifty && innerHeight >= 480;

  let dirty = true;                    /* something changed that the next frame should draw */

  /* write a style only when it really changes: each write makes the browser work things out again */
  const written = new WeakMap();
  function put(el, name, value) {
    let had = written.get(el);
    if (!had) written.set(el, had = {});
    if (had[name] === value) return;
    had[name] = value;
    if (name[0] === '-') el.style.setProperty(name, value); else el.style[name] = value;
  }

  /* ------------------------------------------------------------ the film: bundle, chair ... gazebo, cottage */
  const film = $('.film'), pin = $('.film-pin'), canvas = $('.scene'), grab = $('.grab');
  const title = $('.title'), caps = $$('.cap'), motes = $('.motes');
  const stalk = $('.stalk'), nodes = $$('button', stalk);
  const stops = nodes.map(b => +b.dataset.go);
  const LANDED = .035;                 /* film position when the title lands: the ropes are about to give */
  const FLY = .9;                      /* screens of scrolling the title takes to get there */
  const UNTIED = stops[1];             /* where a tap on the bundle takes you */

  let reel = null;
  try { reel = window.BambooFilm && window.BambooFilm(canvas, window.BB_FILM); } catch (err) { console.warn(err); }
  /* .show: the scrolling story; without it the same words and pictures stack as an ordinary page */
  if (reel && live) root.classList.add('show');
  root.classList.remove('intro');
  /* Lenis eases the wheel on a capable computer. A modest one is left with the browser's own scrolling,
     which carries on smoothly even while the page is busy. */
  let lenis = window.Lenis && live && fine && !(reel && reel.light) ? new window.Lenis({ lerp: .14 }) : null;
  const lighten = () => {
    root.classList.add('light');
    if (lenis) { lenis.destroy(); lenis = null; }
  };
  if (reel) { reel.onlight = lighten; if (reel.light) lighten(); }
  const playing = () => live && !!reel;
  let redraw = true;
  if (reel) reel.onframe = () => { redraw = true; };

  /* the first screen of scrolling flies the title; the rest of the runway plays the film */
  const filmTop = () => film.getBoundingClientRect().top + scrollY;
  const filmRun = () => Math.max(1, film.offsetHeight - pin.offsetHeight);
  const flyRun = () => Math.min(pin.offsetHeight * FLY, filmRun() * .5);
  const atScroll = s => {
    const fly = flyRun();
    return s < fly ? LANDED * clamp(s / fly) : LANDED + (1 - LANDED) * clamp((s - fly) / Math.max(1, filmRun() - fly));
  };
  const scrollFor = q => {
    const fly = flyRun();
    return q < LANDED ? fly * q / LANDED : fly + (q - LANDED) / (1 - LANDED) * (filmRun() - fly);
  };
  const goFilm = q => {
    const y = filmTop() + scrollFor(q);
    if (lenis) lenis.scrollTo(y, { duration: 1.8 }); else scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' });
  };

  /* the logo: large in the middle of the opening, carried to the top left as the film begins */
  const lockup = $('.lockup', title);
  let flight = null;
  function measureTitle() {
    put(lockup, 'transform', '');
    if (!playing()) { flight = null; return; }
    const w = Math.min(168, Math.max(112, pin.clientWidth * .12));
    const pad = Math.min(30, Math.max(12, pin.clientWidth * .018));
    /* offsets, not the box on screen: the fade-in may still be moving it */
    const bw = lockup.offsetWidth, bh = lockup.offsetHeight;
    flight = { x: lockup.offsetLeft, y: lockup.offsetTop, w: bw, h: bh, k: w / bw, left: pad, top: 10 };
  }
  function drawTitle(t) {
    const f = flight;
    if (!f) return;
    const across = ease(t), up = ease(t * 1.15);      /* it rises a little ahead of drifting left */
    const s = Math.pow(f.k, across);
    const cx = lerp(f.x + f.w / 2, f.left + f.w * f.k / 2, across);
    const cy = lerp(f.y + f.h / 2, f.top + f.h * f.k / 2, up);
    /* carried by the graphics chip while in flight, then drawn sharp again where it lands */
    put(lockup, 'willChange', t > 0 && t < 1 ? 'transform' : '');
    put(lockup, 'transform', t > 0 ? `translate(${(cx - f.w * s / 2 - f.x).toFixed(2)}px,${(cy - f.h * s / 2 - f.y).toFixed(2)}px) scale(${s.toFixed(4)})` : '');
  }

  /* the words beside each shape; returns how much shade the light words need */
  function drawWords(p) {
    let dim = 0;
    for (const c of caps) {
      const a = +c.dataset.from, b = +c.dataset.to;
      const o = range(p, a, a + .02) * (1 - range(p, b - .02, b));
      put(c, 'opacity', o.toFixed(3));
      put(c, 'visibility', o > .01 ? 'visible' : 'hidden');
      if (o > 0) put(c, 'translate', `0 ${((1 - ease(range(p, a, a + .04))) * 34).toFixed(1)}px`);
      /* the studio scenes are already calm behind the words; the grove and the evening need more shade */
      dim = Math.max(dim, c.dataset.tone === 'studio' ? o * .35 : o);
    }
    return dim;
  }

  /* the cane at the edge: it fills as the story goes, and each ring puts out a leaf when it is reached.
     Its foot is reached as "Join the movement" comes up. */
  const levels = nodes.map(b => +b.dataset.level);
  let here = -2;
  function drawStalk(p) {
    let s = 0, k = -1;
    for (let i = 0; i < levels.length; i++) if (p >= levels[i] - .002) k = i;
    if (k === levels.length - 1) s = 1;
    else if (k >= 0) s = (k + range(p, levels[k], levels[k + 1])) / (levels.length - 1);
    put(stalk, '--sap', s.toFixed(3));
    if (k === here) return;
    here = k;
    nodes.forEach((b, i) => {
      b.classList.toggle('lit', i <= k);
      if (i === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
  }
  nodes.forEach(b => b.addEventListener('click', () => goFilm(+b.dataset.go)));

  /* ---------- tap the tied bundle to untie it ---------- */
  const toggle = () => goFilm(UNTIED);
  grab.addEventListener('click', toggle);

  let room = null;                     /* the size of the stage, measured when the layout changes */
  const measureRoom = () => { room = { w: pin.clientWidth, h: pin.clientHeight, x: canvas.offsetLeft, y: canvas.offsetTop }; };
  function placeGrab(p, t) {
    const b = playing() && t > .6 && p < .055 && reel.box(p);
    if (!b) { put(grab, 'width', '0px'); return; }
    if (!room) measureRoom();
    const { w, h, x, y } = room;
    const x0 = clamp(b[0] + x, 0, w), x1 = clamp(b[2] + x, 0, w), y0 = clamp(b[1] + y, 0, h), y1 = clamp(b[3] + y, 0, h);
    put(grab, 'transform', `translate(${x0.toFixed(0)}px,${y0.toFixed(0)}px)`);
    put(grab, 'width', (x1 - x0).toFixed(0) + 'px'); put(grab, 'height', (y1 - y0).toFixed(0) + 'px');
  }

  /* the drifting motes lean away from the pointer, which gives the picture some depth */
  if (fine && !calm) addEventListener('pointermove', ev => {
    motes.style.translate = `${(.5 - ev.clientX / innerWidth) * 36}px ${(.5 - ev.clientY / innerHeight) * 24}px`;
  }, { passive: true });

  /* ------------------------------------------------------------ show more: photos and pieces */
  const wall = $('.wall'), wallMore = $('.wall-more');
  wallMore.addEventListener('click', () => {
    wall.classList.add('open'); wallMore.hidden = true;
    const next = $('li:nth-child(13) a', wall);
    if (next) next.focus({ preventScroll: true });
    dirty = true;
  });
  const grid = $('.grid'), cards = $$('.card', grid), chips = $$('.chip'), gridMore = $('.grid-more');
  const FIRST = 13;                    /* one large card and twelve small ones fill four whole rows */
  let kind = 'all', every = false;
  function paintGrid() {
    cards.forEach(c => { c.hidden = kind !== 'all' && c.dataset.kind !== kind; });
    const lead = cards.find(c => !c.hidden);
    cards.forEach(c => c.classList.toggle('lead', c === lead));
    grid.classList.toggle('open', every || kind !== 'all');
    gridMore.hidden = every || kind !== 'all';
    chips.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.show === kind)));
    dirty = true;
  }
  chips.forEach(b => b.addEventListener('click', () => { kind = b.dataset.show; paintGrid(); }));
  gridMore.addEventListener('click', () => {
    every = true; paintGrid();
    const next = $('a', cards[FIRST]);
    if (next) next.focus({ preventScroll: true });
  });
  paintGrid();

  /* ------------------------------------------------------------ why bamboo: typed words and a window that changes shape */
  const why = $('.why'), tw = $('.tw', why), sub = $('.why-sub', why), tabs = $$('.why-tabs button', why);
  const morph = $('.morph', why), window_ = $('.m-shape', why), echo = $('.m-echo', why), photos = $$('.m-photo', why), said = $('figcaption', why);
  const video = $('.video', why);
  const N = 180;                       /* points round each outline */
  const outline = d => {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    const long = path.getTotalLength();
    return Array.from({ length: N }, (_, i) => { const q = path.getPointAtLength(long * i / N); return [q.x, q.y]; });
  };
  const draw = pts => 'M' + pts.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') + 'Z';
  const shapes = tabs.map(b => outline(b.dataset.shape));
  const between = (a, b, t) => a.map((q, i) => [lerp(q[0], b[i][0], t), lerp(q[1], b[i][1], t)]);
  const smooth = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const HOLD = 6200, ERASE = 14, TYPE = 34, TURN = 1150;
  let at = 0, shownShape = shapes[0], fromShape = shapes[0], fromEcho = shapes[0], shownEcho = shapes[0];
  let turned = -1e9, typing = null, held = 0, seen = false, paused = false, before = 0;

  function choose(k, now) {
    if (k === at) { held = 0; return; }
    at = k; held = 0;
    const b = tabs[k];
    tabs.forEach((x, i) => { x.setAttribute('aria-pressed', String(i === k)); x.style.removeProperty('--run'); });
    photos.forEach((x, i) => x.classList.toggle('on', i === k));
    said.textContent = b.dataset.cap;
    if (calm) {
      tw.textContent = b.dataset.words; sub.textContent = b.dataset.sub;
      window_.setAttribute('d', b.dataset.shape); echo.setAttribute('d', b.dataset.shape);
      return;
    }
    fromShape = shownShape; fromEcho = shownEcho; turned = now;
    typing = { old: tw.textContent, next: b.dataset.words, start: now };
    sub.classList.add('swap');
    setTimeout(() => { sub.textContent = tabs[at].dataset.sub; sub.classList.remove('swap'); }, 360);
  }
  tabs.forEach((b, k) => {
    b.addEventListener('click', () => choose(k, performance.now()));
    if (fine) b.addEventListener('pointerenter', () => choose(k, performance.now()));
  });

  function drawWhy(now) {
    const dt = Math.min(80, now - before); before = now;
    if (!seen || calm) return;
    /* the outline flows from one shape to the next; its brass echo follows a moment later */
    const t = (now - turned) / TURN, u = (now - turned - 170) / TURN;
    if (t < 1.05) { shownShape = between(fromShape, shapes[at], smooth(clamp(t))); window_.setAttribute('d', draw(shownShape)); }
    if (u < 1.05) { shownEcho = between(fromEcho, shapes[at], smooth(clamp(u))); echo.setAttribute('d', draw(shownEcho)); }
    /* rub out the old words, then type the new ones */
    if (typing) {
      const gone = Math.floor((now - typing.start) / ERASE), left = typing.old.length - gone;
      if (left > 0) tw.textContent = typing.old.slice(0, left);
      else {
        const n = Math.floor((now - typing.start - typing.old.length * ERASE) / TYPE);
        tw.textContent = typing.next.slice(0, n);
        if (n >= typing.next.length) typing = null;
      }
    } else if (!paused) {
      held += dt;
      tabs[at].style.setProperty('--run', clamp(held / HOLD).toFixed(3));
      if (held >= HOLD) choose((at + 1) % tabs.length, now);
    }
  }
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { seen = es[0].isIntersecting; }, { threshold: .05 }).observe($('.why-grid', why));
  /* it waits while you are reading or using it */
  [$('.why-tabs', why), morph].forEach(el => {
    el.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') paused = true; });
    el.addEventListener('pointerleave', () => { paused = false; });
  });
  $('.why-tabs', why).addEventListener('focusin', ev => { paused = ev.target.matches(':focus-visible'); });
  $('.why-tabs', why).addEventListener('focusout', () => { paused = false; });
  if (fine && !calm) why.addEventListener('pointermove', ev => {
    const r = morph.getBoundingClientRect();
    morph.style.setProperty('--mx', clamp((ev.clientX - r.left - r.width / 2) / innerWidth * 2, -1, 1).toFixed(3));
    morph.style.setProperty('--my', clamp((ev.clientY - r.top - r.height / 2) / innerHeight * 2, -1, 1).toFixed(3));
  }, { passive: true });

  /* depth on the way through: the far word slides, the film comes forward */
  const ghost = $('.ghost', why);
  function drawDepth() {
    if (calm) return;
    const r = why.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    put(ghost, '--drift', (-clamp((innerHeight - r.top) / (r.height + innerHeight)) * innerWidth * .55).toFixed(0) + 'px');
  }

  /* the film plays where it is; opened straight from a folder, it goes to YouTube instead */
  const face = $('.video-face', video);
  face.addEventListener('click', ev => {
    if (location.protocol === 'file:' || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
    ev.preventDefault();
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${video.dataset.video}?autoplay=1&rel=0&playsinline=1`;
    f.title = video.dataset.title;
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    face.replaceWith(f);
    f.focus();
  });
  const thumb = $('img', face);
  thumb.addEventListener('error', () => { thumb.src = `https://i.ytimg.com/vi/${video.dataset.video}/hqdefault.jpg`; }, { once: true });

  /* the grove behind "Have an idea": fetched when it is nearly in view, and playing only while it is.
     Anyone asking for less motion, or to save data, keeps the still picture. */
  const grove = $('.grove video');
  if (grove && !calm && !thrifty && 'IntersectionObserver' in window) {
    let near = false;
    const run = () => {
      if (!near || document.hidden) { grove.pause(); return; }
      const want = innerWidth < innerHeight ? grove.dataset.port : grove.dataset.land;
      if (grove.getAttribute('src') !== want) grove.src = want;
      grove.muted = true;
      const playing_ = grove.play();
      if (playing_) playing_.catch(() => { /* a phone saving power keeps the still picture */ });
    };
    new IntersectionObserver(es => { near = es[es.length - 1].isIntersecting; run(); }, { rootMargin: '300px 0px' }).observe($('.contact'));
    document.addEventListener('visibilitychange', run);
    addEventListener('pointerdown', () => { if (near && grove.paused) run(); }, { passive: true });
    grove.addEventListener('playing', () => grove.parentElement.classList.add('on'));
  }

  /* the map stays still until it is asked for, so scrolling the page never gets caught in it */
  const map = $('.map'), lock = map && $('.map-lock', map);
  if (lock) {
    const hold = on => { lock.hidden = !on; map.classList.toggle('live', !on); };
    lock.addEventListener('click', () => { hold(false); $('iframe', map).focus({ preventScroll: true }); });
    map.addEventListener('pointerleave', ev => { if (ev.pointerType === 'mouse') hold(true); });
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { if (!es[0].isIntersecting) hold(true); }).observe(map);
  }

  /* ------------------------------------------------------------ copy the number or the address */
  $$('.copy').forEach(b => b.addEventListener('click', () => {
    const text = b.dataset.copy;
    const done = ok => {
      b.textContent = ok ? 'Copied' : 'Press Ctrl+C';
      b.classList.toggle('done', ok);
      clearTimeout(b.timer);
      b.timer = setTimeout(() => { b.textContent = 'Copy'; b.classList.remove('done'); }, 1800);
    };
    const byHand = () => {
      const r = document.createRange(); r.selectNodeContents($('a', b.parentElement));
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      if (ok) sel.removeAllRanges();
      done(ok);
    };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => done(true), byHand); else byHand();
  }));

  /* ------------------------------------------------------------ menu, and one viewer for every picture */
  const menu = $('.menu'), viewer = $('.viewer');
  const hold = () => {
    const on = menu.open || viewer.open;
    root.style.overflow = on ? 'hidden' : '';
    if (lenis) lenis[on ? 'stop' : 'start']();
  };
  [menu, viewer].forEach(d => d.addEventListener('close', hold));
  const show = d => { d.showModal(); hold(); };
  if (menu.showModal) {
    $('.menu-open').addEventListener('click', () => show(menu));
    $('.menu-close').addEventListener('click', () => menu.close());
    let set = [], at = 0;
    const vImg = $('figure img', viewer);
    const paint = i => {
      at = (i + set.length) % set.length;
      const a = set[at], small = $('img', a);
      vImg.src = a.href; vImg.alt = small ? small.alt : a.dataset.name;
      viewer.classList.toggle('cutout', /\/(gallery|certificate)\//.test(a.href));
      $('.v-name', viewer).textContent = a.dataset.name;
      $('.v-kind', viewer).textContent = `${a.dataset.kind}, ${at + 1} of ${set.length}`;
      $('.v-info', viewer).textContent = a.dataset.info || '';
    };
    document.addEventListener('click', ev => {
      const a = ev.target.closest('a[data-view]');
      if (!a || ev.defaultPrevented || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
      ev.preventDefault();
      set = $$(`a[data-view="${a.dataset.view}"]`).filter(x => !x.closest('[hidden]'));
      paint(set.indexOf(a));
      show(viewer);
    });
    $('.v-prev').addEventListener('click', () => paint(at - 1));
    $('.v-next').addEventListener('click', () => paint(at + 1));
    $('.v-close').addEventListener('click', () => viewer.close());
    viewer.addEventListener('keydown', ev => { if (ev.key === 'ArrowLeft') paint(at - 1); if (ev.key === 'ArrowRight') paint(at + 1); });
    let from = null;
    viewer.addEventListener('pointerdown', ev => (from = ev.clientX));
    viewer.addEventListener('pointerup', ev => {
      if (from !== null && Math.abs(ev.clientX - from) > 50) paint(at + (ev.clientX < from ? 1 : -1));
      from = null;
    });
  }

  /* ------------------------------------------------------------ in-page links */
  document.addEventListener('click', ev => {
    const a = ev.target.closest('a[href^="#"]');
    if (!a) return;
    const to = $(a.getAttribute('href'));
    if (!to) return;
    ev.preventDefault();
    if (menu.open) { menu.close(); hold(); }
    if (lenis) { lenis.start(); lenis.scrollTo(to, { duration: 1.4 }); } else to.scrollIntoView();
    history.replaceState(null, '', a.getAttribute('href'));
    if (a.classList.contains('skip')) { to.setAttribute('tabindex', '-1'); to.focus({ preventScroll: true }); }
  });
  const toMenu = $('.to-menu');

  /* ------------------------------------------------------------ one loop */
  let lastY = -1, then = performance.now(), shown = null, last = '';
  function frame(now, snap) {
    const dt = Math.min(.05, Math.max(0, (now - then) / 1000)); then = now;
    const moved = dirty || scrollY !== lastY;
    lastY = scrollY;
    const run = playing() ? { r: film.getBoundingClientRect() } : null;
    if (run) run.target = atScroll(-run.r.top);
    if (moved) toMenu.hidden = !menu.showModal || (playing() && scrollY < flyRun() * .92);
    if (moved) drawDepth();
    drawWhy(now);
    if (run) {
      const { r, target } = run, on = r.bottom > 0 && r.top < innerHeight;
      /* Lenis already eases the scroll; without it, a light glide takes the steps out of a wheel */
      if (shown === null || snap || window.__manual || lenis || Math.abs(target - shown) > .3 || Math.abs(target - shown) < .0003) shown = target;
      else shown += (target - shown) * (1 - Math.exp(-dt * 18));
      const p = clamp(shown), t = clamp(shown / LANDED);
      const key = shown.toFixed(5);
      if (moved || snap || (on && key !== last)) {
        last = key; redraw = false;
        drawTitle(t);
        /* the bundle comes up out of the green while the title is on its way */
        put(pin, '--in', ease(range(t, .06, .72)).toFixed(3));
        put(pin, '--cue', (1 - range(t, 0, .16)).toFixed(3));
        put(pin, '--dim', drawWords(p).toFixed(2));
        drawStalk(p);
        if (on && reel.draw(p)) pin.classList.add('rolling');
        placeGrab(on ? p : 1, t);
      } else if (redraw && on) {
        /* a sharper or nearer picture has just been unpacked: only the picture needs redrawing */
        redraw = false;
        if (reel.draw(p)) pin.classList.add('rolling');
      }
      pin.classList.toggle('off', !on);
    }
    dirty = false;
  }
  const loop = now => { if (lenis) lenis.raf(now); if (!document.hidden) frame(now); requestAnimationFrame(loop); };
  window.__draw = () => { dirty = true; shown = null; frame(performance.now(), true); };
  window.__untie = toggle;
  window.__reel = reel;

  function layout() {
    room = null;
    if (playing()) reel.resize();
    measureTitle();
    dirty = true;
  }
  let lastW = root.clientWidth, lastH = innerHeight;
  addEventListener('resize', () => {
    /* phones resize when the address bar hides; only refit the page on a real change */
    if (root.clientWidth !== lastW || Math.abs(innerHeight - lastH) > 120) { lastW = root.clientWidth; lastH = innerHeight; layout(); }
    else if (playing()) { room = null; reel.resize(); measureTitle(); }
    dirty = true;
  });
  layout();
  requestAnimationFrame(loop);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(layout);
  addEventListener('load', layout);
  if (location.hash && $(location.hash)) requestAnimationFrame(() => $(location.hash).scrollIntoView());
})();
