import { uid } from '../lib/utils.js';
import { pad, parseIso, toHours, fromHours, endAfter } from '../lib/dates.js';
import { toast } from '../lib/toast.js';
import { showContextMenu } from '../lib/contextMenu.js';
import { getBlocks, getBlock, deleteBlock, saveEvent, typeOf, paintColors, isOvernight, timeLabel, onEventsChange } from './events.js';
import { openBlockEditor } from './eventEditor.js';
import { slotAt } from './calendar.js';

/* ============================================================
   TIME BLOCKS (3c.2) — premade events with a fixed duration,
   type, description and repeat. Made in the Time Blocks side
   panel, then dragged onto a day: over a column they snap to
   its hour / half-hour rows; dropping one creates an event. Near
   the end of a day it runs on into the next one (22:00–02:00).
   A block with no fixed duration (flexible) lands as 1 hour; its
   event can then be resized on the calendar (calendar.js) — that
   works within one day, so it always lands inside the day.
============================================================ */
const listEl = document.getElementById('tb-list');
const DRAG_START = 5;            // px the pointer must move before a press becomes a drag

/* "01:30" → "1h 30m", "00:45" → "45m", "02:00" → "2h" */
function durLabel(dur){
  const [h, m] = dur.split(':').map(Number);
  return [h ? h + 'h' : '', m ? m + 'm' : ''].filter(Boolean).join(' ') || '0m';
}

function render(){
  listEl.innerHTML = '';
  const blocks = getBlocks();
  if (!blocks.length){
    const empty = document.createElement('p');
    empty.className = 'tb-empty';
    empty.textContent = 'No blocks yet. Create one, then drag it onto a day.';
    listEl.appendChild(empty);
    return;
  }
  blocks.forEach(b => {
    const t = typeOf(b);
    const item = document.createElement('div');
    item.className = 'tb-item';
    item.dataset.id = b.id;
    item.tabIndex = 0;
    paintColors(item, b);   // 3f: type → override gradient when the block has an override
    const repeats = b.recur && b.recur.kind !== 'none';
    const name = document.createElement('span');
    name.className = 'tb-name';
    name.textContent = b.title;
    const meta = document.createElement('span');
    meta.className = 'tb-meta';
    const len = b.flexible ? 'flexible' : durLabel(b.duration);
    meta.textContent = len + ' · ' + t.name + (repeats ? ' ↻' : '');
    item.append(name, meta);
    item.title = b.title + ' (' + (b.flexible ? 'no fixed duration — lands as 1 hour, drag its edges on the calendar' : len) + ')' +
                 (b.description ? '\n' + b.description : '') + '\nDrag onto a day · click to edit';
    item.addEventListener('keydown', e => {
      if (e.key === 'Enter'){ e.preventDefault(); openBlockEditor({ block: getBlock(b.id) }); }
    });
    listEl.appendChild(item);
  });
}

document.getElementById('tb-new').addEventListener('click', () => openBlockEditor());

listEl.addEventListener('contextmenu', e => {
  const item = e.target.closest('.tb-item');
  if (!item) return;
  e.preventDefault();
  const b = getBlock(item.dataset.id);
  if (!b) return;
  showContextMenu(e.clientX, e.clientY, [
    { label: 'Edit block', action: () => openBlockEditor({ block: getBlock(b.id) }) },
    { label: 'Delete block', danger: true, action: () => { deleteBlock(b.id); toast('Deleted “' + b.title + '”'); } }
  ]);
});

/* ---- press: a click edits the block, a drag places it ---- */
listEl.addEventListener('pointerdown', e => {
  const item = e.target.closest('.tb-item');
  if (!item || e.button !== 0) return;
  e.preventDefault();                       // no text selection while dragging
  const block = getBlock(item.dataset.id);
  if (!block) return;
  const x0 = e.clientX, y0 = e.clientY;
  const dur = block.flexible ? 1 : Math.min(24, toHours(block.duration));   // a flexible block lands as 1 hour
  let ghost = null, preview = null, tail = null, slot = null;   // tail: the preview's part after midnight

  const startDrag = () => {
    item.classList.add('dragging');
    document.body.classList.add('tb-dragging');
    ghost = document.createElement('div');
    ghost.className = 'tb-ghost';
    paintColors(ghost, block);
    ghost.textContent = block.title;
    document.body.appendChild(ghost);
    preview = previewPart('');
    tail = previewPart(' cont');
  };
  const previewPart = cls => {
    const part = document.createElement('div');
    part.className = 'ev-block tb-preview' + cls;
    paintColors(part, block);
    const time = document.createElement('span');
    time.className = 'ev-time';
    const title = document.createElement('span');
    title.className = 'ev-title';
    title.textContent = block.title;
    part.append(time, title);
    return part;
  };
  /* one part of the preview, over its column's hours from → to */
  const showPart = (part, grid, from, to, label) => {
    if (part.parentElement !== grid) grid.appendChild(part);
    part.style.top = 'calc(var(--hour, 40px) * ' + from + ')';
    part.style.height = 'calc(var(--hour, 40px) * ' + (to - from) + ' - 3px)';
    part.firstChild.textContent = label;
  };

  const move = ev => {
    if (!ghost){
      if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < DRAG_START) return;
      startDrag();
    }
    slot = slotAt(ev.clientX, ev.clientY, dur, !!block.flexible);
    /* over a day the block snaps to the rows; anywhere else it follows the cursor */
    ghost.hidden = !!slot;
    ghost.style.transform = 'translate(' + (ev.clientX + 12) + 'px,' + (ev.clientY + 10) + 'px)';
    if (slot){
      const t = timesAt(slot.hour, dur), over = isOvernight(t), label = timeLabel(t);
      preview.classList.toggle('to-next', over);
      showPart(preview, slot.grid, slot.hour, over ? 24 : slot.hour + dur, label);
      if (over && slot.nextGrid) showPart(tail, slot.nextGrid, 0, toHours(t.end), label);
      else tail.remove();
    } else {
      preview.remove();
      tail.remove();
    }
  };

  const finish = drop => {
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', up);
    document.removeEventListener('pointercancel', cancel);
    document.removeEventListener('keydown', esc, true);
    if (!ghost){                            // never moved: it was a click
      if (drop) openBlockEditor({ block: getBlock(block.id) });
      return;
    }
    item.classList.remove('dragging');
    document.body.classList.remove('tb-dragging');
    ghost.remove();
    preview.remove();
    tail.remove();
    if (drop && slot) place(block, slot, dur);
  };
  const up = () => finish(true);
  const cancel = () => finish(false);
  const esc = ev => {
    if (ev.key === 'Escape' && ghost){ ev.preventDefault(); ev.stopPropagation(); finish(false); }
  };
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', cancel);
  document.addEventListener('keydown', esc, true);
});

/* the event's times for a block of `dur` hours dropped at `hour` */
const timesAt = (hour, dur) => { const start = fromHours(hour); return { start, end: endAfter(start, dur) }; };

/* dropping a block makes an ordinary event (editable like any other) */
function place(block, { date, hour }, dur){
  const times = timesAt(hour, dur);
  saveEvent({
    id: uid(),
    title: block.title,
    date,
    ...times,
    description: block.description || '',
    typeId: block.typeId,
    recur: { ...(block.recur || { kind: 'none' }) },
    ...(block.overrideColor ? { overrideColor: block.overrideColor } : {}),   // 3f
    ...(block.flexible ? { flexible: true } : {}),                            // resizable on the calendar
    blockId: block.id
  });
  const d = parseIso(date);
  toast('Added “' + block.title + '” on ' + pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + ' at ' + times.start +
        (isOvernight(times) ? ', until ' + times.end + ' the next day' : ''));
}

onEventsChange(render);
render();
