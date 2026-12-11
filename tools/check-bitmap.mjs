// Checks js/bitmap.js (make test): packing as screen_bitmap reads it, the
// Lua it writes, reading code back, dithering.
import assert from 'node:assert/strict';
import { deviceLines, fitSize, luaCode, luaName, luaString, pack, parseCode, toPixels, unpack } from '../js/bitmap.js';

// achene's guide: a 5 × 5 play icon is "\x80\xE0\xF8\xE0\x80"
const play = [
    [1, 0, 0, 0, 0],
    [1, 1, 1, 0, 0],
    [1, 1, 1, 1, 1],
    [1, 1, 1, 0, 0],
    [1, 0, 0, 0, 0]
].flat();
const bytes = pack(play, 5, 5);
assert.equal(luaString(bytes), '"\\x80\\xE0\\xF8\\xE0\\x80"');
assert.deepEqual([...unpack(bytes, 5, 5)], play);

// rows are padded to whole bytes: 10 wide takes 2 a row
const wide = new Uint8Array(10 * 2);
wide[9] = 1; // row 0, last pixel
wide[10] = 1; // row 1, first
assert.deepEqual([...pack(wide, 10, 2)], [0x00, 0x40, 0x80, 0x00]);
assert.deepEqual([...unpack(pack(wide, 10, 2), 10, 2)], [...wide]);

// grey to pixels: light is lit, invert flips it, dithering keeps the average
assert.deepEqual([...toPixels([0, 100, 200, 255], 4, 1)], [0, 0, 1, 1]);
assert.deepEqual([...toPixels([0, 100, 200, 255], 4, 1, { invert: true })], [1, 1, 0, 0]);
const grey = new Array(64 * 64).fill(64);
const lit = toPixels(grey, 64, 64, { dither: true }).reduce((a, b) => a + b, 0);
assert.ok(Math.abs(lit / (64 * 64) - 64 / 255) < 0.02, `dithered 25% grey lit ${lit}`);

// code back to bytes, with its size
const code = luaCode(bytes, { name: 'PLAY', w: 5, h: 5, x: 3, y: 4 });
assert.match(code, /local PLAY = "\\x80/);
assert.match(code, /screen_bitmap\(3, 4, 5, 5, PLAY, 1\)/);
const back = parseCode(code);
assert.ok(back);
assert.deepEqual([...back.bytes], [...bytes]);
assert.equal(back.w, 5);
assert.equal(back.h, 5);
const c = parseCode('// 16x2\nconst unsigned char logo[] PROGMEM = { 0xff, 0x0, 0x81, 0x18 };');
assert.ok(c);
assert.deepEqual([...c.bytes], [0xff, 0x00, 0x81, 0x18]);
assert.equal(c.w, 16);
assert.equal(c.h, 2);
assert.equal(parseCode('nothing here'), null);

// a whole screen goes to the device in lines iii's REPL takes
const full = new Uint8Array(16 * 64).fill(0xaa);
const lines = deviceLines(full, { w: 128, h: 64 });
for (const l of lines) assert.ok(l.length < 512, `a line of ${l.length}`);
const sent = lines
    .slice(1, -1)
    .map((l) => parseCode(l)?.bytes.length ?? 0)
    .reduce((a, b) => a + b, 0);
assert.equal(sent, 1024);
assert.match(lines.at(-1) ?? '', /screen_bitmap\(0, 0, 128, 64, _gh_bm, 1\) screen_refresh\(\)/);

assert.deepEqual(fitSize(256, 64), { w: 128, h: 32 });
assert.deepEqual(fitSize(16, 16), { w: 16, h: 16 });
assert.equal(luaName('Play icon.png'), 'PLAY_ICON');
assert.equal(luaName('8bit.png'), 'IMG_8BIT');

console.log('bitmap: ok');
