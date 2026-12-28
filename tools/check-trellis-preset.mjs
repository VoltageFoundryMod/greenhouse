// Checks js/trellis-preset.js against presets trellis itself saved (in
// achene's PC simulator): each one read and written back must come out
// byte for byte, and edits must land where trellis would read them.
//
//   node tools/check-trellis-preset.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
    CFG_FIELDS,
    CHANCE_TOP,
    chanceName,
    defaultSlot,
    emptyPreset,
    laneAt,
    newTrack,
    parseLuaValue,
    parseCfg,
    parseChance,
    parsePreset,
    patternOf,
    serializeCfg,
    serializePreset,
    setLane,
    setMod,
    switchPattern
} from '../js/trellis-preset.js';

const here = path.dirname(fileURLToPath(import.meta.url));
let failed = 0;
const check = (/** @type {string} */ name, /** @type {boolean} */ ok, /** @type {any} */ info = '') => {
    if (!ok) failed++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ` -> ${info}`}`);
};

// a preset trellis 1.7.0 saved (and 1.22.0 again, with the tracks' ports): tracks, patterns, scenes, song, assign
const fixture = fs.readFileSync(path.join(here, 'trellis-preset-fixture.lua'), 'utf8');
const p = parsePreset(fixture);
const back = serializePreset(p);
if (back !== fixture) {
    const a = fixture.split('\n'), b = back.split('\n'); // prettier-ignore
    const k = a.findIndex((l, j) => l !== b[j]);
    check('the fixture comes back byte for byte', false, `line ${k + 1}:\n  ${a[k]}\n  ${b[k]}`);
} else check('the fixture comes back byte for byte', true);

check('a named slot', p.slots[1].name === 'cut', p.slots[1].name);
check('an LFO on E5', p.slots[0].mod === 'lfo' && p.slots[0].lwave === 'ramp', p.slots[0].mod);
check('C is a melodic track on P2', p.tracks[3]?.kind === 'melodic' && p.tracks[3].pat === 2);
check('its P1 kept, step 1 on', p.tracks[3] && laneAt(p.tracks[3].pats[1], 'on', 1) === 1);
check('a song of two scenes', p.song.length === 2 && p.song[1][1] === 8, JSON.stringify(p.song));
check('scene 1: C on pattern 2', p.scenes[1]?.pat[2] === 2);

// one with encoders turned: their places are floats, written as Lua's %.5g
const fixture2 = fs.readFileSync(path.join(here, 'trellis-preset-fixture-2.lua'), 'utf8');
check('turned encoders come back byte for byte', serializePreset(parsePreset(fixture2)) === fixture2);

// an empty preset reads back as one
const empty = serializePreset(emptyPreset());
check('an empty preset round trips', serializePreset(parsePreset(empty)) === empty);

// edits
const e = parsePreset(fixture);
e.names[0] = 'synth "lead"';
e.slots[8].ecc = 74;
e.slots[8].lrate = 0.3;
e.tracks[2] = newTrack(2);
e.tracks[2].kind = 'drums';
setLane(e.tracks[2], 'd1', 1, 128 + 100);
setLane(e.tracks[3], 'on', 2, 0); // its only step on, off: the lane is as it starts
const text = serializePreset(e);
const r = parsePreset(text);
check('a name with quotes survives', r.names[0] === 'synth "lead"', r.names[0]);
check('B1 sends cc74', r.slots[8].ecc === 74);
check('a float written as trellis does', text.includes(',0.3,'), '');
check('a new drums track with a hit', r.tracks[2]?.kind === 'drums' && laneAt(r.tracks[2], 'd1', 1) === 228);
check('a lane back to its start is left out', !('on' in r.tracks[3].lanes));

// patterns: a look at an empty one writes nothing; switching keeps both
const q = parsePreset(fixture);
patternOf(q.tracks[3], 5);
check('an empty pattern looked at is left out', serializePreset(q) === fixture);
switchPattern(q.tracks[3], 1);
const q2 = parsePreset(serializePreset(q));
check(
    'switched to P1: its step 1 plays, P2 kept',
    q2.tracks[3].pat === 1 && laneAt(q2.tracks[3], 'on', 1) === 1 && laneAt(q2.tracks[3].pats[2], 'on', 2) === 1
);

// 16 scenes (trellis 1.10.0): S12 and a song entry of S16 survive
const sc = parsePreset(fixture);
sc.scenes[12] = { pat: [0, 0, 1, 0, 1, 0, 0, 0], mute: [0, 0, 0, 0, 1, 0, 0, 0] };
sc.song.push([16, 3]);
const sc2 = parsePreset(serializePreset(sc));
check('S12 kept', sc2.scenes[12]?.mute[4] === 1, JSON.stringify(sc2.scenes[12]));
check('a song entry of S16 kept', sc2.song.at(-1)?.[0] === 16, JSON.stringify(sc2.song));

// following a bank and notes to the arp (trellis 1.16.0) survive; an older kf of 1 stays the keys
const fa = parsePreset(fixture);
fa.tracks[3].kf = 2;
fa.tracks[3].to = 'arp';
const fa2 = parsePreset(serializePreset(fa));
check('follow bank A and notes to the arp kept', fa2.tracks[3].kf === 2 && fa2.tracks[3].to === 'arp');
check('a bad to is out', parsePreset('return {tracks = {[1] = {kind = "melodic", to = "x"}}}').tracks[1].to === 'out');

// a slot's lo and hi, key glide and key ext CC (trellis 1.17.0) survive; an older preset gets the defaults
const lh = parsePreset(fixture);
Object.assign(lh.slots[0], { mod: 'lfo', lwave: 'perlin', mlo: 25, mhi: 75, kglide: 0.5, kxc: 64 });
const lh2 = parsePreset(serializePreset(lh)).slots[0];
check(
    'perlin, lo, hi, glide and key ext cc kept',
    lh2.lwave === 'perlin' && lh2.mlo === 25 && lh2.mhi === 75 && lh2.kglide === 0.5 && lh2.kxc === 64
);
const oldSlot = parsePreset('return {slots = {{"cc", 1, 16}}}').slots[0];
check(
    'before 1.17.0: lo 0, hi 100, no glide, no ext cc',
    oldSlot.mlo === 0 && oldSlot.mhi === 100 && oldSlot.kglide === 0 && oldSlot.kxc === -1
);

// mod takes the key and gives it back (trellis 1.26.0), the old type saved meanwhile
const ms = defaultSlot(1, 1);
Object.assign(ms, { ktype: 'note', kmode: 'tog' });
setMod(ms, 'lfo');
const ms2 = parsePreset(serializePreset({ ...emptyPreset(), slots: [ms] })).slots[0];
check('mod on: a mod key, its note kept', ms2.ktype === 'mod' && ms2.kpt === 'note' && ms2.kpm === 'tog');
setMod(ms2, 'off');
check('mod off: a toggled note key again', ms2.ktype === 'note' && ms2.kmode === 'tog' && ms2.kpt === 'cc');
const own = defaultSlot(1, 1);
setMod(own, 'motion');
own.ktype = 'prog';
setMod(own, 'off');
check('a type given meanwhile is kept', own.ktype === 'prog' && own.mod === 'off');

// Lua literal details
const v = parseLuaValue('return {1, 2.5, -3, "a\\"b\\\\c\\n", x = true, ["y z"] = {}, [3] = nil} -- end');
check('Lua literals', v[1] === 1 && v[2] === 2.5 && v[3] === null && v[4] === 'a"b\\c\n' && v.x === true);
check(
    'an older slot: missing fields take their defaults',
    parsePreset('return {slots = {{"cc", 1, 99}}}').slots[0].kvel === defaultSlot(1, 1).kvel
);

// trellis.cfg, as trellis wrote it in the simulator (trellis 1.22.0; accel
// from 1.27.0)
const cfgText = fs.readFileSync(path.join(here, 'trellis-cfg-fixture.cfg'), 'utf8');
const cfg = parseCfg(cfgText);
check('trellis.cfg comes back byte for byte', serializeCfg(cfg) === cfgText, serializeCfg(cfg));
check('its split and keys', cfg.split === 60 && cfg.klo === 'follow' && cfg.khi === 'ch 2' && cfg.preset === null);
check(
    'its ports: the clock from and to USB, the arp to TRS, listening to USB',
    cfg.src === 'usb' && cfg.out === 2 && cfg.aport === 'trs' && cfg.listen === 'usb' && cfg.stopped === 'hold'
);
check('encoder acceleration off', cfg.accel === 0);
const old = parseCfg('{preset = 2, bpm = 500, src = "int", ain = 0, saver = 7}');
check(
    'an older one: defaults, ranges, its arp in off sends notes nowhere',
    old.preset === 2 &&
        old.bpm === 300 &&
        old.saver === 5 &&
        old.klo === 'off' &&
        old.khi === 'off' &&
        old.agate === 50 &&
        old.accel === 1
);
check(
    'every setting has a default',
    CFG_FIELDS.every((f) => f[1] !== undefined)
);

// trig conditions past 100 in the chance lanes, as trellis numbers them (Q.CONDS)
check('conditions: 1:2 is 101, 8:8 is 135', chanceName(101) === '1:2' && chanceName(135) === '8:8');
check('then 1st and !1st, the top', chanceName(136) === '1st' && chanceName(137) === '!1st' && CHANCE_TOP === 137);
check('chances keep their %', chanceName(50) === '50%' && parseChance('50') === 50 && parseChance('75%') === 75);
check(
    'every name reads back as its number',
    Array.from({ length: CHANCE_TOP + 1 }, (_, v) => v).every((v) => parseChance(chanceName(v)) === v)
);
check('nonsense is refused', parseChance('9:9') === null && parseChance('lots') === null);

if (failed) {
    console.error(`${failed} failed`);
    process.exit(1);
}
console.log('all ok');
