import { polar } from '../helpers.mjs';
const aperture = (() => { let d = ''; for (let i = 0; i < 6; i++) { const [px, py] = polar(12, 12, 4, 30 + i * 60); const [qx, qy] = polar(12, 12, 4, 90 + i * 60); const ux = (qx - px) / 4, uy = (qy - py) / 4; const b = px - 12, c = py - 12; const pb = b * ux + c * uy; const t = -pb + Math.sqrt(pb * pb - (b * b + c * c - 90.25)); d += `M${px.toFixed(2)} ${py.toFixed(2)}L${(px + ux * t).toFixed(2)} ${(py + uy * t).toFixed(2)}`; } return d; })();
export const category = 'Media';
export default {
  play: { optical: true, tags: 'start video audio', anim: 'pop', svg: `<path class="s" d="M7 5.12a1 1 0 0 1 1.5-.86l11.06 6.88a1 1 0 0 1 0 1.72L8.5 19.74a1 1 0 0 1-1.5-.86z"/>` },
  pause: { tags: 'hold stop break', anim: 'pop', svg: `<rect class="s" x="6" y="4.5" width="4" height="15" rx="1.5"/><rect class="s" x="14" y="4.5" width="4" height="15" rx="1.5"/>` },
  stop: { tags: 'end halt square', anim: 'pop', svg: `<rect class="s" x="5" y="5" width="14" height="14" rx="2.5"/>` },
  'skip-forward': { tags: 'next track', anim: 'nudge-right', svg: `
    <path class="s" d="M5 5.62a1 1 0 0 1 1.55-.83l9.07 6.38a1 1 0 0 1 0 1.66l-9.07 6.38A1 1 0 0 1 5 18.38z"/><path d="M19 5v14"/>` },
  'skip-back': { tags: 'previous track rewind', anim: 'nudge-left', svg: `
    <path class="s" d="M19 5.62a1 1 0 0 0-1.55-.83L8.38 11.17a1 1 0 0 0 0 1.66l9.07 6.38A1 1 0 0 0 19 18.38z"/><path d="M5 5v14"/>` },
  volume: { tags: 'sound speaker audio', anim: 'pop@wave', svg: `
    <path class="s" d="M3.5 9.75A1.25 1.25 0 0 1 4.75 8.5H8l4.6-3.83a.75.75 0 0 1 1.23.58v13.5a.75.75 0 0 1-1.23.58L8 15.5H4.75a1.25 1.25 0 0 1-1.25-1.25z"/><path data-part="wave" d="M17 9a4.24 4.24 0 0 1 0 6"/>` },
  'volume-high': { tags: 'loud sound speaker audio', anim: 'pop@wave', svg: `
    <path class="s" d="M3.5 9.75A1.25 1.25 0 0 1 4.75 8.5H8l4.6-3.83a.75.75 0 0 1 1.23.58v13.5a.75.75 0 0 1-1.23.58L8 15.5H4.75a1.25 1.25 0 0 1-1.25-1.25z"/><path data-part="wave" d="M17 9a4.24 4.24 0 0 1 0 6M19.75 6.25a8.5 8.5 0 0 1 0 11.5"/>` },
  'volume-x': { tags: 'mute silent sound off', anim: 'shake', svg: `
    <path class="s" d="M3.5 9.75A1.25 1.25 0 0 1 4.75 8.5H8l4.6-3.83a.75.75 0 0 1 1.23.58v13.5a.75.75 0 0 1-1.23.58L8 15.5H4.75a1.25 1.25 0 0 1-1.25-1.25z"/><path d="m16.5 9.5 5 5"/><path d="m21.5 9.5-5 5"/>` },
  music: { tags: 'note song audio sound', anim: 'bounce', svg: `
    <path d="M9 18V5.5l11-2V16"/><path d="m9 9.5 11-2"/><circle class="s" cx="6.5" cy="18" r="2.5"/><circle class="s" cx="17.5" cy="16" r="2.5"/>` },
  camera: { tags: 'photo picture snapshot', anim: 'pop', svg: `
    <path class="s" d="M3 8.5A2.5 2.5 0 0 1 5.5 6h2L9 3.5h6L16.5 6h2A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/><circle cx="12" cy="12.75" r="3.5"/>` },
  image: { tags: 'photo picture gallery', anim: 'pop', svg: `
    <rect class="s" x="3" y="3.5" width="18" height="17" rx="2.5"/><circle cx="8.5" cy="9" r="1.75"/><path d="m21 15.5-4.3-4.3a1.5 1.5 0 0 0-2.12 0L5 20.5"/>` },
  film: { tags: 'movie video cinema reel', anim: 'pop', svg: `
    <rect class="s" x="3.5" y="3" width="17" height="18" rx="2.5"/><path d="M7.5 3v18"/><path d="M16.5 3v18"/><path d="M3.5 8h4M3.5 12h4M3.5 16h4M16.5 8h4M16.5 12h4M16.5 16h4"/>` },
  headphones: { tags: 'audio music listen podcast', anim: 'bounce', svg: `
    <path d="M3.5 17.5V12a8.5 8.5 0 0 1 17 0v5.5"/>
    <path class="s" d="M3.5 14.5A1.5 1.5 0 0 1 5 13h1.5A1.5 1.5 0 0 1 8 14.5v4A1.5 1.5 0 0 1 6.5 20H5a1.5 1.5 0 0 1-1.5-1.5z"/>
    <path class="s" d="M16 14.5a1.5 1.5 0 0 1 1.5-1.5H19a1.5 1.5 0 0 1 1.5 1.5v4A1.5 1.5 0 0 1 19 20h-1.5a1.5 1.5 0 0 1-1.5-1.5z"/>` },
  disc: { tags: 'record vinyl cd album', anim: 'spin', svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="2.5"/><path class="a" d="M12 5.5A6.5 6.5 0 0 1 18.5 12"/>` },
  tv: { tags: 'television screen show watch', anim: 'pop', svg: `
    <rect class="s" x="2.5" y="7" width="19" height="13" rx="2.5"/><path d="m8 3 4 4 4-4"/>` },
  radio: { tags: 'fm music broadcast tune', anim: 'wiggle', svg: `
    <rect class="s" x="3" y="8" width="18" height="12.5" rx="2.5"/><path d="M7 8l10-4.5"/><circle class="a" cx="8.5" cy="14.25" r="2.75"/><path d="M14.5 12.5h3M14.5 16h3"/>` },
  aperture: { tags: 'camera lens shutter photo', anim: 'spin', computed: true, svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/><path d="${aperture}"/>` },
  cast: { tags: 'stream screen airplay chromecast', anim: 'flash', svg: `
    <path class="s w" d="M3.5 9V6.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14A10.5 10.5 0 0 0 3.5 9z"/><path d="M3.5 9V6.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14"/><path class="a" d="M3.5 13a6.5 6.5 0 0 1 6.5 6.5M3.5 16.5a3 3 0 0 1 3 3"/><circle class="f" cx="3.75" cy="19.25" r=".25"/>` },
  playlist: { tags: 'music queue list songs', anim: 'pop', svg: `
    <path d="M3.5 6h11M3.5 10.5h11M3.5 15h6"/><circle class="s" cx="16" cy="17" r="2"/><path class="a" d="M18 17V6l3 1.5"/>` },
  record: { tags: 'rec capture live dot', anim: 'beat', svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/><circle class="a" cx="12" cy="12" r="3.5"/>` },
};
