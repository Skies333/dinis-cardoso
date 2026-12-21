// Shared cover transition between the project grids and individual projects.
(function () {
  const root = document.documentElement;
  const coverSelector = '.p-cover .frame img';
  const cardSelector = '.home-grid a.card, .all-grid a.card';
  const gridSelector = '.home-grid, .all-grid';
  const navigation = window.navigation;
  let activeImage = null;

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
    const card = event.target.closest && event.target.closest(cardSelector);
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

  if ('onpageswap' in window && 'onpagereveal' in window) {
    if (navigation && 'activation' in navigation) root.classList.add('project-cover-enabled');

    window.addEventListener('pageswap', function (event) {
      if (!event.viewTransition) return;
      const target = event.activation && event.activation.entry;
      if (!target || !target.url) {
        event.viewTransition.skipTransition();
        return;
      }

      const destination = new URL(target.url);
      const cover = document.querySelector(coverSelector);
      const returning = cover && event.activation.navigationType === 'traverse' &&
        isProjectGrid(destination, new URL(location.href));
      captureImage(returning ? cover : gridImage(destination), event.viewTransition, false);
    });

    window.addEventListener('pagereveal', function (event) {
      if (!event.viewTransition) return;
      const activation = navigation && navigation.activation;
      const previous = activation && activation.from;
      if (!previous || !previous.url) {
        event.viewTransition.skipTransition();
        return;
      }

      const source = new URL(previous.url);
      const cover = document.querySelector(coverSelector);
      const fromGrid = cover && isProjectGrid(source, new URL(location.href));
      const returning = !cover && activation.navigationType === 'traverse';
      if (returning) restoreGridPosition();
      captureImage(fromGrid ? cover : returning && gridImage(source), event.viewTransition, true);
    });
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
