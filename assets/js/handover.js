// The folder opens the complete set. Each summary can also be used independently.
(function () {
  const button = document.querySelector('.folder-stage');
  const sections = Array.from(document.querySelectorAll('.handover-list details'));
  const label = button.querySelector('.folder-action span');
  function sync() {
    const open = sections.every(section => section.open);
    button.setAttribute('aria-expanded', String(open));
    label.textContent = open ? button.dataset.close : button.dataset.open;
  }
  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') !== 'true';
    sections.forEach(section => { section.open = open; });
    sync();
  });
  sections.forEach(section => section.addEventListener('toggle', sync));
  button.disabled = false;
  sync();
})();
