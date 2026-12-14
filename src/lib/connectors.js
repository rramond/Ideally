import { ARROW_GAP, SIDES, sidePoint, sidesOf, sideAnchors, sideAt, arrowD, pointBox } from './arrows.js';

/* ============================================================
   CONNECTORS — making arrows by hand, on the Vision board and the
   project boards. Hovering an item shows a dot at the middle of
   each side:
   - drag from a dot to another item to link them; a click on a dot
     starts Connect mode from it instead
   - near an item the arrow's end snaps to the middle of the closest
     side and is pinned there; over the item's middle it takes the
     side facing the other item, and keeps following it
   - the same snapping is used when an existing arrow's end is
     dragged, and for the second click in Connect mode
   - either dots or handles, never both: while an arrow is selected
     the board draws handles on its two ends (dragging one moves it)
     and hovering shows no dots; with none selected every side has its
     dot, so any number of arrows can start from the same one
   opts: { stage, group (an SVG <g> in board coordinates), marker (the
     arrowhead's url), zoom(), toWorld(event), items() → [{ id, box }]
     bottom first, elOf(id), connecting() → null | { id, side } (id null
     while the first item is still to be picked),
     onLink({ from, fromSide, to, toSide }), onTap(id, side),
     selected(): is an arrow selected, onPoint(id): the arrow under the
     pointer, or null }
   Arrows carry their id as data-arrow.
============================================================ */
const SVGNS = 'http://www.w3.org/2000/svg';
const DRAG_START = 5;      // px the pointer must move before a press on a dot becomes a drag

export function connectors(opts){
  const { stage, group } = opts;
  const ghost = document.createElementNS(SVGNS, 'path');
  ghost.setAttribute('class', 'arrow c-ghost');
  ghost.setAttribute('marker-end', opts.marker);
  const dotG = document.createElementNS(SVGNS, 'g');
  group.append(ghost, dotG);
  let shown = '';             // what the dots are drawn for, so they aren't rebuilt while nothing changed
  let target = null;          // the item element lit up as the place an end would land
  let press = null;           // a dot being pressed / dragged from: { id, side, x, y, moved, last }

  const boxOf = id => { const it = opts.items().find(i => i.id === id); return it ? it.box : null; };
  /* how far outside an item the pointer still counts as being at it: past its dots */
  const reach = () => ARROW_GAP + 14 / opts.zoom();

  /* the item at a point (the topmost under it, else the closest one in reach): { id, box, side } */
  function snap(p, exceptId){
    const items = opts.items();
    for (let i = items.length - 1; i >= 0; i--){
      const side = sideAt(items[i].box, p);
      if (side !== undefined) return items[i].id === exceptId ? null : { ...items[i], side };
    }
    let best = null, bestD = Infinity;
    items.forEach(it => {
      if (it.id === exceptId) return;
      const side = sideAt(it.box, p, reach());
      if (side === undefined) return;
      const q = sidePoint(it.box, side || 't').p, d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < bestD){ bestD = d; best = { ...it, side }; }
    });
    return best;
  }

  /* dots on one item; hot: the side lit up */
  function dots(it, hot){
    const z = opts.zoom();
    const key = it ? [it.id, it.box.x, it.box.y, it.box.w, it.box.h, z].join() : '';
    if (key !== shown){
      shown = key;
      dotG.innerHTML = '';
      if (it) SIDES.forEach(side => {
        const { p } = sidePoint(it.box, side);
        const g = document.createElementNS(SVGNS, 'g');
        g.setAttribute('class', 'c-dot');
        g.dataset.side = side; g.dataset.item = it.id;
        [['c-dot-hit', 12], ['c-dot-ring', 4.5]].forEach(([cls, r]) => {
          const c = document.createElementNS(SVGNS, 'circle');
          c.setAttribute('class', cls);
          c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', r / z);
          c.setAttribute('stroke-width', 1.5 / z);
          g.appendChild(c);
        });
        dotG.appendChild(g);
      });
    }
    [...dotG.children].forEach(g => g.classList.toggle('hot', g.dataset.side === hot));
  }
  function light(id){
    const el = id ? opts.elOf(id) : null;
    if (el === target) return;
    if (target) target.classList.remove('link-to');
    target = el;
    if (target) target.classList.add('link-to');
  }
  let pointed = null;
  function point(arrow){
    if (arrow === pointed) return;
    pointed = arrow;
    opts.onPoint(arrow);
  }
  function clearDrawing(){
    dots(null); light(null);
    ghost.removeAttribute('d');
  }
  function clear(){ clearDrawing(); point(null); }

  /* one end of an arrow follows the pointer at p while the other stays on `fixed`
     { id, side }: snaps, lights up where it would land and returns
     { to: { id, side } | null, d: the arrow's path, tip: where the moving end is } */
  function track(p, fixed, movingEnd = 'to'){
    const still = boxOf(fixed.id);
    if (!still) return null;
    const hit = snap(p, fixed.id), box = hit ? hit.box : pointBox(p), side = hit ? hit.side : null;
    const ends = movingEnd === 'to' ? [still, box, fixed.side, side] : [box, still, side, fixed.side];
    const { p1, p2 } = sideAnchors(...ends);
    dots(hit, hit && sidesOf(...ends)[movingEnd === 'to' ? 1 : 0]);
    light(hit && hit.id);
    return { to: hit && { id: hit.id, side: hit.side }, d: arrowD(...ends), tip: movingEnd === 'to' ? p2 : p1 };
  }

  /* the pointer moves over the board with no button held */
  function hover(e){
    if (press || e.buttons || e.pointerType === 'touch') return;
    const a = document.activeElement;
    if (a && a.isContentEditable && stage.contains(a)){ clear(); return; }
    const p = opts.toWorld(e), c = opts.connecting();
    if (c && c.id){
      const t = track(p, c);
      if (t) ghost.setAttribute('d', t.d);
      point(null);
      return;
    }
    ghost.removeAttribute('d');
    const ar = !c && e.target.closest && e.target.closest('[data-arrow]');
    point(ar ? ar.dataset.arrow : null);
    if (!c && opts.selected()){ clearDrawing(); return; }
    const hit = snap(p), dot = e.target.closest && e.target.closest('.c-dot');
    /* on a dot: that one; picking the first item in Connect mode: the side a click would take */
    dots(hit, dot ? dot.dataset.side : c && hit ? hit.side : null);
    light(c && hit ? hit.id : null);
  }

  const onMove = e => {
    if (press && e.pointerId === press.pointerId){
      if (!press.moved && Math.hypot(e.clientX - press.x, e.clientY - press.y) < DRAG_START) return;
      press.moved = true;
      press.last = track(opts.toWorld(e), press);
      if (press.last) ghost.setAttribute('d', press.last.d);
      return;
    }
    hover(e);
  };
  const onDown = e => {
    const dot = e.target.closest && e.target.closest('.c-dot');
    if (e.target.closest && e.target.closest('.a-handle')){ clearDrawing(); return; }   // the board drags it
    if (!dot || e.button !== 0){ if (!press) clear(); return; }
    e.stopPropagation(); e.preventDefault();
    const a = document.activeElement;
    if (a && a.isContentEditable) a.blur();
    /* Connect mode, second pick: the dot the arrow has snapped to */
    const c = opts.connecting(), id = dot.dataset.item;
    if (c && c.id && c.id !== id){
      clear();
      opts.onLink({ from: c.id, fromSide: c.side, to: id, toSide: dot.dataset.side });
      return;
    }
    press = { id: dot.dataset.item, side: dot.dataset.side, x: e.clientX, y: e.clientY, pointerId: e.pointerId, moved: false, last: null };
    stage.setPointerCapture(e.pointerId);
  };
  const onUp = e => {
    if (!press || e.pointerId !== press.pointerId) return;
    const p = press;
    press = null;
    clear();
    if (e.type !== 'pointerup') return;
    if (!p.moved) opts.onTap(p.id, p.side);
    else if (p.last && p.last.to) opts.onLink({ from: p.id, fromSide: p.side, to: p.last.to.id, toSide: p.last.to.side });
  };
  /* a double-click on a dot isn't one on the board behind it */
  const onDbl = e => { if (e.target.closest && e.target.closest('.c-dot')) e.stopPropagation(); };
  stage.addEventListener('pointermove', onMove);
  stage.addEventListener('pointerdown', onDown, true);
  stage.addEventListener('pointerup', onUp);
  stage.addEventListener('pointercancel', onUp);
  stage.addEventListener('dblclick', onDbl, true);
  stage.addEventListener('pointerleave', () => { if (!press) clear(); });

  return {
    track, clear,
    /* the side of item `id` a click at this event picks (null: no side in particular) */
    sideFor(id, e){ const b = boxOf(id); return (b && sideAt(b, opts.toWorld(e), reach())) || null; },
    /* the board was redrawn, panned or zoomed */
    reset(){ if (!press) clear(); },
    /* Esc: drop an arrow being drawn (true = there was one) */
    cancel(){ if (!press) return false; press = null; clear(); return true; }
  };
}

/* store a side on an arrow's end ('from' / 'to'), or nothing when it isn't pinned */
export function pin(arrow, end, side){
  if (side) arrow[end + 'Side'] = side; else delete arrow[end + 'Side'];
  return arrow;
}
