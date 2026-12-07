// Study cards: a native scroll-snap track (swipe works by itself) plus
// buttons, a status line, and a height that follows the active card.

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

export function initCarousel(root, scroller) {
  const track = root.querySelector('.carousel__track');
  const bar = root.querySelector('.carousel__bar');
  const status = root.querySelector('.carousel__status');
  const prev = root.querySelector('.carousel__prev');
  const next = root.querySelector('.carousel__next');
  const slides = [...track.children];
  const left = (i) => slides[i].offsetLeft - slides[0].offsetLeft;

  let index = 0;
  let settle = 0;

  const fit = () => { track.style.height = `${slides[index].offsetHeight}px`; };

  function activate(i) {
    index = i;
    slides.forEach((s, n) => { s.inert = n !== i; });
    status.textContent = `${slides[i].dataset.name} · ${i + 1} / ${slides.length}`;
    // aria-disabled, not disabled: the button keeps keyboard focus at the ends
    prev.setAttribute('aria-disabled', String(i === 0));
    next.setAttribute('aria-disabled', String(i === slides.length - 1));
    fit();
  }

  // Deep in a long card: bring the start of the new one back under the bar
  function toCardTop() {
    const hidden = bar.getBoundingClientRect().bottom - track.getBoundingClientRect().top;
    if (hidden > 0) scroller.scrollTop -= hidden;
  }

  function step(dir) {
    const i = index + dir;
    if (i < 0 || i >= slides.length) return;
    activate(i);
    toCardTop();
    track.scrollTo({ left: left(i), behavior: reduceMotion.matches ? 'instant' : 'smooth' });
  }

  // After a swipe comes to rest, the nearest card becomes the active one
  track.addEventListener('scroll', () => {
    clearTimeout(settle);
    settle = setTimeout(() => {
      const gaps = slides.map((_, i) => Math.abs(left(i) - track.scrollLeft));
      const i = gaps.indexOf(Math.min(...gaps));
      if (i !== index) { activate(i); toCardTop(); }
    }, 120);
  }, { passive: true });

  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));

  // Opening the dialog, resizing and font loading all change card sizes
  let width = 0;
  const ro = new ResizeObserver(() => {
    fit();
    if (track.clientWidth !== width) {
      width = track.clientWidth;
      track.scrollTo({ left: left(index), behavior: 'instant' });
    }
  });
  slides.forEach((s) => ro.observe(s));

  activate(0);
  return { step, destroy() { clearTimeout(settle); ro.disconnect(); } };
}
