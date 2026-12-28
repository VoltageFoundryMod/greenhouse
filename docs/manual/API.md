# The Lua API of iii devices

This page lists every Lua call a script can make on the devices greenhouse works with. It
covers monome's iii itself and what parterre and achene add to it. It also covers the serial
protocol greenhouse speaks with them. It is for people writing scripts, and for anyone
changing greenhouse or the firmware.

The same list feeds the editor's autocomplete, its hover help and the offline reference (the
**reference** button in greenhouse). What you read here is therefore what the editor offers. monome's
own page, [monome.org/docs/iii/code](https://monome.org/docs/iii/code), stays the upstream source for
the core calls.

## Which iii

| device                    | iii underneath                                                                                               | `iii_version`                                        |
| ------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| monome grid, arc (stock)  | monome's [iii](https://codeberg.org/tehn/iii), v1.1.3                                                        | `v1.1.2` (v1.1.3 still builds in v1.1.2's `lib.lua`) |
| parterre                  | iii v1.1.3 + `main`, with parterre's changes (`parterre/third_party/README.md` lists them)                   | `v1.1.3-og3`                                         |
| achene                    | the same tree as parterre, copied in (`achene/firmware/third_party/`), plus achene's own patches             | `v1.1.3-og3`                                         |
| virtual grid (greenhouse) | iii's `lib.lua` v1.1.2, unchanged (`vendor/iii-lib.lua`), on Fengari: see [VIRTUAL-GRID.md](https://github.com/VoltageFoundryMod/greenhouse/blob/main/docs/VIRTUAL-GRID.md) | `v1.1.2`                                             |

To see what is connected, type `print(device_id(), device_version(), iii_version)` in the REPL.
`device_id()` returns `grid`, `arc` or `achene`. parterre answers `grid`, like monome's grids, so
scripts for grids run on it unchanged.

## Writing a script

- **Lua 5.4** (monome's fork of it). The virtual grid runs Lua 5.3, with the differences listed
  in [VIRTUAL-GRID.md](https://github.com/VoltageFoundryMod/greenhouse/blob/main/docs/VIRTUAL-GRID.md).
- **Start-up**: the device runs `lib.lua` (iii's library: metro, slew, pset, the helpers), then
  `init.lua`. `first("myscript.lua")` makes `init.lua` run your script at power-up. `first()`
  removes it. `lib.lua` is rewritten when it is missing or older than the firmware's.
- **Events are functions you define.** The firmware calls them by name when something happens.
  If you leave one undefined, the firmware ignores that event. The events are:
  - On every device: `event_midi(b1, b2, b3)`. On parterre and achene it has the port as a
    fourth argument, and there is also `event_sysex(bytes, port)`.
  - On grids: `event_grid(x, y, z)`.
  - On an arc: `event_arc(n, d)` and `event_arc_key(n, z)`.
  - On achene: `event_enc(n, d)`, `event_enc_key(n, z)`, `event_key(n, z)` and `event_sync()`.

  `metro_event` belongs to `lib.lua` (it runs the metros): don't redefine it.
- **Indices are 1-based** (keys, encoders, LEDs, metros, presets, MIDI channels), except
  achene's screen pixels, which are 0-based (0-127, 0-63).
- **LEDs and the screen are buffered**: drawing changes a buffer, and `grid_refresh()`,
  `arc_refresh()`, `key_led_refresh()` or `screen_refresh()` shows it.
- **12 metros** in all. `slew` takes one for itself as `lib.lua` loads (10 ms), so a script
  gets 11. `metro.init` returns nil when none are left.
- **Optional calls**: test before calling a call only some firmware has, so the script still runs
  elsewhere: `if pt_led then pt_led(0, 0, 40) end`.
- **Not on the device**: iii's `mu.lua` (musical scales and chords) is in iii's source tree,
  but no device has it installed. Upload it to `require` it.
- **Lines typed in the REPL** run as you send them, so the REPL takes any call below.

For achene, its [guide for script writers](https://vfmod.com/achene/api/) adds a template, recipes, the rules a script must follow and testing on a PC.

## Reference

Signatures use the names of the arguments. You can leave out an argument whose description
gives a default.

<!-- api:begin -->

<!-- Made by tools/manual-api.mjs from js/iii-api.js: edit the entries there, then run make manual-api. -->

Sections: [iii core](#iii-core) · [grid](#grid) · [arc](#arc) · [parterre](#parterre) · [parterre and achene](#parterre-and-achene) · [greenhouse tools](#greenhouse-tools) · [achene](#achene)

### iii core

*Every iii device: stock monome grids and arc, parterre, achene and the virtual grid.*

#### midi

| call | what it does |
| --- | --- |
| `event_midi(byte1, byte2, byte3, port)` *(event: define it)* | Define this function to handle incoming MIDI, one message per call. midi_to_msg() turns the bytes into a table. On parterre and achene, port is where it came from: "usb", a port of the device ("trs"; on achene "sync", the sync jack's clock, F8), or "internal" (clock_internal's ticks). SysEx arrives here from USB in 3-byte pieces. event_sysex gets whole messages. |
| `midi_to_msg(data)` | Decodes a table of MIDI bytes into a labeled table, e.g. { type = "note_on", note = 60, vel = 100, ch = 1 }. |
| `midi_out(msg, port)` | Sends a table: raw bytes, or a message table like the ones midi_to_msg() returns. On parterre and achene, port names where it goes ("usb", "trs" ...). Without it, the message goes to the ports midi_dest() set (every port by default). Stock iii ignores it. |
| `midi_note_on(note, vel, ch, port)` | Sends a note on (defaults: note 66, vel 100, ch 1; channels 1-16). On parterre and achene, port names where it goes ("usb", "trs" ...). Without it, the message goes to the ports midi_dest() set (every port by default). Stock iii ignores it. |
| `midi_note_off(note, vel, ch, port)` | Sends a note off (defaults: note 66, vel 100, ch 1). On parterre and achene, port names where it goes ("usb", "trs" ...). Without it, the message goes to the ports midi_dest() set (every port by default). Stock iii ignores it. |
| `midi_cc(cc, val, ch, port)` | Sends a control change (defaults: cc 1, val 100, ch 1). On parterre and achene, port names where it goes ("usb", "trs" ...). Without it, the message goes to the ports midi_dest() set (every port by default). Stock iii ignores it. |
| `midi_tx(byte1, byte2, byte3, port)` | Sends one raw MIDI message. Only the message's own bytes go out (a clock, F8, is one byte). On parterre and achene, port names where it goes ("usb", "trs" ...). Without it, the message goes to the ports midi_dest() set (every port by default). Stock iii ignores it. |
| `midi_tx_many(bytes, port)` | Sends a table of raw bytes, three at a time through midi_tx(). midi_out() uses it for raw tables. On parterre and achene, port names where it goes ("usb", "trs" ...). Without it, the message goes to the ports midi_dest() set (every port by default). Stock iii ignores it. |

#### metro

| call | what it does |
| --- | --- |
| `m = metro.init(callback, time_sec, count)` | Creates a metro that calls callback every time_sec seconds, count times (optional; forever without it). Start it with m:start(). |
| `m:start(time, count)` | Starts the metro, optionally with a new time and count. Call again to restart. |
| `m:stop()` | Stops the metro. |
| `m.time = 0.1` | Changes the metro's interval in seconds. |
| `metro.free(m.id)` | Frees the metro. |
| `metro.free_all()` | Frees all metros. |

#### slew

| call | what it does |
| --- | --- |
| `id = slew.new(callback, start_val, end_val, time_sec, q)` | Moves from start_val to end_val over time_sec, calling callback(value) in steps of q (default 1). Returns an id. |
| `slew.to(id, end_val, time)` | Sends a running slew to a new destination from where it is now, optionally with a new time. |
| `slew.freeze(id)` | Pauses the slew; slew.to() resumes it. |
| `slew.allfreeze()` | Pauses all slews. |
| `slew.stop(id)` | Stops and removes the slew. |
| `slew.allstop()` | Stops and removes all slews. |

#### pset

| call | what it does |
| --- | --- |
| `pset_init(name)` | Sets the name of the preset files read and written below (pset_<name>_<n>.lua). |
| `pset_write(index, table)` | Saves table as preset number index. |
| `table = pset_read(index)` | Returns preset number index, or nil if there is none. |
| `pset_delete(index)` | Deletes preset number index. |

#### utils

| call | what it does |
| --- | --- |
| `dostring(lua_command)` | Runs a string as Lua code. |
| `get_time()` | Returns the time in seconds, with microsecond precision. |
| `ps(formatted_string, ...)` | Prints a formatted string, like printf (string.format). |
| `pt(table)` | Prints a table's keys and values. |
| `clamp(n, min, max)` | Returns n limited to min..max. |
| `round(n, quant)` | Returns n rounded to the nearest multiple of quant (default 1). |
| `linlin(n, slo, shi, dlo, dhi)` | Maps n from the range slo..shi to dlo..dhi. |
| `wrap(n, min, max)` | Returns n wrapped into min..max. |

#### system

| call | what it does |
| --- | --- |
| `help()` | Prints the API summary. |
| `device_id()` | Returns the device name, e.g. "grid". |
| `device_version()` | Returns the firmware version. |
| `device_reset()` | Reboots the device. |
| `ls()` | Lists the files. |
| `cat(file)` | Prints a file. |
| `rm(file)` | Deletes a file. |
| `mem()` | Prints the memory Lua uses, in KB. |
| `gc()` | Runs a full garbage collection, then mem(). |
| `require(file)` | Runs a file and returns what it returns. |
| `first(file)` | Makes file run at startup (writes init.lua). first() with no file removes init.lua. |

#### files

| call | what it does |
| --- | --- |
| `fs_list_files()` | Returns a table of file names. |
| `fs_read_file(name)` | Returns a file's contents as a string, or false. |
| `fs_write_file(name, text)` | Writes text to a file, replacing it. |
| `fs_run_file(name)` | Runs a Lua file and returns its results. |
| `fs_remove_file(name)` | Deletes a file. |
| `fs_file_size(name)` | Returns a file's size in bytes. |
| `fs_free_space()` | Returns the free space in bytes. |
| `fs_reformat()` | Erases every file. |

### grid

*Monome's grids on stock iii and parterre (any board), and the virtual grid.*

| call | what it does |
| --- | --- |
| `event_grid(x, y, z)` *(event: define it)* | Define this function to handle key presses: x, y are the key (1-based), z is 1 on press and 0 on release. |
| `grid_led(x, y, z, rel)` | Sets the LED at x, y to level z (0-15). With rel true, adds z to the current level. |
| `grid_led_get(x, y)` | Returns the level of the LED at x, y. |
| `grid_led_all(z, rel)` | Sets all LEDs to level z. With rel true, adds z to each. |
| `grid_intensity(b)` | Sets the global brightness to b and refreshes. |
| `grid_refresh()` | Sends the LED levels set since the last refresh to the grid. |
| `grid_size_x()` | Returns the number of columns. |
| `grid_size_y()` | Returns the number of rows. |

### arc

*Monome's arc on stock iii.*

| call | what it does |
| --- | --- |
| `event_arc(n, d)` *(event: define it)* | Define this function to handle turns: ring n moved by delta d. |
| `event_arc_key(n, z)` *(event: define it)* | Define this function to handle the arc key: z is 1 on press and 0 on release. |
| `arc_res(n, div)` | Sets the resolution of ring n. 1 is the default, and higher values give coarser steps. |
| `arc_led(n, x, z, rel)` | Sets LED x of ring n to level z. With rel true, adds z to the current level. |
| `arc_led_ring(n, z, rel)` | Sets all LEDs of ring n to level z. With rel true, adds z to each. |
| `arc_led_all(z, rel)` | Sets all LEDs to level z. With rel true, adds z to each. |
| `arc_intensity(b)` | Sets the global brightness to b and refreshes. |
| `arc_refresh()` | Sends the LED levels set since the last refresh to the arc. |

### parterre

*Parterre firmware only (some only on one board family, as noted).*

| call | what it does |
| --- | --- |
| `pt_set_mode(m)` | 0 = iii, 1 = monome serial (norns, serialosc). Saves the mode and reboots. |
| `pt_keypads()` | Returns a bitmask of the keypad boards that answer. Open Grid kit builds only. |
| `pt_i2c_stats(reset)` | Prints and returns the keypad bus figures since boot: clock Hz, scans per second, scan avg/max µs, LED write avg/max µs, transfers, failed attempts, failed transfers, boards dropped, stuck buses cleared. With reset true it prints, then counts again from now. Open Grid kit builds only. |
| `pt_key_adc(x, y)` | Returns a key's last ADC reading, 0-4095 (lower when pressed). monome grid builds only. |
| `pt_grid_stats(reset)` | Prints and returns full key scans per second, samples skipped (late interrupts), LED writes and failed LED writes. With reset true it prints, then counts again from now. monome grid builds only. |
| `pt_led(r, g, b)` | Sets the status LED color (0-255 each). pt_led() returns it to the mode color. |

#### greenhouse tools: parterre only

| call | what it does |
| --- | --- |
| `gh_key(x, y, z)` | Injects a key event as if pressed on the grid (1-based; z 1 press, 0 release). Grids only: achene has ach_key. |
| `gh_mirror(on)` | Streams LED frames as ^^grid(...) lines (greenhouse's grid view). Sends one frame at once. Turns itself off when the serial port closes. Grids only: achene has ach_mirror. |

### parterre and achene

*What parterre and achene add to iii's core; stock monome devices don't have these.*

#### midi

| call | what it does |
| --- | --- |
| `midi_dest(port, ...)` | Sets the ports a message goes to when a send names none: "usb", "trs" ..., or "all" (every port that sends, as when a script starts). Returns their names. With no arguments it only returns them. An unknown port is an error. |
| `event_sysex(bytes, port)` *(event: define it)* | Define this to receive whole SysEx messages, F0 to F7, as a string (bytes:byte(i) reads one), with the port they came from. At most 1024 bytes: a longer one is dropped and reported. |
| `midi_sysex(bytes, port)` | Sends one SysEx message given as a string from F0 to F7 (e.g. "\xF0\x7D\x01\xF7"), to port or the default ports. |

#### clock

| call | what it does |
| --- | --- |
| `clock_internal(bpm, port)` | Runs the internal clock: MIDI clock (F8, 24 a beat) at bpm (20-300), timed in C so a busy script doesn't delay it. It goes to port, to no port with "none", or to midi_dest()'s ports without one. The script gets each tick in event_midi, as F8 from the port "internal". Called again, it changes the tempo in step. clock_internal(false) stops it. clock_internal() returns the tempo, or false. A Start the script sends brings the next tick to now. Stopped when the script ends. |
| `bpm, port = clock_bpm()` | The tempo of the MIDI clock coming in, measured over the last beat (to a tenth), and the port it comes from. nil when none has come in the last second. |
| `event_transport(state, port)` *(event: define it)* | Define this to hear "start", "stop" and "continue" received, with their port. They reach event_midi too (FA, FC, FB). |

#### system

| call | what it does |
| --- | --- |
| `device_features()` | What this device has, as a table: api (an integer raised with each addition to the Lua API), ports (the MIDI port names) and sysex (the largest received). Then come the device's own. parterre adds board and grid = {cols, rows}. achene adds encoders, keys, screen = {w, h}, board, ii and cv. |

### greenhouse tools

*Parterre and achene: the calls greenhouse itself relies on.*

| call | what it does |
| --- | --- |
| `gh_mem(quiet)` | Prints the C heap in KB and returns free, largest, used, peak, total, high_water (bytes). gh_mem(true) only returns them. On achene it also prints Lua's own memory and its exact peak since the script started, and returns them after the others (lua, lua_peak). gh_mem("reset") starts that peak again, to measure one action. The high water counts from power-up and survives a VM restart. |
| `gh_dump_file(name)` | Prints a file as base64 lines (128 characters each), then "size crc32" (CRC-32 as 8 hex digits) on a line of its own, and returns size, crc32. Reads in small pieces, so it works on files too big for cat() (used by backups). |
| `gh_rename_file(old, new)` | Renames a file in one step (one littlefs operation, safe against a power cut), replacing new if it exists. Returns true, or nil and a message. |
| `gh_board()` | Returns the board this firmware is built for, e.g. "rp2040_zero" or "pico2" (picks the update file). |
| `gh_midi_monitor(on)` | Reports every MIDI message sent and received as ^^midi(<i\|o>,<b1>,<b2>,<b3>) lines, bytes in hex (the MIDI monitor). Off by default. |
| `gh_midi_counts(on)` | Reports ^^midic(<in>,<out>,<bpm x10>) lines: message totals since boot and the clock tempo (0 without a recent clock), at most twice a second and only when they change. |

### achene

*Achene firmware only.*

| call | what it does |
| --- | --- |
| `event_enc(n, d)` *(event: define it)* | Define this to handle encoder n (1-based) turning d detents. Positive is clockwise. achene sums the steps per main-loop pass, so a fast spin is one call with a bigger d. |
| `event_enc_key(n, z)` *(event: define it)* | Define this to handle encoder n's push: z is 1 pressed, 0 released. |
| `event_key(n, z)` *(event: define it)* | Define this to handle key n (1-based): z is 1 pressed, 0 released. |
| `enc_count()` | How many encoders achene has: 12. |
| `key_count()` | How many keys achene has: 16. |
| `ach_board_rev()` | The board's revision, read from its straps: 0 for rev A, 1 for rev 1.1. |
| `ach_led(r, g, b)` | Takes over the board's status LED (0-255 each, brightness from the brightest channel). ach_led() gives it back. |
| `ach_enc(n, d)` | Injects an encoder turn of d detents (clamped to ±1000), as if from the hardware (greenhouse's achene view, tests). |
| `ach_enc_key(n, z)` | Injects an encoder push or release, as if from the hardware. |
| `ach_key(n, z)` | Injects a key press or release, as if from the hardware. |
| `ach_inputs()` | Prints the raw input chain (1 = open) and the scan rate: the quickest wiring check. |
| `ach_home()` | Goes home, as holding E1 + E8 pushed for a second does: all notes off on every channel, LEDs and screen cleared, Lua restarted with lib.lua and init.lua. |
| `ach_from_home()` | true once after going home (so a launcher can skip its autostart), false after any other start. |
| `ach_launcher()` | Runs the launcher built into the firmware, from a script or the REPL. |
| `ach_tools()` | The firmware's built-in tools (the hardware test, CV calibration), as {name, first line} pairs: the launcher's tools page. |
| `ach_tool(name)` | Runs a built-in tool from the firmware's copy, as fs_run_file runs a file: ach_tool("test.lua"), ach_tool("cv_cal.lua"). Tools are never files on the device. |
| `ach_read_head(name, n)` | Returns a file's first n bytes (default 256, at most 4096), stopping at a NUL. nil if there's no such file. Reads a big script's first line or its VERSION line without loading it whole. |
| `ach_mirror(on)` | Streams the key LEDs as ^^achled(<rrggbb per key>) when they change. Streams each changed screen page as ^^achscr(<page 0-7>,<256 hex>) (128 column bytes, bit 0 the top row). It is for greenhouse's achene view. Sends everything once when turned on, and turns itself off when the serial port closes. |

#### achene keys

| call | what it does |
| --- | --- |
| `key_led(n, r, g, b)` | Sets key n's LED colour (0-255 each), shown at the next key_led_refresh(). |
| `key_led_all(r, g, b)` | Sets every key LED to one colour, shown at the next key_led_refresh(). |
| `key_led_get(n)` | Returns key n's LED colour as r, g, b. |
| `key_led_refresh()` | Sends the key LED colours to the LEDs. |
| `key_led_budget(mA)` | Sets the LEDs' current limit, at most 400 mA (250 by default): every LED is dimmed evenly to stay under it, and no script can turn that off. Returns the limit and the last frame's estimated draw, in mA. |

#### achene screen

| call | what it does |
| --- | --- |
| `screen_clear()` | Clears the screen buffer, shown at the next screen_refresh(). |
| `screen_pixel(x, y, c)` | Sets a pixel (0-based, 128x64): c is 1 on, 0 off, -1 invert (default 1). |
| `screen_line(x0, y0, x1, y1, c)` | Draws a line; c as for screen_pixel. |
| `screen_rect(x, y, w, h, c, fill)` | Draws a rectangle's outline, or fills it with fill true. c as for screen_pixel. |
| `screen_circle(x, y, r, c, fill)` | Draws a circle of radius r around x, y: its outline, or filled with fill true. c as for screen_pixel (each pixel drawn once, so -1 inverts cleanly). |
| `screen_bitmap(x, y, w, h, bits, c)` | Draws a 1-bit image w x h from the string bits: row by row from the top, MSB first, each row padded to whole bytes (the drawBitmap layout of Adafruit GFX). Set bits are drawn with c (as for screen_pixel). Clear bits leave the screen as it is. Too few bytes is an error. |
| `screen_text(x, y, s, c)` | Draws text in an 8-row line from y down (the norns font's baseline is y + 6). Returns the x after it. c as for screen_pixel. |
| `screen_text_width(s)` | Width of s in pixels in the current font, including the 1 px gap after it. |
| `screen_font(n, scale)` | Picks the font: 1 norns (default, proportional), 2 a fixed 5x7. scale 1-4 (default 1) draws each font pixel as a scale x scale block. So a line is 8 x scale rows tall and screen_text_width grows by the same factor. |
| `screen_refresh()` | Shows what was drawn. Only the pages that changed go to the OLED. |
| `screen_contrast(v)` | Sets the OLED's contrast, 0-255. |
| `screen_invert(on)` | Inverts the whole OLED (hardware, no redraw). |
| `screen_type(t)` | Sets the OLED controller: "ssd1309" (the 2.42" module, default), "sh1106" or "ssd1306". Returns true: the screen is on SPI, which can't tell whether one answered. |
| `screen_present()` | true if an OLED answered at start-up or the last screen_type(). |

#### achene sync and thru

| call | what it does |
| --- | --- |
| `event_sync()` *(event: define it)* | Define this to hear each pulse at the sync in jack. The pulse also arrives as MIDI clock in event_midi when sync_in_config's clock is on. |
| `sync_out_config(ppqn, ms, follow)` | Sets the sync out jack: a pulse every 24/ppqn MIDI clocks (ppqn divides 24, default 2), ms long (1-1000, default 15). It follows "auto" (the clock received while one arrives, else the one sent, the default), "received", "sent" or "off". Keeps what is left out. Returns ppqn, ms, follow. Start restarts the count, and Stop holds the pulses. |
| `sync_in_config(ppqn, clock)` | Sets the sync in jack: pulses at ppqn (divides 24, default 2). With clock true (default) each pulse becomes MIDI clock received, its 24/ppqn clocks spread over the last pulse's interval. Returns ppqn, clock. |
| `sync_pulse()` | Sends one pulse at sync out now (works with follow "off"). |
| `midi_thru(usb_trs, trs_usb, trs_trs, clock)` | Passes incoming MIDI on in C, before the script sees it: USB to TRS, TRS to USB, TRS to TRS. clock true passes real time and song position too (the sync jack's clock never). A missing argument is off, and all are off at power-up. midi_thru() returns the four. |

#### achene ii

| call | what it does |
| --- | --- |
| `ii_tx(addr, bytes)` | Queues an ii message for the follower at addr (0-127): bytes is a string of 1-16 bytes, the command first, then its arguments as the follower reads them (string.pack builds them, and lib_ii.lua does it for Just Friends, TXo and ER-301). Sent from C without waiting on the bus. Returns false when the queue (32) is full. The console reports once a follower that never answers. |
| `ii_query(addr, bytes, n)` | Queues an ii question: sends bytes as ii_tx does, then reads n bytes (1-16) back, which arrive in event_ii. Returns false when the queue is full. |
| `event_ii(addr, cmd, answer)` *(event: define it)* | Define this to get the answers to ii_query: the follower's address, the question's command byte, and the answer as a string of its bytes, or nil when the follower didn't answer. lib_ii.lua's ii.event decodes the answers to its getters. |
| `ii_speed(khz)` | Sets the ii bus speed, 10-400 kHz (100 at start-up, right for Eurorack ribbons, or 400 on a short bus). Returns it. ii_speed() only returns it. |

#### achene cv

| call | what it does |
| --- | --- |
| `cv(n, volts)` | Sends CV output n (1-8, 9-16 on a second expander) toward volts, -5 to 5 (clamped), at its slew time. It is calibrated, so 1 V is an octave. Returns where the output is now. cv(n) only returns it. A 1 kHz timer in C does the glide and the writes. An error when n isn't there: run cv_config first. |
| `cv_slew(n, ms)` | Sets the time a change of CV n takes, 0 (at once, the default) to 60000 ms, in a straight line. Returns it. cv_slew(n) only returns it. |
| `gate(n, on)` | Sets gate output n high (true, or a number other than 0) or low (false, nil or 0). Returns it as true or false. gate(n) only returns it. A trigger is a gate set high and set low again from a metro or clock coroutine a few ms later. |
| `cv_cal(n, offset, scale)` | Saves CV n's calibration to flash: the output is made from volts × scale + offset (offset under 1 V, scale 0.8-1.25, 1 if left out). cv_cal(n, false) clears it. cv_cal(n) returns offset, scale. The cv_cal tool (ach_tool('cv_cal.lua')) measures them. |
| `cv_config(units)` | Says how many CV expanders are chained on the header (0, 1 or 2, with 8 CVs and 8 gates each) and saves it to flash. Returns units. cv_config() only returns it. device_features().cv follows it. |

<!-- api:end -->

## What parterre and achene change in iii

The Lua API is the same as stock iii's: scripts run unchanged. What differs is behaviour:

| change                        | what it does                                                                                                                                                                                                                                                                                                                                                           |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MIDI helpers in C             | `midi_tx_many`, `midi_to_msg`, `midi_note_on`, `midi_note_off` and `midi_cc` are written in C, with the same results as `lib.lua`'s Lua versions.                                                                                                                                                                                                                      |
| cached bytecode               | once iii compiles a script of 8 KB or more, it saves it as `name.luac` beside it, and later loads use that. Changing the source (an upload, `fs_write_file`) compiles it again. `fs_remove_file` deletes the cache too. On achene, a bundled script's cache leaves out debug info while the file is the one the firmware installed, so its errors give no line number. |
| uploads over a running script | if the upload can't compile beside the running script for lack of memory, iii stops the script (Lua restarted with `lib.lua`, no `init.lua`). It then compiles the upload again.                                                                                                                                                                                       |
| long lines in uploads         | an uploaded file keeps lines longer than the 512-byte line buffer (merged upstream, in the next stock release).                                                                                                                                                                                                                                                        |
| watchdog                      | a script stuck for 8 s restarts the device. After a crash loop, the device skips `init.lua`.                                                                                                                                                                                                                                                                           |
| `fs_read_file` (achene)       | a file bigger than the largest free block raises a Lua error instead of crashing the device.                                                                                                                                                                                                                                                                           |
| `pset_write`                  | whole numbers keep their zeros. Stock devices built from iii as it is may still have `lib.lua` v1.1.2, which writes 100 as 1 and 0 as nothing.                                                                                                                                                                                                                         |
| MIDI ports                    | a script's messages go to every port (USB, and TRS where there is one) unless a send names one or `midi_dest()` narrows them. `event_midi` gets the port as a fourth argument. On achene, TRS MIDI in and the sync jack's clock (port `"sync"`) arrive like USB.                                                                                                       |
| SysEx                         | whole messages, up to 1024 bytes, reach `event_sysex(bytes, port)`. `midi_sysex(bytes, port)` sends one. USB SysEx still reaches `event_midi` in pieces.                                                                                                                                                                                                               |
| grid and arc calls (achene)   | achene has neither: its controls use `event_enc`, `event_enc_key` and `event_key`.                                                                                                                                                                                                                                                                                     |

## The serial protocol

greenhouse talks to a device over its USB serial port (Web Serial). Everything goes through
lines of text. greenhouse shares nothing at build time with the firmware repos, so this
page and the firmware document every message.

### Lines to the device

A line ends with `\n` or `\r`. A line is run as Lua at once, unless it starts with `^^`, which makes it a command. The line
buffer holds **512 bytes**. It cuts a longer line typed or sent (the device drops the first 512 bytes
and runs what follows as a line of its own). greenhouse therefore keeps every line it sends under that.

| command | what it does                                                                      |
| ------- | --------------------------------------------------------------------------------- |
| `^^i`   | restart Lua: run `lib.lua`, then `init.lua`                                       |
| `^^c`   | restart Lua with neither (greenhouse then runs `lib.lua` itself to stop a script) |
| `^^r`   | reboot the device                                                                 |
| `^^b`   | reboot into the USB bootloader, for a firmware update                             |
| `^^s`   | start receiving data                                                              |
| `^^f`   | the data received is a file name: set it                                          |
| `^^w`   | the data received is the file: check that it compiles, then write it              |
| `^^p`   | print the file last named                                                         |
| `^^g`   | print the name last set                                                           |

The letter can be either case. **An upload** is `^^s`, the file name, `^^f`, `^^s`, the file's
lines, `^^w`. The device answers `-- receiving data`, `-- set filename: <name>` and
`-- write file`, then prints any compile error. Anything sent between `^^s` and `^^w` becomes
part of the file, so greenhouse sends nothing else during an upload.

### Lines from the device

Anything a script prints arrives as text, shown in the REPL. Lines that start with `^^` are
events for greenhouse. It handles them and keeps them out of the REPL.

| line                            | from                          | what it carries                                                                                                                           |
| ------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `^^grid(<hex digit per key>)`   | `gh_mirror(true)` (grids)     | every LED level, 0-f, row by row from the top left. At most every 33 ms, only when a level changed                                        |
| `^^achled(<rrggbb per key>)`    | `ach_mirror(true)` (achene)   | every key LED's colour, key 1 first. At most every 33 ms, when one changed                                                                |
| `^^achscr(<page>,<256 hex>)`    | `ach_mirror(true)` (achene)   | one OLED page (0-7, 8 rows each) that changed: 128 column bytes, bit 0 the top row. One page per pass                                     |
| `^^midi(<i\|o>,<b1>,<b2>,<b3>)` | `gh_midi_monitor(true)`       | a MIDI message received (`i`) or sent (`o`), bytes in hex                                                                                 |
| `^^midic(<in>,<out>,<bpm x10>)` | `gh_midi_counts(true)`        | messages in and out since boot and the clock's tempo ×10 (0 without a recent clock), in decimal. At most twice a second, when they change |
| `^^pw(<id>,<value>)`            | graft's runtime (watch block) | a watch block's latest value                                                                                                              |

`gh_mirror` and `ach_mirror` turn themselves off when the serial port closes. greenhouse turns
them on again when it connects.

**`gh_dump_file(name)`** prints the file as base64, 128 characters (96 bytes) a line, then a last
line `<size> <crc32>` (CRC-32 as 8 hex digits). greenhouse's backups check both, since serial
output is dropped when the host stops reading.

### How greenhouse asks and detects

To read an answer, greenhouse wraps its commands between `print("__webdiii_begin:<n>")` and
`print("__webdiii_end:<n>")` and keeps the lines in between. File lists come back as
`__webdiii_file<TAB><name><TAB><size>` lines.

A feature shows only when its probe answers, so a stock iii device keeps working:

| feature                       | probe                                                                 |
| ----------------------------- | --------------------------------------------------------------------- |
| device name                   | `print(device_id())`                                                  |
| grid view                     | `gh_mirror ~= nil and grid_size_x ~= nil` (then the size)             |
| achene view                   | `ach_mirror ~= nil` (then `gh_board()`, `enc_count()`, `key_count()`) |
| exact backups                 | `gh_dump_file ~= nil`                                                 |
| atomic renames                | `gh_rename_file ~= nil` (otherwise copy, then delete)                 |
| MIDI monitor, activity counts | `gh_midi_monitor ~= nil`, `gh_midi_counts ~= nil`                     |
| C heap in the file list       | `gh_mem` (called as `gh_mem(true)`)                                   |
| firmware updates              | `gh_board()` and `device_version()`                                   |
| monome serial mode (parterre) | `pt_set_mode ~= nil`                                                  |
| graft patch running           | `B and B.build`                                                       |

## Keeping this in step

- The reference comes from `js/iii-api.js`. When a firmware adds or changes a Lua call, change
  its entry there (sig, doc, group, `device`) and run `make manual-api`. `make test` fails while
  this file is out of date.
- The rest of this page is written by hand: change it with the protocol, the probes or the iii
  version.
- When a `gh_*` call or the REPL changes, the virtual grid (`js/virtual-device.js`) changes too.
- The firmware keeps its own lists. parterre's are its `README.md` (Lua extras) and the
  `help()` text in `firmware/src/main.c`. achene's is the `help()` text in
  `firmware/src/main.c`.
- achene's script writer's guide (`docs/manual/API.md` in achene) takes its reference from this list
  too (`make api` there). Its `make check` compares the list with achene's firmware. After you
  change an achene, core or `gh_*` entry, run `make api` in achene.
