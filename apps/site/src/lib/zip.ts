// A small ZIP writer: files are stored uncompressed, which every unzip tool reads.
const TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  return c >>> 0;
});
const crc32 = (b: Uint8Array) => {
  let c = ~0;
  for (const x of b) c = TABLE[(c ^ x) & 255] ^ (c >>> 8);
  return ~c >>> 0;
};

/** Header fields as [byte length, value] pairs, little-endian. */
function fields(...list: [number, number][]) {
  const out = new Uint8Array(list.reduce((n, [l]) => n + l, 0));
  const v = new DataView(out.buffer);
  let o = 0;
  for (const [l, x] of list) {
    if (l === 2) v.setUint16(o, x, true);
    else v.setUint32(o, x, true);
    o += l;
  }
  return out;
}

export function zip(files: [name: string, text: string][]): Blob {
  const enc = new TextEncoder();
  const d = new Date();
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  const body: Uint8Array[] = [];
  const index: Uint8Array[] = [];
  let at = 0;
  let indexSize = 0;
  for (const [name, text] of files) {
    const n = enc.encode(name);
    const data = enc.encode(text);
    const common: [number, number][] = [
      [2, 20],
      [2, 0x800],
      [2, 0],
      [2, time],
      [2, date],
      [4, crc32(data)],
      [4, data.length],
      [4, data.length],
      [2, n.length],
      [2, 0],
    ];
    const local = fields([4, 0x04034b50], ...common);
    const central = fields([4, 0x02014b50], [2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]);
    body.push(local, n, data);
    index.push(central, n);
    at += local.length + n.length + data.length;
    indexSize += central.length + n.length;
  }
  const end = fields(
    [4, 0x06054b50],
    [2, 0],
    [2, 0],
    [2, files.length],
    [2, files.length],
    [4, indexSize],
    [4, at],
    [2, 0],
  );
  return new Blob([...body, ...index, end] as BlobPart[], { type: 'application/zip' });
}
