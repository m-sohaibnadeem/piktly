import { rotate } from '../helpers.mjs';
export const category = 'Files';
export default {
  file: { tags: 'document page paper', anim: 'pop', svg: `
    <path class="s" d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8z"/><path d="M14 3v3.5A1.5 1.5 0 0 0 15.5 8H19"/>` },
  'file-text': { tags: 'document article notes', anim: 'pop', svg: `
    <path class="s" d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8z"/><path d="M14 3v3.5A1.5 1.5 0 0 0 15.5 8H19"/><path d="M9 12.5h6"/><path d="M9 16h6"/><path d="M9 9h2"/>` },
  'file-plus': { tags: 'new document create', anim: 'pop', svg: `
    <path class="s" d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8z"/><path d="M14 3v3.5A1.5 1.5 0 0 0 15.5 8H19"/><path d="M12 11v6"/><path d="M9 14h6"/>` },
  folder: { tags: 'directory files storage', anim: 'bounce', svg: `
    <path class="s" d="M3 6.5A2.5 2.5 0 0 1 5.5 4h3.6a2 2 0 0 1 1.6.8L12 6.5h6.5A2.5 2.5 0 0 1 21 9v8.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/>` },
  'folder-open': { tags: 'directory browse open', anim: 'bounce', svg: `
    <path d="M19.5 10V9A2.5 2.5 0 0 0 17 6.5h-5l-1.3-1.7a2 2 0 0 0-1.6-.8H5.5A2.5 2.5 0 0 0 3 6.5v11"/>
    <path class="s" d="m3 17.5 2.6-6.1A2.5 2.5 0 0 1 7.9 10H20a1.5 1.5 0 0 1 1.4 2.06l-2.4 6.3A2.5 2.5 0 0 1 16.66 20H5.5A2.5 2.5 0 0 1 3 17.5z"/>` },
  archive: { tags: 'box storage backup', anim: 'rise@lid', svg: `
    <rect class="s" data-part="lid" x="3" y="4" width="18" height="4.5" rx="1.5"/><path class="s" d="M4.5 8.5v9A2.5 2.5 0 0 0 7 20h10a2.5 2.5 0 0 0 2.5-2.5v-9z"/><path d="M10 12h4"/>` },
  paperclip: { tags: 'attach attachment clip', anim: 'swing', computed: true, svg: `
    <path d="${rotate('M16.5 7.5v8.25a4.5 4.5 0 0 1-9 0V6a3 3 0 0 1 6 0v9.5a1.5 1.5 0 0 1-3 0V7.5', 45)}"/>` },
  clipboard: { tags: 'paste copy tasks list', anim: 'pop', svg: `
    <rect class="s" x="4.5" y="4.5" width="15" height="17" rx="2.5"/><rect x="8.5" y="2.5" width="7" height="4" rx="1.5"/><path d="M8.5 11.5h7"/><path d="M8.5 15.5H13"/>` },
  save: { tags: 'floppy disk store', anim: 'pop', svg: `
    <path class="s" d="M3.5 6A2.5 2.5 0 0 1 6 3.5h9.96a2 2 0 0 1 1.42.59l2.03 2.03a2 2 0 0 1 .59 1.42V18a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 18z"/>
    <path d="M7.5 20.5v-5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v5"/><path d="M7.5 3.5V7a1 1 0 0 0 1 1h5"/>` },
  printer: { tags: 'print paper output', anim: 'nudge-down@paper', svg: `
    <path d="M6.5 9V4.5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1V9"/>
    <path class="s" d="M6.5 17.5h-2A1.5 1.5 0 0 1 3 16v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a1.5 1.5 0 0 1-1.5 1.5h-2V15a1 1 0 0 0-1-1h-9a1 1 0 0 0-1 1z"/>
    <rect data-part="paper" x="6.5" y="14" width="11" height="6.5" rx="1"/>` },
  book: { tags: 'read library docs guide', anim: 'tilt', svg: `<path class="s" d="M4.5 18.5v-13A2.5 2.5 0 0 1 7 3h12.5v18H7a2.5 2.5 0 0 1-2.5-2.5z"/><path d="M4.5 18.5A2.5 2.5 0 0 1 7 16h12.5"/><path class="a" d="M14 3v6.5l1.75-1.25 1.75 1.25V3"/>` },
  'folder-plus': { tags: 'directory new add create', anim: 'bounce', svg: `
    <path class="s" d="M3 6.5A2.5 2.5 0 0 1 5.5 4h3.6a2 2 0 0 1 1.6.8L12 6.5h6.5A2.5 2.5 0 0 1 21 9v8.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/><path class="a" d="M12 10.5v6M9 13.5h6"/>` },
  'file-code': { tags: 'document script source developer', anim: 'pop', svg: `
    <path class="s" d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8z"/><path d="M14 3v3.5A1.5 1.5 0 0 0 15.5 8H19"/><path class="a" d="m10 12-2 2 2 2M14 12l2 2-2 2"/>` },
  'file-image': { tags: 'document photo picture media', anim: 'pop', svg: `
    <path class="s" d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8z"/><path d="M14 3v3.5A1.5 1.5 0 0 0 15.5 8H19"/><circle class="f" cx="9.5" cy="11.5" r=".5"/><path class="a" d="m5.5 19 4.5-4.5 2.5 2.5 1.5-1.5 4.5 4.5"/>` },
  'cloud-upload': { tags: 'upload sync backup storage', anim: 'nudge-up@arrow', svg: `
    <path class="s" d="M7 18.5a4.5 4.5 0 0 1-.5-8.97 6 6 0 0 1 11.6 1.47A3.75 3.75 0 0 1 17.25 18.5z"/><path class="k a" data-part="arrow" d="M12 21v-8M9 15.75l3-3 3 3"/>` },
  'cloud-download': { tags: 'download sync save storage', anim: 'nudge-down@arrow', svg: `
    <path class="s" d="M7 18.5a4.5 4.5 0 0 1-.5-8.97 6 6 0 0 1 11.6 1.47A3.75 3.75 0 0 1 17.25 18.5z"/><path class="k a" data-part="arrow" d="M12 13v8M9 18.25l3 3 3-3"/>` },
  notebook: { tags: 'journal notes diary write', anim: 'tilt', svg: `
    <rect class="s" x="5" y="3" width="14" height="18" rx="2.5"/><path d="M3.5 7.5h3M3.5 12h3M3.5 16.5h3"/><path class="a" d="M10 7.5h5.5M10 11h4"/>` },
  'sticky-note': { tags: 'note memo post reminder', anim: 'tilt', svg: `
    <path class="s" d="M20.5 14.5v-9a2 2 0 0 0-2-2h-13a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9z"/><path class="a" d="M14.5 20.5v-4a2 2 0 0 1 2-2h4"/>` },
};
