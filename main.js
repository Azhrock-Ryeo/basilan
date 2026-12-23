/* Raayat × Yakan (concept 04) · UI, scroll choreography and sound.
   Hero: the weave of concept 03 (weave.js). On scroll its rows thin into threads and
   bend into the contour lines of the Raayat terrain (inline module in index.html).
   The terrain reads window.RAAYAT each frame. One loop, one Lenis, one ScrollTrigger. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  if (!reduced) root.classList.add('motion');
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(e0, e1, x) { var t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }

  /* Shared state, read by the terrain */
  var S = window.RAAYAT = window.RAAYAT || {};
  S.hero = 0; S.shot = 'hero'; S.focus = null; S.reduced = reduced;
  S.mouse = { x: 0, y: 0, active: false };
  // While the weave still fully covers the page the terrain does not render.
  // S.reveal (0..1) is the contour draw-in target. It completes behind the cloth backdrop
  // (S.cover, 1..0), so the island is ready when the threads settle onto its contours.
  S.veiled = !reduced; S.reveal = reduced ? 1 : 0; S.cover = reduced ? 0 : 1;

  /* ---------- One loop for everything (GSAP ticker if present) ---------- */
  var loopFns = [];
  window.RaayatLoop = {
    add: function (fn) { loopFns.push(fn); }
  };
  function runLoop(time, dt) {
    if (document.hidden) return;
    for (var i = 0; i < loopFns.length; i++) loopFns[i](time, dt);
  }
  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    if (window.SplitText) gsap.registerPlugin(SplitText);
    gsap.ticker.add(function (t, dt) { runLoop(t, dt / 1000); });
  } else {
    var last = performance.now();
    (function raf(now) {
      runLoop(now / 1000, Math.min(0.1, (now - last) / 1000));
      last = now;
      requestAnimationFrame(raf);
    })(last);
  }

  /* ---------- Lenis smooth scroll ---------- */
  var lenis = null;
  if (!reduced && typeof window.Lenis !== 'undefined') {
    try {
      lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
      if (hasGsap) {
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
        gsap.ticker.lagSmoothing(0);
      } else {
        (function lraf(t) { lenis.raf(t); requestAnimationFrame(lraf); })(performance.now());
      }
    } catch (e) { lenis = null; }
  }
  function scrollToEl(el) {
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: 0, duration: 1.6 });
    else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var t = document.querySelector(id);
      if (!t) return;
      e.preventDefault();
      closeMenu();
      scrollToEl(t);
      t.setAttribute('tabindex', '-1');
      t.focus({ preventScroll: true });
      history.replaceState(null, '', id);
    });
  });

  /* ---------- Header & mobile menu ---------- */
  var header = document.querySelector('.site-header');
  var menuBtn = document.querySelector('.menu-btn');
  function closeMenu() {
    if (!root.classList.contains('menu-open')) return;
    root.classList.remove('menu-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    if (lenis) lenis.start();
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      var open = !root.classList.contains('menu-open');
      root.classList.toggle('menu-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      if (lenis) { open ? lenis.stop() : lenis.start(); }
      if (open) { var first = document.querySelector('.nav a'); if (first) first.focus(); }
    });
    document.addEventListener('keydown', function (e) {
      if (!root.classList.contains('menu-open')) return;
      if (e.key === 'Escape') { closeMenu(); menuBtn.focus(); return; }
      if (e.key === 'Tab') {
        // Keep focus inside the open full-screen menu (menu button + nav links)
        var items = [menuBtn].concat(Array.prototype.slice.call(document.querySelectorAll('.nav a')));
        var i = items.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
        else if (!e.shiftKey && (i === items.length - 1 || i < 0)) { e.preventDefault(); items[0].focus(); }
      }
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 900) closeMenu(); });
  }

  /* ---------- Hero: the weave (concept 03) ---------- */
  var heroEl = document.querySelector('.hero');
  var stage = document.getElementById('heroStage');
  var canvas = document.getElementById('weave');
  var heroContent = document.getElementById('heroContent');
  var veil = stage && stage.querySelector('.hero__veil');
  var fallback = stage && stage.querySelector('.hero__fallback');
  var weave = null;
  try {
    if (stage && window.YakanWeave && canvas && canvas.getContext && canvas.getContext('2d')) {
      weave = new window.YakanWeave.Hero(canvas, stage, heroContent, { reduce: reduced });
    }
  } catch (err) { weave = null; }
  if (stage) {
    if (!weave) stage.classList.add('no-canvas', 'is-open');
    if (reduced) stage.classList.add('is-open');
  }
  // the curtain reveal of the title runs whenever the weave animates, with or without GSAP
  if (weave && !reduced) root.classList.add('hero-anim');
  root.classList.remove('hero-wait');
  function markOpen() { if (stage) stage.classList.add('is-open'); root.classList.add('hero-open'); }
  if (!weave || reduced) markOpen();
  if (!heroEl || reduced) { S.veiled = false; S.reveal = 1; S.cover = 0; }
  setTimeout(markOpen, 6000); // safety: always reveal the title and header

  var heroP = 0, heroInView = true, weaveCleared = false, lastY = window.scrollY || 0;
  if (heroEl && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { heroInView = e[0].isIntersecting; }).observe(heroEl);
  }
  function heroScroll(y) {
    if (!heroEl || reduced) return;
    var r = heroEl.getBoundingClientRect();
    var span = Math.max(1, heroEl.offsetHeight - window.innerHeight);
    var p = clamp(-r.top / span, 0, 1);
    heroP = p;
    if (weave) weave.setScroll(p, (y - lastY) * 0.6);
    lastY = y;
    // the cloth backdrop stays until the threads lie on the contours, then lifts off the island
    var cover = 1 - smooth(0.68, 0.94, p);
    S.cover = cover;
    if (veil) veil.style.opacity = cover.toFixed(3);
    if (fallback && !weave) fallback.style.opacity = (0.9 * cover).toFixed(3); // CSS stripes (no 2D canvas) part too
    if (heroContent) {
      heroContent.style.transform = 'translate3d(0,' + (p * window.innerHeight * 0.3).toFixed(1) + 'px,0) scale(' + (1 - p * 0.08).toFixed(3) + ')';
      heroContent.style.opacity = clamp(1 - p * 3.4, 0, 1).toFixed(3);
    }
    stage.style.setProperty('--out', clamp(1 - p * 4, 0, 1).toFixed(3));
    stage.classList.toggle('is-leaving', p > 0.5);
    if (p < 0.6) closePlace(false);
    S.veiled = p < 0.2;
    S.reveal = smooth(0.2, 0.5, p);
  }
  // Weave frames: only while the hero is on screen and not yet handed over to the terrain
  window.RaayatLoop.add(function () {
    if (!weave) return;
    // weave.js marks the stage is-open when the curtain parts; bring the header in with it
    if (stage.classList.contains('is-open') && !root.classList.contains('hero-open')) root.classList.add('hero-open');
    // galpha in weave.js reaches 0 at p = 0.98: stop drawing once nothing is left to see
    if (heroInView && heroP < 0.98) {
      weave.frame(performance.now());
      if (weaveCleared) { weaveCleared = false; canvas.style.visibility = ''; }
    } else if (!weaveCleared) {
      weave.clear(); weaveCleared = true; canvas.style.visibility = 'hidden';
    }
  });

  /* ---------- Scroll: hero transition, island progress, header state ---------- */
  var island = document.querySelector('.island');
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    header.classList.toggle('is-scrolled', y > 40);
    heroScroll(y);
    if (island) {
      var r = island.getBoundingClientRect();
      var span = Math.max(1, island.offsetHeight - window.innerHeight * 0.6);
      S.hero = Math.min(1, Math.max(0, -r.top / span));
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var rT = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rT);
    rT = setTimeout(function () {
      // measure the title gap without the scroll transform, then re-apply it
      if (heroContent) heroContent.style.transform = '';
      if (weave) weave.resize();
      onScroll();
    }, 160);
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      if (!weave) return;
      if (heroContent) heroContent.style.transform = '';
      weave.remeasure();
      onScroll();
    });
  }

  /* ---------- Camera shots per section ---------- */
  var hud = document.querySelector('.hud');
  var hudText = hud && hud.querySelector('.hud__text');
  var navLinks = document.querySelectorAll('.nav a');
  var shotEls = document.querySelectorAll('[data-shot]');
  function setShot(el) {
    var shot = el.getAttribute('data-shot');
    if (S.shot === shot && hudText && hudText.textContent === el.getAttribute('data-hud')) return;
    S.shot = shot;
    if (shot !== 'island' && shot !== 'hero') closePlace(false);
    if (hud) hud.classList.toggle('is-hero', shot === 'hero');
    if (hudText) hudText.textContent = el.getAttribute('data-hud') || '';
    var sec = el.closest('section');
    var id = sec && sec.id ? '#' + sec.id : '';
    navLinks.forEach(function (a) { a.classList.toggle('is-current', a.getAttribute('href') === id); });
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) setShot(en.target); });
    }, { rootMargin: '-48% 0px -48% 0px' });
    shotEls.forEach(function (el) { io.observe(el); });
  }
  document.addEventListener('raayat:ready', function () { if (hud) hud.classList.add('is-on'); });

  /* ---------- LGU list <-> waypoints ---------- */
  var lguLinks = document.querySelectorAll('[data-lgu]');
  function setFocus(id) {
    S.focus = id;
    lguLinks.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('data-lgu') === id); });
  }
  lguLinks.forEach(function (a) {
    var id = a.getAttribute('data-lgu');
    a.addEventListener('mouseenter', function () { setFocus(id); });
    a.addEventListener('focus', function () { setFocus(id); });
    a.addEventListener('mouseleave', function () { setFocus(null); });
    a.addEventListener('blur', function () { setFocus(null); });
  });
  document.addEventListener('raayat:hover', function (e) { setFocus(e.detail && e.detail.id || null); });

  /* ---------- Place card: a point, a list name or a landmark button selects a place ---------- */
  S.select = null;
  var PLACES = window.BASILAN_PLACES || [];
  var card = document.getElementById('place');
  var marks = document.getElementById('marks');
  var opener = null;
  function degrees(v, pos, neg) {
    var a = Math.abs(v), d = Math.floor(a), m = Math.round((a - d) * 60);
    if (m === 60) { d++; m = 0; }
    return d + '°' + (m < 10 ? '0' : '') + m + '′ ' + (v < 0 ? neg : pos);
  }
  function closePlace(refocus) {
    if (!S.select) return;
    S.select = null;
    card.hidden = true;
    root.classList.remove('place-open');
    markSelected();
    document.dispatchEvent(new CustomEvent('raayat:select'));
    if (refocus && opener && opener.isConnected) opener.focus({ preventScroll: true });
    opener = null;
  }
  function markSelected() {
    document.querySelectorAll('[data-lgu], [data-mark]').forEach(function (el) {
      var on = (el.getAttribute('data-lgu') || el.getAttribute('data-mark')) === S.select && !!S.select;
      el.classList.toggle('is-selected', on);
      if (el.tagName === 'BUTTON') el.setAttribute('aria-pressed', String(on));
    });
  }
  function openPlace(id, from) {
    var p = PLACES.filter(function (q) { return q.id === id; })[0];
    if (!p || !card) return;
    if (S.select === id) { closePlace(true); return; }
    S.select = id;
    opener = from || null;
    card.querySelector('.place__sub').textContent = p.sub;
    card.querySelector('.place__name').textContent = p.name;
    card.querySelector('.place__text').textContent = p.text;
    card.querySelector('.place__pos').textContent = (p.approx ? 'Approximate position: ' : '') + degrees(p.lat, 'N', 'S') + ', ' + degrees(p.lon, 'E', 'W');
    var link = card.querySelector('.place__link');
    link.hidden = !(p.href || p.link);
    if (!link.hidden) {
      link.href = p.href || p.link;
      link.textContent = p.linkText || 'Open the ' + p.name + ' page';
    }
    card.hidden = false;
    root.classList.add('place-open');
    markSelected();
    document.dispatchEvent(new CustomEvent('raayat:select'));
    if (from) card.focus({ preventScroll: true });
  }
  if (card) {
    document.addEventListener('raayat:pick', function (e) { openPlace(e.detail.id); });
    card.querySelector('.place__close').addEventListener('click', function () { closePlace(true); });
    card.querySelector('.place__link').addEventListener('click', function (e) {
      var href = this.getAttribute('href');
      if (href.charAt(0) !== '#') return;
      e.preventDefault();
      closePlace(false);
      scrollToEl(document.querySelector(href));
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !root.classList.contains('menu-open')) closePlace(true); });
    // the list links stay ordinary links until the map is running
    lguLinks.forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (!root.classList.contains('gl-ready') || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        openPlace(a.getAttribute('data-lgu'), a);
      });
    });
    PLACES.forEach(function (p) {
      if (p.kind !== 'poi' || !marks) return;
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-mark', p.id);
      b.setAttribute('aria-pressed', 'false');
      b.innerHTML = window.BASILAN_ICON(p.icon);
      b.appendChild(document.createTextNode(p.name));
      b.addEventListener('click', function () { openPlace(p.id, b); });
      b.addEventListener('mouseenter', function () { setFocus(p.id); });
      b.addEventListener('mouseleave', function () { setFocus(null); });
      marks.appendChild(b);
    });
  }

  /* ---------- Pointer for terrain torch + parallax ---------- */
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    S.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    S.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    S.mouse.active = true;
  }, { passive: true });
  window.addEventListener('mouseout', function (e) { if (!e.relatedTarget) S.mouse.active = false; });
  window.addEventListener('blur', function () { S.mouse.active = false; });

  /* ---------- Service tiles spotlight ---------- */
  document.querySelectorAll('.svc').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- Card tilt ---------- */
  if (!reduced && window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.card a').forEach(function (a) {
      a.addEventListener('pointermove', function (e) {
        var r = a.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        a.style.transform = 'rotateY(' + (px * 8).toFixed(2) + 'deg) rotateX(' + (-py * 8).toFixed(2) + 'deg) translateZ(0)';
      });
      a.addEventListener('pointerleave', function () { a.style.transform = ''; });
    });
  }

  /* ---------- Works: horizontal rail, tabs, counter ---------- */
  var track = document.querySelector('.works__track');
  var viewport = document.querySelector('.works__viewport');
  var cards = track ? track.querySelectorAll('.card') : [];
  var tabs = document.querySelectorAll('.tabs button');
  var countEl = document.querySelector('.works__count b');
  var worksST = null;
  function setActiveCard(i) {
    tabs.forEach(function (b, j) { b.classList.toggle('is-active', i === j); });
    if (countEl) countEl.textContent = (i < 9 ? '0' : '') + (i + 1);
  }
  setActiveCard(0);
  if (viewport) {
    viewport.addEventListener('scroll', function () {
      if (worksST) return;
      var vc = viewport.scrollLeft + viewport.clientWidth / 2, best = 0, bd = 1e9;
      cards.forEach(function (c, i) { var d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - vc); if (d < bd) { bd = d; best = i; } });
      setActiveCard(best);
    }, { passive: true });
  }
  tabs.forEach(function (b) {
    b.addEventListener('click', function () {
      var i = +b.getAttribute('data-card');
      var card = cards[i];
      if (!card) return;
      if (worksST) {
        var y = worksST.start + (worksST.end - worksST.start) * (i / Math.max(1, cards.length - 1));
        if (lenis) lenis.scrollTo(y, { duration: 1.2 }); else window.scrollTo({ top: y, behavior: 'smooth' });
      } else {
        viewport.scrollTo({ left: card.offsetLeft - (viewport.clientWidth - card.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' });
      }
      setActiveCard(i);
    });
  });

  cards.forEach(function (c, i) {
    c.addEventListener('focusin', function () {
      if (!worksST) return;
      if (viewport) viewport.scrollLeft = 0;
      var y = worksST.start + (worksST.end - worksST.start) * (i / Math.max(1, cards.length - 1));
      if (lenis) lenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y);
      setActiveCard(i);
    });
  });

  /* ---------- Simple reveal (works without GSAP) ---------- */
  if (!reduced && 'IntersectionObserver' in window) {
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); rio.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    document.querySelectorAll('.reveal').forEach(function (el) { rio.observe(el); });
  }

  /* ---------- Count-up stats ---------- */
  if (!reduced && 'IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        cio.unobserve(en.target);
        var el = en.target, end = +el.getAttribute('data-count'), comma = el.getAttribute('data-format') === 'comma';
        var t0 = performance.now();
        (function step(now) {
          var p = Math.min(1, (now - t0) / 1800), e = 1 - Math.pow(1 - p, 4);
          var v = Math.round(end * e);
          el.textContent = comma ? v.toLocaleString('en-US') : String(v);
          if (p < 1) requestAnimationFrame(step);
        })(t0);
      });
    }, { threshold: 0.6 });
    document.querySelectorAll('[data-count]').forEach(function (el) { cio.observe(el); });
  }

  /* ---------- GSAP choreography ---------- */
  if (hasGsap && !reduced) {
    var mm = gsap.matchMedia();

    /* Island: the title arrives over the top-down map, then drifts away as the camera tilts */
    var isl = document.querySelector('.island .display');
    if (isl && window.SplitText) {
      var split = new SplitText(isl.querySelectorAll('.line'), { type: 'words,chars', wordsClass: 'wd', charsClass: 'ch' });
      gsap.from(split.chars, { yPercent: 110, opacity: 0, duration: 1.3, ease: 'expo.out', stagger: 0.02,
        scrollTrigger: { trigger: '.island', start: 'top 55%' } });
    }
    gsap.from('.island__title .rule, .island__lede, .island__hint', { y: 20, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.1,
      scrollTrigger: { trigger: '.island', start: 'top 55%' } });
    gsap.from('.bases__list li, .bases__other', { x: 30, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.045,
      scrollTrigger: { trigger: '.island', start: 'top 60%' } });

    mm.add('(min-width: 761px)', function () {
      gsap.to('.island__title', { yPercent: -18, opacity: 0, ease: 'none',
        scrollTrigger: { trigger: '.island', start: '28% top', end: '50% top', scrub: true } });
      gsap.fromTo('.tagline', { letterSpacing: '0.52em' }, { letterSpacing: '0.9em', opacity: 0, ease: 'none',
        scrollTrigger: { trigger: '.island', start: '18% top', end: '50% top', scrub: true } });
      gsap.to('.bases', { x: 40, opacity: 0, ease: 'none',
        scrollTrigger: { trigger: '.island', start: '30% top', end: '54% top', scrub: true } });
    });

    /* Capitol image parallax */
    gsap.fromTo('.capitol-fig__frame img', { scale: 1.25, yPercent: -6 }, { scale: 1, yPercent: 6, ease: 'none',
      scrollTrigger: { trigger: '#capitol', start: 'top bottom', end: 'bottom top', scrub: true } });

    /* Governor portrait: clip reveal + inner parallax */
    gsap.fromTo('.gov__portrait', { clipPath: 'inset(18% 12% 18% 12%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
      scrollTrigger: { trigger: '.gov', start: 'top 85%', end: 'top 25%', scrub: true } });
    gsap.fromTo('.gov__portrait img', { scale: 1.3, yPercent: -4 }, { scale: 1.02, yPercent: 4, ease: 'none',
      scrollTrigger: { trigger: '.gov', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.gov__name', { letterSpacing: '0.2em', opacity: 0, duration: 1.6, ease: 'expo.out',
      scrollTrigger: { trigger: '.gov__name', start: 'top 85%' } });

    /* Works: pinned horizontal rail on desktop.
       The rail's position is recomputed from the pin's progress on every frame and clamped to
       [last card .. first card], so it can never slide past the cards, whatever happens to
       the page (resize, zoom, Back/forward cache, refresh order, fast flicks). */
    mm.add('(min-width: 901px) and (min-height: 440px)', function () {
      if (!track) return;
      var pinEl = document.querySelector('.works__pin');
      viewport.classList.add('is-pinned');
      pinEl.classList.add('is-fit');
      viewport.scrollLeft = 0;
      var D = 0, lefts = [], widths = [];
      function measure() {
        D = Math.max(0, track.scrollWidth - viewport.clientWidth);
        var base = track.offsetLeft;
        cards.forEach(function (c, i) { lefts[i] = c.offsetLeft - base; widths[i] = c.offsetWidth; });
      }
      measure();
      /* scroll length: never shorter than ~1.2 screens, so one fast wheel flick can't skip all 8 cards */
      var len = function () { measure(); return Math.max(D * 1.6, window.innerHeight * 1.2); };
      var cur = 0, target = 0, shown = null, written = '', lastIdx = -1;
      function clampX(v) { return Math.min(0, Math.max(-D, v)); }
      function render(force) {
        target = clampX(target);
        var nx = cur + (target - cur) * 0.16;
        if (Math.abs(target - nx) < 0.25) nx = target;
        nx = clampX(nx);
        /* settled and untouched: nothing to do (reading an inline style does not force layout) */
        if (!force && nx === shown && track.style.transform === written) return;
        var moved = force || nx !== shown;
        cur = shown = nx;
        track.style.transform = 'translate3d(' + nx.toFixed(2) + 'px,0,0)';
        written = track.style.transform; /* the browser's normalised form, for the check above */
        if (!moved) return; /* only an outside rewrite was repaired */
        var vw = viewport.clientWidth || window.innerWidth;
        cards.forEach(function (c, i) {
          /* rise-in as each card enters from the right */
          var vl = lefts[i] + nx, k = Math.min(1, Math.max(0, (vw - vl) / (vw * 0.45))), q = 1 - k;
          c.style.transform = q > 0.001 ? 'translateY(' + ((12 + (i % 2) * 10) * q).toFixed(2) + '%) rotate(' + ((i % 2 ? 2 : -2) * q).toFixed(2) + 'deg)' : '';
        });
        /* counter + tabs follow what is actually on screen */
        var idx = D > 0 ? Math.round((-nx / D) * (cards.length - 1)) : 0;
        if (idx !== lastIdx) { lastIdx = idx; setActiveCard(idx); }
      }
      worksST = ScrollTrigger.create({
        trigger: pinEl, start: 'top top', end: function () { return '+=' + len(); },
        pin: true, anticipatePin: 1, invalidateOnRefresh: true,
        onRefresh: function (self) { measure(); target = cur = clampX(-D * self.progress); render(true); },
        onUpdate: function (self) { target = -D * self.progress; }
      });
      target = cur = clampX(-D * worksST.progress); render(true);
      var tick = function () { render(false); };
      gsap.ticker.add(tick);
      /* hide the HUD for the whole Works section so it never sits on the tab rail */
      ScrollTrigger.create({ trigger: '#works', start: 'top 70%', end: 'bottom 30%',
        onToggle: function (self) { document.documentElement.classList.toggle('in-works', self.isActive); } });
      return function () {
        gsap.ticker.remove(tick);
        worksST = null;
        track.style.transform = '';
        cards.forEach(function (c) { c.style.transform = ''; });
        viewport.classList.remove('is-pinned'); pinEl.classList.remove('is-fit');
        document.documentElement.classList.remove('in-works');
      };
    });

    /* Service tiles cascade */
    gsap.from('.svc-grid li', { opacity: 0, y: 30, duration: 0.9, ease: 'power3.out', stagger: { each: 0.05, grid: 'auto', from: 'start' },
      scrollTrigger: { trigger: '.svc-grid', start: 'top 80%' } });

    /* Tourism stops slide in */
    gsap.utils.toArray('.stop__panel').forEach(function (p) {
      var right = p.parentElement.classList.contains('stop--right');
      gsap.from(p, { x: right ? 80 : -80, opacity: 0, duration: 1.3, ease: 'expo.out',
        scrollTrigger: { trigger: p, start: 'top 75%', toggleActions: 'play none none reverse' } });
    });

    /* Vision: word-by-word scrub */
    var vt = document.querySelector('.vision__text');
    if (vt) {
      var words;
      if (window.SplitText) { words = new SplitText(vt, { type: 'words', wordsClass: 'word' }).words; }
      else {
        vt.innerHTML = vt.textContent.split(' ').map(function (w) { return '<span class="word">' + w + '</span>'; }).join(' ');
        words = vt.querySelectorAll('.word');
      }
      gsap.fromTo(words, { opacity: 0.14 }, {
        opacity: 1, stagger: 0.08, ease: 'none',
        scrollTrigger: { trigger: vt, start: 'top 80%', end: 'bottom 35%', scrub: true }
      });
    }

    /* Hotline numbers */
    gsap.from('.hotline b', { yPercent: 60, opacity: 0, duration: 1.4, ease: 'expo.out', stagger: 0.15,
      scrollTrigger: { trigger: '.hotlines', start: 'top 85%' } });

    window.addEventListener('load', function () { ScrollTrigger.refresh(); onScroll(); });
    /* works-resize: re-measure pins once a resize/maximise settles */
    var rzT; window.addEventListener('resize', function () { clearTimeout(rzT); rzT = setTimeout(function () { ScrollTrigger.refresh(); }, 250); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
    /* page restored from the Back/Forward cache, or tab shown again: re-measure everything */
    window.addEventListener('pageshow', function (e) { if (e.persisted) ScrollTrigger.refresh(); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) ScrollTrigger.refresh(); });
  }

  /* ---------- Ambient sound (WebAudio, generated, off by default) ---------- */
  var soundBtn = document.querySelector('.sound');
  var AC = window.AudioContext || window.webkitAudioContext;
  if (soundBtn && AC) {
    soundBtn.hidden = false;
    var ctx = null, master = null, on = false;
    var noiseBuffer = function (c, brown) {
      var len = c.sampleRate * 4, buf = c.createBuffer(2, len, c.sampleRate);
      for (var ch = 0; ch < 2; ch++) {
        var d = buf.getChannelData(ch), last = 0;
        for (var i = 0; i < len; i++) {
          var w = Math.random() * 2 - 1;
          if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
        }
      }
      return buf;
    };
    var build = function () {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
      // Sea: brown noise, low-passed, swelling slowly
      var sea = ctx.createBufferSource(); sea.buffer = noiseBuffer(ctx, true); sea.loop = true;
      var seaLP = ctx.createBiquadFilter(); seaLP.type = 'lowpass'; seaLP.frequency.value = 520;
      var seaGain = ctx.createGain(); seaGain.gain.value = 0.55;
      var swell = ctx.createOscillator(); swell.frequency.value = 0.085;
      var swellAmt = ctx.createGain(); swellAmt.gain.value = 0.4;
      swell.connect(swellAmt); swellAmt.connect(seaGain.gain);
      var swell2 = ctx.createOscillator(); swell2.frequency.value = 0.13;
      var swell2Amt = ctx.createGain(); swell2Amt.gain.value = 260;
      swell2.connect(swell2Amt); swell2Amt.connect(seaLP.frequency);
      sea.connect(seaLP); seaLP.connect(seaGain); seaGain.connect(master);
      // Wind: white noise through a wandering band-pass
      var wind = ctx.createBufferSource(); wind.buffer = noiseBuffer(ctx, false); wind.loop = true;
      var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.8;
      var windGain = ctx.createGain(); windGain.gain.value = 0.035;
      var gust = ctx.createOscillator(); gust.frequency.value = 0.05;
      var gustAmt = ctx.createGain(); gustAmt.gain.value = 420;
      gust.connect(gustAmt); gustAmt.connect(bp.frequency);
      var gustG = ctx.createOscillator(); gustG.frequency.value = 0.07;
      var gustGAmt = ctx.createGain(); gustGAmt.gain.value = 0.022;
      gustG.connect(gustGAmt); gustGAmt.connect(windGain.gain);
      wind.connect(bp); bp.connect(windGain); windGain.connect(master);
      [sea, swell, swell2, wind, gust, gustG].forEach(function (n) { n.start(); });
    };
    soundBtn.addEventListener('click', function () {
      on = !on;
      if (!ctx) build();
      if (ctx.state === 'suspended') ctx.resume();
      var t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(on ? 0.5 : 0, t + 1.2);
      soundBtn.setAttribute('aria-pressed', String(on));
      soundBtn.querySelector('.sound__label b').textContent = on ? 'on' : 'off';
      soundBtn.setAttribute('aria-label', on ? 'Ambient sound on. Turn off' : 'Ambient sound off. Turn on');
    });
    soundBtn.setAttribute('aria-label', 'Ambient sound off. Turn on');
    document.addEventListener('visibilitychange', function () {
      if (!ctx) return;
      if (document.hidden) ctx.suspend(); else if (on) ctx.resume();
    });
  }
})();
