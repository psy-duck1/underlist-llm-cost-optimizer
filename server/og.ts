import { unzlibSync, zlibSync } from 'fflate';
import { money } from '../src/engine';
import art from './og-art.json';

export const imageWidth = 1200;
export const imageHeight = 630;
const base = unzlibSync(Uint8Array.from(atob(art.base), char => char.charCodeAt(0)));
const glyphs = new Map(Object.entries(art.glyphs).map(([char, glyph]) => [
  char, { width: glyph.width, pixels: unzlibSync(Uint8Array.from(atob(glyph.data), byte => byte.charCodeAt(0))) },
]));
const palette = Uint8Array.from(art.palette.flat());

const crcTable = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value >>> 0;
});

function chunk(type: string, data: Uint8Array) {
  const bytes = new Uint8Array(data.length + 12);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, data.length);
  bytes.set(new TextEncoder().encode(type), 4);
  bytes.set(data, 8);
  let crc = 0xffffffff;
  for (const byte of bytes.subarray(4, 8 + data.length)) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
  view.setUint32(8 + data.length, (crc ^ 0xffffffff) >>> 0);
  return bytes;
}

export function shareImage(annual: number): ArrayBuffer {
  const pixels = new Uint8Array(base);
  const amount = money(annual);
  const nativeWidth = [...amount].reduce((sum, char) => sum + (glyphs.get(char)?.width ?? 0), 0);
  const scale = Math.min(1, 800 / Math.max(nativeWidth, 1));
  let cursor = 62;
  for (const char of amount) {
    const glyph = glyphs.get(char);
    if (!glyph) continue;
    const width = Math.max(1, Math.floor(glyph.width * scale));
    for (let y = 0; y < 125; y++) {
      for (let x = 0; x < width; x++) {
        const shade = Math.round(glyph.pixels[y * glyph.width + Math.floor(x / scale)] * 15 / 255);
        if (shade > 0) pixels[(215 + y) * imageWidth + cursor + x] = shade + 7;
      }
    }
    cursor += width;
  }
  // Indexed-color PNG, with unfiltered rows. The grid compresses well at level 1.
  const rows = new Uint8Array((imageWidth + 1) * imageHeight);
  for (let y = 0; y < imageHeight; y++) {
    rows.set(pixels.subarray(y * imageWidth, (y + 1) * imageWidth), y * (imageWidth + 1) + 1);
  }
  const header = new Uint8Array(13);
  const attributes = new DataView(header.buffer);
  attributes.setUint32(0, imageWidth);
  attributes.setUint32(4, imageHeight);
  header.set([8, 3], 8);
  const parts = [Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10), chunk('IHDR', header),
    chunk('PLTE', palette), chunk('IDAT', zlibSync(rows, { level: 1 })), chunk('IEND', new Uint8Array())];
  const png = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    png.set(part, offset);
    offset += part.length;
  }
  return png.buffer;
}
