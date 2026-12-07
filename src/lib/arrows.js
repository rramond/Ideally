import { clamp } from './utils.js';

/* ============================================================
   ARROW GEOMETRY — shared by the Vision board and the project
   boards (2i). Boxes are { x, y, w, h } in board coordinates.
   An arrow leaves the side of `a` that faces `b` and enters the
   side of `b` that faces `a`, at their midpoints, with a small
   gap kept from both, as a smooth curve.
============================================================ */
export const ARROW_GAP = 12;

export function sideAnchors(a, b){
  const ca = { x: a.x + a.w / 2, y: a.y + a.h / 2 };
  const cb = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  const dx = cb.x - ca.x, dy = cb.y - ca.y;
  let p1, p2, n1, n2;
  if (Math.abs(dx) >= Math.abs(dy)){
    if (dx >= 0){
      p1 = { x: a.x + a.w + ARROW_GAP, y: ca.y }; n1 = { x: 1, y: 0 };
      p2 = { x: b.x - ARROW_GAP,       y: cb.y }; n2 = { x: -1, y: 0 };
    } else {
      p1 = { x: a.x - ARROW_GAP,       y: ca.y }; n1 = { x: -1, y: 0 };
      p2 = { x: b.x + b.w + ARROW_GAP, y: cb.y }; n2 = { x: 1, y: 0 };
    }
  } else {
    if (dy >= 0){
      p1 = { x: ca.x, y: a.y + a.h + ARROW_GAP }; n1 = { x: 0, y: 1 };
      p2 = { x: cb.x, y: b.y - ARROW_GAP };       n2 = { x: 0, y: -1 };
    } else {
      p1 = { x: ca.x, y: a.y - ARROW_GAP };       n1 = { x: 0, y: -1 };
      p2 = { x: cb.x, y: b.y + b.h + ARROW_GAP }; n2 = { x: 0, y: 1 };
    }
  }
  return { p1, p2, n1, n2 };
}

/* the SVG path of an arrow from box a to box b */
export function arrowD(a, b){
  const { p1, p2, n1, n2 } = sideAnchors(a, b);
  const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
  const k = clamp(dist * 0.35, 24, 110);
  const c1 = { x: p1.x + n1.x * k, y: p1.y + n1.y * k };
  const c2 = { x: p2.x + n2.x * k, y: p2.y + n2.y * k };
  return 'M ' + p1.x + ' ' + p1.y + ' C ' + c1.x + ' ' + c1.y + ', ' + c2.x + ' ' + c2.y + ', ' + p2.x + ' ' + p2.y;
}

/* a point as a tiny box, for an arrow end being dragged */
export const pointBox = p => ({ x: p.x - 1, y: p.y - 1, w: 2, h: 2 });
