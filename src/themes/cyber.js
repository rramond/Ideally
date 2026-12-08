import { themeFx } from './theme.js';

/* ============================================================
   CYBERPUNK — the "sandevistan" tab switch (the look is in cyber.css).
   main.js calls tabSwitch(oldView, newView) whenever the tab changes:
   - exit: a frozen copy of the old tab dashes off to the left, with a
     trail of afterimages tinted lime, cyan and magenta lagging behind;
   - open: the new tab dashes in from the right with its own trail.
   Both move fast, almost stop in the middle (time slowing down), then
   snap. The copies are plain DOM clones (canvases copied by hand),
   removed when it's over. Other themes: nothing happens.
============================================================ */
const OUT_MS = 380, IN_MS = 520, IN_AT = 150;
/* the afterimage tints: hue-rotations of a sepia-tinted copy */
const ECHOES = [
  { tint: 'sepia(1) saturate(7) hue-rotate(40deg) brightness(1.15)', o: 0.7 },    // lime
  { tint: 'sepia(1) saturate(7) hue-rotate(130deg) brightness(1.2)', o: 0.55 },  // cyan
  { tint: 'sepia(1) saturate(7) hue-rotate(250deg) brightness(1.1)', o: 0.4 }     // magenta
];
const LAG = 70;   // ms between one afterimage and the next
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let cleanup = null;

/* a frozen copy of a view, canvases included (cloneNode leaves them blank) */
function snapshot(view){
  const copy = view.cloneNode(true);
  copy.classList.remove('active');
  copy.classList.add('sv-ghost');
  copy.setAttribute('aria-hidden', 'true');
  copy.inert = true;
  const from = view.querySelectorAll('canvas'), to = copy.querySelectorAll('canvas');
  from.forEach((c, i) => {
    const d = to[i];
    if (!d || !c.width || !c.height) return;
    d.width = c.width; d.height = c.height;
    try { d.getContext('2d').drawImage(c, 0, 0); } catch { /* a tainted or lost canvas stays blank */ }
  });
  return copy;
}

/* one moving copy: --o its opacity, --o-end where it ends up */
function ghost(src, kind, delay, dur, opacity, tint, endOpacity = 0){
  const g = src.cloneNode(true);
  g.classList.add(kind);
  if (tint){ g.classList.add('sv-echo'); g.style.filter = tint; }
  g.style.setProperty('--delay', delay + 'ms');
  g.style.setProperty('--dur', dur + 'ms');
  g.style.setProperty('--o', opacity);
  g.style.setProperty('--o-end', endOpacity);
  /* canvases again: a clone of a clone is blank too */
  const from = src.querySelectorAll('canvas'), to = g.querySelectorAll('canvas');
  from.forEach((c, i) => { const d = to[i]; if (d && c.width){ d.width = c.width; d.height = c.height; d.getContext('2d').drawImage(c, 0, 0); } });
  return g;
}

export function tabSwitch(oldView, newView){
  if (themeFx() !== 'cyber' || reduceMotion() || !newView) return;
  const main = newView.parentElement;
  if (!main) return;
  cleanup?.();

  const fx = document.createElement('div');
  fx.className = 'sv-fx';
  fx.setAttribute('aria-hidden', 'true');
  const flash = document.createElement('div');
  flash.className = 'sv-flash';
  flash.style.setProperty('--dur', (IN_AT + IN_MS) + 'ms');

  /* exit: the old tab first, its afterimages after it (so they trail behind, to the right) */
  if (oldView){
    const frozen = snapshot(oldView);
    ECHOES.slice().reverse().forEach((e, i) =>
      fx.appendChild(ghost(frozen, 'sv-out', (ECHOES.length - i) * LAG, OUT_MS, e.o, e.tint)));
    fx.appendChild(ghost(frozen, 'sv-out', 0, OUT_MS, 1, null));
  }
  fx.appendChild(flash);
  main.appendChild(fx);

  /* open: the real new tab moves in; its afterimages are copies of it, taken once
     it has drawn (next frame), lagging behind it on the right */
  newView.classList.add('sv-in');
  newView.style.setProperty('--delay', IN_AT + 'ms');
  newView.style.setProperty('--dur', IN_MS + 'ms');
  newView.style.setProperty('--o', 1);
  newView.style.setProperty('--o-end', 1);
  let raf = requestAnimationFrame(() => {
    raf = 0;
    const live = snapshot(newView);
    live.classList.remove('sv-in');
    ECHOES.forEach((e, i) => {
      const g = ghost(live, 'sv-in', IN_AT + (i + 1) * LAG, IN_MS, e.o, e.tint, 0);
      fx.insertBefore(g, flash);
    });
  });

  const total = IN_AT + IN_MS + ECHOES.length * LAG + 40;
  const timer = setTimeout(() => cleanup?.(), total);
  cleanup = () => {
    clearTimeout(timer);
    if (raf) cancelAnimationFrame(raf);
    fx.remove();
    newView.classList.remove('sv-in');
    ['--delay', '--dur', '--o', '--o-end'].forEach(p => newView.style.removeProperty(p));
    cleanup = null;
  };
}
