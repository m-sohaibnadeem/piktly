export const category = 'Buildings';
export default {
  factory: { tags: 'industry manufacturing plant production', anim: 'pop', svg: `
    <path class="s" d="M3 20.5V10l5 3V10l5 3V10l5 3V4.5h3v16z"/><path class="a" d="M7 17h2"/><path class="a" d="M12 17h2"/>` },
  hospital: { tags: 'medical clinic health emergency building', anim: 'pop', svg: `
    <path class="s" d="M5 20.5V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v14.5"/><path d="M3 20.5h18"/><path class="a" d="M12 7.5v5M9.5 10h5"/><path d="M10 20.5v-3.5h4v3.5"/>` },
  school: { tags: 'education building academy classroom', anim: 'pop', svg: `
    <path class="s" d="M3.5 20.5v-9L12 6l8.5 5.5v9z"/><path d="M12 6V3h3.5"/><path d="M2 20.5h20"/><path d="M10 20.5v-4a2 2 0 0 1 4 0v4"/><circle class="a" cx="12" cy="11.5" r="1.5"/>` },
  castle: { tags: 'fortress kingdom medieval palace', anim: 'pop', svg: `
    <path class="s" d="M3.5 20.5V4.5h3v2h2.75v-2h5.5v2h2.75v-2h3v16z"/><path d="M10 20.5V16a2 2 0 0 1 4 0v4.5"/><path class="a" d="M3.5 10.5h17"/>` },
  warehouse: { tags: 'storage depot logistics inventory', anim: 'pop', svg: `
    <path class="s" d="M3 20.5V8.5L12 4l9 4.5v12h-4v-8H7v8z"/><path class="a" d="M7 15.25h10M7 18h10"/>` },
  landmark: { tags: 'museum government columns bank classical', anim: 'pop', svg: `
    <path class="s" d="M3 9 12 4l9 5z"/><path d="M5.5 9v8.5"/><path d="M10 9v8.5"/><path d="M14 9v8.5"/><path d="M18.5 9v8.5"/><path d="M3 20.5h18"/>` },
  hotel: { tags: 'stay travel lodging accommodation', anim: 'pop', svg: `
    <rect class="s" x="4" y="3" width="16" height="17.5" rx="2"/><path d="M2.5 20.5h19"/><path class="a" d="M9.5 7v6.5M14.5 7v6.5M9.5 10.25h5"/><path d="M10.5 20.5v-3h3v3"/>` },
  'house-chimney': { tags: 'home residence building cottage', anim: 'bounce', svg: `
    <path class="s" d="M4 10.25 12 4l8 6.25V19a1.5 1.5 0 0 1-1.5 1.5H5.5A1.5 1.5 0 0 1 4 19z"/><path d="M16 7.1V3.5h2.5v5.55"/><path class="a" d="M10 20.5v-5a2 2 0 0 1 4 0v5"/>` },
  church: { tags: 'chapel religion worship building', anim: 'pop', svg: `
    <path d="M12 2.5V7M10.25 4.25h3.5"/><path class="s" d="M7.5 20.5V11L12 7l4.5 4v9.5z"/><path class="s" d="M3.5 20.5v-6l4-2.5v8.5zM20.5 20.5v-6l-4-2.5v8.5z"/><path d="M2.5 20.5h19"/><path class="a" d="M10.5 20.5V17a1.5 1.5 0 0 1 3 0v3.5"/>` },
};
