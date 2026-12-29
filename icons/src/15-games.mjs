import { star } from '../helpers.mjs';
export const category = 'Games & Sports';
export default {
  gamepad: { tags: 'controller game play console', anim: 'wiggle', svg: `
    <path class="s" d="M8 6h8a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.1 2.35L14 16h-4l-.9.85A3.5 3.5 0 0 1 3 14.5V11a5 5 0 0 1 5-5z"/>
    <path d="M7.5 9.5v4M5.5 11.5h4"/><circle class="f" cx="15.5" cy="10.5" r=".5"/><circle class="f" cx="17.5" cy="12.5" r=".5"/>` },
  dice: { tags: 'game random chance roll', anim: 'spin', svg: `
    <rect class="s" x="3.5" y="3.5" width="17" height="17" rx="3.5"/>
    <circle class="f" cx="8" cy="8" r=".5"/><circle class="f" cx="16" cy="8" r=".5"/><circle class="f" cx="12" cy="12" r=".5"/><circle class="f" cx="8" cy="16" r=".5"/><circle class="f" cx="16" cy="16" r=".5"/>` },
  puzzle: { tags: 'piece plugin extension game', anim: 'wiggle', svg: `
    <path class="s" d="M3.5 8.5A1.5 1.5 0 0 1 5 7h4a2 2 0 1 1 3 0h4a1.5 1.5 0 0 1 1.5 1.5v4a2 2 0 1 1 0 3v4a1.5 1.5 0 0 1-1.5 1.5h-4a2 2 0 1 0-3 0H5a1.5 1.5 0 0 1-1.5-1.5v-4a2 2 0 1 0 0-3z"/>` },
  basketball: { tags: 'sport ball game hoop', anim: 'bounce', svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/><path d="M12 2.5v19"/><path d="M2.5 12h19"/><path d="M6 4.5c2 2 3 4.75 3 7.5s-1 5.5-3 7.5"/><path d="M18 4.5c-2 2-3 4.75-3 7.5s1 5.5 3 7.5"/>` },
  medal: { tags: 'award winner prize achievement', anim: 'swing', computed: true, svg: `
    <path class="t" d="M7.5 3.5h9l-3 6.25h-3z"/><path d="M12 3.5v6.25"/><circle class="s" cx="12" cy="15" r="5.5"/><path class="a" d="${star(12, 15.25, 2.75, 1.3)}"/>` },
  dumbbell: { tags: 'gym fitness workout weight exercise', anim: 'lift', svg: `
    <path d="M8 12h8"/><rect class="s" x="5" y="7" width="3" height="10" rx="1"/><rect class="s" x="16" y="7" width="3" height="10" rx="1"/><path d="M3 10v4"/><path d="M21 10v4"/>` },
  joystick: { tags: 'arcade game controller retro', anim: 'wiggle', svg: `
    <path class="s" d="M4 17.5A2.5 2.5 0 0 1 6.5 15h11a2.5 2.5 0 0 1 2.5 2.5v1a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z"/><path d="M12 15V9.5"/><circle class="a" cx="12" cy="6.5" r="3"/><path d="M16.5 15v-1.5"/>` },
  ghost: { tags: 'halloween spooky game boo', anim: 'float', svg: `
    <path class="s" d="M5 20.5V11a7 7 0 0 1 14 0v9.5l-2.33-1.5-2.34 1.5L12 19l-2.33 1.5-2.34-1.5z"/><circle class="f" cx="9.5" cy="10.5" r=".5"/><circle class="f" cx="14.5" cy="10.5" r=".5"/>` },
};
