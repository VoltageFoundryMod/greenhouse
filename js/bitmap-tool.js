// The bitmap tool: an image (opened, dropped or pasted) or code (a Lua
// string, a GFX C array) to the screen_bitmap(...) code achene's scripts
// draw it with; its pixels can be edited by hand, or drawn from nothing.
// The app opens it in a modal (js/achene.js), with ways to put the code in
// the open script and to show the image on achene; bitmap.html opens it on
// its own. Logic in js/bitmap.js.

import {
    SCREEN_H,
    SCREEN_W,
    deviceLines,
    fitSize,
    luaCode,
    luaName,
    pack,
    parseCode,
    toPixels,
    unpack
} from './bitmap.js';

/**
 * @typedef {{
 *   insert?: (code: string) => boolean,
 *   show?: (lines: string[]) => Promise<void> | void,
 *   canShow?: () => boolean,
 *   close?: () => void
 * }} BitmapHooks
 */

const LIT = '#e8f1ff';
const DARK = '#0b0d10';
const GRID = '#2a3038';

/**
 * @param {string} tag
 * @param {string} [cls]
 * @param {string} [text]
 */
function el(tag, cls = '', text = '') {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
}

/**
 * A number input with its label.
 * @param {string} label
 * @param {number} value
 * @param {number} min
 * @param {number} max
 */
function numberField(label, value, min, max) {
    const wrap = el('label', 'bm-field');
    wrap.append(el('span', '', label));
    const input = /** @type {HTMLInputElement} */ (el('input'));
    input.type = 'number';
    input.min = String(min);
    input.max = String(max);
    input.value = String(value);
    wrap.append(input);
    return { wrap, input };
}

/** @param {string} label */
function checkField(label) {
    const wrap = el('label', 'bm-field bm-check');
    const input = /** @type {HTMLInputElement} */ (el('input'));
    input.type = 'checkbox';
    wrap.append(input, el('span', '', label));
    return { wrap, input };
}

export class BitmapTool {
    // the parts build() puts together
    wField = numberField('w', 16, 1, SCREEN_W);
    hField = numberField('h', 16, 1, SCREEN_H);
    xField = numberField('x', 0, -SCREEN_W, SCREEN_W - 1);
    yField = numberField('y', 0, -SCREEN_H, SCREEN_H - 1);
    keep = checkField('keep proportions');
    dither = checkField('dither');
    invert = checkField('invert');
    threshold = /** @type {HTMLInputElement} */ (el('input'));
    nameIn = /** @type {HTMLInputElement} */ (el('input'));
    /** @type {HTMLElement[]} the controls that only matter with an image */
    convertControls = [];
    canvas = /** @type {HTMLCanvasElement} */ (el('canvas', 'bm-canvas'));
    screen = /** @type {HTMLCanvasElement} */ (el('canvas', 'bm-screen'));
    code = /** @type {HTMLTextAreaElement} */ (el('textarea', 'bm-code'));
    sizeNote = el('span', 'bm-hint');
    status = el('span', 'bm-hint bm-status');
    root = el('div', 'bm-tool');

    /**
     * @param {HTMLElement} host where the tool draws itself
     * @param {BitmapHooks} [hooks]
     */
    constructor(host, hooks = {}) {
        this.hooks = hooks;
        this.w = 16;
        this.h = 16;
        /** @type {Uint8Array} 1 lit, w × h */
        this.pixels = new Uint8Array(this.w * this.h);
        /** @type {ImageBitmap | HTMLImageElement | null} the image the pixels come from */
        this.image = null;
        this.name = 'IMG';
        this.painting = -1; // the value a drag paints, -1 when not painting
        this.build(host);
        this.render();
    }

    /** @param {HTMLElement} host */
    build(host) {
        const root = this.root;
        root.tabIndex = -1;

        // where the image comes from
        const source = el('div', 'bm-row');
        const open = /** @type {HTMLButtonElement} */ (el('button', 'repl-action-btn', 'open image…'));
        open.type = 'button';
        const file = /** @type {HTMLInputElement} */ (el('input'));
        file.type = 'file';
        file.accept = 'image/*';
        file.hidden = true;
        open.addEventListener('click', () => file.click());
        file.addEventListener('change', () => {
            const f = file.files?.[0];
            if (f) this.loadFile(f);
            file.value = '';
        });
        const fromCode = /** @type {HTMLButtonElement} */ (el('button', 'repl-action-btn', 'from code…'));
        fromCode.type = 'button';
        const blank = /** @type {HTMLButtonElement} */ (el('button', 'repl-action-btn', 'blank'));
        blank.type = 'button';
        blank.title = 'start from nothing at this size, and draw';
        source.append(open, file, fromCode, blank, el('span', 'bm-hint', 'or drop or paste an image'));

        const codeBox = el('div', 'bm-codebox');
        codeBox.hidden = true;
        const codeIn = /** @type {HTMLTextAreaElement} */ (el('textarea', 'bm-code'));
        codeIn.placeholder =
            'paste a screen_bitmap(...) line, a Lua string of \\xNN, or a C array of 0xNN (Adafruit GFX converters)';
        codeIn.rows = 4;
        const read = /** @type {HTMLButtonElement} */ (el('button', 'repl-action-btn', 'read'));
        read.type = 'button';
        codeBox.append(codeIn, read);
        fromCode.addEventListener('click', () => {
            codeBox.hidden = !codeBox.hidden;
            if (!codeBox.hidden) codeIn.focus();
        });
        read.addEventListener('click', () => {
            if (this.loadCode(codeIn.value)) codeBox.hidden = true;
        });
        blank.addEventListener('click', () => {
            this.image = null;
            this.pixels = new Uint8Array(this.w * this.h);
            this.say('');
            this.render();
        });

        // size and conversion
        const settings = el('div', 'bm-row bm-settings');
        this.keep.input.checked = true;
        this.threshold.type = 'range';
        this.threshold.min = '1';
        this.threshold.max = '255';
        this.threshold.value = '128';
        const thr = el('label', 'bm-field');
        thr.append(el('span', '', 'threshold'), this.threshold);
        settings.append(this.wField.wrap, this.hField.wrap, this.keep.wrap, thr, this.dither.wrap, this.invert.wrap);
        this.convertControls = [thr, this.dither.wrap, this.invert.wrap];

        const resize = (/** @type {'w'|'h'} */ which) => {
            const wv = Math.max(1, Math.min(SCREEN_W, Math.round(Number(this.wField.input.value) || 1)));
            const hv = Math.max(1, Math.min(SCREEN_H, Math.round(Number(this.hField.input.value) || 1)));
            let w = wv;
            let h = hv;
            if (this.keep.input.checked && this.image) {
                const iw = this.image.width;
                const ih = this.image.height;
                if (which === 'w') h = Math.max(1, Math.min(SCREEN_H, Math.round((w * ih) / iw)));
                else w = Math.max(1, Math.min(SCREEN_W, Math.round((h * iw) / ih)));
            }
            this.setSize(w, h);
        };
        this.wField.input.addEventListener('change', () => resize('w'));
        this.hField.input.addEventListener('change', () => resize('h'));
        for (const input of [this.threshold, this.dither.input, this.invert.input]) {
            input.addEventListener('input', () => this.convert());
        }

        // the pixels, large, to draw on; and achene's screen with the image on it
        const views = el('div', 'bm-views');
        this.canvas.title = 'click or drag to draw; the first pixel decides lit or dark';
        this.screen.width = SCREEN_W * 2;
        this.screen.height = SCREEN_H * 2;
        this.screen.title = "achene's screen, with the image at x, y";
        const screenWrap = el('div', 'bm-screenwrap');
        const place = el('div', 'bm-row');
        const centre = /** @type {HTMLButtonElement} */ (el('button', 'repl-action-btn', 'centre'));
        centre.type = 'button';
        centre.addEventListener('click', () => {
            this.xField.input.value = String(Math.floor((SCREEN_W - this.w) / 2));
            this.yField.input.value = String(Math.floor((SCREEN_H - this.h) / 2));
            this.render();
        });
        for (const f of [this.xField, this.yField]) f.input.addEventListener('input', () => this.render());
        place.append(this.xField.wrap, this.yField.wrap, centre);
        screenWrap.append(this.screen, place);
        views.append(this.canvas, screenWrap);

        // the code
        const out = el('div', 'bm-out');
        const nameRow = el('div', 'bm-row');
        const nameLabel = el('label', 'bm-field');
        this.nameIn.value = this.name;
        this.nameIn.spellcheck = false;
        this.nameIn.addEventListener('input', () => {
            this.name = luaName(this.nameIn.value) || 'IMG';
            this.render();
        });
        nameLabel.append(el('span', '', 'name'), this.nameIn);
        nameRow.append(nameLabel, this.sizeNote);
        this.code.readOnly = true;
        this.code.rows = 5;
        this.code.spellcheck = false;
        const actions = el('div', 'bm-row');
        const copy = /** @type {HTMLButtonElement} */ (el('button', 'repl-action-btn', 'copy'));
        copy.type = 'button';
        copy.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(this.code.value);
                this.say('copied');
            } catch {
                this.code.select();
                this.say('select and copy it (the browser refused)');
            }
        });
        actions.append(copy);
        if (this.hooks.insert) {
            const insert = /** @type {HTMLButtonElement} */ (el('button', 'repl-action-btn', 'insert in script'));
            insert.type = 'button';
            insert.title = 'at the cursor in the file open in the editor';
            insert.addEventListener('click', () => {
                if (this.hooks.insert?.(this.code.value)) this.hooks.close?.();
                else this.say('open a script in the editor first');
            });
            actions.append(insert);
        }
        if (this.hooks.show) {
            const show = /** @type {HTMLButtonElement} */ (el('button', 'repl-action-btn', 'show on achene'));
            show.type = 'button';
            show.title = "draws it on achene's screen now (the script running may draw over it)";
            show.addEventListener('click', async () => {
                if (this.hooks.canShow && !this.hooks.canShow()) {
                    this.say('connect achene first');
                    return;
                }
                await this.hooks.show?.(deviceLines(this.bytes(), this.place()));
                this.say('sent');
            });
            actions.append(show);
        }
        actions.append(this.status);
        out.append(nameRow, this.code, actions);

        root.append(source, codeBox, settings, views, out);
        host.append(root);

        this.bindDrawing();
        // drop or paste an image (or code) anywhere on the tool
        root.addEventListener('dragover', (e) => {
            e.preventDefault();
            root.classList.add('bm-dragging');
        });
        root.addEventListener('dragleave', () => root.classList.remove('bm-dragging'));
        root.addEventListener('drop', (e) => {
            e.preventDefault();
            root.classList.remove('bm-dragging');
            const f = e.dataTransfer?.files?.[0];
            if (f) this.loadFile(f);
        });
        root.addEventListener('paste', (e) => {
            const target = /** @type {HTMLElement} */ (e.target);
            if (target === codeIn || target === this.nameIn || target.tagName === 'INPUT') return;
            const items = [...(e.clipboardData?.items ?? [])];
            const img = items.find((i) => i.type.startsWith('image/'))?.getAsFile();
            if (img) {
                e.preventDefault();
                this.loadFile(img);
                return;
            }
            const text = e.clipboardData?.getData('text');
            if (text && this.loadCode(text)) e.preventDefault();
        });
    }

    bindDrawing() {
        const at = (/** @type {PointerEvent} */ e) => {
            const r = this.canvas.getBoundingClientRect();
            const x = Math.floor(((e.clientX - r.left) / r.width) * this.w);
            const y = Math.floor(((e.clientY - r.top) / r.height) * this.h);
            return x >= 0 && y >= 0 && x < this.w && y < this.h ? y * this.w + x : -1;
        };
        this.canvas.addEventListener('pointerdown', (e) => {
            const i = at(e);
            if (i < 0) return;
            this.canvas.setPointerCapture(e.pointerId);
            this.painting = this.pixels[i] ? 0 : 1;
            this.pixels[i] = this.painting;
            this.render();
        });
        this.canvas.addEventListener('pointermove', (e) => {
            if (this.painting < 0) return;
            const i = at(e);
            if (i < 0 || this.pixels[i] === this.painting) return;
            this.pixels[i] = this.painting;
            this.render();
        });
        const stop = () => {
            this.painting = -1;
        };
        this.canvas.addEventListener('pointerup', stop);
        this.canvas.addEventListener('pointercancel', stop);
    }

    /** @param {string} text */
    say(text) {
        this.status.textContent = text;
    }

    place() {
        return {
            w: this.w,
            h: this.h,
            x: Math.round(Number(this.xField.input.value) || 0),
            y: Math.round(Number(this.yField.input.value) || 0)
        };
    }

    bytes() {
        return pack(this.pixels, this.w, this.h);
    }

    /**
     * A new size: the image converted again at it, or the drawing kept from
     * its top left corner.
     * @param {number} w
     * @param {number} h
     */
    setSize(w, h) {
        const old = this.pixels;
        const ow = this.w;
        const oh = this.h;
        this.w = w;
        this.h = h;
        this.wField.input.value = String(w);
        this.hField.input.value = String(h);
        if (this.image) {
            this.convert();
            return;
        }
        this.pixels = new Uint8Array(w * h);
        for (let y = 0; y < Math.min(h, oh); y++) {
            for (let x = 0; x < Math.min(w, ow); x++) this.pixels[y * w + x] = old[y * ow + x];
        }
        this.render();
    }

    /** @param {File} f */
    async loadFile(f) {
        if (!f.type.startsWith('image/')) {
            this.say(`${f.name} isn't an image`);
            return;
        }
        try {
            const img = await createImageBitmap(f);
            this.image = img;
            this.name = luaName(f.name);
            this.nameIn.value = this.name;
            // a transparent image is usually a dark shape: light it
            this.invert.input.checked = hasTransparency(img);
            const { w, h } = fitSize(img.width, img.height);
            this.w = w;
            this.h = h;
            this.wField.input.value = String(w);
            this.hField.input.value = String(h);
            this.say(`${f.name}: ${img.width} × ${img.height}`);
            this.convert();
        } catch (error) {
            this.say(`couldn't read ${f.name}: ${/** @type {Error} */ (error).message}`);
        }
    }

    /**
     * Bytes from code; false when there are none.
     * @param {string} text
     */
    loadCode(text) {
        const got = parseCode(text);
        if (!got) {
            this.say('no \\xNN or 0xNN bytes in that');
            return false;
        }
        let { w, h } = got;
        if (!w || !h || w > SCREEN_W || h > SCREEN_H) {
            // no size given: as wide as a row of 8, as tall as the bytes go
            w = Math.min(SCREEN_W, Number(this.wField.input.value) || 8);
            h = Math.max(1, Math.min(SCREEN_H, Math.floor(got.bytes.length / Math.ceil(w / 8))));
            this.say(`${got.bytes.length} bytes, no size given: read as ${w} × ${h}; set w and h`);
        } else {
            this.say(`${got.bytes.length} bytes, ${w} × ${h}`);
        }
        this.image = null;
        this.w = w;
        this.h = h;
        this.wField.input.value = String(w);
        this.hField.input.value = String(h);
        this.pixels = unpack(got.bytes, w, h);
        const name = text.match(/local\s+([A-Za-z_]\w*)\s*=/)?.[1];
        if (name) {
            this.name = name;
            this.nameIn.value = name;
        }
        this.render();
        return true;
    }

    /** the image at the current size and settings, to pixels */
    convert() {
        if (!this.image) {
            this.render();
            return;
        }
        const c = document.createElement('canvas');
        c.width = this.w;
        c.height = this.h;
        const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d', { willReadFrequently: true }));
        // transparent reads as white, so a dark shape on nothing stays a shape
        g.fillStyle = '#fff';
        g.fillRect(0, 0, this.w, this.h);
        // enlarging keeps pixel art crisp; shrinking averages
        g.imageSmoothingEnabled = this.w < this.image.width || this.h < this.image.height;
        g.imageSmoothingQuality = 'high';
        g.drawImage(this.image, 0, 0, this.w, this.h);
        const data = g.getImageData(0, 0, this.w, this.h).data;
        const grey = new Float32Array(this.w * this.h);
        for (let i = 0; i < grey.length; i++) {
            grey[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
        }
        this.pixels = toPixels(grey, this.w, this.h, {
            threshold: Number(this.threshold.value),
            dither: this.dither.input.checked,
            invert: this.invert.input.checked
        });
        this.render();
    }

    render() {
        for (const c of this.convertControls) c.classList.toggle('bm-off', !this.image);
        // the drawing, as large as fits, with a grid when the pixels are big
        const scale = Math.max(2, Math.min(24, Math.floor(Math.min(512 / this.w, 256 / this.h))));
        this.canvas.width = this.w * scale;
        this.canvas.height = this.h * scale;
        const g = /** @type {CanvasRenderingContext2D} */ (this.canvas.getContext('2d'));
        g.fillStyle = DARK;
        g.fillRect(0, 0, this.canvas.width, this.canvas.height);
        g.fillStyle = LIT;
        for (let y = 0; y < this.h; y++) {
            for (let x = 0; x < this.w; x++)
                if (this.pixels[y * this.w + x]) g.fillRect(x * scale, y * scale, scale, scale);
        }
        if (scale >= 6) {
            g.strokeStyle = GRID;
            g.lineWidth = 1;
            g.beginPath();
            for (let x = 1; x < this.w; x++) {
                g.moveTo(x * scale + 0.5, 0);
                g.lineTo(x * scale + 0.5, this.canvas.height);
            }
            for (let y = 1; y < this.h; y++) {
                g.moveTo(0, y * scale + 0.5);
                g.lineTo(this.canvas.width, y * scale + 0.5);
            }
            g.stroke();
        }

        // achene's screen, 2× (lit pixels drawn as the firmware does: c = 1)
        const p = this.place();
        const s = /** @type {CanvasRenderingContext2D} */ (this.screen.getContext('2d'));
        s.fillStyle = DARK;
        s.fillRect(0, 0, this.screen.width, this.screen.height);
        s.fillStyle = LIT;
        for (let y = 0; y < this.h; y++) {
            for (let x = 0; x < this.w; x++) {
                const sx = p.x + x;
                const sy = p.y + y;
                if (this.pixels[y * this.w + x] && sx >= 0 && sy >= 0 && sx < SCREEN_W && sy < SCREEN_H) {
                    s.fillRect(sx * 2, sy * 2, 2, 2);
                }
            }
        }

        const bytes = this.bytes();
        this.code.value = luaCode(bytes, { name: this.name, ...p });
        this.sizeNote.textContent = `${this.w} × ${this.h}, ${bytes.length} bytes`;
    }

    focus() {
        this.root.focus();
    }
}

/**
 * Whether an image has see-through pixels.
 * @param {ImageBitmap} img
 */
function hasTransparency(img) {
    const w = Math.min(img.width, 256);
    const h = Math.min(img.height, 256);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d', { willReadFrequently: true }));
    g.drawImage(img, 0, 0, w, h);
    const data = g.getImageData(0, 0, w, h).data;
    for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true;
    return false;
}
