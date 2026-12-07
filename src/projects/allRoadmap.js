import { back, anyPopupOpen } from '../lib/history.js';
import { themeColor } from '../themes/theme.js';
import { getProjects, onProjectsChange } from './projects.js';
import { mountRoadmap, ALL_PROJECTS } from './roadmapSection.js';

/* ============================================================
   COMBINED ROADMAP (2j) — every project's roadmap items in one
   place, opened with the Roadmap button on the droplets page.
   The same Columns / List / Timeline views and item panel as a
   project's Roadmap (roadmapSection.js), with each item tagged
   with its project and a Project filter. The main side panel
   stays; Esc / the logo go back to the droplets.
============================================================ */
const page = document.getElementById('pj-all');
let mounted = null, stats = null;

const el = (tag, cls, text) => {
  const x = document.createElement(tag);
  if (cls) x.className = cls;
  if (text != null) x.textContent = text;
  return x;
};
const editing = () => { const a = document.activeElement; return a && (/INPUT|TEXTAREA|SELECT/.test(a.tagName) || a.isContentEditable); };

/* called by projectsView.js on every navigation step */
export function showAllRoadmap(on){
  if (on === !!mounted) return;
  if (!on){
    mounted.destroy();
    mounted = stats = null;
    page.innerHTML = '';
    page.hidden = true;
    return;
  }
  page.hidden = false;
  page.style.setProperty('--pc', themeColor('--accent-bright') || '#C084FC');
  const head = el('header', 'pj-head');
  const icon = el('span', 'pj-all-icon');
  icon.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 3v18"/><path d="M5 5h11l-2 3 2 3H5"/><path d="M5 15h7"/></svg>';
  stats = el('span', 'pj-stats');
  head.append(icon, el('h1', 'ee-name pj-page-name', 'All projects · Roadmap'), stats);
  const content = el('div', 'pj-content pj-sec-timeline');
  page.append(head, content);
  mounted = mountRoadmap(content, ALL_PROJECTS);
  refreshStats();
}

function refreshStats(){
  if (!stats) return;
  const ps = getProjects(), n = ps.reduce((s, p) => s + (p.timeline || []).length, 0);
  stats.textContent = (ps.length + (ps.length === 1 ? ' PROJECT' : ' PROJECTS') + ' · ' + n + (n === 1 ? ' ROADMAP ITEM' : ' ROADMAP ITEMS'));
}
onProjectsChange(refreshStats);

/* Esc leaves a text field first, then goes back to the droplets (pop-ups close first) */
window.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !mounted || page.hidden || anyPopupOpen()) return;
  if (editing()){
    if (!document.activeElement.isContentEditable) document.activeElement.blur();
    return;
  }
  back();
}, true);

export { ALL_PROJECTS };
