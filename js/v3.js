/* Version 3 motion: headline words, counting number, one open question at a time */
(() => {
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const all = q => [...document.querySelectorAll(q)];

all('.qs details').forEach((d, i, list) => d.addEventListener('toggle', () => { if (d.open) list.forEach(o => { if (o !== d) o.open = false }) }));
/* university grid: slides to the next eight, stops while someone is reading or has taken over */
const track = document.querySelector('.uni-track');
if (track) {
  const pages = [...track.children], view = track.parentElement, nav = document.querySelector('.uni-nav'), pause = nav.querySelector('[data-pause]');
  let at = 0, playing = !still, busy = false, seenIt = false;
  const go = n => { at = (n + pages.length) % pages.length; track.style.transform = `translateX(${-100 * at}%)`; pages.forEach((p, i) => { p.inert = i !== at }) };
  const play = on => { playing = on; pause.setAttribute('aria-label', on ? 'Pause' : 'Play'); pause.classList.toggle('off', !on) };
  nav.hidden = false; go(0);
  if (still) pause.remove();
  nav.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { play(false); go(at + +b.dataset.go) });
  pause.onclick = () => play(!playing);
  view.onpointerenter = e => { busy = e.pointerType === 'mouse' }; view.onpointerleave = () => { busy = false };
  let x0 = null;
  view.addEventListener('touchstart', e => { x0 = e.touches[0].clientX }, { passive: true });
  view.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 45) { play(false); go(at + (d < 0 ? 1 : -1)) } }, { passive: true });
  new IntersectionObserver(es => { seenIt = es[0].isIntersecting }, { threshold: .3 }).observe(view);
  setInterval(() => { if (playing && !busy && seenIt && !document.hidden) go(at + 1) }, 4500);
}
/* back to top: shows as soon as the visitor scrolls down */
const foot = document.querySelector('.foot3');
if (foot) {
  const up = document.createElement('button');
  up.type = 'button'; up.className = 'to-top'; up.setAttribute('aria-label', 'Back to top');
  up.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  up.onclick = () => { scrollTo(0, 0); document.querySelector('.logo').focus({ preventScroll: true }) };
  foot.after(up);
  const show = () => up.classList.toggle('on', scrollY > 20);
  addEventListener('scroll', show, { passive: true }); show();
}
if (still) return;

/* wrap each word so it can rise into place */
all('.words').forEach(h => {
  let i = 0;
  const walk = node => [...node.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const f = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(t => {
        if (!t.trim()) return f.append(t);
        const w = document.createElement('span'), s = document.createElement('span');
        w.className = 'w'; s.textContent = t; s.style.setProperty('--i', i++); w.append(s); f.append(w);
      });
      n.replaceWith(f);
    } else walk(n);
  });
  walk(h); h.classList.add('wait');
});
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.remove('wait'); seen.unobserve(e.target) } }), { threshold: .3 });
all('.words').forEach(h => seen.observe(h));

all('[data-count]').forEach(b => {
  const end = +b.dataset.count, t0 = performance.now() + 1500;
  const tick = t => { const p = Math.min(1, Math.max(0, (t - t0) / 1100)); b.textContent = Math.round(end * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(tick) };
  requestAnimationFrame(tick);
});
})();
