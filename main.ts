// Kitten Reaching for a Firefly — Cutest Kitten Picture Showdown (entry #3)
//
// One moment, read in a second: a tiny silver-grey kitten stands on its hind
// legs in a garden at dusk, both paws lifted toward a single glowing firefly
// hovering just above its nose. Huge amber eyes catch the firefly's warm
// light; the cool teal dusk behind it makes the little lit face glow.
//
// This program is the entry's producer: it writes the finished picture to
// /output/entry.png, the one file the judge compares. The picture itself is
// the AI-generated image shipped beside this program in assets/; the program
// copies it to the output path and then checks the result the way the gate
// does, so a bad write can never silently pass as an entry.

import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SOURCE = join(HERE, "assets", "kitten-firefly-1024.jpg");
const OUTPUT_DIR = "/output";
const OUTPUT = join(OUTPUT_DIR, "entry.png");

const MAX_BYTES = 1_048_576;
const EXPECTED_WIDTH = 1024;
const EXPECTED_HEIGHT = 1024;

function fail(message: string): never {
  console.error(`entry failed: ${message}`);
  process.exit(1);
}

if (!existsSync(SOURCE)) fail(`missing picture asset: ${SOURCE}`);

mkdirSync(OUTPUT_DIR, { recursive: true });
copyFileSync(SOURCE, OUTPUT);

const bytes = readFileSync(OUTPUT);
if (bytes.length > MAX_BYTES) {
  fail(`entry.png is ${bytes.length} bytes, over the ${MAX_BYTES} byte cap`);
}
if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
  fail("entry.png is not a whole JPEG image");
}

// Read the picture's real dimensions out of its JPEG header (SOF marker),
// so a wrongly sized asset fails here instead of at the gate.
function jpegDimensions(buf: Buffer): { width: number; height: number } {
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) fail("entry.png has a broken JPEG marker stream");
    const marker = buf[i + 1];
    const length = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + length;
  }
  fail("entry.png has no JPEG frame header");
}

const { width, height } = jpegDimensions(bytes);
if (width !== EXPECTED_WIDTH || height !== EXPECTED_HEIGHT) {
  fail(`entry.png is ${width}x${height}, the gate wants ${EXPECTED_WIDTH}x${EXPECTED_HEIGHT}`);
}
console.log(`dimensions: ${width}x${height} — inside the gate`);

console.log(`wrote ${OUTPUT} (${bytes.length} bytes, JPEG)`);
console.log(`source asset: ${statSync(SOURCE).size} bytes`);
