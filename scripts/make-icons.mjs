// Generates extension/icons/icon-{16,32,48,128}.png using only Node's built-in modules.
// Design: rounded indigo→violet square with three white "text lines".
// Run: npm run icons
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'extension', 'icons');
mkdirSync(outDir, { recursive: true });

const FROM = [91, 92, 240];
const TO = [155, 92, 246];
// Matches the inline SVG logo (24-unit grid): lines at y = 8.6, 12, 15.4.
const BARS = [
  { x0: 7 / 24, x1: 17 / 24, y: 8.6 / 24 },
  { x0: 7 / 24, x1: 17 / 24, y: 12 / 24 },
  { x0: 7 / 24, x1: 12.6 / 24, y: 15.4 / 24 },
];
const BAR_HALF = 1.05 / 24;

function sdRoundRect(x, y, cx, cy, hw, hh, r) {
  const qx = Math.abs(x - cx) - hw + r;
  const qy = Math.abs(y - cy) - hh + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function sdCapsule(x, y, x0, x1, cy, r) {
  const px = Math.min(Math.max(x, x0), x1);
  return Math.hypot(x - px, y - cy) - r;
}

function render(size) {
  const SS = 5; // supersampling per axis
  const px = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let pxl = 0; pxl < size; pxl++) {
      let bg = 0, white = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = (pxl + (sx + 0.5) / SS) / size;
          const y = (py + (sy + 0.5) / SS) / size;
          if (sdRoundRect(x, y, 0.5, 0.5, 11 / 24, 11 / 24, 6.5 / 24) > 0) continue;
          bg++;
          if (BARS.some((b) => sdCapsule(x, y, b.x0, b.x1, b.y, BAR_HALF) <= 0)) white++;
        }
      }
      const i = (py * size + pxl) * 4;
      if (!bg) continue;
      const t = (pxl + py) / (2 * size);
      const base = FROM.map((c, k) => c + (TO[k] - c) * t);
      const w = white / bg;
      for (let k = 0; k < 3; k++) px[i + k] = Math.round(base[k] * (1 - w) + 255 * w);
      px[i + 3] = Math.round((bg / (SS * SS)) * 255);
    }
  }
  return px;
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function encodePng(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const size of [16, 32, 48, 128]) {
  writeFileSync(join(outDir, `icon-${size}.png`), encodePng(size, render(size)));
  console.log(`extension/icons/icon-${size}.png`);
}
