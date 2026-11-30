// The contents list of a post: open as a rail from 1440px wide, a closed bar below that; marks the section being read.
(() => {
  const nav = document.querySelector('.toc');
  if (!nav) return;
  const details = nav.querySelector('details');
  const num = nav.querySelector('.toc-n');
  const now = nav.querySelector('.toc-now');
  const label = now.textContent;
  const links = [...nav.querySelectorAll('li a')];
  const heads = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))));
  const wide = matchMedia('(min-width: 1440px)');
  const fit = () => {
    details.open = wide.matches;
  };
  wide.addEventListener('change', fit);
  fit();
  nav.addEventListener('click', (e) => {
    if (!wide.matches && e.target.closest('li a')) details.open = false;
  });
  let frame = 0;
  const mark = () => {
    let i = -1;
    heads.forEach((h, k) => {
      if (h && h.getBoundingClientRect().top <= 88) i = k;
    });
    links.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    num.textContent = i < 0 ? '' : String(i + 1).padStart(2, '0');
    now.textContent = i < 0 ? label : links[i].textContent;
  };
  const queue = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(mark);
  };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue, { passive: true });
  mark();
})();
