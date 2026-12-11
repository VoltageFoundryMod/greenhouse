// The Lua API reference in docs/manual/API.md, made from the list the editor's
// autocomplete, hover help and offline reference use (js/iii-api.js), so the
// doc can't drift from greenhouse:
//
//   make manual-api                  (node tools/manual-api.mjs)
//   node tools/manual-api.mjs --check   (make test: fails if API.md is stale)
//
// Only the part between "<!-- api:begin -->" and "<!-- api:end -->" is
// written; the rest of docs/manual/API.md (protocol, versions, differences) is
// edited by hand.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { III_API } from '../js/iii-api.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.resolve(here, '../docs/manual/API.md');
const BEGIN = '<!-- api:begin -->';
const END = '<!-- api:end -->';

// one section per device, in this order, with where its calls exist
const SECTIONS = [
    [undefined, 'iii core', 'every iii device: stock monome grids and arc, parterre, achene and the virtual grid.'],
    ['grid', 'grid', "monome's grids on stock iii and parterre (any board), and the virtual grid."],
    ['arc', 'arc', "monome's arc on stock iii."],
    ['parterre', 'parterre', 'parterre firmware only (some only on one board family, as noted).'],
    [
        'extended',
        'parterre and achene',
        "what parterre and achene add to iii's core; stock monome devices don't have these."
    ],
    ['greenhouse', 'greenhouse tools', 'parterre and achene: the calls greenhouse itself relies on.'],
    ['achene', 'achene', 'achene firmware only.']
];

const esc = (s) => String(s).replace(/\|/g, '\\|');
const anchor = (s) =>
    s
        .toLowerCase()
        .replace(/[^a-z0-9 -]/g, '')
        .replace(/ /g, '-');

const lines = [];
const say = (...l) => lines.push(...l);

say(
    BEGIN,
    '',
    '<!-- Made by tools/manual-api.mjs from js/iii-api.js: edit the entries there, then run make manual-api. -->',
    ''
);

say('Sections: ' + SECTIONS.map(([, title]) => `[${title}](#${anchor(title)})`).join(' · '), '');

for (const [device, title, where] of SECTIONS) {
    const entries = III_API.filter((e) => e.device === device);
    if (!entries.length) continue;
    say(`### ${title}`, '', `*${where[0].toUpperCase()}${where.slice(1)}*`, '');
    /** @type {Map<string, typeof entries>} */
    const groups = new Map();
    for (const e of entries) groups.set(e.group, [...(groups.get(e.group) ?? []), e]);
    const titles = new Set(SECTIONS.map(([, t]) => t));
    for (const [group, items] of groups) {
        // a group named like its section needs no heading of its own; one named
        // like another section (parterre's grid-only gh_*) says so, which also
        // keeps that section's anchor free for the section
        if (group !== title) say(`#### ${titles.has(group) ? `${group}: ${title} only` : group}`, '');
        say('| call | what it does |', '| --- | --- |');
        for (const e of items) {
            const tag = e.kind === 'event' ? ' *(event: define it)*' : '';
            say(`| \`${esc(e.sig)}\`${tag} | ${esc(e.doc)} |`);
        }
        say('');
    }
}

say(END);

const current = fs.readFileSync(file, 'utf8');
// keep the file's line endings (a Windows checkout may have CRLF)
const generated = lines.join(current.includes('\r\n') ? '\r\n' : '\n');
const a = current.indexOf(BEGIN);
const b = current.indexOf(END);
if (a < 0 || b < a) {
    console.error(`${path.relative(process.cwd(), file)}: no ${BEGIN} ... ${END} markers`);
    process.exit(1);
}
const next = current.slice(0, a) + generated + current.slice(b + END.length);

if (process.argv.includes('--check')) {
    if (next !== current) {
        console.error('docs/manual/API.md is out of date with js/iii-api.js: run make manual-api');
        process.exit(1);
    }
    console.log(`docs/manual/API.md: up to date (${III_API.length} calls)`);
} else {
    fs.writeFileSync(file, next);
    console.log(`${path.relative(process.cwd(), file)}: ${III_API.length} calls`);
}
