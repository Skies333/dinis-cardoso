// The studio is a reversible, per-tab layer. Links, forms and carousels stay live.
(function () {
  'use strict';
  const root = document.documentElement;
  const pt = root.lang.startsWith('pt');
  const modeName = pt ? 'Modo Designer' : 'Designer mode';
  const exitName = pt ? 'Sair do Modo Designer' : 'Exit Designer mode';
  const key = 'dc:designer';
  const hero = document.querySelector('.hero h1[data-split]');
  const nodes = [
    ['h1, .section-head h2, .contact h2, .hero-sub, .about-intro, .ph-lead, .chapter .body > p', ''],
    ['.badge-card', pt ? 'Identificação' : 'ID badge'],
    ['.work-grid .card', pt ? 'Projeto' : 'Project'],
    ['.p-cover .frame, .gallery figure, .about-photo', pt ? 'Imagem' : 'Image'],
    ['.svc, .mt-card, .cv-card, .ph-card, .postit', pt ? 'Cartão' : 'Card'],
    ['.cv-doc', 'CV'],
    ['.btn', pt ? 'Botão' : 'Button'],
    ['.form .field', pt ? 'Campo' : 'Field']
  ];
  const notes = [
    ['.hero h1', 'O azul guia o olhar.', 'Blue guides the eye.'],
    ['#work .section-head', 'Cada capa abre um projeto.', 'Each cover opens a project.'],
    ['#services .section-head', 'Começo sempre por ouvir.', 'I start by listening.'],
    ['#about .about-grid', 'As ideias também vêm da rua.', 'Ideas come from the street, too.'],
    ['.more .section-head', 'A cor liga um projeto ao outro.', 'Colour connects the projects.'],
    ['.contact', 'O próximo projeto começa aqui.', 'The next project starts here.']
  ];
  const readMode = () => {
    try { return sessionStorage.getItem(key) === 'on'; } catch (_) { return false; }
  };

  let concept, finish;
  function wordButton(word, name, className) {
    // Keep the original letter spacing and word entrance animation intact.
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'dc-word ' + className;
    button.setAttribute('aria-label', word.textContent + ' — ' + name);
    button.dataset.hint = name;
button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 46 48" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
      '<g stroke="currentColor" stroke-width="2.6"><path d="M4 13H1m6-6L4 4m9-1V.9"/></g>' +
      '<g stroke="#191842" stroke-width="2.2"><path fill="white" d="M23 39 9 32c-5.8-3.1-3.2-9.9 2.4-8.1l6.5 2L9.2 14c-3.1-4.1 2.1-8.1 5.2-4.6l8.4 9.2c-.2-3.6 3.8-5.4 6.3-2.7 1-3.3 5.5-3.2 7.1-.4 2.2-1.6 4.1-.2 5.5 2.5 3.3 6.6-1.7 12.6-4.3 15.3L25 40Z"/>' +
      '<path d="m22.8 18.6 2.1 2.6m4.2-5.3 2.1 2.9m5-3.3 1.2 1.9"/>' +
      '<path fill="currentColor" d="m21 38 17-9 4.1 8.3-17.2 9Z"/></g><circle cx="27" cy="40" r="1.45" fill="white"/></svg>';
    word.classList.add('dc-hotspot');
    word.removeAttribute('aria-hidden');
    word.firstElementChild.setAttribute('aria-hidden', 'true');
    word.append(button);
    return button;
  }
  if (hero) {
    // Position an ink layer over the typeset word. The original advances and line breaks stay intact.
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    for (const word of hero.querySelectorAll('.w')) {
      const text = word.querySelector('span')?.firstChild;
      if (!text || text.nodeType !== Node.TEXT_NODE) continue;
      function wave() {
        if (calm.matches || word.classList.contains('dc-wave')) return;
        const origin = word.getBoundingClientRect().left;
        const range = document.createRange();
        const layer = document.createElement('b');
        layer.className = 'dc-glyphs';
        layer.setAttribute('aria-hidden', 'true');
        for (let i = 0; i < text.length; i++) {
          range.setStart(text, i);
          range.setEnd(text, i + 1);
          const glyph = document.createElement('i');
          glyph.style.left = (range.getBoundingClientRect().left - origin) + 'px';
          glyph.style.setProperty('--pos', i);
          glyph.dataset.letter = text.data[i];
          layer.append(glyph);
        }
        word.append(layer);
        word.classList.add('dc-wave');
        const reset = () => {
          layer.remove();
          word.classList.remove('dc-wave');
        };
        const end = layer.lastElementChild.getAnimations?.()[0];
        if (end) end.finished.then(reset, reset);
        else setTimeout(reset, 850);
      }
      word.addEventListener('pointerenter', event => { if (event.pointerType !== 'touch') wave(); });
      word.addEventListener('focusin', event => { if (event.target.matches(':focus-visible')) wave(); });
    }
    const emph = hero.querySelector('.w em');
    if (emph) {
      concept = wordButton(emph.parentElement, modeName, 'dc-concept');
      finish = wordButton(hero.lastElementChild, exitName, 'dc-finish');
      concept.addEventListener('click', () => change(!active));
      finish.addEventListener('click', () => change(false));
    }
  }

  const dock = document.createElement('button');
  dock.type = 'button';
  dock.className = 'dc-dock';
  dock.setAttribute('aria-label', exitName);
  dock.title = exitName + ' (Esc)';
  dock.innerHTML = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="3" width="14" height="14" rx="1"/><path d="M3 10h14M10 3v14"/></svg>' +
    modeName + '<span aria-hidden="true">×</span>';
  dock.addEventListener('click', () => change(false));
  const frame = document.createElement('div');
  frame.className = 'dc-frame';
  frame.setAttribute('aria-hidden', 'true');
  frame.innerHTML = '<i></i><i></i><i></i><i></i><span class="dc-type"></span><span class="dc-size"></span>';
  const type = frame.querySelector('.dc-type');
  const size = frame.querySelector('.dc-size');

  let active, target, tick = 0, followUntil = 0;
  let observer;
  const layers = new Map();
  function prepare() {
    if (layers.size) return;
    for (const [selector, label] of nodes) {
      document.querySelectorAll(selector).forEach(item => {
        item.setAttribute('data-dc-layer', '');
        layers.set(item, label);
      });
    }
    for (const [selector, textPT, textEN] of notes) {
      const item = document.querySelector(selector);
      if (!item) continue;
      item.classList.add('dc-annotated');
      const note = document.createElement('span');
      note.className = 'dc-note';
      note.setAttribute('aria-hidden', 'true');
      note.innerHTML = '<svg viewBox="0 0 45 26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path pathLength="1" d="M43 3Q15 0 5 23M4 13l1 10 11-2"/></svg>';
      note.append(pt ? textPT : textEN);
      item.append(note);
    }
    if ('ResizeObserver' in window) observer = new ResizeObserver(schedule);
  }

  // One non-interactive selection frame. Measure only on changes, including
  // the short easing period after an element moves or the viewport scrolls.
  function draw(now) {
    tick = 0;
    if (!active || !target) return;
    const rect = target.getBoundingClientRect();
    const visible = rect.width && rect.height && rect.bottom > 0 && rect.top < innerHeight;
    frame.hidden = !visible;
    if (visible) {
      const style = getComputedStyle(target);
      const width = Math.round(rect.width), height = Math.round(rect.height);
      const title = layers.get(target) || style.fontFamily.split(',')[0].replaceAll('"', '') + ' · ' + Math.round(parseFloat(style.fontSize)) + ' px';
      const label = width + ' × ' + height;
      if (title !== type.textContent) type.textContent = title;
      if (label !== size.textContent) size.textContent = label;
      frame.style.transform = 'translate3d(' + Math.round(rect.left - 4) + 'px,' + Math.round(rect.top - 4) + 'px,0)';
      frame.style.width = width + 8 + 'px';
      frame.style.height = height + 8 + 'px';
    }
    if (now < followUntil && visible) tick = requestAnimationFrame(draw);
  }
  function schedule() {
    if (active && !tick) tick = requestAnimationFrame(draw);
  }
  function inspect(item) {
    if (!item || target === item) return;
    target = item;
    if (observer) { observer.disconnect(); observer.observe(item); }
    followUntil = performance.now() + 1100;
    schedule();
  }
  function point(event) {
    if (!active) return;
    const item = event.target.closest('[data-dc-layer]');
    if (item) inspect(item);
  }
  function escape(event) {
    if (event.key === 'Escape' && !document.querySelector('.lb.open')) change(false);
  }

  function change(on, save = true) {
    if (active === on) return;
    active = on;
    if (save) {
      try { if (on) sessionStorage.setItem(key, 'on'); else sessionStorage.removeItem(key); } catch (_) {}
    }
    const restoreFocus = document.activeElement === finish || document.activeElement === dock;
    root.classList.toggle('dc-design', on);
    if (concept) {
      concept.setAttribute('aria-pressed', String(on));
      finish.hidden = !on;
      finish.parentElement.toggleAttribute('data-dc-exit', on);
      finish.parentElement.firstElementChild.setAttribute('aria-hidden', String(on));
    }
    if (on) {
      prepare();
      document.body.append(frame);
      document.querySelector('.nav').append(dock);
      inspect(hero || document.querySelector('main h1'));
      document.addEventListener('pointerover', point);
      document.addEventListener('pointerdown', point);
      document.addEventListener('focusin', point);
      document.addEventListener('keydown', escape, true);
      window.addEventListener('scroll', schedule, { passive: true });
      window.addEventListener('resize', schedule);
    } else {
      document.removeEventListener('pointerover', point);
      document.removeEventListener('pointerdown', point);
      document.removeEventListener('focusin', point);
      document.removeEventListener('keydown', escape, true);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (observer) observer.disconnect();
      frame.remove();
      dock.remove();
      target = null;
      if (restoreFocus) (concept && scrollY < innerHeight ? concept : document.querySelector('.nav a.active, .nav a.home')).focus({ preventScroll: true });
    }
  }
  change(readMode(), false);
  window.addEventListener('pageshow', event => {
    if (event.persisted) { change(readMode(), false); schedule(); }
  });
})();
