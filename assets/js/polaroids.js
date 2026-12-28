// A separate viewer for the six prints keeps them out of the design gallery.
(() => {
  const links = Array.from(document.querySelectorAll('#polaroids .instant-link'));
  const viewer = document.querySelector('.instant-view');
  if (!links.length || !viewer?.showModal) return;

  const frame = viewer.querySelector('.instant-focus');
  const count = viewer.querySelector('.instant-count');
  let current = 0;
  let start = null;

  function show(index) {
    current = (index + links.length) % links.length;
    const print = links[current].querySelector('.instant-print').cloneNode(true);
    print.querySelector('img').loading = 'eager';
    frame.replaceChildren(print);
    count.textContent = (current + 1) + ' / ' + links.length;
  }

  links.forEach((link, index) => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      show(index);
      viewer.showModal();
    });
  });
  viewer.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button?.dataset.step) show(current + Number(button.dataset.step));
    else if (button || event.target === viewer) viewer.close();
  });
  viewer.addEventListener('keydown', event => {
    if (event.key === 'Escape') event.stopPropagation(); // Leave Designer mode unchanged.
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      show(current + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });

  // One finger to browse. Let the browser handle pinch zoom.
  viewer.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive: true});
  viewer.addEventListener('touchcancel', () => { start = null; });
  viewer.addEventListener('touchend', event => {
    if (!start) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    const dy = end.clientY - start.clientY;
    start = null;
    const control = event.target.closest('button');
    if (Math.abs(dx) > Math.max(42, Math.abs(dy) * 1.5)) {
      if (event.cancelable) event.preventDefault();
      show(current + (dx < 0 ? 1 : -1));
    } else if (control && event.cancelable && Math.hypot(dx, dy) < 10) {
      // Some mobile browsers omit the synthetic click just after rotation.
      event.preventDefault();
      control.click();
    }
  }, {passive: false});
})();
