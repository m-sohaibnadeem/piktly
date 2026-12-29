import { rotate, rect } from '../helpers.mjs';
export const category = 'Security';
export default {
  fingerprint: { tags: 'biometric touch id identity scan', anim: 'draw', svg: `
    <path d="M6.75 18.5c-.75-1.75-1.25-3.75-1.25-6.25a6.5 6.5 0 0 1 11.5-4.15"/><path d="M18.25 11c.15.75.25 1.5.25 2.25 0 1.5-.15 2.85-.4 4.15"/><path d="M9.5 20.5c-.85-2.4-1.25-4.75-1.25-7.75a3.75 3.75 0 0 1 7.5 0c0 2.35-.2 4.6-.75 6.75"/><path class="a" d="M12 12.75c0 3.1.4 5.6 1.25 8"/>` },
  'scan-face': { tags: 'face id recognition biometric unlock', anim: 'pop', svg: `
    <path d="M3.5 8V6A2.5 2.5 0 0 1 6 3.5h2"/><path d="M16 3.5h2A2.5 2.5 0 0 1 20.5 6v2"/><path d="M20.5 16v2a2.5 2.5 0 0 1-2.5 2.5h-2"/><path d="M8 20.5H6A2.5 2.5 0 0 1 3.5 18v-2"/><path class="a" d="M9 14.5c.75 1 1.75 1.5 3 1.5s2.25-.5 3-1.5"/><circle class="f" cx="9.25" cy="9.75" r=".5"/><circle class="f" cx="14.75" cy="9.75" r=".5"/>` },
  password: { tags: 'pin asterisk secret field login', anim: 'pop', svg: `
    <rect class="s" x="2.5" y="6.5" width="19" height="11" rx="2.5"/><path class="a" d="M7 10v4M5.25 11l3.5 2M8.75 11l-3.5 2"/><path class="a" d="M13.5 10v4M11.75 11l3.5 2M15.25 11l-3.5 2"/><path d="M18 14.5h.5"/>` },
  siren: { tags: 'alarm emergency police alert light', anim: 'flash@light', svg: `
    <path class="s" d="M6.5 20.5v-7a5.5 5.5 0 0 1 11 0v7z"/><path d="M4 20.5h16"/><path class="a" data-part="light" d="M12 3v2M20 6l-1.25 1.25M4 6l1.25 1.25"/><path d="M10 13.5a2 2 0 0 1 2-2"/>` },
  cctv: { tags: 'camera surveillance security monitor', anim: 'tilt', svg: `
    <path class="s" d="${rotate(rect(3, 5, 14, 6.5, 1.75), 15, 10, 8.25)}"/><path d="M14.5 13.25V16.5h4.5"/><path d="M20.5 13.5v6"/><circle class="a f" cx="6.5" cy="7.25" r=".5"/>` },
  vault: { tags: 'safe bank secure money storage', anim: 'turn@dial', svg: `
    <rect class="s" x="3" y="3.5" width="18" height="15.5" rx="2.5"/><path d="M6.5 19v1.5"/><path d="M17.5 19v1.5"/><circle data-part="dial" cx="12" cy="11.25" r="3.25"/><path class="a" data-part="dial" d="M12 8v1.25M12 13.25v1.25M8.75 11.25H10M14 11.25h1.25"/>` },
  'shield-lock': { tags: 'security protected private secure', anim: 'pop', svg: `
    <path class="s" d="M12 21.5c-4.5-1.75-7.5-5.25-7.5-9.75v-5L12 3.5l7.5 3.25v5c0 4.5-3 8-7.5 9.75z"/><rect class="a" x="9" y="11" width="6" height="4.75" rx="1"/><path class="a" d="M10.25 11V9.75a1.75 1.75 0 0 1 3.5 0V11"/>` },
  'user-shield': { tags: 'admin protected account security', anim: 'pop', svg: `
    <circle class="s" cx="9" cy="7.5" r="4"/><path class="s" d="M2.5 20c0-3.6 2.9-6.25 6.5-6.25s6.5 2.65 6.5 6.25a.75.75 0 0 1-.75.75H3.25A.75.75 0 0 1 2.5 20z"/><path class="k s" d="M17.75 21.5C15.5 20.5 14 18.85 14 16.75V14.5L17.75 13l3.75 1.5v2.25c0 2.1-1.5 3.75-3.75 4.75z"/>` },
};
