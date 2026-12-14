import { clamp } from '../lib/utils.js';
import { pad, isoDate, addDays, parseIso, dayNumber, daysInMonth, toHours, fromHours, endAfter } from '../lib/dates.js';
import { toast, hideToast } from '../lib/toast.js';
import { getEvent, saveEvent, periodOf, isOvernight } from './events.js';
import { cancelledBy } from './periods.js';
import { dropPreview } from './dropPreview.js';

/* ============================================================
   MOVING AN EVENT — drag its block to another time or day of the
   week view. It keeps its length and snaps to 15 minutes; near the
   end of a day it runs on into the next one. Scrolling works while
   dragging, and holding near a column's top / bottom edge scrolls
   it. Esc, or dropping outside the days, puts the event back.
   - a repeating event moves in all its repeats (a daily one only
     changes its time); the message after the drop has an Undo
   - an event tied to a period (3g) can only land inside it
   - one that is resized by its edges (flexible) stays inside a day,
     as resizing does
============================================================ */
const DRAG_START = 5;                 // px the pointer must move before a press becomes a drag
const SNAP = 0.25;
const EDGE = 26, EDGE_MS = 420;       // auto-scroll: distance from the edge (px), time per hour
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const shortDate = s => { const d = parseIso(s); return DAY_SHORT[d.getDay()] + ' ' + pad(d.getDate()) + '.' + pad(d.getMonth() + 1); };
const shift = (dateStr, n) => isoDate(addDays(parseIso(dateStr), n));

/* the event's own (first) date, once its occurrence on `from` is moved to `to` */
function movedDate(e, from, to){
  if (from === to) return e.date;
  const kind = (e.recur && e.recur.kind) || 'none';
  if (kind === 'daily') return to < e.date ? to : e.date;      // on every day anyway
  if (kind === 'monthly'){
    /* the new day of the month, starting in the first month that has such a day */
    const day = Number(to.slice(8)), [fy, fm] = from.split('-').map(Number), [ty, tm] = to.split('-').map(Number);
    const [ey, em] = e.date.split('-').map(Number);
    let m = ey * 12 + em - 1 + (ty * 12 + tm) - (fy * 12 + fm);
    while (daysInMonth(Math.floor(m / 12), m % 12) < day) m++;
    return Math.floor(m / 12) + '-' + pad(m % 12 + 1) + '-' + pad(day);
  }
  return shift(e.date, dayNumber(to) - dayNumber(from));
}

/* pressing an event's block. date: the day this occurrence starts on; cont: the press is
   on its part after midnight; hourPx(): one hour's height; scrollHour(body, dir) */
export function startMove(pe, { event, date, cont, hourPx, scrollHour }){
  if (pe.button !== 0 || !hourPx()) return;
  const x0 = pe.clientX, y0 = pe.clientY;
  const start = toHours(event.start), over = isOvernight(event);
  const dur = toHours(event.end) - start + (over ? 24 : 0);
  const period = periodOf(event);
  const inDay = (event.flexible && !over) || dur >= 24;
  const hourIn = (grid, y) => (y - grid.getBoundingClientRect().top) / hourPx();
  /* how far into the event it was grabbed */
  const grab = hourIn(pe.currentTarget.parentElement, y0) + (cont ? 24 : 0) - start;
  let preview = null, slot = null, originals = [], last = pe, edgeTimer = null;

  const bodyAt = ev => { const t = document.elementFromPoint(ev.clientX, ev.clientY); return t && t.closest('#week .day-body'); };

  /* where it would land: { date, times, saved (the event's new first date), bad } or null */
  function slotFor(ev){
    const body = bodyAt(ev);
    if (!body) return null;
    let day = body.closest('.day-col').dataset.date;
    let h = hourIn(body.firstElementChild, ev.clientY) - grab;
    if (cont){                         // held by its second half: the start is usually the day before
      if (h < 0){ h += 24; day = shift(day, -1); }
    }
    /* sideways only: keep odd minutes (09:10) instead of snapping them away */
    h = Math.abs(h - start) < SNAP / 2 ? start : Math.round(h / SNAP) * SNAP;
    h = clamp(h, 0, inDay ? Math.max(0, 24 - dur) : 24 - SNAP);
    const from = fromHours(h), saved = movedDate(event, date, day);
    const bad = !!period && [day, saved].some(d => d < period.start || d > period.end);
    return { date: day, times: { start: from, end: endAfter(from, dur) }, saved, bad };
  }
  function update(){
    slot = slotFor(last);
    if (slot) preview.show(slot.date, slot.times, slot.bad); else preview.clear();
  }
  function begin(){
    hideToast();                       // it would cover part of the days
    preview = dropPreview(event);
    document.body.classList.add('ev-dragging');
    getSelection().removeAllRanges();
    /* fade the event where it was, both halves of an overnight one */
    const at = (d, half) => [...document.querySelectorAll('#week .day-col[data-date="' + d + '"] .ev-block' + half)].filter(b => b.dataset.id === event.id);
    originals = [...at(date, ':not(.cont)'), ...at(shift(date, 1), '.cont')];
    originals.forEach(b => b.classList.add('moving'));
    document.addEventListener('scroll', update, true);      // a column scrolled under the pointer
    edgeTimer = setInterval(() => {
      const body = bodyAt(last);
      if (!body) return;
      const r = body.getBoundingClientRect();
      if (last.clientY < r.top + EDGE) scrollHour(body, -1);
      else if (last.clientY > r.bottom - EDGE) scrollHour(body, 1);
    }, EDGE_MS);
  }
  /* take everything off screen; the press itself may still be held (after Esc) */
  function end(){
    if (!preview) return;
    preview.clear(); preview = null;
    document.body.classList.remove('ev-dragging');
    originals.forEach(b => b.classList.remove('moving'));
    document.removeEventListener('scroll', update, true);
    clearInterval(edgeTimer);
  }

  let dragged = false;
  const move = ev => {
    last = ev;
    if (!dragged){
      if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < DRAG_START) return;
      dragged = true;
      begin();
    }
    if (preview) update();
  };
  const release = drop => {
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', up);
    document.removeEventListener('pointercancel', cancel);
    document.removeEventListener('keydown', esc, true);
    if (!dragged) return;                                   // a plain click: the block opens its editor
    /* the click that follows this release isn't one */
    const swallow = ce => { ce.stopPropagation(); ce.preventDefault(); };
    window.addEventListener('click', swallow, true);
    setTimeout(() => window.removeEventListener('click', swallow, true), 0);
    const landed = drop && preview ? slot : null;
    end();
    if (landed) place(landed);
  };
  const up = ev => { if (preview){ last = ev; update(); } release(true); };
  const cancel = () => release(false);
  const esc = ev => {
    if (ev.key === 'Escape' && preview){ ev.preventDefault(); ev.stopPropagation(); end(); }
  };
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', cancel);
  document.addEventListener('keydown', esc, true);

  function place(to){
    const cur = getEvent(event.id);
    if (!cur) return;
    if (to.bad){
      toast('“' + cur.title + '” only happens during “' + period.name + '” (' + shortDate(period.start) + ' – ' + shortDate(period.end) + ')');
      return;
    }
    const old = { date: cur.date, start: cur.start, end: cur.end };
    const now = { date: to.saved, ...to.times };
    if (old.date === now.date && old.start === now.start && old.end === now.end) return;
    saveEvent({ ...cur, ...now });
    const kind = (cur.recur && cur.recur.kind) || 'none';
    /* moved onto a day whose period cancels it: say so, it may not even show there */
    const by = cancelledBy(getEvent(cur.id), to.date);
    toast('Moved “' + cur.title + '” to ' + (kind === 'daily' ? '' : shortDate(to.date) + ' ') + to.times.start +
          (kind === 'none' ? '' : ', with all its repeats') + (by ? ' — cancelled by “' + by.name + '”' : ''),
      { label: 'Undo', run: () => { const e = getEvent(cur.id); if (e) saveEvent({ ...e, ...old }); } });
  }
}
