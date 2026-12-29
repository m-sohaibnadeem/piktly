export const category = 'Charts & Diagrams';
export default {
  'trending-up': { tags: 'growth increase rise chart stocks', anim: 'nudge-out', svg: `
    <path d="m3 17 6-6 4 4 8-8"/><path class="a" d="M15 7h6v6"/>` },
  'trending-down': { tags: 'decline decrease fall chart stocks', anim: 'nudge-down', svg: `
    <path d="m3 7 6 6 4-4 8 8"/><path class="a" d="M15 17h6v-6"/>` },
  'chart-area': { tags: 'analytics graph data filled', anim: 'rise', svg: `
    <path d="M3.5 3.5v14a3 3 0 0 0 3 3h14"/><path class="s" d="M7 16.5V12l3.5-4 3.5 3 3.5-4.5v10z"/>` },
  'chart-scatter': { tags: 'analytics plot points data correlation', anim: 'pop', svg: `
    <path d="M3.5 3.5v14a3 3 0 0 0 3 3h14"/><circle class="f" cx="8.5" cy="14.5" r="1"/><circle class="f" cx="12" cy="10" r="1"/><circle class="f" cx="15.5" cy="13" r="1"/><circle class="f" cx="18" cy="6.5" r="1"/><circle class="f" cx="10.5" cy="17" r="1"/>` },
  'chart-candlestick': { tags: 'stocks trading finance market', anim: 'rise', svg: `
    <path d="M7 4v3"/><path d="M7 15v5"/><rect class="s" x="5" y="7" width="4" height="8" rx="1"/><path d="M17 4v4"/><path d="M17 14v6"/><rect class="s" x="15" y="8" width="4" height="6" rx="1"/>` },
  'chart-donut': { tags: 'analytics ring share proportion', anim: 'turn', svg: `
    <path class="s" d="M12 2.5a9.5 9.5 0 1 0 9.5 9.5H16a4 4 0 1 1-4-4z"/><path class="a" d="M15 3a9.5 9.5 0 0 1 6 6h-4.25A4 4 0 0 0 15 7.25z"/>` },
  'chart-column': { tags: 'analytics bars vertical stats', anim: 'rise', svg: `
    <path d="M3.5 3.5v14a3 3 0 0 0 3 3h14"/><path d="M8.5 16.5v-3"/><path class="a" d="M12.5 16.5v-8"/><path d="M16.5 16.5V11"/><path d="M20.5 16.5V6.5"/>` },
  presentation: { tags: 'slides board talk meeting chart', anim: 'rise', svg: `
    <path class="s" d="M3.5 4h17v10.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z"/><path d="M2 4h20"/><path d="m8 21 4-5 4 5"/><path class="a" d="m7.5 12 3-3 2 2 3.5-3.5"/>` },
  kanban: { tags: 'board columns tasks agile project', anim: 'pop', svg: `
    <rect class="s" x="3" y="3" width="18" height="18" rx="2.5"/><path class="a" d="M7.5 7.5v7"/><path class="a" d="M12 7.5v4"/><path class="a" d="M16.5 7.5v9"/>` },
  table: { tags: 'grid spreadsheet data rows columns', anim: 'pop', svg: `
    <rect class="s" x="3" y="3.5" width="18" height="17" rx="2.5"/><path d="M3 9h18"/><path d="M3 14.75h18"/><path d="M10 9v11.5"/>` },
  workflow: { tags: 'process diagram flow nodes automation', anim: 'pop', svg: `
    <rect class="s" x="3" y="3" width="7" height="7" rx="1.75"/><rect class="s" x="14" y="14" width="7" height="7" rx="1.75"/><path class="a" d="M6.5 10v4a3.5 3.5 0 0 0 3.5 3.5h4"/>` },
  hierarchy: { tags: 'org chart tree structure team diagram', anim: 'pop', svg: `
    <rect class="s" x="9" y="3" width="6" height="5" rx="1.5"/><rect class="s" x="3" y="16" width="6" height="5" rx="1.5"/><rect class="s" x="15" y="16" width="6" height="5" rx="1.5"/><path d="M12 8v4"/><path d="M6 16v-2.5A1.5 1.5 0 0 1 7.5 12h9a1.5 1.5 0 0 1 1.5 1.5V16"/>` },
  network: { tags: 'nodes graph connections mesh', anim: 'pop', svg: `
    <circle class="s" cx="12" cy="5" r="2.5"/><circle class="s" cx="5" cy="18" r="2.5"/><circle class="s" cx="19" cy="18" r="2.5"/><path d="m10.75 7.15-4.5 8.7"/><path d="m13.25 7.15 4.5 8.7"/><path d="M7.5 18h9"/>` },
  gantt: { tags: 'timeline schedule project bars', anim: 'slide', svg: `
    <path d="M3.5 3.5v14a3 3 0 0 0 3 3h14"/><path d="M7.5 7h5"/><path class="a" d="M10.5 11.5h6"/><path d="M14 16h5"/>` },
};
