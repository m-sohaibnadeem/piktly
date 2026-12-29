export const copy = (text: string) => navigator.clipboard.writeText(text);
export function save(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
/** Draw an SVG to a square PNG with a transparent background. */
export async function savePng(name: string, svg: string, px: number) {
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode();
  const c = Object.assign(document.createElement('canvas'), { width: px, height: px });
  c.getContext('2d')!.drawImage(img, 0, 0, px, px);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png'));
  if (blob) save(name, blob);
}
