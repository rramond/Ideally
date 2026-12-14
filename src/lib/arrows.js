import { clamp } from './utils.js';

/* ============================================================
   ARROW GEOMETRY — shared by the Vision board and the project
   boards (2i). Boxes are { x, y, w, h, rot? } in board coordinates
   (rot: degrees around the center). An arrow runs from the middle
   of a side of `a` to the middle of a side of `b`, with a small gap
   kept from both, as a smooth curve. Each end sits on the side it
   is pinned to ('t' 'r' 'b' 'l'), or, when not pinned, on the side
   that faces the other box. Pinning by hand: src/lib/connectors.js.
============================================================ */
export const ARROW_GAP = 12;
const NORMALS = { t: { x: 0, y: -1 }, r: { x: 1, y: 0 }, b: { x: 0, y: 1 }, l: { x: -1, y: 0 } };
export const SIDES = Object.keys(NORMALS);
const centerOf = b => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

/* the side of `a` that faces `b` */
function facing(a, b){
  const ca = centerOf(a), cb = centerOf(b);
  const dx = cb.x - ca.x, dy = cb.y - ca.y;
  return Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'r' : 'l') : (dy >= 0 ? 'b' : 't');
}
const OPPOSITE = { t: 'b', b: 't', l: 'r', r: 'l' };
/* the sides an arrow really uses */
export function sidesOf(a, b, sideA, sideB){
  const f = facing(a, b);
  return [sideA || f, sideB || OPPOSITE[f]];
}

/* the middle of a side (the gap outside it) → { p, n: the direction out of the box } */
export function sidePoint(box, side){
  const c = centerOf(box);
  if (box.point) return { p: c, n: NORMALS[side] };          // a free end: the arrow reaches the pointer itself
  const n0 = NORMALS[side], r = (box.rot || 0) * Math.PI / 180, cos = Math.cos(r), sin = Math.sin(r);
  const n = { x: n0.x * cos - n0.y * sin, y: n0.x * sin + n0.y * cos };
  const reach = (n0.x ? box.w : box.h) / 2 + ARROW_GAP;
  return { p: { x: c.x + n.x * reach, y: c.y + n.y * reach }, n };
}

export function sideAnchors(a, b, sideA, sideB){
  const [sa, sb] = sidesOf(a, b, sideA, sideB);
  const A = sidePoint(a, sa), B = sidePoint(b, sb);
  return { p1: A.p, p2: B.p, n1: A.n, n2: B.n };
}

/* the SVG path of an arrow from box a to box b */
export function arrowD(a, b, sideA, sideB){
  const { p1, p2, n1, n2 } = sideAnchors(a, b, sideA, sideB);
  const dx = p2.x - p1.x, dy = p2.y - p1.y;
  const k = clamp(Math.hypot(dx, dy) * 0.35, 24, 110);
  /* an end pinned to a side facing away swings out further before turning back */
  const k1 = n1.x * dx + n1.y * dy < 0 ? Math.max(k, 70) : k;
  const k2 = n2.x * dx + n2.y * dy > 0 ? Math.max(k, 70) : k;
  const c1 = { x: p1.x + n1.x * k1, y: p1.y + n1.y * k1 };
  const c2 = { x: p2.x + n2.x * k2, y: p2.y + n2.y * k2 };
  return 'M ' + p1.x + ' ' + p1.y + ' C ' + c1.x + ' ' + c1.y + ', ' + c2.x + ' ' + c2.y + ', ' + p2.x + ' ' + p2.y;
}

/* a point as an empty box, for an arrow end being dragged */
export const pointBox = p => ({ x: p.x, y: p.y, w: 0, h: 0, point: true });

/* which side of the box the point is at: 't' 'r' 'b' 'l'; null in the middle of the
   box (no side in particular); undefined when further than `reach` outside it */
export function sideAt(box, p, reach = 0){
  if (p.x < box.x - reach || p.x > box.x + box.w + reach || p.y < box.y - reach || p.y > box.y + box.h + reach) return undefined;
  const c = centerOf(box), u = (p.x - c.x) / (box.w / 2 || 1), v = (p.y - c.y) / (box.h / 2 || 1);
  if (Math.max(Math.abs(u), Math.abs(v)) < 0.45) return null;
  return Math.abs(u) >= Math.abs(v) ? (u > 0 ? 'r' : 'l') : (v > 0 ? 'b' : 't');
}
