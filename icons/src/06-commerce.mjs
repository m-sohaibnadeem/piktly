import { scallop } from '../helpers.mjs';
export const category = 'Commerce';
export default {
  'shopping-cart': { tags: 'cart buy checkout basket ecommerce', anim: 'nudge-right', svg: `
    <path d="M2.5 3.5h2.1a1 1 0 0 1 .98.8L5.7 7.5"/><path class="s" d="M5.7 7.5h14.8l-1.67 6.85a1.5 1.5 0 0 1-1.46 1.15H9.07a1.5 1.5 0 0 1-1.47-1.2z"/>
    <circle class="f" cx="9.5" cy="19.5" r=".75"/><circle class="f" cx="17" cy="19.5" r=".75"/>` },
  'shopping-bag': { tags: 'bag buy shop store purchase', anim: 'bounce', svg: `
    <path class="s" d="M5.6 7.5h12.8a1 1 0 0 1 1 .92l.93 10.5A2 2 0 0 1 18.34 21H5.66a2 2 0 0 1-1.99-2.08l.93-10.5a1 1 0 0 1 1-.92z"/><path d="M8.5 10V6.5a3.5 3.5 0 0 1 7 0V10"/>` },
  'credit-card': { tags: 'payment card bank checkout', anim: 'pop', svg: `
    <rect class="s" x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19"/><path d="M6.5 15h3"/>` },
  wallet: { tags: 'money payment purse finance', anim: 'pop', svg: `
    <path class="s" d="M19.5 8.5V6A1.5 1.5 0 0 0 18 4.5H6A2.5 2.5 0 0 0 3.5 7v10A2.5 2.5 0 0 0 6 19.5h12a1.5 1.5 0 0 0 1.5-1.5v-2.5h-3.75a3.5 3.5 0 0 1 0-7z"/><path class="s" d="M15.75 8.5h5a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-.5.5h-5a3.5 3.5 0 0 1 0-7z"/><circle class="f" cx="15.75" cy="12" r=".5"/>` },
  gift: { tags: 'present reward surprise birthday', anim: 'tada', svg: `<rect class="s" x="3" y="7.5" width="18" height="4" rx="1.5"/><rect class="s" x="4.5" y="11.5" width="15" height="9" rx="1.5"/><path d="M12 7.5v13"/><path class="a" d="M12 7.5H8.5a2 2 0 1 1 0-4c2 0 3.5 4 3.5 4z"/><path class="a" d="M12 7.5h3.5a2 2 0 1 0 0-4c-2 0-3.5 4-3.5 4z"/>` },
  receipt: { tags: 'bill invoice purchase order', anim: 'pop', svg: `
    <path class="s" d="M5 3.5h14v17l-2.33-1.5-2.34 1.5L12 19l-2.33 1.5L7.33 19 5 20.5z"/><path d="M8.5 8h7"/><path d="M8.5 11.5h7"/><path d="M8.5 15h4"/>` },
  store: { tags: 'shop market storefront', anim: 'bounce', svg: `<path class="s" d="M5.2 3.5h13.6a1 1 0 0 1 .95.68L21.5 9.5a2.375 2.375 0 0 1-4.75 0 2.375 2.375 0 0 1-4.75 0 2.375 2.375 0 0 1-4.75 0 2.375 2.375 0 0 1-4.75 0l1.75-5.32a1 1 0 0 1 .95-.68z"/><path d="M4.5 11.75v7.25A1.5 1.5 0 0 0 6 20.5h12a1.5 1.5 0 0 0 1.5-1.5v-7.25"/><path d="M9.5 20.5V17a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v3.5"/>` },
  coin: { tags: 'money dollar currency price', anim: 'pop', svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/>
    <path d="M14.75 9.25c-.3-1.2-1.4-1.75-2.75-1.75-1.6 0-2.75.85-2.75 2.1 0 3 5.5 1.65 5.5 4.75 0 1.25-1.2 2.15-2.75 2.15-1.45 0-2.55-.6-2.9-1.85"/><path d="M12 5.75V7.5"/><path d="M12 16.5v1.75"/>` },
  'badge-percent': { tags: 'discount sale offer promo', anim: 'turn', computed: true, svg: `
    <path class="s" d="${scallop(12, 12, 9.75, 8.25, 8)}"/><path d="m9 15 6-6"/><circle class="f" cx="9.25" cy="9.25" r=".5"/><circle class="f" cx="14.75" cy="14.75" r=".5"/>` },
  truck: { tags: 'delivery shipping transport', anim: 'nudge-right', svg: `
    <path class="s" d="M9.5 17H14V6.5A1.5 1.5 0 0 0 12.5 5H4.25a1.5 1.5 0 0 0-1.5 1.5v9A1.5 1.5 0 0 0 4.25 17H5.5a2 2 0 0 1 4 0z"/><path class="s" d="M14 9h3.25a1.5 1.5 0 0 1 1.2.6l2.5 3.33a1.5 1.5 0 0 1 .3.9v1.67a1.5 1.5 0 0 1-1.5 1.5H18.5a2 2 0 0 0-4 0H14z"/><path class="a" d="M17.5 9v3.5h3.25"/><circle cx="7.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/>` },
  package: { tags: 'box shipping delivery parcel', anim: 'bounce', svg: `
    <path class="s" d="M12 2.75 20.5 7.5v9L12 21.25 3.5 16.5v-9z"/><path d="M3.5 7.5 12 12.25l8.5-4.75"/><path d="M12 12.25v9"/><path d="m7.75 5.13 8.5 4.75"/>` },
  bank: { tags: 'finance money institution building', anim: 'pop', svg: `
    <path class="s" d="M3.5 8.5 12 3.5l8.5 5z"/><path d="M6 11v6.5M10 11v6.5M14 11v6.5M18 11v6.5"/><path d="M3.5 20.5h17"/>` },
  banknote: { tags: 'money cash bill payment', anim: 'tilt', svg: `
    <rect class="s" x="2.5" y="6" width="19" height="12" rx="2"/><circle class="a" cx="12" cy="12" r="2.5"/><circle class="f" cx="6" cy="12" r=".5"/><circle class="f" cx="18" cy="12" r=".5"/>` },
  barcode: { tags: 'scan product sku inventory', anim: 'flash', svg: `<path d="M3.5 5v14M6.5 5v14M9 5v9.5M11.5 5v14M14.5 5v14M17 5v9.5M20.5 5v14"/><path class="a" d="M9 17.5V19M17 17.5V19"/>` },
  calculator: { tags: 'math accounting numbers compute', anim: 'pop', svg: `
    <rect class="s" x="4.5" y="3" width="15" height="18" rx="2.5"/><rect class="a" x="7.5" y="6" width="9" height="3.5" rx="1"/>
    <circle class="f" cx="8.5" cy="13" r=".5"/><circle class="f" cx="12" cy="13" r=".5"/><circle class="f" cx="15.5" cy="13" r=".5"/><circle class="f" cx="8.5" cy="17" r=".5"/><circle class="f" cx="12" cy="17" r=".5"/><circle class="f" cx="15.5" cy="17" r=".5"/>` },
  gem: { tags: 'diamond jewel premium value', anim: 'tada', svg: `
    <path class="s" d="M6.5 4h11L21 9l-9 11.5L3 9z"/><path d="M3 9h18"/><path class="a" d="M9.5 4 8 9l4 11.5L16 9l-1.5-5"/>` },
  coins: { tags: 'money cash currency savings', anim: 'bounce', svg: `
    <circle class="s" cx="9" cy="9" r="6"/><circle class="k s" cx="15" cy="15" r="6"/><circle class="o a" cx="15" cy="15" r="3.5"/>` },
  scale: { tags: 'balance law justice weigh', anim: 'swing', svg: `
    <path d="M12 3.5v17"/><path d="M8 20.5h8"/><path d="M4.5 7h15"/><path class="s" d="m4.5 7-2.25 6.25h4.5zM19.5 7l-2.25 6.25h4.5z"/><path class="a" d="M2.25 13.25a2.25 2.25 0 0 0 4.5 0M17.25 13.25a2.25 2.25 0 0 0 4.5 0"/>` },
};
