// Shared cover transition between the project grids and individual projects.
(function () {
  const root = document.documentElement;
  const coverSelector = '.p-cover .frame img';
  const cardSelector = '.home-grid a.card, .all-grid a.card';
  const gridSelector = '.home-grid, .all-grid, .more .work-grid';
  const navigation = window.navigation;
  let activeImage = null;

  // Both languages share the same project colours and slugs.
  const accents = new Map([
    ['como-trabalho', '#3939e7'],
    ['dinis-cardoso-brand', '#2a29ff'], ['purpose', '#c4e52f'],
    ['next', '#6630cf'], ['porta4a', '#b69e73'],
    ['pna', '#48555a'], ['vitae', '#b47743'],
    ['next-interfaces', '#382556'], ['next-website', '#9681df']
  ]);
  const current = new URL(location.href);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  function accent(url) {
    const match = url.pathname.match(/\/projects\/([^/]+)\/(?:index\.html)?$/);
    return match && accents.get(match[1]);
  }

  function betweenProjects(other) {
    return !reduced.matches && accent(current) && accent(other) &&
      samePage(new URL('../', current), new URL('../', other)) && !samePage(current, other);
  }

  function revealProject(source, transition) {
    root.style.setProperty('--cut-from', accent(source));
    root.style.setProperty('--cut-to', accent(current));
    const cover = document.querySelector(coverSelector);
    if (cover && cover.currentSrc) {
      root.style.setProperty('--cut-art', 'url("' + cover.currentSrc + '")');
    }
    root.classList.add('project-cover-arrival', 'project-cut');
    // The title and cover are immediately ready underneath the moving colour.
    document.querySelectorAll('.p-hero .rv, .p-cover.rv').forEach(el => el.classList.add('in'));
    if (transition) {
      const end = () => root.classList.remove('project-cut');
      transition.finished.then(end, end);
    } else {
      // Older browsers only animate the incoming page. Never delay the link.
      const layer = document.createElement('div');
      layer.className = 'project-cut-layer';
      layer.setAttribute('aria-hidden', 'true');
      document.body.append(layer);
      const end = () => {
        layer.remove();
        root.classList.remove('project-cut');
      };
      layer.addEventListener('animationend', end, { once: true });
      setTimeout(end, 800);
    }
  }

  function revealFallback() {
    if (!document.referrer || !accent(current)) return;
    const entry = performance.getEntriesByType('navigation')[0];
    if (entry && entry.type !== 'navigate') return;
    const source = new URL(document.referrer);
    if (betweenProjects(source)) revealProject(source, null);
  }

  function samePage(first, second) {
    const pagePath = url => url.pathname.replace(/\/(?:index\.html)?$/, '');
    return first.origin === second.origin && pagePath(first) === pagePath(second);
  }

  function isProjectGrid(url, project) {
    return samePage(url, new URL('../', project)) || samePage(url, new URL('../../', project));
  }

  function gridImage(project) {
    const card = Array.from(document.querySelectorAll(cardSelector))
      .find(link => samePage(new URL(link.href), project));
    return card && card.querySelector('.media > img');
  }

  function isPlainClick(event) {
    return !event.defaultPrevented && event.button === 0 &&
      !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
  }

  function restoreGridPosition() {
    const state = history.state;
    if (!state || typeof state.projectGridScroll !== 'number' || !document.querySelector(gridSelector)) return;
    if (Math.abs(window.scrollY - state.projectGridScroll) > 1) {
      window.scrollTo({ top: state.projectGridScroll, behavior: 'instant' });
    }
    return state;
  }

  document.addEventListener('click', function (event) {
    if (!isPlainClick(event)) return;
    const card = event.target.closest && event.target.closest(cardSelector + ', .more a.card');
    if (!card || (card.target && card.target !== '_self') || card.hasAttribute('download')) return;
    history.replaceState(Object.assign({}, history.state, { projectGridScroll: window.scrollY }), '');
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  });

  window.addEventListener('pageshow', function () {
    if (!history.state || typeof history.state.projectGridScroll !== 'number') return;
    // Hash navigation and older browsers can restore their own scroll after pageshow.
    window.requestAnimationFrame(function () {
      const state = restoreGridPosition();
      if (!state) return;
      const remainingState = Object.assign({}, state);
      delete remainingState.projectGridScroll;
      history.replaceState(remainingState, '');
      if ('scrollRestoration' in history) history.scrollRestoration = 'auto';
    });
  });

  function captureImage(image, transition, incoming) {
    const bounds = image && image.getBoundingClientRect();
    if (!bounds || !bounds.width || !bounds.height ||
        (!incoming && (bounds.bottom <= 0 || bounds.top >= window.innerHeight))) {
      transition.skipTransition();
      return;
    }

    if (incoming) {
      root.classList.add('project-cover-arrival');
      image.closest('.card, .p-cover').classList.add('in');
    }

    if (activeImage) activeImage.element.classList.remove('project-cover-shared');
    const capture = { element: image };
    activeImage = capture;
    image.classList.add('project-cover-shared');
    const clear = function () {
      if (activeImage !== capture) return;
      image.classList.remove('project-cover-shared');
      activeImage = null;
    };
    transition.finished.then(clear, clear);
  }

  // The browser rejects ready when a cover is off screen, navigation is
  // interrupted, or the next document opts out. Native navigation still works.
  function watchTransition(transition) {
    transition.ready.catch(error => {
      if (error.name !== 'AbortError' && error.name !== 'InvalidStateError') console.warn(error);
    });
  }

  if ('onpageswap' in window && 'onpagereveal' in window) {
    if (navigation && 'activation' in navigation) root.classList.add('project-cover-enabled');

    window.addEventListener('pageswap', function (event) {
      if (!event.viewTransition) return;
      watchTransition(event.viewTransition);
      const target = event.activation && event.activation.entry;
      if (!target || !target.url) {
        event.viewTransition.skipTransition();
        return;
      }

      const destination = new URL(target.url);
      if (betweenProjects(destination)) return;
      const cover = document.querySelector(coverSelector);
      const returning = cover && event.activation.navigationType === 'traverse' &&
        isProjectGrid(destination, new URL(location.href));
      captureImage(returning ? cover : gridImage(destination), event.viewTransition, false);
    });

    window.addEventListener('pagereveal', function (event) {
      if (event.viewTransition) watchTransition(event.viewTransition);
      const activation = navigation && navigation.activation;
      const previous = activation && activation.from;
      if (!event.viewTransition || !previous || !previous.url) {
        if (event.viewTransition) event.viewTransition.skipTransition();
        if (!activation || activation.navigationType === 'push') revealFallback();
        return;
      }

      const source = new URL(previous.url);
      if (betweenProjects(source)) {
        if (activation.navigationType === 'traverse') restoreGridPosition();
        revealProject(source, event.viewTransition);
        return;
      }
      const cover = document.querySelector(coverSelector);
      const fromGrid = cover && isProjectGrid(source, new URL(location.href));
      const returning = !cover && activation.navigationType === 'traverse';
      if (returning) restoreGridPosition();
      captureImage(fromGrid ? cover : returning && gridImage(source), event.viewTransition, true);
    });
  } else {
    revealFallback();
  }

  function setProjectBackLink() {
    const link = document.querySelector('.p-hero .back');
    if (!link || !document.querySelector(coverSelector) || !document.referrer || history.length < 2) return;

    const source = new URL(document.referrer);
    if (!isProjectGrid(source, new URL(location.href))) return;
    const currentEntry = navigation && navigation.currentEntry;
    const previous = currentEntry && navigation.entries()[currentEntry.index - 1];
    if (currentEntry && (!previous || !previous.url || !samePage(new URL(previous.url), source))) return;

    link.href = previous ? previous.url : source.href;
    link.lastChild.nodeValue = root.lang.startsWith('en') ? 'Back to projects' : 'Voltar aos projetos';
    link.addEventListener('click', function (event) {
      if (!isPlainClick(event)) return;
      event.preventDefault();
      history.back();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setProjectBackLink, { once: true });
  } else {
    setProjectBackLink();
  }
})();
