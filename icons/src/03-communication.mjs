export const category = 'Communication';
export default {
  mail: { tags: 'email envelope message inbox', anim: 'bounce', svg: `
    <rect class="s" x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="m3.25 6.75 7.34 5.9a2.25 2.25 0 0 0 2.82 0l7.34-5.9"/>` },
  send: { tags: 'paper plane submit message', anim: 'nudge-out', svg: `
    <path class="s" d="M21 3 14.5 21l-4-7.5L3 9.5z"/><path d="M21 3 10.5 13.5"/>` },
  message: { tags: 'chat comment bubble conversation', anim: 'pop', svg: `
    <path class="s" d="M4 6a2.5 2.5 0 0 1 2.5-2.5h11A2.5 2.5 0 0 1 20 6v9a2.5 2.5 0 0 1-2.5 2.5h-6l-5 3.75V17.5A2.5 2.5 0 0 1 4 15z"/>` },
  'message-dots': { tags: 'chat typing comment bubble', anim: 'pop', svg: `
    <path class="s" d="M4 6a2.5 2.5 0 0 1 2.5-2.5h11A2.5 2.5 0 0 1 20 6v9a2.5 2.5 0 0 1-2.5 2.5h-6l-5 3.75V17.5A2.5 2.5 0 0 1 4 15z"/>
    <circle class="f" cx="8.5" cy="10.5" r=".5"/><circle class="f" cx="12" cy="10.5" r=".5"/><circle class="f" cx="15.5" cy="10.5" r=".5"/>` },
  messages: { tags: 'chat conversation discussion forum', anim: 'pop', svg: `
    <rect class="s" x="8.5" y="3" width="13" height="10" rx="2.5"/><path class="k s" d="M2.5 11A2.5 2.5 0 0 1 5 8.5h8a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1-2.5 2.5H8.5L5 21.25V18.5A2.5 2.5 0 0 1 2.5 16z"/>` },
  phone: { tags: 'call telephone contact', anim: 'shake', svg: `<path class="s" d="M8.6 3.5H6.2A2.2 2.2 0 0 0 4 5.9C4.8 14 10 19.2 18.1 20a2.2 2.2 0 0 0 2.4-2.2v-2.4a1.5 1.5 0 0 0-1.1-1.45l-2.75-.8a1.5 1.5 0 0 0-1.5.4l-1.05 1.1a12 12 0 0 1-5-5l1.1-1.05a1.5 1.5 0 0 0 .4-1.5l-.8-2.75A1.5 1.5 0 0 0 8.6 3.5z"/>` },
  'phone-call': { tags: 'ringing calling telephone', anim: 'shake', svg: `
    <path class="s" d="M8.6 3.5H6.2A2.2 2.2 0 0 0 4 5.9C4.8 14 10 19.2 18.1 20a2.2 2.2 0 0 0 2.4-2.2v-2.4a1.5 1.5 0 0 0-1.1-1.45l-2.75-.8a1.5 1.5 0 0 0-1.5.4l-1.05 1.1a12 12 0 0 1-5-5l1.1-1.05a1.5 1.5 0 0 0 .4-1.5l-.8-2.75A1.5 1.5 0 0 0 8.6 3.5z"/>
    <path class="a" d="M14.5 3a6.5 6.5 0 0 1 6.5 6.5"/><path class="a" d="M14.5 6.5a3 3 0 0 1 3 3"/>` },
  'at-sign': { tags: 'email mention address', anim: 'tilt', svg: `
    <circle cx="12" cy="12" r="3.5"/><path d="M15.5 8.5v4.75a2.75 2.75 0 0 0 5.5 0V12a9 9 0 1 0-3.5 7.1"/>` },
  inbox: { tags: 'tray messages received', anim: 'bounce', svg: `
    <path class="s" d="M5.4 5.1A2.5 2.5 0 0 1 7.7 3.5h8.6a2.5 2.5 0 0 1 2.3 1.6L21 12v5.5a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V12z"/><path d="M3 12.5h4.5l1.5 2.5h6l1.5-2.5H21"/>` },
  'bell-off': { tags: 'mute silent notifications off', anim: 'shake', svg: `
    <path class="s" d="M6 15.5V10a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M12 2.5V4"/><path d="M10.25 20a1.75 1.75 0 0 0 3.5 0"/><path class="x" d="m3.5 3.5 17 17"/>` },
  mic: { tags: 'microphone audio record voice', anim: 'bounce', svg: `
    <rect class="s" x="8.75" y="2.5" width="6.5" height="11" rx="3.25"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3.5"/>` },
  'mic-off': { tags: 'mute microphone silent', anim: 'shake', svg: `
    <rect class="s" x="8.75" y="2.5" width="6.5" height="11" rx="3.25"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3.5"/><path class="x" d="m4 3.5 16 16"/>` },
  video: { tags: 'camera call meeting record', anim: 'pop', svg: `
    <rect class="s" x="2.5" y="6" width="13" height="12" rx="2.5"/><path class="s" d="m15.5 10.25 4.48-2.69a1 1 0 0 1 1.52.86v7.16a1 1 0 0 1-1.52.86l-4.48-2.69z"/>` },
  'video-off': { tags: 'camera off muted', anim: 'shake', svg: `
    <rect class="s" x="2.5" y="6" width="13" height="12" rx="2.5"/><path class="s" d="m15.5 10.25 4.48-2.69a1 1 0 0 1 1.52.86v7.16a1 1 0 0 1-1.52.86l-4.48-2.69z"/><path class="x" d="m3 3.5 16 17"/>` },
  megaphone: { tags: 'announce marketing broadcast loud', anim: 'wiggle', svg: `<path class="s" d="M3 9.5A1.5 1.5 0 0 1 4.5 8H8l8.1-4.05a1 1 0 0 1 1.4.9v13.3a1 1 0 0 1-1.4.9L8 15H4.5A1.5 1.5 0 0 1 3 13.5z"/><path d="M8 8v7"/><path d="M8 15v3.5a1.5 1.5 0 0 0 3 0v-2"/><path class="a" d="M20 9.25a3 3 0 0 1 0 4.5"/>` },
  rss: { tags: 'feed subscribe blog podcast', anim: 'pop', svg: `
    <path d="M4.5 11a8.5 8.5 0 0 1 8.5 8.5"/><path d="M4.5 4.5a15 15 0 0 1 15 15"/><circle class="f" cx="5.5" cy="18.5" r="1"/>` },
  'mail-open': { tags: 'email read envelope message', anim: 'pop', svg: `
    <path class="s" d="M3.5 10v8.5a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2V10l-7.4-5.7a2 2 0 0 0-2.2 0z"/><path class="a" d="m3.5 10 8.5 5.5 8.5-5.5"/>` },
  'message-heart': { tags: 'chat love like reaction', anim: 'beat', svg: `
    <path class="s" d="M4 6a2.5 2.5 0 0 1 2.5-2.5h11A2.5 2.5 0 0 1 20 6v9a2.5 2.5 0 0 1-2.5 2.5h-6l-5 3.75V17.5A2.5 2.5 0 0 1 4 15z"/>
    <path class="a" d="M12 13.5c-1.5-1-3-2.2-3-3.75a1.75 1.75 0 0 1 3-1.2 1.75 1.75 0 0 1 3 1.2c0 1.55-1.5 2.75-3 3.75z"/>` },
  quote: { tags: 'citation testimonial blockquote say', anim: 'pop', svg: `
    <rect class="s" x="3.5" y="5.5" width="6.5" height="6.5" rx="1.5"/><path d="M10 12c0 3.5-1.5 5.5-4.5 6.5"/><rect class="s" x="14" y="5.5" width="6.5" height="6.5" rx="1.5"/><path d="M20.5 12c0 3.5-1.5 5.5-4.5 6.5"/>` },
  broadcast: { tags: 'radio tower signal antenna live', anim: 'flash', svg: `
    <circle class="s" cx="12" cy="9" r="1.5"/><path class="a" d="M8.1 5.1a5.5 5.5 0 0 0 0 7.8M15.9 5.1a5.5 5.5 0 0 1 0 7.8"/><path d="M5.3 2.8a9 9 0 0 0 0 12.4M18.7 2.8a9 9 0 0 1 0 12.4"/><path d="m9 21 3-10.5L15 21"/><path d="M10 18h4"/>` },
};
