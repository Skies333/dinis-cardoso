// The name and sketch are real paths. Advance by distance so the tip follows the ink.
(function () {
  'use strict';
  const book = document.querySelector('.workbook');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const drawing = book.querySelector('.wb-drawing');
  const pencil = drawing.querySelector('.wb-pencil');
  const solid = drawing.querySelector('.wb-solid');
  const notes = drawing.querySelector('.wb-callouts');
  const slider = book.querySelector('.wb-scrub input');
  const progressLabel = book.querySelector('.wb-progress');
  const replay = book.querySelector('.wb-replay');

  function strokes(selector) {
    const paths = Array.from(book.querySelectorAll(selector));
    let distance = 0;
    const runs = paths.map(path => {
      const length = path.getTotalLength();
      const start = distance;
      path.style.strokeDasharray = length + ' ' + (length + 1);
      distance += length;
      return { path, start, length };
    });
    return (progress, tip) => {
      const offset = progress * distance;
      for (const { path, start, length } of runs) {
        const drawn = Math.min(length, Math.max(0, offset - start));
        path.style.strokeDashoffset = length - drawn;
        path.style.visibility = drawn > 0 ? 'visible' : 'hidden';
        if (tip && offset >= start && offset <= start + length) {
          const point = path.getPointAtLength(drawn);
          tip.setAttribute('transform', 'translate(' + point.x + ',' + point.y + ')');
        }
      }
    };
  }
  const write = strokes('.wb-name path');
  const draw = strokes('.wb-ink path');
  function frame(progress) {
    const ink = Math.min(1, progress / .72);
    const fill = Math.max(0, (progress - .74) / .26);
    draw(ink, pencil);
    solid.style.opacity = fill;
    notes.style.opacity = Math.max(0, (progress - .8) / .2);
    pencil.style.visibility = !motion.matches && ink < 1 ? 'visible' : 'hidden';
    slider.value = Math.round(progress * 100);
    progressLabel.textContent = slider.value + '%';
  }

  // The static page is already complete. Start motion only while each piece is visible.
  function sequence(element, render, duration) {
    let raf, observer;
    function stop() {
      cancelAnimationFrame(raf);
      if (observer) observer.disconnect();
    }
    function play() {
      stop();
      if (motion.matches) return render(1);
      let began;
      function tick(time) {
        if (began === undefined) began = time;
        const t = Math.min(1, (time - began) / duration);
        render(t);
        if (t < 1) raf = requestAnimationFrame(tick);
      }
      raf = requestAnimationFrame(tick);
    }
    if (!motion.matches && 'IntersectionObserver' in window) {
      render(0);
      observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.intersectionRatio >= .33)) play();
      }, { threshold: .33 });
      observer.observe(element);
    } else render(1);
    const finish = () => { if (motion.matches) { stop(); render(1); } };
    if (motion.addEventListener) motion.addEventListener('change', finish);
    return { stop, play };
  }
  sequence(book.querySelector('.wb-name'), write, 2150);
  const sketch = sequence(drawing, frame, 3600);
  replay.addEventListener('click', sketch.play);
  slider.addEventListener('pointerdown', sketch.stop);
  slider.addEventListener('input', () => {
    sketch.stop();
    frame(slider.valueAsNumber / 100);
  });

  const proof = book.querySelector('.wb-proof');
  const colors = {blue: '#2A29FF', paper: '#F5F2EA', black: '#171717'};
  book.querySelectorAll('.wb-settings [role="group"]').forEach(group => {
    group.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      const option = button.dataset.proof;
      if (group.classList.contains('wb-sizes')) {
        proof.style.setProperty('--size', option + 'px');
        proof.querySelector('#wb-value').textContent = button.textContent;
      } else {
        proof.dataset.tone = option;
        proof.querySelector('.wb-sample').textContent = colors[option];
      }
      group.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    });
  });
  book.classList.add('wb-ready');
})();
