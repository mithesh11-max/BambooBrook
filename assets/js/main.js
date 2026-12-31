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
  const bar = $('.bar'), barLogo = $('.bar-logo'), burger = $('.burger'), menu = $('.menu'), viewer = $('.viewer');
  const menuOpen = () => menu.classList.contains('open');
  let flight = null, headFoot = 0;
  function measureTitle() {
    put(lockup, 'transform', '');
    if (!playing()) { flight = null; return; }
    const small = parseFloat(getComputedStyle(bar).scale) || 1;           /* the header is drawn a little small */
    headFoot = bar.offsetTop + bar.offsetHeight * small;
    const w = barLogo.offsetWidth * small;
    /* offsets, not the box on screen: the fade-in may still be moving it */
    const bw = lockup.offsetWidth, bh = lockup.offsetHeight;
    flight = { x: lockup.offsetLeft, y: lockup.offsetTop, w: bw, h: bh, k: w / bw, left: bar.offsetLeft + barLogo.offsetLeft * small, top: bar.offsetTop + barLogo.offsetTop * small };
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

  /* The header. While the title is in the middle there is nothing up there; the menu and links unfurl as it
     arrives, and the flying logo hands over to the header's own, in a dark box that stays for the rest of
     the page. */
  const hero = $('.hero');
  let landing = 0;
  function drawBar(r) {
    const on = menuOpen();
    const ready = r ? landing > .84 : true;                                /* without the film it is simply there */
    const landed = r ? landing >= .999 : hero.getBoundingClientRect().bottom < 70;
    bar.classList.toggle('plain', !r);
    bar.classList.toggle('in', ready || on);
    bar.classList.toggle('docked', landed || on);
    bar.classList.toggle('solid', !on && (landed || (!r && scrollY > 8)));
    title.classList.toggle('landed', !!r && landed);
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

  /* as the film slides away, its words fade out one by one before they can reach the header */
  const capParts = caps.map(c => [c, $$(':scope > h2, :scope > p, :scope > .join', c)]);
  function clearHeader(r) {
    const rise = pin.offsetHeight - r.bottom;
    for (const [c, parts] of capParts) {
      const leaving = rise > 0 && c.style.visibility === 'visible';
      for (const el of parts) {
        const o = leaving ? clamp((c.offsetTop + el.offsetTop - rise - headFoot - 4) / 48) : 1;
        put(el, 'opacity', o < 1 ? o.toFixed(2) : '');
      }
    }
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

  /* ------------------------------------------------------------ pictures still to be put back
     These files were not recovered. Their tiles stay out of sight instead of showing a broken picture;
     copy the real file into images/ and its tile returns by itself. */
  const AWAITED = `project/7.jpg project/8.jpg project/22.jpeg project/25.jpeg project/26.jpeg
    project/29.jpeg project/33.jpeg gallery/img-l-2.jpg gallery/img-l-3.jpg gallery/img-l-4.jpg
    gallery/img-l-24.jpg gallery/img-l-25.jpg gallery/img-l-14.jpg gallery/img-l-16.jpg gallery/img-l-26.jpg
    gallery/img-l-27.jpg gallery/img-l-35.jpg gallery/img-l-13.jpg gallery/img-l-32.jpg gallery/img-l-37.jpg
    gallery/img-l-17.jpg gallery/img-l-30.jpg gallery/img-l-31.jpg gallery/img-l-36.jpg gallery/img-l-20.jpg
    gallery/img-l-23.jpg certificate/3.jpeg certificate/4.jpeg`.split(/\s+/);
  let recount = () => {};
  for (const name of AWAITED) {
    const src = `images/${name}`;
    const img = $(`.wall img[src="${src}"], .card img[src="${src}"], .honours img[src="${src}"]`);
    if (!img) continue;
    const li = img.closest('li');
    li.classList.add('awaited');
    const probe = new Image();
    probe.onload = () => { li.classList.remove('awaited'); recount(); };
    probe.onerror = () => { li.parentElement.append(li); recount(); };     /* out of the way of the first rows */
    probe.src = src;
  }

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
    const lead = cards.find(c => !c.hidden && !c.classList.contains('awaited'));
    cards.forEach(c => c.classList.toggle('lead', c === lead));
    grid.classList.toggle('open', every || kind !== 'all');
    const have = $$('.card:not(.awaited)', grid).length;
    gridMore.textContent = `Show all ${have} pieces`;
    gridMore.hidden = every || kind !== 'all' || have <= FIRST;
    chips.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.show === kind)));
    dirty = true;
  }
  chips.forEach(b => b.addEventListener('click', () => { kind = b.dataset.show; paintGrid(); }));
  gridMore.addEventListener('click', () => {
    every = true; paintGrid();
    const next = $('a', $$('.card:not(.awaited)', grid)[FIRST]);
    if (next) next.focus({ preventScroll: true });
  });
  recount = () => {
    const photos_ = $$('li:not(.awaited)', wall).length;
    wallMore.textContent = `Show all ${photos_} photos`;
    wallMore.hidden = wall.classList.contains('open') || photos_ <= 12;
    paintGrid();
  };
  recount();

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

  /* the sentence on screen: a greyed opening (not every sentence has one) and the words that follow it */
  const leadEl = $('.lead', why), whole = b => (b.dataset.lead + ' ' + b.dataset.words).trim();
  let line = whole(tabs[0]), lead = tabs[0].dataset.lead;
  function say(text, opening) {
    line = text; lead = opening;
    const n = opening.length;
    leadEl.textContent = text.slice(0, n);
    tw.textContent = text.slice(n ? n + 1 : 0);
  }

  function choose(k, now) {
    if (k === at) { held = 0; return; }
    at = k; held = 0;
    const b = tabs[k];
    tabs.forEach((x, i) => { x.setAttribute('aria-pressed', String(i === k)); x.style.removeProperty('--run'); });
    photos.forEach((x, i) => x.classList.toggle('on', i === k));
    said.textContent = b.dataset.cap;
    if (calm) {
      say(whole(b), b.dataset.lead); sub.textContent = b.dataset.sub;
      window_.setAttribute('d', b.dataset.shape); echo.setAttribute('d', b.dataset.shape);
      return;
    }
    fromShape = shownShape; fromEcho = shownEcho; turned = now;
    const same = lead && lead === b.dataset.lead;      /* a shared opening stays while the rest is retyped */
    typing = { old: line, was: lead, next: whole(b), lead: b.dataset.lead, keep: same ? Math.min(line.length, lead.length + 1) : 0, start: now };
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
      if (left > typing.keep) say(typing.old.slice(0, left), typing.was);
      else {
        const n = typing.keep + Math.floor((now - typing.start - (typing.old.length - typing.keep) * ERASE) / TYPE);
        say(typing.next.slice(0, n), typing.lead);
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
  const hold = () => {
    const on = menuOpen() || viewer.open;
    root.style.overflow = on ? 'hidden' : '';
    if (lenis) lenis[on ? 'stop' : 'start']();
  };
  viewer.addEventListener('close', hold);
  const show = d => { d.showModal(); hold(); };
  const behind = () => $$('body > main, body > footer, body > .glide, body > .skip');
  function setMenu(open) {
    if (open === menuOpen()) return;
    if (open) {
      halt();
      const b = burger.getBoundingClientRect();
      menu.style.setProperty('--ox', `${b.left + b.width / 2}px`);
      menu.style.setProperty('--oy', `${b.top + b.height / 2}px`);
      /* mark the part of the page being looked at */
      const links = $$('a[href^="#"]', menu);
      let here = links[0];
      for (const a of links) { const t = $(a.getAttribute('href')); if (t && t.getBoundingClientRect().top < innerHeight * .45) here = a; }
      links.forEach(a => a === here ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    } else if (menu.contains(document.activeElement)) burger.focus({ preventScroll: true });
    menu.classList.toggle('open', open);
    bar.classList.toggle('open', open);
    menu.inert = !open;
    behind().forEach(el => (el.inert = open));
    burger.setAttribute('aria-expanded', String(open));
    hold();
    dirty = true;
  }
  menu.inert = true;
  burger.addEventListener('click', () => setMenu(!menuOpen()));
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && menuOpen()) { setMenu(false); burger.focus({ preventScroll: true }); } });
  if (viewer.showModal) {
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
      set = $$(`a[data-view="${a.dataset.view}"]`).filter(x => !x.closest('[hidden], .awaited'));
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

  /* ------------------------------------------------------------ what we do: a name, and its picture in the canes */
  const canes = $('.canes');
  if (canes) {
    const picks = $$('.pick'), notes = $$('.note'), said = $('figcaption', canes), slices = $$('.slice', canes);
    let wanted = 0;
    const choose = k => {
      if (k === wanted) return;
      wanted = k;
      picks.forEach((b, i) => b.setAttribute('aria-pressed', String(i === k)));
      notes.forEach((n, i) => n.classList.toggle('on', i === k));
      const { shot, pos, alt } = picks[k].dataset;
      const ahead = new Image();
      /* the new picture grows up cane by cane, over the old one, once it has arrived */
      ahead.onload = ahead.onerror = () => {
        if (wanted !== k) return;
        said.textContent = alt;
        for (const slice of slices) {
          const img = new Image();
          img.alt = ''; img.className = 'next'; img.style.objectPosition = pos; img.src = shot;
          const under = [...slice.children];
          slice.append(img);
          setTimeout(() => under.forEach(o => o.remove()), 1200);
        }
      };
      ahead.src = shot;
    };
    picks.forEach((b, i) => {
      b.addEventListener('click', () => choose(i));
      b.addEventListener('focus', () => choose(i));
      b.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') choose(i); });
    });
  }

  /* ------------------------------------------------------------ in-page links */
  document.addEventListener('click', ev => {
    const a = ev.target.closest('a[href^="#"]');
    if (!a) return;
    const to = $(a.getAttribute('href'));
    if (!to) return;
    ev.preventDefault();
    setMenu(false);
    if (lenis) { lenis.start(); lenis.scrollTo(to, { duration: 1.4 }); } else to.scrollIntoView();
    history.replaceState(null, '', a.getAttribute('href'));
    if (a.classList.contains('skip')) { to.setAttribute('tabindex', '-1'); to.focus({ preventScroll: true }); }
  });

  /* ------------------------------------------------------------ up and down buttons, on touch screens
     A tap carries the film on to the next finished piece and rests there, its title in view. Held down, it goes
     on from piece to piece, waiting on each. The pace is set in film pictures a second, so the movement
     is even: unhurried through the changes, and the same on every screen size. */
  const PACE = 30;                     /* about two and a half seconds for one piece to become the next */
  const OPENING = 17;                  /* the title's short flight is taken more gently */
  const WORD = 260, LEAST = 1800, MOST = 5500;   /* held down: it waits on each piece as long as its words take to read */
  let ride = null;                     /* the film while a button is moving it */
  let drive = () => {}, halt = () => {}, dress = () => {};

  if (playing() && matchMedia('(pointer: coarse)').matches) {
    const pad = $('.glide'), [up, down] = $$('button', pad);
    const P = window.BB_FILM.p, last = P.length - 1;
    /* film positions and picture numbers, either way */
    const picture = p => {
      let a = 0, b = last;
      while (b - a > 1) { const m = (a + b) >> 1; if (P[m] <= p) a = m; else b = m; }
      return a + clamp((p - P[a]) / (P[b] - P[a] || 1));
    };
    const position = x => { const a = Math.min(last - 1, Math.floor(x)); return lerp(P[a], P[a + 1], x - a); };
    /* where it rests: the opening title, the tied bundle (before the ropes give), each piece, and the lit cottage */
    const marks = [0, .05, ...stops.slice(1, -1), 1].map(picture);
    const beyond = (x, way) => (way > 0 ? marks.find(m => m > x + 6) : [...marks].reverse().find(m => m < x - 6));
    const current = () => picture(atScroll(scrollY - filmTop()));
    /* the words on show there, less the second or so they are already in view on the way in and out */
    const rest = x => {
      const p = position(x), cap = caps.find(c => p >= +c.dataset.from && p <= +c.dataset.to);
      const words = cap ? $$('h2, p', cap).reduce((n, el) => n + el.textContent.trim().split(/\s+/).length, 0) : 0;
      return clamp(words * WORD - 1200, LEAST, MOST);
    };
    let press = null, before = 0, shownPad = null;

    halt = () => {
      if (!ride) return;
      ride = null; dirty = true;
      up.classList.remove('going'); down.classList.remove('going');
    };
    function go(way) {
      /* a second tap the same way asks for one piece further */
      if (ride && ride.way === way) {
        const further = beyond(ride.goal, way);
        if (further !== undefined) { ride.goal = further; ride.until = 0; }
        return;
      }
      const x = ride ? ride.x : current();
      const goal = beyond(x, way);
      if (goal === undefined) {
        halt();
        if (way > 0) $('#why').scrollIntoView({ behavior: 'smooth' });      /* after the cottage, on to the page */
        return;
      }
      ride = { x, way, goal, v: 0, until: 0, rested: null, y: scrollY, p: position(x) };
      before = 0;
      up.classList.toggle('going', way < 0); down.classList.toggle('going', way > 0);
    }

    drive = now => {
      if (!ride) return;
      /* if the page was moved some other way, leave it to the visitor */
      if (Math.abs(scrollY - ride.y) > 6) { halt(); return; }
      const dt = before ? Math.min(.05, (now - before) / 1000) : 1 / 60; before = now;
      if (ride.until) {                        /* waiting on a piece while the button is held */
        if (now < ride.until) return;
        const next = beyond(ride.x, ride.way);
        if (next === undefined || !press) { halt(); return; }
        ride.goal = next; ride.until = 0;
      }
      const cruise = Math.min(ride.x, ride.goal) < marks[1] - 1 ? OPENING : PACE;
      const left = Math.max(0, (ride.goal - ride.x) * ride.way);
      /* ease away, hold the pace, ease in to rest */
      ride.v = Math.min(cruise, ride.v + cruise / .45 * dt, Math.sqrt(2 * cruise / .7 * left) + 3);
      ride.x += ride.way * Math.min(left, ride.v * dt);
      const there = (ride.goal - ride.x) * ride.way < .3;
      if (there) ride.x = ride.goal;
      ride.p = position(ride.x);
      scrollTo(0, filmTop() + scrollFor(ride.p));
      ride.y = scrollY;
      if (there) {
        if (press) { ride.until = now + rest(ride.x); ride.v = 0; ride.rested = ride.x; }
        else halt();
      }
    };

    function release() {
      if (!press) return;
      const held = performance.now() - press.at > 450;
      press = null;
      if (!ride || !held) return;              /* a tap: it finishes the step it was asked for */
      if (ride.until) { halt(); return; }
      /* let go just after it set off from a piece: settle right there; otherwise finish the move to the next */
      if (ride.rested !== null && Math.abs(ride.x - ride.rested) < 7) ride.goal = ride.x + ride.way * Math.min(3, Math.abs(ride.goal - ride.x));
    }
    [[up, -1], [down, 1]].forEach(([b, way]) => {
      b.addEventListener('pointerdown', ev => {
        if (ev.button > 0 || b.getAttribute('aria-disabled') === 'true') return;
        ev.preventDefault();
        try { b.setPointerCapture(ev.pointerId); } catch (err) { /* the finger has already gone */ }
        press = { at: performance.now() };
        go(way);
      });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => b.addEventListener(n, release));
      b.addEventListener('click', ev => { if (ev.detail === 0 && b.getAttribute('aria-disabled') !== 'true') go(way); });  /* keys */
      b.addEventListener('contextmenu', ev => ev.preventDefault());
    });
    /* a touch anywhere else, the wheel or a key stops it at once */
    addEventListener('pointerdown', ev => { if (!pad.contains(ev.target)) halt(); }, { capture: true, passive: true });
    addEventListener('wheel', () => halt(), { passive: true });
    addEventListener('keydown', ev => { if (!pad.contains(ev.target)) halt(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { press = null; halt(); } });

    /* the buttons are there while the film is on the screen */
    dress = (r, p) => {
      const on = r.top < 2 && r.bottom > innerHeight * .65;
      const state = `${on}${p > .002}`;
      if (state === shownPad) return;
      shownPad = state;
      pad.classList.toggle('on', on);
      up.setAttribute('aria-disabled', String(!(p > .002)));
      if (!on && !press) halt();
    };
    root.classList.add('touch');
  }

  /* ------------------------------------------------------------ one loop */
  let lastY = -1, then = performance.now(), shown = null, last = '';
  function frame(now, snap) {
    const dt = Math.min(.05, Math.max(0, (now - then) / 1000)); then = now;
    const moved = dirty || scrollY !== lastY;
    lastY = scrollY;
    const run = playing() ? { r: film.getBoundingClientRect() } : null;
    /* while a button is driving, its own position is used: the browser rounds scrolling to whole pixels */
    if (run) run.target = ride ? ride.p : atScroll(-run.r.top);
    if (run && moved) dress(run.r, run.target);
    if (moved && !run) drawBar(null);
    if (moved) drawDepth();
    drawWhy(now);
    if (run) {
      const { r, target } = run, on = r.bottom > 0 && r.top < innerHeight;
      /* Lenis already eases the scroll; without it, a light glide takes the steps out of a wheel */
      if (shown === null || snap || window.__manual || lenis || ride || Math.abs(target - shown) > .3 || Math.abs(target - shown) < .0003) shown = target;
      else shown += (target - shown) * (1 - Math.exp(-dt * 18));
      const p = clamp(shown), t = clamp(shown / LANDED);
      const key = shown.toFixed(5);
      if (moved || snap || (on && key !== last)) {
        last = key; redraw = false;
        drawTitle(t);
        landing = t;
        drawBar(r);
        /* the bundle comes up out of the green while the title is on its way */
        put(pin, '--in', ease(range(t, .06, .72)).toFixed(3));
        put(pin, '--cue', (1 - range(t, 0, .16)).toFixed(3));
        put(pin, '--dim', drawWords(p).toFixed(2));
        clearHeader(r);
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
  const loop = now => { if (lenis) lenis.raf(now); if (!document.hidden) { drive(now); frame(now); } requestAnimationFrame(loop); };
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
    if (root.clientWidth !== lastW) halt();            /* turned on its side */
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
