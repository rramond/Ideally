import { uid } from '../lib/utils.js';
import { store } from '../lib/storage.js';
import { isoDate } from '../lib/dates.js';
import { toast } from '../lib/toast.js';
import { openPopup, closePopup, isPopupOpen } from '../lib/history.js';
import { addCloseX } from '../lib/popups.js';
import { getProject, getProjects, updateProject, onProjectsChange } from './projects.js';
import { HORIZONS, STATUSES, normalizeItem } from './roadmap.js';
import { openItemPanel, closeItemPanel, openItemId } from './roadmapPanel.js';
import { mountColumns } from './roadmapColumns.js';
import { mountList } from './roadmapList.js';
import { mountTimeline } from './timeline.js';

/* ============================================================
   PROJECT ROADMAP (2h, was the Timeline 2d) — the project's items
   in three views of the same data, like Jira Product Discovery:
   - Columns: Now / Next / Later cards, dragged between columns
   - List:    a table, sortable, grouped by Roadmap / Status / Goal
   - Timeline: the horizontal axis (2d)
   Above them: the view tabs, overall progress, search, a filter
   (status / roadmap / goal — shared by the three views) and
   + Item. Clicking an item opens it in the side panel.

   COMBINED ROADMAP (2j): mounted with projectId = ALL_PROJECTS it
   shows every project's items at once, each tagged with its
   project; the filter gains a Project group, the List a Project
   column / grouping, and "+ Item" goes to the project picked
   beside it. The views ask ctx.projectOf(item) for an item's
   project (its goals, files, color), so they work either way.
============================================================ */
export const ALL_PROJECTS = '*all';
const VIEWS = [
  { id: 'columns', label: 'Columns', mount: mountColumns, icon: '<rect x="3" y="4" width="5" height="16" rx="1"/><rect x="10" y="4" width="5" height="11" rx="1"/><rect x="17" y="4" width="4" height="7" rx="1"/>' },
  { id: 'list', label: 'List', mount: mountList, icon: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>' },
  { id: 'timeline', label: 'Timeline', mount: mountTimeline, icon: '<path d="M3 12h18"/><circle cx="7" cy="12" r="2"/><circle cx="15" cy="12" r="2"/><path d="M7 6v4M15 14v4"/>' }
];
const FILTER = 'roadmap-filter';
const filters = new Map();   // project id (or ALL_PROJECTS) → { q, statuses, horizons, goals, projects } while the app is open

const el = (tag, cls, text) => {
  const x = document.createElement(tag);
  if (cls) x.className = cls;
  if (text != null) x.textContent = text;
  return x;
};

/* opts.openItem: an item to show in the side panel right away (2k: from the calendar) */
export function mountRoadmap(root, projectId, opts = {}){
  const combined = projectId === ALL_PROJECTS;
  const prefKey = combined ? 'ideally.allRoadmapView' : 'ideally.roadmapView';
  let viewId = store.get(prefKey, 'columns');
  if (!VIEWS.some(v => v.id === viewId)) viewId = 'columns';
  const flt = filters.get(projectId) || { q: '', statuses: new Set(), horizons: new Set(), goals: new Set(), projects: new Set() };
  filters.set(projectId, flt);
  let alive = true;

  /* ---- skeleton: [ main: toolbar + view ] [ side panel ] ---- */
  const main = el('div', 'rm-main');
  const head = el('div', 'pj-sec-head rm-head' + (combined ? ' rm-head-all' : ''));
  const tabs = el('div', 'rm-tabs');
  const tabBtns = {};
  VIEWS.forEach(v => {
    const b = el('button', 'rm-tab');
    b.type = 'button';
    b.innerHTML = '<svg viewBox="0 0 24 24">' + v.icon + '</svg>';
    b.append(v.label);
    b.addEventListener('click', () => setView(v.id));
    tabs.appendChild(b);
    tabBtns[v.id] = b;
  });
  const progress = el('div', 'tl-progress');
  const progBar = el('span', 'tl-prog-bar'), progFill = el('i'), progText = el('span', 'tl-prog-text');
  progBar.appendChild(progFill);
  progress.append(progBar, progText);
  const search = el('input', 'rm-search');
  search.placeholder = 'Find an item';
  search.value = flt.q;
  const filterWrap = el('div', 'rm-filter-wrap');
  const filterBtn = el('button', 'ghost-btn pj-small-btn rm-filter-btn');
  filterBtn.type = 'button';
  filterWrap.appendChild(filterBtn);
  const slot = el('div', 'rm-slot');                  // the open view's own controls
  const newBtn = el('button', 'primary-btn pj-small-btn', '+ Item');
  newBtn.type = 'button';
  newBtn.title = 'New roadmap item';
  /* combined: the project new items go to */
  const target = el('select', 'rm-in rm-target-sel');
  target.title = 'New items go to this project';
  head.append(tabs, progress, el('span', 'pj-grow'), slot, search, filterWrap);
  if (combined) head.appendChild(target);
  head.appendChild(newBtn);
  const host = el('div', 'rm-host');
  main.append(head, host);
  root.appendChild(main);

  /* ---- data ---- */
  const projects = () => combined ? getProjects() : [getProject(projectId)].filter(Boolean);
  const all = () => projects().flatMap(p => p.timeline || []);
  const projectOf = it => {
    const id = typeof it === 'string' ? it : it.id;
    return projects().find(p => (p.timeline || []).some(x => x.id === id)) || null;
  };
  const matches = it => {
    if (flt.q && !(it.name + ' ' + it.desc).toLowerCase().includes(flt.q.toLowerCase())) return false;
    if (flt.statuses.size && !flt.statuses.has(it.status)) return false;
    if (flt.horizons.size && !flt.horizons.has(it.horizon)) return false;
    if (flt.goals.size && !flt.goals.has(it.goalId || 'none')) return false;
    if (combined && flt.projects.size && !flt.projects.has((projectOf(it) || {}).id)) return false;
    return true;
  };
  const filterCount = () => flt.statuses.size + flt.horizons.size + flt.goals.size + (combined ? flt.projects.size : 0);
  const filtering = () => !!(flt.q || filterCount());

  /* combined: the project picked for new items (the only filtered project wins) */
  function targetProject(){
    const ps = getProjects();
    if (!ps.length) return null;
    if (flt.projects.size === 1){ const only = getProject([...flt.projects][0]); if (only) return only; }
    return getProject(target.value) || ps[0];
  }
  function fillTarget(){
    const keep = target.value || store.get('ideally.allRoadmapTarget', '');
    target.innerHTML = '';
    getProjects().forEach(p => target.appendChild(new Option('→ ' + p.name, p.id)));
    target.value = getProjects().some(p => p.id === keep) ? keep : (getProjects()[0] || {}).id || '';
    target.disabled = !getProjects().length;
  }
  target.addEventListener('change', () => store.set('ideally.allRoadmapTarget', target.value));

  const ctx = {
    projectId,
    combined,
    projectOf,
    projects,
    /* the single project (null in the combined roadmap) */
    project: () => combined ? null : getProject(projectId),
    /* goal tags that can show up: the project's, or every project's */
    goals: () => projects().flatMap(p => (p.goals || []).map(g => ({ ...g, project: p }))),
    /* the earliest project start, where the Timeline begins */
    created: () => Math.min(Date.now(), ...projects().map(p => p.created || Date.now())),
    items: () => all().filter(matches),
    all,
    filtering,
    slot,
    isOpen: id => openItemId() === id,
    open(id, rename){
      const p = projectOf(id);
      if (p) openItemPanel(root, p.id, id, { onChange: refresh, rename, showProject: combined });
    },
    update(id, fn){
      const p = projectOf(id);
      if (p) updateProject(p.id, pr => { const it = pr.timeline.find(x => x.id === id); if (it) fn(it, pr); });
      refresh();
    },
    remove(id){
      const p = projectOf(id);
      if (p) updateProject(p.id, pr => { pr.timeline = pr.timeline.filter(x => x.id !== id); });
      if (openItemId() === id) closeItemPanel();
      refresh();
    },
    /* a new item: today, Pending, at the end of its column; open: show it in the panel, name ready to type */
    create(fields = {}, open = false){
      const p = combined ? targetProject() : getProject(projectId);
      if (!p){ toast('Make a project first — the + droplet on the projects page'); return null; }
      const horizon = fields.horizon || 'now';
      const it = { id: uid(), name: fields.name || 'New item', desc: '', created: Date.now(), horizon, status: 'pending', goalId: null,
                   when: { kind: 'day', date: isoDate(new Date()), end: null }, steps: [], docs: [],
                   order: Math.max(-1, ...(p.timeline || []).filter(x => x.horizon === horizon).map(x => x.order)) + 1, ...fields };
      normalizeItem(it);
      updateProject(p.id, pr => { pr.timeline.push(it); });
      if (combined && flt.projects.size && !flt.projects.has(p.id)) toast('Added to “' + p.name + '” — hidden by the project filter');
      refresh();
      if (open) ctx.open(it.id, true);
      return it;
    }
  };

  /* ---- views ---- */
  let view = null;
  function setView(id){
    if (view && id === viewId) return;
    if (view) view.destroy();
    viewId = id;
    store.set(prefKey, id);
    Object.entries(tabBtns).forEach(([k, b]) => b.classList.toggle('on', k === id));
    host.innerHTML = ''; slot.innerHTML = '';
    host.className = 'rm-host rm-view-' + id + (combined ? ' rm-combined' : '');
    view = VIEWS.find(v => v.id === id).mount(host, ctx);
    refresh();
  }
  function refresh(){
    if (!alive) return;
    const its = combined && flt.projects.size ? all().filter(it => flt.projects.has((projectOf(it) || {}).id)) : all();
    const done = its.filter(i => i.status === 'done').length;
    progFill.style.width = (its.length ? done / its.length * 100 : 0) + '%';
    progText.textContent = its.length ? done + ' / ' + its.length + ' done' : 'nothing planned yet';
    const n = filterCount();
    filterBtn.textContent = n ? 'Filter · ' + n : 'Filter';
    filterBtn.classList.toggle('on', n > 0);
    if (combined){
      fillTarget();
      const only = flt.projects.size === 1 && getProject([...flt.projects][0]);
      target.hidden = !!only;
      newBtn.title = 'New roadmap item in “' + ((targetProject() || {}).name || '—') + '”';
    }
    if (view) view.render();
  }
  /* the combined roadmap follows changes made elsewhere (a project renamed, recolored, deleted) */
  const offChange = combined ? onProjectsChange(() => { if (alive && !document.activeElement?.closest?.('.rm-panel')) refresh(); }) : null;

  /* ---- search + filter ---- */
  search.addEventListener('input', () => { flt.q = search.value.trim(); refresh(); });
  search.addEventListener('keydown', e => { if (e.key === 'Escape' && search.value){ e.preventDefault(); e.stopPropagation(); search.value = ''; flt.q = ''; refresh(); } });
  filterBtn.addEventListener('click', () => (isPopupOpen(FILTER) ? closePopup(FILTER) : openFilter()));
  function openFilter(){
    const pop = el('div', 'rm-filter-pop');
    const onDoc = e => { if (!filterWrap.contains(e.target) && !e.target.closest('[data-back]')) closePopup(FILTER); };
    openPopup(FILTER, () => { pop.remove(); document.removeEventListener('pointerdown', onDoc, true); });
    document.addEventListener('pointerdown', onDoc, true);
    addCloseX(pop, () => closePopup(FILTER));
    const group = (title, set, options) => {
      pop.appendChild(el('div', 'nav-label', title));
      options.forEach(([id, label, color]) => {
        const row = el('label', 'rm-filter-row');
        const box = el('input'); box.type = 'checkbox'; box.checked = set.has(id);
        box.addEventListener('change', () => { box.checked ? set.add(id) : set.delete(id); refresh(); });
        const dot = el('i', 'rm-filter-dot');
        if (color) dot.style.background = color; else dot.classList.add('none');
        row.append(box, dot, el('span', null, label));
        pop.appendChild(row);
      });
    };
    if (combined) group('Project', flt.projects, getProjects().map(p => [p.id, p.name, p.color]));
    group('Status', flt.statuses, STATUSES.map(s => [s.id, s.label, s.color]));
    group('Roadmap', flt.horizons, HORIZONS.map(h => [h.id, h.label, null]));
    group('Goal', flt.goals, [...ctx.goals().map(g => [g.id, combined ? g.name + ' · ' + g.project.name : g.name, g.color]), ['none', 'No goal', null]]);
    const clear = el('button', 'danger-link rm-filter-clear', 'clear filters');
    clear.type = 'button';
    clear.addEventListener('click', () => {
      flt.statuses.clear(); flt.horizons.clear(); flt.goals.clear(); flt.projects.clear();
      pop.querySelectorAll('input[type=checkbox]').forEach(b => { b.checked = false; });
      refresh();
    });
    pop.appendChild(clear);
    filterWrap.appendChild(pop);
    /* it opens leftward from the button; when the toolbar has wrapped and the button sits at
       the left, that would slide it under the side panel — open it rightward instead */
    const r = pop.getBoundingClientRect(), bound = main.getBoundingClientRect();
    if (r.left < bound.left + 8){ pop.style.right = 'auto'; pop.style.left = '0'; }
  }

  newBtn.addEventListener('click', () => ctx.create({}, true));

  setView(viewId);
  if (opts.openItem && projectOf(opts.openItem)) ctx.open(opts.openItem);
  return {
    destroy(){
      closeItemPanel();
      alive = false;
      if (offChange) offChange();
      if (view) view.destroy();
      closePopup(FILTER);
    }
  };
}
