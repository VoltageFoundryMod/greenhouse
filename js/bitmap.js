// 1-bit images for achene's screen_bitmap(x, y, w, h, bits, c): an image's
// grey levels to lit pixels (a threshold, or Floyd–Steinberg dithering),
// packed as screen_bitmap and Adafruit GFX's drawBitmap read them (row by
// row, most significant bit first, each row padded to whole bytes), and
// written as Lua. Also reads bytes back from code: a Lua string of \xNN
// escapes, or a C array of 0xNN (what GFX's image converters give).
// No DOM here, so tools/check-bitmap.mjs runs it in node.

/** achene's screen */
export const SCREEN_W = 128;
export const SCREEN_H = 64;
/** iii's REPL takes lines shorter than this */
const LINE_MAX = 500;

/**
 * Grey levels (0 black - 255 white, w × h) to pixels (1 lit), lit where
 * the image is light, or dark with invert.
 * @param {ArrayLike<number>} grey
 * @param {number} w
 * @param {number} h
 * @param {{ threshold?: number, dither?: boolean, invert?: boolean }} [opts]
 * @returns {Uint8Array}
 */
export function toPixels(grey, w, h, opts = {}) {
    const threshold = opts.threshold ?? 128;
    const out = new Uint8Array(w * h);
    const v = Float32Array.from(grey, (g) => (opts.invert ? 255 - g : g));
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const i = y * w + x;
            const lit = v[i] >= threshold ? 1 : 0;
            out[i] = lit;
            if (!opts.dither) continue;
            // the rounding error goes on to the pixels not yet decided
            const err = v[i] - (lit ? 255 : 0);
            if (x + 1 < w) v[i + 1] += (err * 7) / 16;
            if (y + 1 < h) {
                if (x > 0) v[i + w - 1] += (err * 3) / 16;
                v[i + w] += (err * 5) / 16;
                if (x + 1 < w) v[i + w + 1] += err / 16;
            }
        }
    }
    return out;
}

/** bytes a row takes */
export const rowBytes = (/** @type {number} */ w) => Math.ceil(w / 8);

/**
 * Pixels to screen_bitmap's bytes.
 * @param {ArrayLike<number>} pixels w × h, 1 lit
 * @param {number} w
 * @param {number} h
 */
export function pack(pixels, w, h) {
    const rb = rowBytes(w);
    const bytes = new Uint8Array(rb * h);
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            if (pixels[y * w + x]) bytes[y * rb + (x >> 3)] |= 0x80 >> (x & 7);
        }
    }
    return bytes;
}

/**
 * screen_bitmap's bytes to pixels; missing bytes read as dark.
 * @param {ArrayLike<number>} bytes
 * @param {number} w
 * @param {number} h
 */
export function unpack(bytes, w, h) {
    const rb = rowBytes(w);
    const pixels = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            pixels[y * w + x] = ((bytes[y * rb + (x >> 3)] ?? 0) >> (7 - (x & 7))) & 1;
        }
    }
    return pixels;
}

/**
 * The bytes as a Lua string literal of \xNN escapes.
 * @param {ArrayLike<number>} bytes
 */
export function luaString(bytes) {
    let s = '"';
    for (let i = 0; i < bytes.length; i++) s += '\\x' + bytes[i].toString(16).toUpperCase().padStart(2, '0');
    return s + '"';
}

/** a Lua name made from a file name: "Play icon.png" -> PLAY_ICON */
export function luaName(/** @type {string} */ fileName) {
    const base = fileName
        .replace(/\.[^.]*$/, '')
        .replace(/[^A-Za-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .toUpperCase();
    return /^[A-Z_]/.test(base) ? base : `IMG${base ? '_' + base : ''}`;
}

/**
 * The code to paste into a script: the image as a string, then the call.
 * @param {ArrayLike<number>} bytes
 * @param {{ name: string, w: number, h: number, x?: number, y?: number }} img
 */
export function luaCode(bytes, img) {
    const name = img.name || 'IMG';
    return (
        `-- ${img.w} × ${img.h}, for screen_bitmap (made in greenhouse)\n` +
        `local ${name} = ${luaString(bytes)}\n` +
        `screen_bitmap(${img.x ?? 0}, ${img.y ?? 0}, ${img.w}, ${img.h}, ${name}, 1)\n`
    );
}

/**
 * Lines that draw the image on achene from the REPL, each under iii's line
 * limit: the string is built in a global over several lines, then drawn.
 * @param {ArrayLike<number>} bytes
 * @param {{ w: number, h: number, x?: number, y?: number }} img
 * @returns {string[]}
 */
export function deviceLines(bytes, img) {
    const lines = ['_gh_bm = ""'];
    const per = Math.floor((LINE_MAX - 40) / 4);
    for (let i = 0; i < bytes.length; i += per) {
        lines.push(`_gh_bm = _gh_bm .. ${luaString(Array.prototype.slice.call(bytes, i, i + per))}`);
    }
    lines.push(
        `screen_clear() screen_bitmap(${img.x ?? 0}, ${img.y ?? 0}, ${img.w}, ${img.h}, _gh_bm, 1) screen_refresh() _gh_bm = nil`
    );
    return lines;
}

/**
 * Bytes written in code: \xNN escapes (a Lua string) or 0xNN numbers (a C
 * array), and a size if the code gives one (screen_bitmap(x, y, w, h, ...),
 * or a comment "w × h" / "WxH").
 * @param {string} text
 * @returns {{ bytes: Uint8Array, w?: number, h?: number } | null}
 */
export function parseCode(text) {
    /** @type {number[]} */
    let bytes = [];
    const esc = [...text.matchAll(/\\x([0-9a-fA-F]{2})/g)];
    if (esc.length) bytes = esc.map((m) => parseInt(m[1], 16));
    else bytes = [...text.matchAll(/0x([0-9a-fA-F]{1,2})\b/g)].map((m) => parseInt(m[1], 16));
    if (!bytes.length) return null;
    /** @type {{ bytes: Uint8Array, w?: number, h?: number }} */
    const out = { bytes: Uint8Array.from(bytes) };
    const call = text.match(/screen_bitmap\s*\(\s*[^,]+,\s*[^,]+,\s*(\d+)\s*,\s*(\d+)/);
    const size = call || text.match(/(\d+)\s*[x×X]\s*(\d+)/);
    if (size) {
        out.w = Number(size[1]);
        out.h = Number(size[2]);
    }
    return out;
}

/**
 * A size that fits the screen, keeping an image's proportions.
 * @param {number} w
 * @param {number} h
 * @param {number} [maxW]
 * @param {number} [maxH]
 */
export function fitSize(w, h, maxW = SCREEN_W, maxH = SCREEN_H) {
    const k = Math.min(1, maxW / w, maxH / h);
    return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}
