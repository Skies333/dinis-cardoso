// Render the original UI captures on the device. With JS off each link opens its capture.
(function () {
  'use strict';
  const mockup = document.querySelector('.apps-device');
  if (!mockup) return;
  const panel = mockup.querySelector('.apps-panel');
  const choices = Array.from(document.querySelectorAll('.apps-choices a'));
  const zoom = document.querySelector('.apps-zoom');
  const originals = Array.from(document.querySelectorAll('.gallery figure[data-full]'));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function plainClick(event) {
    return event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
  }
  choices.forEach(link => link.addEventListener('click', event => {
    if (!plainClick(event)) return;
    event.preventDefault();
    if (link.hasAttribute('aria-current')) return;
    choices.forEach(item => item.removeAttribute('aria-current'));
    link.setAttribute('aria-current', 'true');
    const capture = new Image();
    capture.alt = link.textContent;
    capture.src = link.href;
    // Keep the frame still while the new image loads, even on rapid taps.
    capture.decode().then(() => {
      if (!link.hasAttribute('aria-current')) return;
      panel.replaceChildren(capture);
      mockup.href = zoom.href = link.href;
      if (!reduced.matches && capture.animate) {
        capture.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 250, easing: 'ease-out' });
      }
    }).catch(() => {
      if (link.hasAttribute('aria-current')) {
        link.removeAttribute('aria-current');
        choices.find(item => item.href === mockup.href)?.setAttribute('aria-current', 'true');
      }
    });
  }));
  [mockup, zoom].forEach(link => link.addEventListener('click', event => {
    const source = originals.find(fig => fig.dataset.full === link.getAttribute('href') ||
      new URL(fig.dataset.full, document.baseURI).href === link.href);
    if (!source || !plainClick(event) || !source.matches('[role="button"]')) return;
    event.preventDefault();
    link.focus({ preventScroll: true });
    source.click();
  }));
})();
