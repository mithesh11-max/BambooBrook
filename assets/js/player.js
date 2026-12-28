/* Bamboo Brook: plays the film.
   Every picture was drawn ahead of time by the 3D engine. The film is stored as short runs of video, and the
   browser's own video decoder (usually on the graphics chip) unpacks the runs around the place you have
   scrolled to, so every step of the scroll can show a new, whole picture. Nothing is blended or blurred.
   A browser without that decoder gets a lighter set of still pictures instead.
   A modest laptop, tablet or phone gets the same film at a smaller size ("light"), and a device that
   starts to lag while scrolling is moved to it on the spot. */
(() => {
  'use strict';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const pad = (n, w) => String(n).padStart(w, '0');
  const ROOT = 'assets/film/';

  /* ------------------------------------------------------------ how much can this device take? */
  const nav = window.navigator, link = nav.connection || {};
  const apple = /iPhone|iPad|Macintosh/.test(nav.userAgent);
  const threads = nav.hardwareConcurrency || 8;
  /* Apple's browsers say little about themselves and their hardware copes; the rest are asked */
  const modest = /(^|-)(2g|3g)$/.test(link.effectiveType || '') ||
    (nav.deviceMemory ? nav.deviceMemory <= 4 || threads <= 4 : !apple && threads <= 4);
  const forced = /[?&]film=(light|full)\b/.exec(window.location.search);
  const KEPT = 'bb-light';
  const recall = () => { try { return sessionStorage.getItem(KEPT) === '1'; } catch (e) { return false; } };
  const remember = () => { try { sessionStorage.setItem(KEPT, '1'); } catch (e) { /* private window */ } };

  /* ------------------------------------------------------------ the video files hand their data over here */
  const waiting = {};
  window.BB_CHUNK = (key, sizes, text) => { const take = waiting[key]; if (take) { delete waiting[key]; take(sizes, text); } };
  /* text back to bytes, by the browser's own machinery so that scrolling is not held up */
  function byHand(text) {
    const raw = atob(text), bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return bytes;
  }
  function unpack(text) {
    if (Uint8Array.fromBase64) return Promise.resolve(Uint8Array.fromBase64(text));
    return fetch('data:application/octet-stream;base64,' + text).then(r => r.arrayBuffer())
      .then(b => new Uint8Array(b)).catch(() => byHand(text));
  }
  function fetchRun(key) {
    return new Promise((done, fail) => {
      const tag = document.createElement('script');
      waiting[key] = (sizes, text) => {
        unpack(text).then(bytes => {
          let at = 0;
          done(sizes.map(n => bytes.subarray(at, at += n)));
        }).catch(fail);
      };
      tag.src = `${ROOT}video/${key}.js`;
      tag.onload = () => tag.remove();
      tag.onerror = () => { delete waiting[key]; tag.remove(); fail(new Error(key)); };
      document.head.append(tag);
    });
  }

  /* ------------------------------------------------------------ a reel of video: any frame, soon */
  function videoReel({ key, count, run, gop, codec, w, h, loop, keep, onframe, onfail }) {
    const files = Array.from({ length: Math.ceil(count / run) }, () => ({ units: null, busy: false, tries: 0 }));
    const full = new Map(), small = new Map(), asked = new Set();      /* whole frames; small stand-ins */
    const groups = Math.ceil(count / gop);
    let decoder = null, busy = false, dead = false, at = 0, dir = 1, asSmall = false, resets = 0, loading = 0, shown = 0, watch = 0, speed = 0, moved = -1e9, rest = 0;
    const scrolling = () => performance.now() - moved < 250;

    const config = { codec, codedWidth: w, codedHeight: h, optimizeForLatency: true };
    function open() {
      decoder = new VideoDecoder({ output, error: broke });
      decoder.configure(config);
    }
    function broke(err) {
      if (dead) return;
      /* a browser may take the decoder back from a page left in the background: ask again */
      busy = false; asked.clear();
      if (++resets > 3) { fail(err); return; }
      try { open(); pump(); } catch (e) { fail(e); }
    }
    function fail(err) {
      if (dead) return;
      dead = true; close();
      onfail(err);
    }
    function output(frame) {
      const i = frame.timestamp;
      shown++;
      if (asSmall) {
        const c = document.createElement('canvas');
        c.width = Math.max(1, w >> 2); c.height = Math.max(1, h >> 2);
        c.getContext('2d').drawImage(frame, 0, 0, c.width, c.height);
        frame.close(); small.set(i, c); onframe(i);
        return;
      }
      createImageBitmap(frame).then(bitmap => {
        if (dead) { bitmap.close(); return; }
        full.set(i, bitmap); asked.delete(i); onframe(i);
      }, () => asked.delete(i)).finally(() => frame.close());
    }

    /* files: the one we are in first, then the ones next to it; the rest wait until the page is still */
    function load() {
      const here = Math.floor(at / run), n = files.length, moving = scrolling();
      const order = [here, here + dir, here - dir, here + 2 * dir];
      if (!moving) for (let d = 2; d < n; d++) order.push(here - d * dir, here + (d + 1) * dir);
      for (let j of order) {
        if (loading >= (moving ? 1 : 2)) return;
        if (loop) j = (j % n + n) % n;
        const f = files[j];
        if (!f || f.units || f.busy || f.tries > 2) continue;
        f.busy = true; f.tries++; loading++;
        fetchRun(`${key}-${pad(j, 2)}`).then(units => { f.units = units; }, () => { if (f.tries > 2 && !files.some(o => o.units)) fail(new Error('files')); })
          .finally(() => { f.busy = false; loading--; if (!dead) { onframe(-1); pump(); } });
      }
    }

    const unit = i => { const f = files[Math.floor(i / run)]; return f && f.units && f.units[i % run]; };
    const feed = (i, type) => decoder.decode(new EncodedVideoChunk({ type, timestamp: i, data: unit(i) }));
    const groupAt = k => (loop ? (k % groups + groups) % groups : k);

    /* the runs worth holding: round about us, or, in a quick scroll, out ahead */
    function near() {
      const g = Math.floor(at / gop);
      const list = Math.abs(speed) > .05 ? [g + dir, g, g + 2 * dir, g - dir] : [g, g + dir, g - dir, g + 2 * dir];
      return list.slice(0, keep).map(groupAt);
    }

    /* the next thing worth unpacking */
    function job() {
      for (const k of near()) {
        if (k < 0 || k >= groups) continue;
        const from = k * gop, to = Math.min(count, from + gop);
        if (!unit(from)) continue;
        for (let i = from; i < to; i++) if (!full.has(i) && !asked.has(i)) return { from, to };
      }
      /* idle: a small copy of every eighth picture, so a fast flick always has something close to show */
      if (scrolling()) return null;
      const keys = [];
      for (let i = 0; i < count && keys.length < 6; i += gop) if (!small.has(i) && !full.has(i) && unit(i)) keys.push(i);
      return keys.length ? { keys } : null;
    }
    function trim() {
      const held = new Set(near());
      for (const [i, b] of full) if (!held.has(Math.floor(i / gop))) { b.close(); full.delete(i); }
    }
    async function pump() {
      load();
      if (busy || dead || !decoder || decoder.state !== 'configured') return;
      const next = job();
      if (!next) return;
      busy = true;
      const owner = decoder;
      /* a decoder that takes work and never answers is no use: give up on it */
      if (!watch) watch = setTimeout(() => { if (!shown) fail(new Error('no answer')); }, 8000);
      try {
        asSmall = !!next.keys;
        if (next.keys) next.keys.forEach(i => feed(i, 'key'));
        else {
          trim();
          /* a run of video can only be opened from its first picture */
          for (let i = next.from; i < next.to; i++) { asked.add(i); feed(i, i === next.from ? 'key' : 'delta'); }
        }
        const before = shown;
        await owner.flush();
        if (shown === before) throw new Error('nothing came out');
      } catch (err) {
        if (owner === decoder && owner.state === 'configured') { fail(err); return; }
        return;
      }
      busy = false;
      pump();
    }

    const distance = (a, b) => (loop ? Math.min(Math.abs(a - b), count - Math.abs(a - b)) : Math.abs(a - b));
    function closest(map, i) {
      let best = null, d = Infinity, which = -1;
      for (const [k, v] of map) { const e = distance(k, i); if (e < d) { d = e; best = v; which = k; } }
      return [best, d, which];
    }
    function close() {
      full.forEach(b => b.close()); full.clear(); small.clear(); asked.clear();
      if (decoder && decoder.state !== 'closed') { try { decoder.close(); } catch (e) { /* already gone */ } }
      decoder = null; busy = false;
    }

    VideoDecoder.isConfigSupported(config).then(r => {
      if (dead) return;
      if (!r.supported) { fail(new Error('codec')); return; }
      try { open(); pump(); } catch (e) { fail(e); }
    }, fail);

    return {
      w, h,
      want(i, way) {
        const now = performance.now();
        if (i !== at) {
          speed = (i - at) / Math.max(8, now - moved); moved = now;
          clearTimeout(rest); rest = setTimeout(() => { if (!dead) pump(); }, 300);
        } else if (now - moved > 150) speed = 0;
        at = i; if (way) dir = way; pump();
      },
      /* the picture for frame i, or the closest one there is */
      get(i) {
        const exact = full.get(i);
        if (exact) return { img: exact, exact: true, at: i };
        const [a, da, ka] = closest(full, i), [b, db, kb] = closest(small, i);
        if (a && (da <= gop || da <= db)) return { img: a, exact: false, at: ka };
        return b ? { img: b, exact: false, at: kb } : a ? { img: a, exact: false, at: ka } : null;
      },
      close() { dead = true; clearTimeout(watch); clearTimeout(rest); close(); },
      get count() { return full.size; }
    };
  }

  /* ------------------------------------------------------------ still pictures, for browsers without the decoder */
  function stillReel({ folder, count, every, size, onframe }) {
    const n = Math.ceil(count / every);
    const list = Array.from({ length: n }, (x, i) => ({ url: `${ROOT}${folder}/${pad(i, 3)}.webp`, img: null, ok: false, busy: false, tries: 0 }));
    let cur = 0, flying = 0, dead = false;
    const level = i => (i % 8 === 0 || i === n - 1 ? 1 : i % 4 === 0 ? 2 : i % 2 === 0 ? 3 : 4);
    function pump() {
      while (!dead && flying < 5) {
        let best = null, score = Infinity;
        for (let i = 0; i < n; i++) {
          const f = list[i];
          if (f.ok || f.busy || f.tries > 2) continue;
          const s = (Math.abs(i - cur) < 3 ? 0 : level(i)) * 1000 + Math.abs(i - cur);
          if (s < score) { score = s; best = f; }
        }
        if (!best) return;
        const f = best;
        f.busy = true; f.tries++; flying++;
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => { f.busy = false; f.ok = true; f.img = img; flying--; onframe(-1); pump(); };
        img.onerror = () => { f.busy = false; flying--; setTimeout(pump, 800); };
        img.src = f.url;
      }
    }
    return {
      w: size[0], h: size[1],
      want(i) { const k = clamp(Math.round(i / every), 0, n - 1); if (k !== cur) cur = k; pump(); },
      get(i) {
        const k = clamp(Math.round(i / every), 0, n - 1);
        for (let d = 0; d < n; d++) {
          for (const j of [k - d, k + d]) if (list[j] && list[j].ok) return { img: list[j].img, exact: d === 0, at: j * every };
        }
        return null;
      },
      close() { dead = true; },
      get count() { return list.filter(f => f.ok).length; }
    };
  }

  /* ------------------------------------------------------------ the film on the screen */
  window.BambooFilm = (canvas, data) => {
    const g = canvas.getContext('2d', { alpha: false });
    if (!g || !data) return null;
    const P = data.p, N = P.length;
    let view = '', key = '', set = null, film = null, onframe = () => {}, onlight = () => {};
    let css = [1, 1], fit = null, stale = true, cur = 0, dir = 1, last = null;
    let video = typeof window.VideoDecoder === 'function' && typeof window.createImageBitmap === 'function';
    let light = forced ? forced[1] === 'light' : modest || recall();
    const roomy = (nav.deviceMemory || 8) >= 8;

    const ping = () => onframe();
    function reels() {
      if (film) film.close();
      key = light && data.video[view + '-light'] ? view + '-light' : view;
      if (video) {
        const v = data.video[key];
        film = videoReel({ key, count: N, run: data.run, gop: data.gop, codec: v.codec, w: v.w, h: v.h, keep: view === 'land' && roomy && !light ? 4 : 3, onframe: ping, onfail: failed });
      } else film = stillReel({ folder: `still-${view}`, count: N, every: data.every, size: data.stills[view], onframe: ping });
      stale = true;            /* the screen keeps its last picture until the new reel has one */
      film.want(cur, dir);
    }
    /* go over to the smaller film */
    function lighten() {
      if (light) return;
      light = true;
      onlight();
      if (video) reels(); else stale = true;
    }
    /* the decoder let us down: try the smaller film, then carry on with still pictures */
    function failed(err) {
      if (!video) return;
      if (!light && data.video[view + '-light']) { console.warn('film: trying the smaller film', err && err.message); lighten(); ping(); return; }
      console.warn('film: using still pictures', err && err.message);
      video = false;
      reels(); ping();
    }

    /* ------------------------------------------------------------ is this device keeping up? */
    const times = [];
    let timing = false;
    const born = performance.now();
    function pace() {
      if (light || forced || timing || performance.now() - born < 2500) return;
      timing = true;
      const t = performance.now();
      requestAnimationFrame(() => {
        timing = false;
        const took = performance.now() - t;
        if (took > 400 || document.hidden) return;
        times.push(took); if (times.length > 40) times.shift();
        /* most of the last forty steps of scrolling took longer than a thirty-eighth of a second */
        if (times.length === 40 && times.filter(v => v > 26).length > 24) { remember(); lighten(); ping(); }
      });
    }

    /* ------------------------------------------------------------ fitting the picture to the screen */
    function resize() {
      const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
      const want = w / h < 1 ? 'port' : 'land';
      css = [w, h]; stale = true;
      if (want !== view) { view = want; set = data.sets[view]; reels(); }
    }
    /* The canvas holds just the part of the picture that shows, dot for dot where the screen is as sharp
       as the picture, and the graphics chip stretches it over the screen: nothing is resampled on the way. */
    function refit() {
      const [w, h] = css, fw = film.w, fh = film.h, land = view === 'land';
      const s = Math.max(w / fw, h / fh), vw = w / s, vh = h / s;
      let k = Math.min(1, w * Math.min(window.devicePixelRatio || 1, light ? 1.5 : 2) / vw);
      if (k > .84) k = 1;
      const W = Math.min(Math.round(vw * k), Math.floor(fw * k)), H = Math.min(Math.round(vh * k), Math.floor(fh * k));
      if (W !== canvas.width || H !== canvas.height) { canvas.width = W; canvas.height = H; }
      const dw = fw * k, dh = fh * k;
      let dx = (W - dw) * (land ? .56 : .5), dy = (H - dh) * (land ? .5 : .62);
      if (k === 1) { dx = Math.round(dx); dy = Math.round(dy); }
      fit = { k, dw, dh, dx, dy };
      g.imageSmoothingQuality = light ? 'low' : 'medium';
      stale = false;
    }

    /* on a tall, narrow phone the sides are cut off, so the view follows whatever the film is about */
    function aim(x) {
      if (view !== 'port') return;
      if (!set.centres) {
        const raw = set.box.map(b => (b ? (b[0] + b[2]) / 2 : .5));
        set.centres = raw.map((v, i) => {
          const near = raw.slice(Math.max(0, i - 21), i + 22);
          return near.reduce((a, c) => a + c, 0) / near.length;
        });
      }
      const i = Math.floor(x), j = Math.min(N - 1, i + 1), cw = canvas.width;
      const dx = clamp(cw / 2 - lerp(set.centres[i], set.centres[j], x - i) * fit.dw, cw - fit.dw, 0);
      fit.dx = fit.k === 1 ? Math.round(dx) : dx;
    }

    /* where a film position falls among the frames (not every frame is the same distance from the next) */
    function index(p) {
      let a = 0, b = N - 1;
      while (b - a > 1) { const m = (a + b) >> 1; if (P[m] <= p) a = m; else b = m; }
      return a + clamp((p - P[a]) / (P[b] - P[a] || 1));
    }

    let painted = '';
    function draw(p) {
      if (!view) resize();
      const x = index(p), i = Math.round(x);
      if (i !== cur) { dir = i > cur ? 1 : -1; cur = i; }
      film.want(i, dir);
      const now = film.get(i);
      if (!now) return false;
      if (stale) { refit(); painted = ''; }
      aim(x);
      const { k, dx, dy } = fit, cw = canvas.width, ch = canvas.height;
      /* the same picture in the same place is already there */
      const mark = `${now.at}/${now.img.width}/${dx}/${dy}`;
      if (mark !== painted) {
        painted = mark;
        /* a small stand-in is read in its own scale */
        const qx = now.img.width / film.w, qy = now.img.height / film.h;
        g.drawImage(now.img, -dx / k * qx, -dy / k * qy, cw / k * qx, ch / k * qy, 0, 0, cw, ch);
        pace();
      }
      last = { i, shown: now.at, exact: now.exact };
      return true;
    }

    /* normalised frame co-ordinates to pixels on the screen */
    const toScreen = (nx, ny) => [(fit.dx + nx * fit.dw) * css[0] / canvas.width, (fit.dy + ny * fit.dh) * css[1] / canvas.height];
    function box(p) {
      if (!fit) return null;
      const b = set.box[Math.round(index(p))];
      if (!b) return null;
      aim(index(p));
      return [...toScreen(b[0], b[1]), ...toScreen(b[2], b[3])];
    }

    return {
      draw, resize, box,
      url: (p, which) => `${ROOT}still-${which || view}/${pad(Math.round(index(p) / data.every), 3)}.webp`,
      set onframe(fn) { onframe = fn; },
      set onlight(fn) { onlight = fn; },
      get light() { return light; },
      /* for checking the page */
      get state() {
        return { mode: video ? 'video' : 'stills', name: view, reel: key, light, dots: [canvas.width, canvas.height],
          held: film ? film.count : 0, frame: last && last.i, shown: last && last.shown, exact: !!(last && last.exact) };
      }
    };
  };
})();
