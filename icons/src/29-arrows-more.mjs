import { rotate } from '../helpers.mjs';
export const category = 'Arrows';
const turn = (d, deg) => (deg ? rotate(d, deg) : d);
const DIRS = { right: 0, down: 90, left: 180, up: -90 };
const NUDGE = { right: 'nudge-right', left: 'nudge-left', up: 'nudge-up', down: 'nudge-down' };
const out = {};
for (const [dir, deg] of Object.entries(DIRS)) {
  out[`chevrons-${dir}`] = { tags: `double ${dir} skip fast caret`, anim: NUDGE[dir], svg: `<path d="${turn('m6.5 7 5 5-5 5', deg)}"/><path class="a" d="${turn('m12.5 7 5 5-5 5', deg)}"/>` };
  out[`arrow-${dir}-to-line`] = { tags: `${dir} end limit last`, anim: NUDGE[dir], svg: `<path d="${turn('M4 12h12.5', deg)}"/><path d="${turn('m12 7 5 5-5 5', deg)}"/><path class="a" d="${turn('M20.5 5v14', deg)}"/>` };
  out[`arrow-big-${dir}`] = { tags: `${dir} bold direction thick`, anim: NUDGE[dir], svg: `<path class="s" d="${turn('M4 9.25h7.5V5.5L19 12l-7.5 6.5v-3.75H4z', deg)}"/>` };
}
out['arrow-down-right'] = { tags: 'diagonal direction southeast', anim: 'nudge-out', svg: `<path d="${rotate('M6 18 18 6M8.5 6H18v9.5', 90)}"/>` };
out['arrow-up-left'] = { tags: 'diagonal direction northwest', anim: 'nudge-out', svg: `<path d="${rotate('M6 18 18 6M8.5 6H18v9.5', -90)}"/>` };
out['corner-up-right'] = { tags: 'turn redirect forward', anim: 'nudge-right', svg: `<path d="M4.5 20v-6.5a4 4 0 0 1 4-4h11"/><path d="m15 5 4.5 4.5L15 14"/>` };
out['corner-up-left'] = { tags: 'turn back return', anim: 'nudge-left', svg: `<path d="M19.5 20v-6.5a4 4 0 0 0-4-4h-11"/><path d="M9 5 4.5 9.5 9 14"/>` };
out['corner-down-right'] = { tags: 'turn indent nested reply', anim: 'nudge-right', svg: `<path d="M4.5 4v6.5a4 4 0 0 0 4 4h11"/><path d="m15 10 4.5 4.5L15 19"/>` };
out['rotate-cw'] = { tags: 'redo refresh clockwise turn', anim: 'turn', svg: `<path d="M20.5 12a8.5 8.5 0 1 1-2.5-6"/><path class="a" d="M20.5 3.5v5h-5"/>` };
out['rotate-ccw'] = { tags: 'undo refresh anticlockwise turn', anim: 'turn-back', svg: `<path d="M3.5 12A8.5 8.5 0 1 0 6 6"/><path class="a" d="M3.5 3.5v5h5"/>` };
out['arrows-expand'] = { tags: 'fullscreen enlarge diagonal resize', anim: 'pop', svg: `<path d="M14 4h6v6"/><path d="M10 20H4v-6"/><path class="a" d="M20 4l-6.5 6.5M4 20l6.5-6.5"/>` };
out['arrows-collapse'] = { tags: 'shrink minimize diagonal resize', anim: 'pop', svg: `<path d="M14 4v6h6"/><path d="M10 20v-6H4"/><path class="a" d="M14 10l6.5-6.5M10 14l-6.5 6.5"/>` };
export default out;
