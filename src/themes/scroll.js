import { themeFx, themeColor } from './theme.js';

/* ============================================================
   CHINESE SCROLL — the motion (the look is in scroll.css):
   - inkStroke(): on a tab change, one brush stroke as tall as the
     screen is painted across it, left to right, with a ragged bristle
     front and dry-brush streaks, then soaks away to show the new tab.
   - playDragon(view): entering Projects, instead of the neon bars
     (entryFx.js) a sage-green Chinese dragon flies across the tab,
     slithering, and the paper covering the tab is wiped away in its
     wake. Drawn on a canvas, every frame.
   Other themes: nothing happens.
============================================================ */
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a);
const SVGNS = 'http://www.w3.org/2000/svg';

/* ---------------- the ink stroke ---------------- */
/* one brush stroke as tall as the screen, painted left → right: a row of bristle
   strokes (each a very thick line, drawn with stroke-dashoffset, so its round end
   is the moving brush tip) arriving a little apart, which makes the front ragged;
   the body follows and closes the gaps; a few paper-colored "flying white" hairs
   trail behind the tip where the brush runs dry. Then the ink soaks away. */
const PAINT_MS = 560, SOAK_MS = 480;
let lastStroke = 0, strokeTimer = null;
export function inkStroke(){
  if (themeFx() !== 'scroll' || reduceMotion()) return;
  const now = performance.now();
  if (now - lastStroke < 380) return;
  lastStroke = now;

  const paper = themeColor('--bg') || '#EDDFC0';
  const ink = '#16120E';
  const layer = document.createElement('div');
  layer.className = 'ink-stroke';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.setProperty('--soak', SOAK_MS + 'ms');
  layer.style.setProperty('--soak-delay', (PAINT_MS + 60) + 'ms');

  /* a line across the screen at height y, with a slight sag, extending past both edges */
  const line = (y, sag) => 'M-160 ' + y.toFixed(0) + ' C250 ' + (y + sag).toFixed(0) + ' 750 ' + (y - sag).toFixed(0) + ' 1160 ' + (y + sag * 0.4).toFixed(0);
  const path = (d, width, color, delay, dur, extra = '') =>
    '<path class="is-draw" pathLength="1" d="' + d + '" stroke="' + color + '" stroke-width="' + width.toFixed(0) +
    '" style="--delay:' + delay.toFixed(0) + 'ms;--dur:' + dur.toFixed(0) + 'ms"' + extra + '/>';

  let paths = '';
  /* bristles: 9 bands from top to bottom, each arriving at its own pace */
  const n = 9;
  for (let i = 0; i < n; i++){
    const y = -20 + (i + 0.5) * (640 / n);
    paths += path(line(y, rand(-18, 18)), 640 / n * 1.9, ink, rand(0, 90), PAINT_MS * rand(0.72, 0.98));
  }
  /* the body, a beat behind, so no paper is left between the bristles */
  paths += path(line(300, rand(-10, 10)), 760, ink, 70, PAINT_MS);
  /* flying white: dry hairs streaking the ink behind the tip */
  for (let i = 0; i < 5; i++){
    const y = rand(40, 560);
    const x0 = rand(280, 640), sag = rand(-14, 14);
    const hair = 'M' + x0.toFixed(0) + ' ' + y.toFixed(0) + ' C' + (x0 + 200).toFixed(0) + ' ' + (y + sag).toFixed(0) + ' ' + (x0 + 420).toFixed(0) + ' ' + (y - sag).toFixed(0) + ' 1160 ' + (y + sag * 0.4).toFixed(0);
    paths += path(hair, rand(1.5, 4.5), paper, 200 + rand(0, 90), PAINT_MS * rand(0.55, 0.7), ' stroke-opacity="' + rand(0.35, 0.7).toFixed(2) + '"');
  }

  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('viewBox', '0 0 1000 600');
  svg.setAttribute('preserveAspectRatio', 'none');
  /* fray the edges, so the bristle tips read as a brush, not as rounded bars */
  const fid = 'is-fray-' + Math.round(now);
  svg.innerHTML = '<defs><filter id="' + fid + '" x="-10%" y="-10%" width="120%" height="120%">' +
    '<feTurbulence type="fractalNoise" baseFrequency="0.012 0.11" numOctaves="3" seed="' + Math.floor(rand(1, 999)) + '"/>' +
    '<feDisplacementMap in="SourceGraphic" scale="46" xChannelSelector="R" yChannelSelector="G"/></filter></defs>' +
    '<g fill="none" stroke-linecap="round" filter="url(#' + fid + ')">' + paths + '</g>';
  layer.appendChild(svg);
  document.querySelectorAll('.ink-stroke').forEach(x => x.remove());
  document.body.appendChild(layer);
  clearTimeout(strokeTimer);
  strokeTimer = setTimeout(() => layer.remove(), PAINT_MS + 60 + SOAK_MS + 120);
}

/* a stroke when the tab really changed — not for Projects (the dragon has it),
   nor when Back only closed a pop-up */
let lastView = null;
const activeView = () => document.querySelector('main > .view.active')?.id || null;
function onNavigate(){
  requestAnimationFrame(() => {
    const v = activeView();
    if (v === lastView) return;
    lastView = v;
    if (v !== 'view-projects') inkStroke();
  });
}
document.querySelectorAll('.nav-main .nav-btn').forEach(b => b.addEventListener('click', onNavigate));
window.addEventListener('popstate', onNavigate);
requestAnimationFrame(() => { lastView = activeView(); });

/* ---------------- the sage dragon ---------------- */
const DRAGON_MS = 1500, FADE_MS = 260;

export function playDragon(viewEl){
  viewEl.querySelector('.scroll-dragon')?.remove();
  lastView = 'view-projects';
  if (reduceMotion()) return;
  const W = viewEl.clientWidth, H = viewEl.clientHeight;
  if (!W || !H) return;
  const dpr = window.devicePixelRatio || 1;
  const canvas = document.createElement('canvas');
  canvas.className = 'scroll-dragon';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  viewEl.appendChild(canvas);
  const g = canvas.getContext('2d');

  /* the paper over the tab, wiped away in the dragon's wake */
  const cover = document.createElement('canvas');
  cover.width = canvas.width; cover.height = canvas.height;
  const c = cover.getContext('2d');
  c.scale(dpr, dpr);
  c.fillStyle = themeColor('--bg') || '#EDDFC0';
  c.fillRect(0, 0, W, H);

  const col = {
    sage: themeColor('--sage') || '#8FA382', dark: themeColor('--sage-dark') || '#4F6146',
    red: themeColor('--seal') || '#B3261E', ink: '#16120E', belly: '#E3D9B2', horn: themeColor('--wood') || '#5A3920'
  };
  const N = 64;
  const R0 = Math.max(15, Math.min(34, H * 0.045));     // the neck's thickness
  const LEN = Math.max(W * 0.7, 560);                    // body length
  const A = H * 0.26, LAMBDA = Math.max(420, W * 0.5);  // the slither
  const yAt = (x, t) => H * 0.5 + A * Math.sin((x / LAMBDA) * Math.PI * 2 + 0.6) + A * 0.18 * Math.sin(t * 7 + x / LAMBDA * 6);
  const clouds = Array.from({ length: 4 }, (_, i) => ({ x: W * (0.15 + i * 0.24) + rand(-40, 40), y: rand(H * 0.15, H * 0.85), s: rand(0.7, 1.2) }));

  const t0 = performance.now();
  let raf = 0;
  function frame(now){
    const t = (now - t0) / 1000, p = Math.min(1, (now - t0) / DRAGON_MS);
    const s = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;     // ease in-out
    const xh = -0.12 * W + s * (W + LEN + 0.14 * W);
    /* the body: points behind the head along the slither */
    const pts = [];
    for (let i = 0; i <= N; i++){
      const x = xh - (i / N) * LEN;
      pts.push({ x, y: yAt(x, t) });
    }
    /* wipe the paper along the body (wider as it goes), then fade what's left */
    c.globalCompositeOperation = 'destination-out';
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.lineWidth = H * (0.45 + s * 0.9);
    c.beginPath();
    pts.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)));
    c.stroke();
    c.globalCompositeOperation = 'source-over';

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.globalAlpha = p > 0.72 ? Math.max(0, 1 - (p - 0.72) / 0.28) : 1;
    g.drawImage(cover, 0, 0);
    g.globalAlpha = 1;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawClouds(g, clouds, xh, col);
    drawDragon(g, pts, R0, t, col);

    if (p < 1) raf = requestAnimationFrame(frame);
    else canvas.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, fill: 'forwards' }).onfinish = () => canvas.remove();
  }
  raf = requestAnimationFrame(frame);
  /* safety: never leave the cover behind */
  setTimeout(() => { cancelAnimationFrame(raf); canvas.remove(); }, DRAGON_MS + FADE_MS + 400);
}

/* auspicious clouds the dragon passes: ink curls that appear and soak away */
function drawClouds(g, clouds, xh, col){
  clouds.forEach(cl => {
    const age = (xh - cl.x) / 400;               // 0 when the head reaches it
    if (age < -0.2 || age > 1.6) return;
    const a = Math.max(0, Math.min(1, (age + 0.2) * 3)) * Math.max(0, 1 - age / 1.6);
    g.save();
    g.translate(cl.x, cl.y); g.scale(cl.s, cl.s);
    g.globalAlpha = 0.55 * a;
    g.strokeStyle = col.ink; g.lineWidth = 2.2; g.lineCap = 'round';
    g.fillStyle = 'rgba(248,238,219,.55)';
    [[-26, 4, 16], [0, -6, 20], [26, 4, 15]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, Math.PI * 0.95, Math.PI * 2.05); g.fill(); g.stroke(); });
    /* the curl */
    g.beginPath();
    for (let k = 0; k < 40; k++){ const th = k * 0.32, rr = 2 + k * 0.32; g.lineTo(-4 + Math.cos(th) * rr, -6 + Math.sin(th) * rr); }
    g.stroke();
    g.beginPath(); g.moveTo(-44, 12); g.quadraticCurveTo(0, 22, 46, 12); g.stroke();
    g.restore();
  });
}

function drawDragon(g, pts, R0, t, col){
  const N = pts.length - 1;
  const ang = i => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)]; return Math.atan2(a.y - b.y, a.x - b.x); };
  const rad = i => R0 * (1 - 0.78 * Math.pow(i / N, 1.25));

  /* tail tuft: red flames off the last segment */
  {
    const q = pts[N], th = ang(N) + Math.PI, r = rad(N);
    g.save(); g.translate(q.x, q.y); g.rotate(th);
    flames(g, r * 2.6, 5, t, col);
    g.restore();
  }
  /* body, tail first, so the neck lies on top */
  for (let i = N; i >= 1; i--){
    const q = pts[i], th = ang(i), r = rad(i);
    const nx = Math.cos(th - Math.PI / 2), ny = Math.sin(th - Math.PI / 2);   // the back's side
    /* dorsal fin */
    if (i % 3 === 0){
      g.fillStyle = col.red; g.strokeStyle = col.ink; g.lineWidth = 1;
      g.beginPath();
      g.moveTo(q.x + nx * r * 0.7 + Math.cos(th) * r * 0.5, q.y + ny * r * 0.7 + Math.sin(th) * r * 0.5);
      g.lineTo(q.x + nx * r * 1.75 - Math.cos(th) * r * 0.5, q.y + ny * r * 1.75 - Math.sin(th) * r * 0.5);
      g.lineTo(q.x + nx * r * 0.7 - Math.cos(th) * r * 0.7, q.y + ny * r * 0.7 - Math.sin(th) * r * 0.7);
      g.closePath(); g.fill(); g.stroke();
    }
    /* legs, with three claws */
    if (i === Math.round(N * 0.16) || i === Math.round(N * 0.5)){
      [1, -0.6].forEach((side, k) => {
        const lx = q.x - nx * r * 0.6 * side, ly = q.y - ny * r * 0.6 * side;
        const kneeX = lx - nx * r * 1.1 - Math.cos(th) * r * (0.6 + k * 0.4) + Math.sin(t * 9 + i) * 3;
        const kneeY = ly - ny * r * 1.1 - Math.sin(th) * r * (0.6 + k * 0.4);
        g.strokeStyle = col.dark; g.lineWidth = r * 0.42; g.lineCap = 'round';
        g.beginPath(); g.moveTo(lx, ly); g.lineTo(kneeX, kneeY); g.stroke();
        g.strokeStyle = col.ink; g.lineWidth = 1.4;
        for (let cl = -1; cl <= 1; cl++){
          g.beginPath(); g.moveTo(kneeX, kneeY);
          g.lineTo(kneeX - nx * r * 0.45 + Math.cos(th + cl * 0.6) * r * 0.5, kneeY - ny * r * 0.45 + Math.sin(th + cl * 0.6) * r * 0.5);
          g.stroke();
        }
      });
    }
    /* the segment: scale-like overlapping discs, a pale belly, a scale crescent */
    const grd = g.createRadialGradient(q.x + nx * r * 0.35, q.y + ny * r * 0.35, r * 0.1, q.x, q.y, r);
    grd.addColorStop(0, col.sage); grd.addColorStop(1, col.dark);
    g.fillStyle = grd; g.strokeStyle = col.ink; g.lineWidth = 1.1;
    g.beginPath(); g.arc(q.x, q.y, r, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = col.belly;
    g.beginPath(); g.arc(q.x - nx * r * 0.55, q.y - ny * r * 0.55, r * 0.42, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(22,18,14,.45)'; g.lineWidth = 1;
    g.beginPath(); g.arc(q.x, q.y, r * 0.62, th + Math.PI * 0.6, th + Math.PI * 1.4); g.stroke();
  }
  /* the head, in its own frame (x = forward) */
  const q = pts[0], th = ang(0), r = R0 * 1.05;
  g.save();
  g.translate(q.x, q.y); g.rotate(th);
  /* mane: red flames streaming back */
  g.save(); g.translate(-r * 0.6, -r * 0.2); g.rotate(Math.PI); flames(g, r * 2.4, 6, t, col); g.restore();
  /* antlers */
  g.strokeStyle = col.horn; g.lineCap = 'round';
  [[-0.7, 1], [-0.95, 0.75]].forEach(([y0, k]) => {
    g.lineWidth = r * 0.2 * k;
    g.beginPath(); g.moveTo(r * 0.1, r * y0); g.quadraticCurveTo(-r * 0.9, r * (y0 - 0.9), -r * 1.9 * k, r * (y0 - 1.1)); g.stroke();
    g.lineWidth = r * 0.12 * k;
    g.beginPath(); g.moveTo(-r * 0.9 * k, r * (y0 - 0.65)); g.lineTo(-r * 0.8 * k, r * (y0 - 1.3)); g.stroke();
  });
  /* skull + snout, jaw a little open */
  const grd = g.createLinearGradient(0, -r, 0, r);
  grd.addColorStop(0, col.sage); grd.addColorStop(1, col.dark);
  g.fillStyle = grd; g.strokeStyle = col.ink; g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(-r * 0.8, -r * 0.85);
  g.bezierCurveTo(r * 0.2, -r * 1.25, r * 1.0, -r * 0.7, r * 1.8, -r * 0.42);
  g.quadraticCurveTo(r * 2.3, -r * 0.25, r * 2.15, r * 0.05);
  g.lineTo(r * 1.15, r * 0.12);
  g.lineTo(r * 1.75, r * 0.5);
  g.quadraticCurveTo(r * 1.1, r * 0.95, r * 0.2, r * 0.85);
  g.quadraticCurveTo(-r * 0.7, r * 0.95, -r * 0.85, r * 0.3);
  g.closePath(); g.fill(); g.stroke();
  /* teeth */
  g.fillStyle = '#FBF5E6';
  [[1.35, 0.13], [1.6, 0.11], [1.85, 0.08]].forEach(([x, y]) => { g.beginPath(); g.moveTo(r * x, r * y); g.lineTo(r * (x + 0.1), r * (y + 0.2)); g.lineTo(r * (x + 0.2), r * y); g.fill(); });
  /* brow, eye, nostril */
  g.strokeStyle = col.ink; g.lineWidth = 2;
  g.beginPath(); g.moveTo(r * 0.15, -r * 0.72); g.quadraticCurveTo(r * 0.65, -r * 0.98, r * 1.05, -r * 0.6); g.stroke();
  g.fillStyle = '#FBF5E6'; g.beginPath(); g.ellipse(r * 0.62, -r * 0.42, r * 0.26, r * 0.18, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = col.red; g.beginPath(); g.arc(r * 0.68, -r * 0.42, r * 0.13, 0, Math.PI * 2); g.fill();
  g.fillStyle = col.ink; g.beginPath(); g.arc(r * 0.7, -r * 0.42, r * 0.06, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(r * 1.95, -r * 0.2, r * 0.06, 0, Math.PI * 2); g.fill();
  /* whiskers, rippling back */
  g.strokeStyle = col.ink; g.lineWidth = 1.6;
  [[-0.18, 1], [0.02, -1]].forEach(([y, dir]) => {
    const wv = Math.sin(t * 10 + dir) * r * 0.6;
    g.beginPath(); g.moveTo(r * 1.9, r * y);
    g.bezierCurveTo(r * 1.2, r * (y - 1.1 * dir) + wv, -r * 0.8, r * (y + 1.4 * dir) - wv, -r * 3.2, r * (y - 0.6 * dir) + wv);
    g.stroke();
  });
  g.restore();
}

/* a tuft of red flames pointing along +x, `len` long */
function flames(g, len, n, t, col){
  g.fillStyle = col.red; g.strokeStyle = col.ink; g.lineWidth = 0.9;
  for (let k = 0; k < n; k++){
    const off = (k - (n - 1) / 2) / n, wob = Math.sin(t * 12 + k * 1.7) * len * 0.08;
    const l = len * (0.65 + 0.35 * Math.cos(off * 2.4));
    g.beginPath();
    g.moveTo(0, off * len * 0.45 - len * 0.06);
    g.quadraticCurveTo(l * 0.5, off * len * 0.9 + wob - len * 0.1, l, off * len * 1.1 + wob);
    g.quadraticCurveTo(l * 0.45, off * len * 0.9 + wob + len * 0.08, 0, off * len * 0.45 + len * 0.06);
    g.fill(); g.stroke();
  }
}
