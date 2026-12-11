# AGENTS.md: greenhouse

Context for anyone (agent or human) working here. Read `README.md` first.

## What this is

**greenhouse** (by Voltage Foundry Modular; was diii until November 2026): a fork of monome's
[web-diii](https://github.com/monome/web-diii), the browser app that talks to iii devices over
Web Serial (REPL, files, editor). This fork adds **device views** for devices whose firmware
supports them and **graft**, the patch editor; published at https://greenhouse.vfmod.com
(diii.vfmod.com redirects there). Owner: Carlos de Paula.

The rename covers what people see (title, header, welcome page, manifest, messages, docs, the
`-- graft patch:` header of saved patches). Internal names stay on purpose: `diii.js` and
`diiiApp`, the `__webdiii_*` markers in device output and the `webdiii.` localStorage keys
(renaming them would lose saved settings and patches for nothing anyone sees). Say
"greenhouse" and "graft" in new text.

Devices and their firmware repos:

- **parterre**, called Open Grid Controller until November 2026 (`github.com/VoltageFoundryMod/parterre`, locally
  `../parterre`): the virtual grid (`js/grid.js`), firmware updates
  (`js/firmware.js`, from that repo's GitHub releases: versions `parterre-X.Y.Z`, `og-X.Y.Z`
  before 0.4), greenhouse's tools `gh_*` (achene has them too; `og_*` until parterre 0.4 and achene
  0.0.6, no longer called) and parterre's own `pt_*`.
- **achene** (locally `../achene`, not published yet): a MIDI controller with 12 encoders, 16
  RGB keys and a 128×64 OLED. Its view: `js/achene.js` (the app side: detection, drawer,
  mirror, sending), `js/achene-panel.js` (the panel, no serial; also runs in
  `tools/achene-preview.html` with recorded frames from `tools/achene-fixture.txt`),
  `js/oled.js` (the OLED renderer, ported from ForgeSeries' VCV Rack display) and
  `achene.css`. Positions come from `js/achene-layout.js`, generated from achene's
  `hardware/layout.json` by `make achene-layout` (`tools/achene-layout.mjs`). The firmware
  streams `^^achled(<rrggbb per key>)` and `^^achscr(<page>,<256 hex>)` with
  `ach_mirror(true)` and takes `ach_enc` / `ach_enc_key` / `ach_key` calls
  (`../achene/docs/DESIGN.md` §9.5). Lines sent to the device must stay under 512 characters,
  iii's line buffer.

Until November 2026 this lived in Open-Grid-Controller as a git subtree at `diii/`; it was
split out with its history.

## How it's built

- **No build step**: the browser loads the files as they are. `diii.js` is the app class;
  features are mixins in `js/` (native ES modules). `index.html`, `style.css`, `refresh.css`.
- `make help` lists the tasks: `make serve`, `make test` (format check + type check),
  `make format`, `make dist`, `make vendor`, `make upstream`. They only call node, npm and git.
- `package.json` only holds development tools (Prettier, TypeScript, esbuild) and the code
  editor, which `npm run vendor` bundles into the committed `vendor/`.
- `node tools/serve.mjs [port] [--watch]` serves it on localhost (Web Serial needs localhost or
  HTTPS); `--watch` (what `make serve` uses) reloads pages on edits and swaps in a service worker
  that caches nothing;
  `node tools/dist.mjs` copies the site into `dist/` and stamps the service worker's cache name
  with the commit, which is what `.github/workflows/pages.yml` publishes on every push to `main`.
- `npm run check` type-checks the standalone modules listed in `tsconfig.json`.
- On Windows, `make serve`'s `--watch` can reload the page when files are only read (NTFS
  last-access updates show up as changes), for example when graft fetches `lua/blocks*.lua`.
  To test something that loads files after start-up, use `node tools/serve.mjs` without `--watch`.

## Patch editor

`js/patch.js` (the drawer, live sending), `js/patch-blocks.js` (the blocks as data, Lua
generation, `buildRuntime`), `lua/blocks*.lua` (the runtime's source, in `--@part name needs a b`
parts; greenhouse joins those a patch uses), `patch.css`, Drawflow in `vendor/` (bundled by `npm run
vendor`). A block exists twice, in `patch-blocks.js` and as a `B.type` (or screen `widget`) in a
part of its own: keep them in step, keep each part's `needs` right (every part uses only the
core's and its needs' locals), and bump `RUNTIME_VERSION` and `B.version` together when the
runtime changes. `tools/patch-preview.html` runs the drawer without a device. Design:
`docs/VISUAL-EDITOR.md`; plans: `docs/ROADMAP.md`.

## Device views

- A view **detects its device** with a Lua probe (e.g. `print(gh_mirror ~= nil and ...)`) and
  stays hidden otherwise; stock iii devices must keep working.
- Views talk to the firmware only through the serial protocol: Lua calls in, `^^name(...)`
  lines out. Nothing is shared at build time with the firmware repos, so document every
  message on both sides: here in `docs/manual/API.md` (its protocol and probe tables).

## The Lua API reference

**Docs are published at vfmod.com/greenhouse/.** `docs/manual/` holds what readers get:
the manual (`Manual.md`), graft's blocks (`Blocks.md`) and the Lua API reference (`API.md`),
with their pictures in `docs/manual/images/`. VFM-Website's sync turns them into pages and
builds their PDFs with its shared builder (`tools/docs/pdf.mjs`); `docs/manual/books.mjs` says
which file becomes which PDF. Nothing here commits a PDF. Link between these files by name
(`API.md#x`); the site rewrites that to its page. achene's and parterre's printed manuals
include `Manual.md` (`<!-- include: -->`), so keep its `<!-- if: grid -->` / `<!-- if: achene -->`
marks around what only one device has.

`docs/manual/API.md` documents every Lua call on the devices greenhouse supports (stock iii, grid,
arc, parterre's `pt_*`, greenhouse's `gh_*`, achene's), how parterre and achene differ from
stock iii, and the serial protocol. Its reference section is generated from `js/iii-api.js`
(the list behind autocomplete, hover help and the offline reference) by `make manual-api`
(`tools/manual-api.mjs`, between the `<!-- api:begin/end -->` markers); `make test` fails
while it's stale. When a firmware adds or changes a Lua call, update its entry in
`js/iii-api.js` from the firmware source (`device_lib[]` and the `help()` text in
`../parterre/firmware/src/main.c`, `../achene/firmware/src/main.c`; iii's own in
`../parterre/third_party/iii/vm.c` and `lua/lib.lua`), then run `make manual-api`. The rest
of the file (versions, differences, protocol, probes) is edited by hand. achene's `docs/manual/API.md`
(its script writer's guide) is generated from the same list by `make api` in achene, whose
`make check` compares it with achene's firmware.

In the app the reference has three homes, one content (`#referenceContent`, rendered by
`js/reference.js`): a modal, a dock pinned right of the work area (`#referenceDock`; the
content is moved there; pinned, open and width kept in `webdiii.reference*`), and
`reference.html`, a standalone window that imports `js/iii-api.js` itself and takes F1
lookups by `postMessage({ referenceQuery })`. Logic in `js/editor-ui.js`; F1 is
`ScriptEditor.wordAtCursor()` in `js/editor.js`.

## trellis's preset editor

`js/trellis-preset.js` reads and writes the preset files of achene's trellis script
(`pset_trellis_N.lua`): a small parser for the Lua table literal they hold, and a writer that
reproduces trellis's `save_preset()` byte for byte. Its field lists, ranges and defaults follow
`../achene/scripts/trellis.lua` (`FILE`, `default_slot`, `SLOT_MT`, `PARAMS`, `Q.FIELDS`, `Q.LANES`,
`Q.DEF`): when trellis's preset format changes, change it here and regenerate the fixtures
(`tools/trellis-preset-fixture*.lua`, saved by trellis in achene's PC simulator), which
`tools/check-trellis-preset.mjs` (in `make test`) reads and writes back. `js/trellis-ui.js` is the form
(a modal, made in JS; "edit preset" in a preset's file menu), `trellis.css` its look, and
`tools/trellis-preview.html` runs it on the fixture without a device.

## The bitmap tool

`js/bitmap-tool.js` turns an image (or code) into achene's `screen_bitmap(...)` code, with a pixel
editor; `js/bitmap.js` is its logic (packing as the firmware reads it, MSB first, rows padded),
checked by `tools/check-bitmap.mjs` in `make test`. It opens in a modal from the achene drawer
(**bitmap**, `openBitmapTool` in `js/achene.js`) and on its own in `bitmap.html`. "show on achene"
sends the image in lines under iii's 512-character limit (`deviceLines`).

## The virtual grid

`js/virtual-device.js`: a 16×8 grid in the page (**device ▾ → virtual grid**), for trying
scripts and patches without a device. `VirtualIii` runs iii's `lib.lua` (`vendor/iii-lib.lua`,
unchanged) in Fengari (`vendor/fengari.js`, from `npm run vendor`) and supplies the C layer:
iii's REPL (`repl.c`), `vm.c` and `metro.c`, and parterre's `grid_*` and `gh_*` (`main.c`).
`createVirtualConnection` gives it `iiiConnection`'s interface, and `connectVirtual`
(`js/device.js`) swaps it in for `this.iiiDevice`; `this.serialDevice` keeps the USB one.
When the REPL protocol or a `gh_*` function changes in the firmware, change it here too, and
list what can't match in `docs/VIRTUAL-GRID.md`. `npm run check:virtual` (in `make test`)
drives it as greenhouse does, every graft example included, on both the npm `fengari` and
the bundle. Credits for the approach (Jon Waterschoot's diii-neotrellis-emulator, GPL-3.0)
are in that doc and the file's header: keep them.

## The manual

`docs/manual/Manual.md` is the user manual, written once and shared: achene's and parterre's
printed manuals include it (`<!-- include: -->` in their `docs/manual/Manual.md`, built by
achene's `tools/manual/pdf.mjs`). Text only one device needs goes between `<!-- if: achene -->`
(or `grid`) and `<!-- end if -->`, so the other device's manual leaves it out.
`docs/manual/Blocks.md`, graft's block reference, is generated: after changing a block, a recipe
or an example in `js/patch-blocks.js`, run `make manual-blocks`.

## Conventions

- **Formatting**: Prettier (`.prettierrc.json`: 4 spaces, single quotes, 120 columns); run
  `make format` before committing; `make test` must pass.
- **Commits**: small, one topic, imperative subject with a scope prefix (`greenhouse:`, `docs:`,
  `build:`, `tools:`). The body says what and why.
- Keep generic fixes separate from device-specific work, so they can go to monome/web-diii as
  pull requests from a branch based on `upstream/main`.
- Push only when the owner asks.
- GPL-3.0 (web-diii).
