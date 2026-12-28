// Dinis Cardoso — small progressive enhancements (site works without JS)
(function () {
  var root = document.documentElement;
  root.classList.add('js');
  var PT = (root.getAttribute('lang') || '').toLowerCase().indexOf('pt') === 0;

  // Use native grid restoration unless a project link saved an exact position.
  var projectGrid = document.querySelector('.home-grid, .all-grid');
  var hasProjectGridScroll = history.state && typeof history.state.projectGridScroll === 'number';
  if ('scrollRestoration' in history) history.scrollRestoration = projectGrid && !hasProjectGridScroll ? 'auto' : 'manual';
  if (!projectGrid && !hasProjectGridScroll) {
    // A project may itself be the source of a "More projects" navigation.
    // Leave its position to project-transition.js on a history traversal.
    var toTop = function () {
      if (!location.hash && !(history.state && typeof history.state.projectGridScroll === 'number')) {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      }
    };
    toTop();
    addEventListener('DOMContentLoaded', toTop);
    addEventListener('load', toTop);
    addEventListener('pageshow', toTop);
  }
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Hero headline: split into words for the rise-in animation
  var h1 = document.querySelector('.hero h1[data-split]');
  if (h1) {
    var html = '';
    var i = 0;
    h1.childNodes.forEach(function (node) {
      var isEm = node.nodeType === 1 && node.tagName === 'EM';
      var text = node.textContent;
      text.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { html += ' '; return; }
        var inner = '<span style="--d:' + (0.08 + i * 0.07).toFixed(2) + 's">' + part + '</span>';
        html += '<span class="w">' + (isEm ? '<em>' + inner + '</em>' : inner) + '</span>';
        i++;
      });
    });
    h1.setAttribute('aria-label', h1.textContent.replace(/\s+/g, ' ').trim());
    h1.innerHTML = html;
    Array.prototype.forEach.call(h1.children, function (c) { c.setAttribute('aria-hidden', 'true'); });
  }
  var hero = document.querySelector('.hero');
  if (hero) requestAnimationFrame(function () { requestAnimationFrame(function () { hero.classList.add('ready'); }); });

  // Reveal on scroll
  var els = document.querySelectorAll('.rv, .tool, .motto-quote, .beats, .socials, .cv-chips, .cv-tools, .chips-in, .stagger');
  if (!('IntersectionObserver' in window) || reduce) {
    els.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach(function (el) { io.observe(el); });
  }

  // Nav: highlight the section in view (home page only)
  var links = document.querySelectorAll('.nav a[data-sec]');
  if (links.length && 'IntersectionObserver' in window) {
    var map = {};
    links.forEach(function (a) { map[a.getAttribute('data-sec')] = a; });
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove('active'); });
        var a = map[e.target.id];
        if (a) a.classList.add('active');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).concat(['top', 'services', 'contact', 'work']).forEach(function (id) { var s = document.getElementById(id); if (s) so.observe(s); });
  }

  // Contact form: send through Formspree (AJAX), mailto link as fallback
  var form = document.querySelector('form[data-mailto]');
  if (form) {
    var btn = form.querySelector('button[type=submit]'), note = form.querySelector('.form-note');
    var label = btn ? btn.textContent : '';
    var T = PT ? { sending: 'A enviar…', ok: 'Mensagem enviada!', okNote: 'Já está a caminho de Lisboa.', err: 'Não foi possível enviar. Tenta de novo ou escreve para ' }
               : { sending: 'Sending…', ok: 'Message sent!', okNote: 'It’s on its way to Lisbon.', err: 'Could not send. Try again or write to ' };
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (form.classList.contains('sending') || form.classList.contains('sent')) return;
      form.classList.remove('sent', 'error'); form.classList.add('sending');
      if (btn) { btn.disabled = true; btn.textContent = T.sending; }
      if (note) note.textContent = '';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error('bad'); return r.json(); })
        .then(function (response) {
          if (response && (response.ok === false || (response.errors && response.errors.length))) throw new Error('Rejected');
          form.classList.remove('sending'); form.classList.add('sent');
          if (btn) {
            btn.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
              '<path class="sent-plane" d="M21 3 3 10.5l7.5 3L14 21zM10.5 13.5 21 3"/>' +
              '<path class="sent-check" pathLength="1" d="m4.5 12.5 5 5 10-11"/></svg>';
            btn.append(T.ok);
          }
          if (note) note.textContent = T.okNote;
          form.reset();
          setTimeout(function () { form.classList.remove('sent'); if (btn) { btn.disabled = false; btn.textContent = label; } }, 5000);
        })
        .catch(function () {
          form.classList.remove('sending'); form.classList.add('error');
          if (btn) { btn.disabled = false; btn.textContent = label; }
          var to = form.getAttribute('data-mailto');
          if (note) { note.textContent = T.err; var a = document.createElement('a'); a.href = 'mailto:' + to; a.textContent = to; note.appendChild(a); }
        });
    });
  }

  // Reading progress bar (project pages)
  var bar = document.querySelector('.progress i');
  if (bar) {
    var onScroll = function () {
      var h = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, scrollY / h) : 0) + ')';
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Lightbox for gallery images
  var lb = document.querySelector('.lb');
  var figs = Array.prototype.slice.call(document.querySelectorAll('.gallery figure[data-full], figure.ws-feat[data-full]'));
  if (lb && figs.length) {
    var img = lb.querySelector('img'), ct = lb.querySelector('.ct'), cur = 0, last = null;
    var show = function (i) {
      cur = (i + figs.length) % figs.length;
      img.src = figs[cur].getAttribute('data-full');
      img.alt = figs[cur].querySelector('img').alt;
      var cap = figs[cur].getAttribute('data-cap');
      ct.textContent = (cur + 1) + ' / ' + figs.length + (cap ? '  ·  ' + cap : '');
    };
    var open = function (i) {
      last = document.activeElement; show(i);
      lb.classList.add('open'); document.body.style.overflow = 'hidden'; if (window.__lenis) window.__lenis.stop();
      lb.querySelector('.x').focus();
    };
    var close = function () {
      lb.classList.remove('open'); document.body.style.overflow = ''; if (window.__lenis) window.__lenis.start();
      if (last && last.focus) last.focus();
    };
    figs.forEach(function (f, i) {
      f.setAttribute('tabindex', '0'); f.setAttribute('role', 'button');
      f.setAttribute('aria-label', (PT ? 'Abrir imagem ' : 'Open image ') + (i + 1));
      f.addEventListener('click', function () { open(i); });
      f.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); } });
    });
    lb.querySelector('.x').addEventListener('click', close);
    lb.querySelector('.pv').addEventListener('click', function (e) { e.stopPropagation(); show(cur - 1); });
    lb.querySelector('.nx').addEventListener('click', function (e) { e.stopPropagation(); show(cur + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    if (figs.length < 2) { lb.querySelector('.pv').hidden = true; lb.querySelector('.nx').hidden = true; }
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(cur - 1);
      if (e.key === 'ArrowRight') show(cur + 1);
    });
  }

  // Project filters (projects page)
  var fbtns = document.querySelectorAll('.filter[data-f]');
  if (projectGrid && fbtns.length) {
    var cards = projectGrid.querySelectorAll('.card');
    var empty = document.querySelector('.empty');
    var filterProjects = function (btn) {
      var filter = btn.dataset.f, shown = 0;
      fbtns.forEach(function (item) {
        item.classList.toggle('on', item === btn);
        item.setAttribute('aria-pressed', String(item === btn));
      });
      cards.forEach(function (card) {
          var matches = filter === 'all' || (' ' + card.dataset.cat + ' ').includes(' ' + filter + ' ');
        card.classList.toggle('hide', !matches);
        if (matches) { shown++; card.classList.add('in'); }
      });
      if (empty) empty.hidden = shown > 0;
      projectGrid.classList.toggle('filtered', filter !== 'all');
    };
    fbtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        filterProjects(btn);
        history.replaceState(Object.assign({}, history.state, { projectFilter: btn.dataset.f }), '');
      });
    });
    var savedFilter = history.state && history.state.projectFilter;
    var savedButton = Array.from(fbtns).find(function (btn) { return btn.dataset.f === savedFilter; });
    if (savedButton) filterProjects(savedButton);
  }

  // Education timeline: follow the scroll position or jump directly to a year.
  var timelineWrap = document.querySelector('.tl-scroll');
  if (timelineWrap) {
    var timelineSticky = timelineWrap.querySelector('.tl-sticky');
    var yearNav = timelineWrap.querySelector('.tl');
    var yearButtons = yearNav.querySelectorAll('.tl-y');
    var yearMarkers = Array.from(yearNav.querySelectorAll('.tl-y, .tl-y span, .tl-end'));
    var yearList = timelineWrap.querySelector('.journey');
    var yearRows = yearList.querySelectorAll('li[data-y]');
    var progressLine = document.createElement('span');
    progressLine.className = 'tl-progress';
    progressLine.setAttribute('aria-hidden', 'true');
    yearNav.prepend(progressLine);
    timelineWrap.style.setProperty('--tl-years', yearButtons.length);

    var activeYear = -1;
    var yearAnimations = [];
    var timelineStart = 0;
    var timelineDistance = 0;
    var timelineFrame = 0;
    var lastProgress = -1;

    var setYear = function (index) {
      if (index === activeYear) return;

      // Measure only when the year changes. Animate the move and scale without resizing the layout each frame.
      var animate = activeYear !== -1 && !reduce && typeof yearNav.animate === 'function';
      var before = animate ? yearMarkers.map(function (marker) { return marker.getBoundingClientRect(); }) : [];
      yearAnimations.forEach(function (animation) { animation.cancel(); });
      yearAnimations = [];

      activeYear = index;
      var year = yearButtons[index].dataset.y;
      yearButtons.forEach(function (button, i) {
        button.classList.toggle('on', i === index);
        button.classList.toggle('past', i < index);
        button.setAttribute('aria-pressed', String(i === index));
      });
      yearRows.forEach(function (row) { row.classList.toggle('hit', row.dataset.y === year); });

      if (!animate) return;
      var after = yearMarkers.map(function (marker) { return marker.getBoundingClientRect(); });
      yearMarkers.forEach(function (marker, i) {
        var label = marker.matches('.tl-y span');
        var shift = label ? 0 : before[i].left - after[i].left;
        var scale = label && after[i].height > 0 ? before[i].height / after[i].height : 1;
        if (Math.abs(shift) < 0.5 && Math.abs(scale - 1) < 0.01) return;
        yearAnimations.push(marker.animate(
          [{ transform: 'translateX(' + shift + 'px) scale(' + scale + ')' }, { transform: 'none' }],
          { duration: 230, easing: 'cubic-bezier(.22, 1, .36, 1)' }
        ));
      });
    };

    var updateTimeline = function () {
      timelineFrame = 0;
      var progress = activeYear / Math.max(1, yearButtons.length - 1);
      if (timelineDistance > 0) {
        progress = Math.max(0, Math.min(1, (scrollY - timelineStart) / timelineDistance));
        setYear(Math.min(yearButtons.length - 1, Math.floor(progress * yearButtons.length)));
      }
      if (progress === lastProgress) return;
      lastProgress = progress;
      progressLine.style.transform = 'scaleX(' + progress + ')';
    };
    var requestTimelineUpdate = function () {
      if (!timelineFrame) timelineFrame = requestAnimationFrame(updateTimeline);
    };
    var measureTimeline = function () {
      var stickyStyle = getComputedStyle(timelineSticky);
      var stickyTop = parseFloat(stickyStyle.top) || 0;
      var bottomInset = parseFloat(stickyStyle.getPropertyValue('--safe-area-bottom')) || 0;
      var contentHeight = timelineSticky.offsetHeight;
      var fits = stickyTop + contentHeight + bottomInset <= innerHeight;
      timelineWrap.classList.toggle('compact', !fits);
      timelineDistance = fits ? Math.max(0, timelineWrap.offsetHeight - contentHeight) : 0;
      timelineStart = timelineWrap.getBoundingClientRect().top + scrollY - stickyTop;
      requestTimelineUpdate();
    };

    yearButtons.forEach(function (button, index) {
      button.addEventListener('click', function () {
        setYear(index);
        if (timelineDistance > 0) {
          var destination = timelineStart + timelineDistance * ((index + 0.5) / yearButtons.length);
          scrollTo({ top: destination, behavior: 'instant' });
        }
        requestTimelineUpdate();
      });
    });

    yearList.classList.add('dim');
    setYear(0);
    measureTimeline();
    addEventListener('scroll', function () {
      if (timelineDistance > 0) requestTimelineUpdate();
    }, { passive: true });
    addEventListener('resize', measureTimeline);
    addEventListener('load', measureTimeline);
    if ('ResizeObserver' in window) {
      var timelineObserver = new ResizeObserver(measureTimeline);
      timelineObserver.observe(timelineWrap);
      timelineObserver.observe(document.body);
    }
  }

  // Liquid-glass nav: a glass pill slides to the active (or hovered) item
  var gnav = document.querySelector('.nav'), gpill = document.querySelector('.glass-pill');
  if (gnav && gpill) {
    var gl = Array.prototype.slice.call(gnav.querySelectorAll('a:not(.lang-switch)'));
    var hov = null;
    var place = function () {
      var t = hov || gnav.querySelector('a.active');
      if (!t) { gpill.style.opacity = '0'; gl.forEach(function (a) { a.removeAttribute('data-lit'); }); return; }
      gpill.style.opacity = '1';
      gpill.style.width = t.offsetWidth + 'px';
      gpill.style.transform = 'translateX(' + t.offsetLeft + 'px)';
      gl.forEach(function (a) { if ((a === t) !== a.hasAttribute('data-lit')) { if (a === t) a.setAttribute('data-lit', ''); else a.removeAttribute('data-lit'); } });
    };
    gl.forEach(function (a) {
      a.addEventListener('mouseenter', function () { hov = a; place(); });
      a.addEventListener('focus', function () { hov = a; place(); });
      a.addEventListener('blur', function () { hov = null; place(); });
    });
    gnav.addEventListener('mouseleave', function () { hov = null; place(); });
    var lastActive = null;
    new MutationObserver(function () { var a = gnav.querySelector('a.active'); if (a !== lastActive) { lastActive = a; place(); } }).observe(gnav, { subtree: true, attributes: true, attributeFilter: ['class'] });
    addEventListener('resize', place);
    if ('ResizeObserver' in window) new ResizeObserver(place).observe(gnav);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    var home = gnav.querySelector('a.home');
    if (home && home.hasAttribute('data-sec') && scrollY < 200 && !gnav.querySelector('a.active')) home.classList.add('active');
    place();
  }

  // Instagram-style story carousel (About)
  var story = document.querySelector('.story');
  if (story) {
    var slides = Array.prototype.slice.call(story.querySelectorAll('.st-slide'));
    var bars = Array.prototype.slice.call(story.querySelectorAll('.st-bars i'));
    var DUR = 5000, idx = 0, elapsed = 0, last = 0, playing = false, holds = 0, inView = false, rafId = null;
    var reduceM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var render = function () {
      slides.forEach(function (s, k) { s.classList.toggle('on', k === idx); });
      bars.forEach(function (b, k) {
        b.classList.toggle('done', k < idx);
        b.firstChild.style.transform = k < idx ? 'scaleX(1)' : (k > idx ? 'scaleX(0)' : 'scaleX(' + Math.min(1, elapsed / DUR) + ')');
      });
      // warm up the next image
      var nx = slides[(idx + 1) % slides.length]; if (nx && nx.loading === 'lazy') nx.loading = 'eager';
    };
    var go = function (k) { idx = (k + slides.length) % slides.length; elapsed = 0; render(); };
    var tick = function (t) {
      rafId = null;
      var active = playing && holds === 0 && inView && !document.hidden;
      if (active) { elapsed += Math.min(100, t - last); if (elapsed >= DUR) go(idx + 1); else bars[idx].firstChild.style.transform = 'scaleX(' + (elapsed / DUR) + ')'; }
      last = t;
      story.classList.toggle('paused', playing && (holds > 0) && inView);
      rafId = requestAnimationFrame(tick);
    };
    var start = function () { if (!rafId) { last = performance.now(); rafId = requestAnimationFrame(tick); } };
    playing = !reduceM;
    render();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { inView = e.isIntersecting; }); }, { threshold: 0.35 }).observe(story);
    } else { inView = true; }
    start();
    // tap left/right; hold to pause
    var downAt = 0, moved = false;
    story.querySelector('.st-prev').addEventListener('click', function () { if (Date.now() - downAt < 350) go(idx - 1); });
    story.querySelector('.st-next').addEventListener('click', function () { if (Date.now() - downAt < 350) go(idx + 1); });
    story.querySelectorAll('.st-tap').forEach(function (z) {
      z.addEventListener('pointerdown', function () { downAt = Date.now(); holds++; });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { z.addEventListener(ev, function () { holds = Math.max(0, holds - 1); }); });
      z.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    });
    // pause while hovering with a mouse
    if (window.matchMedia('(hover: hover)').matches) {
      story.addEventListener('mouseenter', function () { holds++; });
      story.addEventListener('mouseleave', function () { holds = 0; });
    }
    story.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { go(idx + 1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { go(idx - 1); e.preventDefault(); }
      if (e.key === ' ') { playing = !playing; e.preventDefault(); }
    });
    // like + heart burst (also on double-tap)
    var likeBtn = story.querySelector('.st-like');
    var burst = function (x, y) {
      var h = document.createElement('span'); h.className = 'st-burst';
      h.innerHTML = likeBtn.innerHTML; h.style.left = x + 'px'; h.style.top = y + 'px';
      story.appendChild(h); setTimeout(function () { h.remove(); }, 950);
    };
    likeBtn.addEventListener('click', function () {
      var on = !likeBtn.classList.contains('liked');
      likeBtn.classList.toggle('liked', on); likeBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) burst(story.clientWidth / 2, story.clientHeight / 2);
    });
    var lastTap = 0;
    story.querySelectorAll('.st-tap').forEach(function (z) {
      z.addEventListener('pointerup', function (e) {
        var now = Date.now();
        if (now - lastTap < 300) {
          var r = story.getBoundingClientRect();
          likeBtn.classList.add('liked'); likeBtn.setAttribute('aria-pressed', 'true');
          burst(e.clientX - r.left, e.clientY - r.top);
        }
        lastTap = now;
      });
    });
  }

  // About card: draggable photo slider with autoplay
  document.querySelectorAll('.about-photo, .badge-card').forEach(function (card) {
    var track = card.querySelector('.ap-slides'), slides = card.querySelectorAll('.ap-slide'), dots = card.querySelectorAll('.ap-dot');
    var n = slides.length; if (n < 2) return;
    var inner = card.querySelector('[data-drag]') || card.querySelector('.inner'), idx = 0, vis = true, timer = null, DUR = 4200;
    card.classList.add('ap-ready');
    function go(k, user) {
      idx = (k + n) % n;
      track.style.transition = ''; track.style.transform = 'translate3d(' + (-idx * 100) + '%,0,0)';
      slides.forEach(function (s, q) { s.classList.toggle('on', q === idx); });
      dots.forEach(function (d, q) { d.classList.remove('on'); d.classList.toggle('done', q < idx); if (q === idx) { void d.offsetWidth; d.classList.add('on'); } });
      restart();
    }
    function restart() { clearTimeout(timer); timer = setTimeout(function () { if (vis && !document.hidden && !dragging) go(idx + 1); else restart(); }, DUR); }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; card.classList.toggle('ap-paused', !vis); }).observe(card);
    dots.forEach(function (d, q) { d.addEventListener('click', function () { go(q, true); }); });
    var pv = card.querySelector('.ap-prev'), nx = card.querySelector('.ap-next');
    if (pv) pv.addEventListener('click', function () { go(idx - 1, true); });
    if (nx) nx.addEventListener('click', function () { go(idx + 1, true); });
    // drag / swipe
    var dragging = false, x0 = 0, y0 = 0, dx = 0, w = 1, locked = null, pid = null;
    inner.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('a,button')) return;
      dragging = true; locked = null; x0 = e.clientX; y0 = e.clientY; dx = 0; w = inner.offsetWidth; pid = e.pointerId;
      card.classList.add('ap-paused');
    });
    window.addEventListener('pointermove', function (e) {
      if (!dragging || e.pointerId !== pid) return;
      var mx = e.clientX - x0, my = e.clientY - y0;
      if (locked === null && (Math.abs(mx) > 6 || Math.abs(my) > 6)) {
        locked = Math.abs(mx) > Math.abs(my) ? 'x' : 'y';
        if (locked === 'x') { try { inner.setPointerCapture(pid); } catch (er) {} inner.classList.add('grabbing'); }
      }
      if (locked !== 'x') return;
      e.preventDefault();
      dx = mx;
      var edge = (idx === 0 && dx > 0) || (idx === n - 1 && dx < 0) ? .35 : 1;
      track.style.transition = 'none';
      track.style.transform = 'translate3d(calc(' + (-idx * 100) + '% + ' + (dx * edge) + 'px),0,0)';
    }, { passive: false });
    function end() {
      if (!dragging) return; dragging = false; inner.classList.remove('grabbing'); card.classList.remove('ap-paused');
      if (locked === 'x' && Math.abs(dx) > w * .18) go(idx + (dx < 0 ? 1 : -1) < 0 ? 0 : Math.min(n - 1, idx + (dx < 0 ? 1 : -1)), true);
      else go(idx);
    }
    window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
    inner.addEventListener('dragstart', function (e) { e.preventDefault(); });
    card.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') go(idx - 1, true); if (e.key === 'ArrowRight') go(idx + 1, true); });
    go(0);
  });

  // Draggable carousels — transform-based, eased snapping
  document.querySelectorAll('.cz').forEach(function (cz) {
    var tr = cz.querySelector('.cz-track'), bar = cz.querySelector('.cz-bar i'), num = cz.querySelector('.cz-n b');
    var items = tr.querySelectorAll('.cz-item'), n = items.length; if (!n) return;
    var idx = 0, x = 0, down = false, moved = false, locked = null, sx = 0, sy = 0, base = 0, pid = null, vx = 0, lx = 0, lt = 0;
    cz.classList.add('cz-js');
    function step() { return n > 1 ? items[1].offsetLeft - items[0].offsetLeft : items[0].offsetWidth; }
    function maxIdx() {
      var vw = cz.clientWidth, s = step(), w = items[0].offsetWidth;
      return Math.max(0, Math.min(n - 1, Math.ceil(((n - 1) * s + w - vw) / s)));
    }
    function setX(v, anim) {
      x = v; tr.style.transition = anim ? 'transform .75s cubic-bezier(.16,1,.3,1)' : 'none';
      tr.style.transform = 'translate3d(' + v + 'px,0,0)';
    }
    var ui = cz.querySelector('.cz-ui');
    function go(k, anim) {
      if (ui) ui.style.maxWidth = cz.parentElement.clientWidth + 'px';
      var m = maxIdx(); idx = Math.max(0, Math.min(m, k));
      var limit = -(tr.scrollWidth - cz.clientWidth);
      var target = Math.max(Math.min(0, limit), -idx * step());
      setX(idx === m ? Math.min(target, 0) : target, anim !== false);
      var shown = idx === m ? n : idx + 1;
      num.textContent = String(shown).padStart(2, '0');
      bar.style.width = (shown / n * 100) + '%';
      items.forEach(function (it, q) { it.classList.toggle('cur', q === idx); });
    }
    cz.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      down = true; moved = false; locked = null; sx = lx = e.clientX; sy = e.clientY; base = x; pid = e.pointerId; vx = 0; lt = performance.now();
    });
    window.addEventListener('pointermove', function (e) {
      if (!down || e.pointerId !== pid) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (locked === null && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
        locked = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        if (locked === 'x') { moved = true; cz.classList.add('dragging'); try { cz.setPointerCapture(pid); } catch (er) {} }
      }
      if (locked !== 'x') return;
      e.preventDefault();
      var now = performance.now(); vx = (e.clientX - lx) / Math.max(1, now - lt); lx = e.clientX; lt = now;
      var limit = Math.min(0, -(tr.scrollWidth - cz.clientWidth)), v = base + dx;
      if (v > 0) v = v * .3; else if (v < limit) v = limit + (v - limit) * .3;
      setX(v, false);
    }, { passive: false });
    function end() {
      if (!down) return; down = false; cz.classList.remove('dragging');
      if (locked !== 'x') return;
      var s = step(), proj = -x / s - vx * 6;
      var k = vx < -.35 ? Math.ceil(-x / s) : vx > .35 ? Math.floor(-x / s) : Math.round(proj);
      go(k);
    }
    window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
    tr.addEventListener('click', function (e) { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
    tr.addEventListener('dragstart', function (e) { e.preventDefault(); });
    var pv = cz.querySelector('.cz-prev'), nx = cz.querySelector('.cz-next');
    if (pv) pv.addEventListener('click', function () { go(idx - 1); });
    if (nx) nx.addEventListener('click', function () { go(idx + 1); });
    tr.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(idx + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx - 1); }
    });
    window.addEventListener('resize', function () { go(idx, false); });
    go(0, false);
  });

  // Interface gallery: highlight current category tab
  var uiTabs = document.querySelectorAll('.ui-tab');
  if (uiTabs.length && 'IntersectionObserver' in window) {
    var uiIo = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) uiTabs.forEach(function (tb) { tb.classList.toggle('on', tb.getAttribute('href') === '#' + en.target.id); }); });
    }, { rootMargin: '-40% 0px -55% 0px' });
    document.querySelectorAll('.ui-cat').forEach(function (cEl) { uiIo.observe(cEl); });
  }

  var y = document.querySelector('[data-year]');
  if (y) y.textContent = new Date().getFullYear();
})();
