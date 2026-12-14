import { isoDate, addDays, parseIso, toHours } from '../lib/dates.js';
import { paintColors, isOvernight, timeLabel } from './events.js';

/* ============================================================
   DROP PREVIEW — the dashed block showing where something dragged
   over the week would land: a time block (timeBlocks.js) or an
   event being moved (moveEvent.js). Past midnight it continues in
   the next day's column; a day that isn't in view is left out.
============================================================ */
const gridOf = date => document.querySelector('#week .day-col[data-date="' + date + '"] .day-grid');

/* item: the block or event, for its title and colors */
export function dropPreview(item){
  const part = cls => {
    const el = document.createElement('div');
    el.className = 'ev-block tb-preview' + cls;
    paintColors(el, item);
    const time = document.createElement('span');
    time.className = 'ev-time';
    const title = document.createElement('span');
    title.className = 'ev-title';
    title.textContent = item.title;
    el.append(time, title);
    return el;
  };
  const head = part(''), tail = part(' cont');
  /* one part, over its column's hours from → to */
  const put = (el, date, from, to, label) => {
    const grid = gridOf(date);
    if (!grid){ el.remove(); return; }
    if (el.parentElement !== grid) grid.appendChild(el);
    el.style.top = 'calc(var(--hour, 40px) * ' + from + ')';
    el.style.height = 'calc(var(--hour, 40px) * ' + (to - from) + ' - 3px)';
    el.firstChild.textContent = label;
  };
  return {
    /* times: { start, end }, an end before the start being on the next day; bad: can't be dropped here */
    show(date, times, bad = false){
      const over = isOvernight(times), label = timeLabel(times);
      head.classList.toggle('to-next', over);
      [head, tail].forEach(el => el.classList.toggle('bad', bad));
      put(head, date, toHours(times.start), over ? 24 : toHours(times.end), label);
      if (over) put(tail, isoDate(addDays(parseIso(date), 1)), 0, toHours(times.end), label);
      else tail.remove();
    },
    clear(){ head.remove(); tail.remove(); }
  };
}
