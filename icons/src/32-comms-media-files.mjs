// Calls and mail, audio and video, document types.
export const category = 'Communication';
const PHONE = '<path class="s" d="M8.6 3.5H6.2A2.2 2.2 0 0 0 4 5.9C4.8 14 10 19.2 18.1 20a2.2 2.2 0 0 0 2.4-2.2v-2.4a1.5 1.5 0 0 0-1.1-1.45l-2.75-.8a1.5 1.5 0 0 0-1.5.4l-1.05 1.1a12 12 0 0 1-5-5l1.1-1.05a1.5 1.5 0 0 0 .4-1.5l-.8-2.75A1.5 1.5 0 0 0 8.6 3.5z"/>';
const FILE = '<path class="s" d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8z"/><path d="M14 3v3.5A1.5 1.5 0 0 0 15.5 8H19"/>';
const M = { category: 'Media' }; const F = { category: 'Files' };

export default {
  'message-square': { tags: 'chat comment bubble feedback', anim: 'pop', svg: `
    <path class="s" d="M3.5 5.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-10l-5 4z"/>` },
  'phone-incoming': { tags: 'call receive inbound telephone', anim: 'shake', svg: `${PHONE}<path class="a" d="M20.5 3.5 15 9"/><path class="a" d="M15 4.5V9h4.5"/>` },
  'phone-outgoing': { tags: 'call dial outbound telephone', anim: 'shake', svg: `${PHONE}<path class="a" d="m15 9 5.5-5.5"/><path class="a" d="M16 3.5h4.5V8"/>` },
  'phone-missed': { tags: 'call missed declined telephone', anim: 'shake', svg: `${PHONE}<path class="a" d="m15 3.5 5 5M20 3.5l-5 5"/>` },
  voicemail: { tags: 'message recording answering machine', anim: 'pop', svg: `
    <circle class="s" cx="6.5" cy="12" r="3.75"/><circle class="s" cx="17.5" cy="12" r="3.75"/><path d="M6.5 15.75h11"/>` },
  'reply-all': { tags: 'respond everyone answer message', anim: 'nudge-left', svg: `
    <path d="M7 7 2.5 12 7 17"/><path d="M11.5 7 7 12l4.5 5"/><path class="a" d="M7 12h7a6 6 0 0 1 6 6v.5"/>` },
  mailbox: { tags: 'post letter mail delivery', anim: 'bounce', svg: `
    <path class="s" d="M7 6.5h8.5A3.5 3.5 0 0 1 19 10v7H3.5v-7A3.5 3.5 0 0 1 7 6.5z"/><path d="M3.5 10a3.5 3.5 0 0 1 7 0v7"/><path d="M12.5 17v4.5"/><path class="a" d="M14 9V3.5h3v2.25h-3"/>` },

  // media
  'repeat-one': { ...M, tags: 'loop track single replay', anim: 'turn', svg: `
    <path d="m17 2.5 3 3-3 3"/><path d="M4 11.5v-1a5 5 0 0 1 5-5h11"/><path d="m7 21.5-3-3 3-3"/><path d="M20 12.5v1a5 5 0 0 1-5 5H4"/><path class="a" d="m11 10.25 1.25-.75v5"/>` },
  podcast: { ...M, tags: 'broadcast audio show episode', anim: 'pop', svg: `
    <circle class="s" cx="12" cy="11" r="2"/><path d="M8.46 14.54a5 5 0 1 1 7.08 0"/><path class="a" d="M5.99 17.01a8.5 8.5 0 1 1 12.02 0"/><path d="M12 15v6.5"/>` },
  clapperboard: { ...M, tags: 'movie film scene action cinema', anim: 'pop', svg: `
    <path class="s" d="M3.5 10h17v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M3.5 10V6.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2V10"/><path class="a" d="m9 4.5-2 5.5M14.5 4.5l-2 5.5M20 5l-1.75 5"/>` },
  projector: { nudge: [0, -1.75], ...M, tags: 'presentation cinema slides beamer', anim: 'pop', svg: `
    <rect class="s" x="2.5" y="8" width="19" height="9" rx="2.5"/><circle cx="15.5" cy="12.5" r="2.5"/><path class="a" d="M6 11h3"/><path d="M6 17v2.5M18 17v2.5"/>` },
  cassette: { ...M, tags: 'tape mixtape retro audio', anim: 'pop', svg: `
    <rect class="s" x="2.5" y="5" width="19" height="14" rx="2.5"/><circle cx="8" cy="11" r="1.75"/><circle cx="16" cy="11" r="1.75"/><path d="M8 12.75h8"/><path class="a" d="m6.5 19 1.5-3h8l1.5 3"/>` },
  'mic-vocal': { ...M, tags: 'karaoke singer microphone stage', anim: 'swing', svg: `
    <circle class="s" cx="15" cy="9" r="5"/><path d="M11.5 12.5 5 19a1.4 1.4 0 0 0 0 2h0a1.4 1.4 0 0 0 2 0l6.5-6.5"/><path class="a" d="m11.75 5.75 6.5 6.5"/>` },
  'screen-share': { ...M, tags: 'present cast share display', anim: 'rise', svg: `
    <rect class="s" x="2.5" y="3.5" width="19" height="13" rx="2.5"/><path d="M12 16.5v4M8 20.5h8"/><path class="a" d="M12 13V7.5M9.5 10 12 7.5l2.5 2.5"/>` },
  'picture-in-picture': { ...M, tags: 'pip overlay video window', anim: 'pop', svg: `
    <rect class="s" x="2.5" y="4" width="19" height="16" rx="2.5"/><rect class="a t" x="11.5" y="11.5" width="7" height="5.5" rx="1"/>` },
  webcam: { ...M, tags: 'camera video call stream', anim: 'pop', svg: `
    <circle class="s" cx="12" cy="10" r="7"/><circle cx="12" cy="10" r="2.75"/><path d="M12 17v3.5M8 20.5h8"/>` },

  // files
  files: { ...F, tags: 'documents copies pages stack', anim: 'pop', svg: `
    <path class="a" d="M8.5 6V5a2 2 0 0 1 2-2h5l4 4v9a2 2 0 0 1-2 2h-2.5"/>
    <path class="s" d="M11.5 6h-6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-9z"/><path d="M11.5 6v2.5a1.5 1.5 0 0 0 1.5 1.5h2.5"/>` },
  'folder-tree': { ...F, tags: 'hierarchy structure directory nested', anim: 'pop', svg: `
    <rect class="s" x="3" y="3" width="8" height="5" rx="1.5"/><path d="M6.5 8v11h4M6.5 13h4"/><rect class="s" x="10.5" y="11" width="10" height="4" rx="1.25"/><rect class="s" x="10.5" y="17" width="10" height="4" rx="1.25"/>` },
  'file-archive': { ...F, tags: 'zip compressed package archive', anim: 'pop', svg: `${FILE}<path class="a" d="M10 3v1.5M10 6.5V8M10 10v1.5"/><rect class="a" x="8.75" y="13.5" width="2.5" height="3.5" rx="1"/>` },
  'file-audio': { ...F, tags: 'sound music recording mp3', anim: 'pop', svg: `${FILE}<path class="a" d="M10.25 16.5v-5l4-1v4.5"/><circle class="a" cx="9" cy="16.5" r="1.25"/><circle class="a" cx="13" cy="15" r="1.25"/>` },
  'file-video': { ...F, tags: 'movie clip mp4 recording', anim: 'pop', svg: `${FILE}<path class="a" d="M10 11.5v5l4-2.5z"/>` },
  'file-spreadsheet': { ...F, tags: 'excel csv table sheet data', anim: 'pop', svg: `${FILE}<path class="a" d="M8.5 11.5h7v6h-7zM8.5 14.5h7M12 11.5v6"/>` },
  'file-chart': { ...F, tags: 'report analytics stats document', anim: 'pop', svg: `${FILE}<path class="a" d="M9 17.5v-2M12 17.5v-5M15 17.5v-3"/>` },
  'file-search': { ...F, tags: 'find document lookup preview', anim: 'tilt', svg: `${FILE}<circle class="k s a" cx="13" cy="14" r="3"/><path class="a" d="m15.25 16.25 2.75 2.75"/>` },
  'clipboard-list': { ...F, tags: 'checklist tasks todo notes', anim: 'pop', svg: `
    <path class="s" d="M8.5 5H7a2 2 0 0 0-2 2v12.5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-1.5v.75c0 .7-.55 1.25-1.25 1.25h-4.5C9.05 7 8.5 6.45 8.5 5.75z"/><rect x="8.5" y="3" width="7" height="4" rx="1.25"/>
    <path class="a" d="M12 11.5h3.5M12 15.5h3.5"/><circle class="f" cx="8.75" cy="11.5" r=".5"/><circle class="f" cx="8.75" cy="15.5" r=".5"/>` },
};
