export const category = 'Clothing & Fashion';
export default {
  hoodie: { tags: 'sweatshirt clothes apparel hood casual', anim: 'pop', svg: `
    <path class="s" d="M8.5 6.5 5 8 3 16l2.5.75L7.25 12v8.5h9.5V12l1.75 4.75L21 16l-2-8-3.5-1.5A3.5 3.5 0 0 0 8.5 6.5z"/>
    <path d="M9.75 8a2.25 2.25 0 0 1 4.5 0"/><path class="a" d="M10.5 9.5v2.5"/><path class="a" d="M13.5 9.5v2.5"/><path class="a" d="M9.75 17h4.5"/>` },
  dress: { tags: 'gown skirt clothes fashion women', anim: 'swing', svg: `
    <path class="s" d="M9.5 3.5v2.75L8 9.5l2 1.75-4.75 9.25h13.5L14 11.25l2-1.75-1.5-3.25V3.5c-.5 1.25-1.25 1.75-2.5 1.75s-2-.5-2.5-1.75z"/>
    <path class="a" d="M10 11.25h4"/>` },
  pants: { tags: 'trousers jeans clothes apparel legs', anim: 'pop', svg: `
    <path class="s" d="M6.25 3.5h11.5l1 17h-4.5L12 10.5l-2.25 10h-4.5z"/>
    <path d="M6.25 6.5h11.5"/><path class="a" d="M12 6.5v4"/>` },
  sock: { tags: 'socks feet clothes winter laundry', anim: 'wiggle', nudge: [1, -0.5], svg: `
    <path class="s" d="M9.5 3.5h6.5v9.75l-4.75 6.5a3 3 0 0 1-4.85-3.55L9.5 11.75z"/>
    <path class="a" d="M9.5 6.5H16"/>` },
  sneaker: { tags: 'shoe trainer footwear running sport', anim: 'bounce', nudge: [0, -2], svg: `
    <path class="s" d="M2.5 8.5H6c0 1.5 1.25 2.5 3 2.5s2.5-1 3-2l5.75 3.75c2.25.75 3.75 2 3.75 3.75V18a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 18z"/>
    <path d="M2.5 16h19"/><path class="a" d="m13 11.25-1 1.5"/><path class="a" d="m15.5 12.75-1 1.5"/>` },
  boot: { tags: 'shoe footwear winter hiking', anim: 'bounce', nudge: [-1, 0], svg: `
    <path class="s" d="M7.5 3.5h6v9.25l4.75 1.75a3.5 3.5 0 0 1 2.25 3.25v2.75h-15L7.5 11z"/>
    <path d="M6.1 17.75h14.4"/><path class="a" d="M7.5 6.5h6"/>` },
  beanie: { tags: 'hat winter wool knit cap', anim: 'tilt', svg: `
    <path class="s" d="M5 14.5V13a7 7 0 0 1 14 0v1.5"/><path class="s" d="M4.5 14.5h15V18a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 18z"/>
    <circle class="s a" cx="12" cy="4" r="1.5"/><path class="a" d="M8.5 14.5v5"/><path class="a" d="M12 14.5v5"/><path class="a" d="M15.5 14.5v5"/>` },
  hanger: { tags: 'clothes wardrobe closet laundry', anim: 'swing', nudge: [0, 2], svg: `
    <path d="M10.25 5.25a1.75 1.75 0 1 1 2.5 1.6c-.5.25-.75.65-.75 1.15v1"/>
    <path class="s" d="M12 9 3.25 15.25c-.65.45-.3 1.25.45 1.25h16.6c.75 0 1.1-.8.45-1.25z"/>` },
  sunglasses: { tags: 'shades summer glasses eyewear cool', anim: 'tilt', svg: `
    <path class="s t" d="M3 9.5h7.5V12A3.5 3.5 0 0 1 7 15.5h-.5A3.5 3.5 0 0 1 3 12z"/><path class="s t" d="M13.5 9.5H21V12a3.5 3.5 0 0 1-3.5 3.5H17a3.5 3.5 0 0 1-3.5-3.5z"/>
    <path d="M10.5 10.75c1-.75 2-.75 3 0"/><path class="a" d="M2 9.5h1"/><path class="a" d="M21 9.5h1"/>` },
  ring: { tags: 'jewelry diamond engagement wedding', anim: 'pop', svg: `
    <circle class="s" cx="12" cy="15" r="6"/><circle cx="12" cy="15" r="3"/><path class="k s" d="M9.25 2.5h5.5L17 5l-5 5-5-5z"/>` },
  handbag: { tags: 'purse bag fashion accessory', anim: 'swing', svg: `
    <path class="s" d="M5.5 10.5h13l2 8.25a1.5 1.5 0 0 1-1.5 1.75H5a1.5 1.5 0 0 1-1.5-1.75z"/>
    <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><path class="a" d="M10.5 13.5h3"/>` },
  bowtie: { tags: 'tie formal tuxedo suit party', anim: 'wiggle', svg: `
    <path class="s" d="M10.25 10.5 4 7.25c-.75-.4-1.5.1-1.5.9v7.7c0 .8.75 1.3 1.5.9l6.25-3.25"/>
    <path class="s" d="M13.75 10.5 20 7.25c.75-.4 1.5.1 1.5.9v7.7c0 .8-.75 1.3-1.5.9l-6.25-3.25"/>
    <rect class="s a" x="10.25" y="9.75" width="3.5" height="4.5" rx="1"/>` },
  mitten: { tags: 'glove winter hand warm', anim: 'wiggle', nudge: [-1.5, 0], svg: `
    <path class="s" d="M8 16.5 6.75 8.25a4.25 4.25 0 0 1 8.35-1.6l1.15 3.6 1.6-1.35a1.6 1.6 0 0 1 2.3 2.2L16.5 16.5z"/>
    <rect class="s a" x="7.25" y="16.5" width="10" height="4" rx="1"/>` },
  vest: { tags: 'waistcoat clothes suit formal', anim: 'pop', svg: `
    <path class="s" d="M9 3.5H7.25C7 6.5 6.25 8.5 5 9.75V19a1.5 1.5 0 0 0 1.5 1.5H11l1-1 1 1h4.5A1.5 1.5 0 0 0 19 19V9.75c-1.25-1.25-2-3.25-2.25-6.25H15L12 9.5z"/>
    <path d="M12 9.5v10"/><path class="a" d="M7.5 15.5h2"/><path class="a" d="M14.5 15.5h2"/>` },
  iron: { tags: 'laundry clothes press household steam', anim: 'nudge-right', svg: `
    <path class="s" d="M2.5 18 3.5 14.5C4.25 12 6.25 10.5 9 10.5h11.5V18z"/>
    <path d="M9 10.5V8a1.5 1.5 0 0 1 1.5-1.5H19A1.5 1.5 0 0 1 20.5 8v2.5"/><circle class="f a" cx="15.5" cy="14.25" r=".75"/>` },
  button: { tags: 'sewing clothes fashion craft', anim: 'turn', svg: `
    <circle class="s" cx="12" cy="12" r="8.5"/><circle class="a" cx="12" cy="12" r="5.75"/>
    <circle class="f" cx="10.25" cy="10.25" r=".75"/><circle class="f" cx="13.75" cy="10.25" r=".75"/><circle class="f" cx="10.25" cy="13.75" r=".75"/><circle class="f" cx="13.75" cy="13.75" r=".75"/>` },
};
