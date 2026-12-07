import { store } from '../lib/storage.js';
import { getProjects } from '../projects/projects.js';
import { statusOf, whenLabel } from '../projects/roadmap.js';
import { openRoadmapItem } from '../projects/projectPage.js';

/* ============================================================
   ROADMAP ON THE CALENDAR (2k) — the projects' roadmap items
   with an exact date (a day, or a span of days) show as all-day
   markers in their project's color: a row of bars under the day
   headers in the week view (a span is one bar across its days,
   named on the first shown day), small markers by the day number
   in the month view, and a "Roadmap" group in the day's details.
   Done items are faded. Months / quarters (rough dates) are left
   out. Clicking a marker opens the item in its project's Roadmap.
   The roadmap button in the calendar bar turns them on / off.
============================================================ */
const KEY = 'ideally.calRoadmap';
let shown = store.get(KEY, true) !== false;
export const roadmapShown = () => shown;
export function setRoadmapShown(on){ shown = !!on; store.set(KEY, shown); }

/* exact-date items touching [from, to] (ISO dates, inclusive), earliest first:
   [{ item, project, start, end }] */
export function roadmapBetween(from, to){
  if (!shown) return [];
  const out = [];
  getProjects().forEach(p => (p.timeline || []).forEach(it => {
    const w = it.when;
    if (!w || w.kind !== 'day') return;
    const start = w.date, end = w.end && w.end > w.date ? w.end : w.date;
    if (end < from || start > to) return;
    out.push({ item: it, project: p, start, end });
  }));
  return out.sort((a, b) => a.start.localeCompare(b.start) || b.end.localeCompare(a.end) || a.item.name.localeCompare(b.item.name));
}
export const roadmapOn = date => roadmapBetween(date, date);

/* what the calendar draws of the projects, as a string: the calendar redraws only when it changes */
export const roadmapSignature = () => JSON.stringify(getProjects().map(p => [p.id, p.name, p.color,
  (p.timeline || []).filter(it => it.when && it.when.kind === 'day').map(it => [it.id, it.name, it.desc, it.status, it.when.date, it.when.end])]));

/* lanes for a range: items that overlap get different lanes; returns { lanes, laneOf } */
export function roadmapLanes(marks){
  const laneOf = new Map(), ends = [];
  marks.forEach(m => {
    let lane = ends.findIndex(end => end < m.start);
    if (lane < 0){ lane = ends.length; ends.push(m.end); } else ends[lane] = m.end;
    laneOf.set(m.item.id, lane);
  });
  return { lanes: ends.length, laneOf };
}

export const markTitle = m =>
  m.project.name + ' › ' + m.item.name + '\n' + whenLabel(m.item.when) + ' · ' + statusOf(m.item).label +
  (m.item.desc ? '\n' + m.item.desc : '') + '\nClick to open it in the roadmap';

export const openMark = m => openRoadmapItem(m.project.id, m.item.id);

/* the roadmap toggle in the calendar bar */
export function wireRoadmapToggle(btn, onChange){
  const show = () => { btn.classList.toggle('on', shown); btn.setAttribute('aria-pressed', String(shown)); btn.title = shown ? 'Hide project roadmap items' : 'Show project roadmap items'; };
  btn.addEventListener('click', () => { setRoadmapShown(!shown); show(); onChange(); });
  show();
}
