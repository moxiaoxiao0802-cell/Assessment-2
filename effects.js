// AI-assisted progressive enhancement; all navigation works without this file.
(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const sections = document.querySelectorAll('header.hero, .experiment, .intro-cards article, .duration-list');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        if (!reducedMotion.matches) entry.target.classList.add('reveal');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12 });
    sections.forEach(section => observer.observe(section));
  }

  const preview = document.querySelector('#preview-volume');
  if (!preview) return;
  const fill = document.querySelector('.preview-fill');
  let frame = 0;
  function runPreview() {
    cancelAnimationFrame(frame);
    const started = performance.now();
    function paint(now) {
      const fraction = reducedMotion.matches ? 1 : Math.min(1, (now - started) / 2400);
      preview.textContent = (30 * fraction).toFixed(1);
      fill.style.width = `${fraction * 100}%`;
      if (fraction < 1) frame = requestAnimationFrame(paint);
    }
    frame = requestAnimationFrame(paint);
  }
  document.querySelector('#preview-replay').addEventListener('click', runPreview);
  runPreview();
})();
