// Generates the two PNG icons Teams requires in the app package, with no
// image-library dependency: a 192x192 full-color icon and a 32x32
// white-on-transparent outline icon.
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const outDir = join(dirname(fileURLToPath(import.meta.url)), "..", "appPackage");
mkdirSync(outDir, { recursive: true });

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = (crc ^ buf[i]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

/** pixels: (x, y) => [r, g, b, a] */
function png(size, pixels) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    const row = y * (size * 4 + 1);
    raw[row] = 0; // filter: none
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = pixels(x, y);
      raw.set([r, g, b, a], row + 1 + x * 4);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// Color icon: Teams-purple rounded square with a white "D" ring motif.
const COLOR = 192;
writeFileSync(
  join(outDir, "color.png"),
  png(COLOR, (x, y) => {
    const c = COLOR / 2;
    const dx = x - c, dy = y - c;
    const d = Math.sqrt(dx * dx + dy * dy);
    // rounded-square background
    const r = 28;
    const inX = Math.min(x, COLOR - 1 - x), inY = Math.min(y, COLOR - 1 - y);
    const corner = inX < r && inY < r && Math.hypot(r - inX, r - inY) > r;
    if (corner) return [0, 0, 0, 0];
    // white ring
    if (d > 48 && d < 66) return [255, 255, 255, 255];
    // white center dot
    if (d < 22) return [255, 255, 255, 255];
    return [98, 100, 167, 255]; // #6264A7
  })
);

// Outline icon: white ring + dot on transparent (Teams requirement).
const OUT = 32;
writeFileSync(
  join(outDir, "outline.png"),
  png(OUT, (x, y) => {
    const c = OUT / 2 - 0.5;
    const d = Math.hypot(x - c, y - c);
    if ((d > 8 && d < 11.5) || d < 3.5) return [255, 255, 255, 255];
    return [0, 0, 0, 0];
  })
);

console.log("Wrote appPackage/color.png and appPackage/outline.png");
