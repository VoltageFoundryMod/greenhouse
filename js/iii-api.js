// @ts-check
// iii's Lua API, for the editor's autocomplete and hover help and the offline
// reference. Wording follows monome.org/docs/iii/code; functions the page
// doesn't cover (fs_*, midi_tx, device_reset, pt_*, gh_*) are described from
// the firmware. `device` limits an entry to grids, arcs, parterre firmware,
// firmware with greenhouse's tools, or achene (its controls, key LEDs and screen; from achene's firmware help).
// docs/manual/API.md's reference is generated from this list (make manual-api): when
// a firmware adds or changes a Lua call, change it here and run that.

/**
 * @typedef {object} ApiEntry
 * @property {string} name what is typed, e.g. "grid_led" or "metro.init"
 * @property {string} sig how it's called, e.g. "grid_led(x, y, z, rel)"
 * @property {string} doc one or two sentences
 * @property {string} group section in the reference
 * @property {'function' | 'event' | 'method' | 'property'} kind
 * @property {'grid' | 'arc' | 'parterre' | 'greenhouse' | 'extended' | 'achene'} [device]
 */

/** @type {ApiEntry[]} */
export const III_API = [
    // grid
    {
        group: 'grid',
        kind: 'event',
        device: 'grid',
        name: 'event_grid',
        sig: 'event_grid(x, y, z)',
        doc: 'Define this function to handle key presses: x, y are the key (1-based), z is 1 on press and 0 on release.'
    },
    {
        group: 'grid',
        kind: 'function',
        device: 'grid',
        name: 'grid_led',
        sig: 'grid_led(x, y, z, rel)',
        doc: 'Sets the LED at x, y to level z (0-15). With rel true, adds z to the current level.'
    },
    {
        group: 'grid',
        kind: 'function',
        device: 'grid',
        name: 'grid_led_get',
        sig: 'grid_led_get(x, y)',
        doc: 'Returns the level of the LED at x, y.'
    },
    {
        group: 'grid',
        kind: 'function',
        device: 'grid',
        name: 'grid_led_all',
        sig: 'grid_led_all(z, rel)',
        doc: 'Sets all LEDs to level z. With rel true, adds z to each.'
    },
    {
        group: 'grid',
        kind: 'function',
        device: 'grid',
        name: 'grid_intensity',
        sig: 'grid_intensity(b)',
        doc: 'Sets the global brightness to b and refreshes.'
    },
    {
        group: 'grid',
        kind: 'function',
        device: 'grid',
        name: 'grid_refresh',
        sig: 'grid_refresh()',
        doc: 'Sends the LED levels set since the last refresh to the grid.'
    },
    {
        group: 'grid',
        kind: 'function',
        device: 'grid',
        name: 'grid_size_x',
        sig: 'grid_size_x()',
        doc: 'Returns the number of columns.'
    },
    {
        group: 'grid',
        kind: 'function',
        device: 'grid',
        name: 'grid_size_y',
        sig: 'grid_size_y()',
        doc: 'Returns the number of rows.'
    },

    // arc
    {
        group: 'arc',
        kind: 'event',
        device: 'arc',
        name: 'event_arc',
        sig: 'event_arc(n, d)',
        doc: 'Define this function to handle turns: ring n moved by delta d.'
    },
    {
        group: 'arc',
        kind: 'event',
        device: 'arc',
        name: 'event_arc_key',
        sig: 'event_arc_key(n, z)',
        doc: 'Define this function to handle the arc key: z is 1 on press and 0 on release.'
    },
    {
        group: 'arc',
        kind: 'function',
        device: 'arc',
        name: 'arc_res',
        sig: 'arc_res(n, div)',
        doc: 'Sets the resolution of ring n. 1 is the default, and higher values give coarser steps.'
    },
    {
        group: 'arc',
        kind: 'function',
        device: 'arc',
        name: 'arc_led',
        sig: 'arc_led(n, x, z, rel)',
        doc: 'Sets LED x of ring n to level z. With rel true, adds z to the current level.'
    },
    {
        group: 'arc',
        kind: 'function',
        device: 'arc',
        name: 'arc_led_ring',
        sig: 'arc_led_ring(n, z, rel)',
        doc: 'Sets all LEDs of ring n to level z. With rel true, adds z to each.'
    },
    {
        group: 'arc',
        kind: 'function',
        device: 'arc',
        name: 'arc_led_all',
        sig: 'arc_led_all(z, rel)',
        doc: 'Sets all LEDs to level z. With rel true, adds z to each.'
    },
    {
        group: 'arc',
        kind: 'function',
        device: 'arc',
        name: 'arc_intensity',
        sig: 'arc_intensity(b)',
        doc: 'Sets the global brightness to b and refreshes.'
    },
    {
        group: 'arc',
        kind: 'function',
        device: 'arc',
        name: 'arc_refresh',
        sig: 'arc_refresh()',
        doc: 'Sends the LED levels set since the last refresh to the arc.'
    },

    // midi
    {
        group: 'midi',
        kind: 'event',
        name: 'event_midi',
        sig: 'event_midi(byte1, byte2, byte3, port)',
        doc: 'Define this function to handle incoming MIDI, one message per call. midi_to_msg() turns the bytes into a table. On parterre and achene, port is where it came from: "usb", a port of the device ("trs"; on achene "sync", the sync jack\'s clock, F8), or "internal" (clock_internal\'s ticks). SysEx arrives here from USB in 3-byte pieces. event_sysex gets whole messages.'
    },
    {
        group: 'midi',
        kind: 'function',
        name: 'midi_to_msg',
        sig: 'midi_to_msg(data)',
        doc: 'Decodes a table of MIDI bytes into a labeled table, e.g. { type = "note_on", note = 60, vel = 100, ch = 1 }.'
    },
    {
        group: 'midi',
        kind: 'function',
        name: 'midi_out',
        sig: 'midi_out(msg, port)',
        doc: 'Sends a table: raw bytes, or a message table like the ones midi_to_msg() returns. On parterre and achene, port names where it goes ("usb", "trs" ...). Without it, the message goes to the ports midi_dest() set (every port by default). Stock iii ignores it.'
    },
    {
        group: 'midi',
        kind: 'function',
        name: 'midi_note_on',
        sig: 'midi_note_on(note, vel, ch, port)',
        doc: 'Sends a note on (defaults: note 66, vel 100, ch 1; channels 1-16). On parterre and achene, port names where it goes ("usb", "trs" ...). Without it, the message goes to the ports midi_dest() set (every port by default). Stock iii ignores it.'
    },
    {
        group: 'midi',
        kind: 'function',
        name: 'midi_note_off',
        sig: 'midi_note_off(note, vel, ch, port)',
        doc: 'Sends a note off (defaults: note 66, vel 100, ch 1). On parterre and achene, port names where it goes ("usb", "trs" ...). Without it, the message goes to the ports midi_dest() set (every port by default). Stock iii ignores it.'
    },
    {
        group: 'midi',
        kind: 'function',
        name: 'midi_cc',
        sig: 'midi_cc(cc, val, ch, port)',
        doc: 'Sends a control change (defaults: cc 1, val 100, ch 1). On parterre and achene, port names where it goes ("usb", "trs" ...). Without it, the message goes to the ports midi_dest() set (every port by default). Stock iii ignores it.'
    },
    {
        group: 'midi',
        kind: 'function',
        name: 'midi_tx',
        sig: 'midi_tx(byte1, byte2, byte3, port)',
        doc: 'Sends one raw MIDI message. Only the message\'s own bytes go out (a clock, F8, is one byte). On parterre and achene, port names where it goes ("usb", "trs" ...). Without it, the message goes to the ports midi_dest() set (every port by default). Stock iii ignores it.'
    },
    {
        group: 'midi',
        kind: 'function',
        name: 'midi_tx_many',
        sig: 'midi_tx_many(bytes, port)',
        doc: 'Sends a table of raw bytes, three at a time through midi_tx(). midi_out() uses it for raw tables. On parterre and achene, port names where it goes ("usb", "trs" ...). Without it, the message goes to the ports midi_dest() set (every port by default). Stock iii ignores it.'
    },
    {
        group: 'midi',
        kind: 'function',
        device: 'extended',
        name: 'midi_dest',
        sig: 'midi_dest(port, ...)',
        doc: 'Sets the ports a message goes to when a send names none: "usb", "trs" ..., or "all" (every port that sends, as when a script starts). Returns their names. With no arguments it only returns them. An unknown port is an error.'
    },
    {
        group: 'midi',
        kind: 'event',
        device: 'extended',
        name: 'event_sysex',
        sig: 'event_sysex(bytes, port)',
        doc: 'Define this to receive whole SysEx messages, F0 to F7, as a string (bytes:byte(i) reads one), with the port they came from. At most 1024 bytes: a longer one is dropped and reported.'
    },
    {
        group: 'midi',
        kind: 'function',
        device: 'extended',
        name: 'midi_sysex',
        sig: 'midi_sysex(bytes, port)',
        doc: 'Sends one SysEx message given as a string from F0 to F7 (e.g. "\\xF0\\x7D\\x01\\xF7"), to port or the default ports.'
    },

    // clock
    {
        group: 'clock',
        kind: 'function',
        device: 'extended',
        name: 'clock_internal',
        sig: 'clock_internal(bpm, port)',
        doc: 'Runs the internal clock: MIDI clock (F8, 24 a beat) at bpm (20-300), timed in C so a busy script doesn\'t delay it. It goes to port, to no port with "none", or to midi_dest()\'s ports without one. The script gets each tick in event_midi, as F8 from the port "internal". Called again, it changes the tempo in step. clock_internal(false) stops it. clock_internal() returns the tempo, or false. A Start the script sends brings the next tick to now. Stopped when the script ends.'
    },
    {
        group: 'clock',
        kind: 'function',
        device: 'extended',
        name: 'clock_bpm',
        sig: 'bpm, port = clock_bpm()',
        doc: 'The tempo of the MIDI clock coming in, measured over the last beat (to a tenth), and the port it comes from. nil when none has come in the last second.'
    },
    {
        group: 'clock',
        kind: 'event',
        device: 'extended',
        name: 'event_transport',
        sig: 'event_transport(state, port)',
        doc: 'Define this to hear "start", "stop" and "continue" received, with their port. They reach event_midi too (FA, FC, FB).'
    },

    // metro
    {
        group: 'metro',
        kind: 'function',
        name: 'metro.init',
        sig: 'm = metro.init(callback, time_sec, count)',
        doc: 'Creates a metro that calls callback every time_sec seconds, count times (optional; forever without it). Start it with m:start().'
    },
    {
        group: 'metro',
        kind: 'method',
        name: 'start',
        sig: 'm:start(time, count)',
        doc: 'Starts the metro, optionally with a new time and count. Call again to restart.'
    },
    { group: 'metro', kind: 'method', name: 'stop', sig: 'm:stop()', doc: 'Stops the metro.' },
    {
        group: 'metro',
        kind: 'property',
        name: 'time',
        sig: 'm.time = 0.1',
        doc: "Changes the metro's interval in seconds."
    },
    { group: 'metro', kind: 'function', name: 'metro.free', sig: 'metro.free(m.id)', doc: 'Frees the metro.' },
    { group: 'metro', kind: 'function', name: 'metro.free_all', sig: 'metro.free_all()', doc: 'Frees all metros.' },

    // slew
    {
        group: 'slew',
        kind: 'function',
        name: 'slew.new',
        sig: 'id = slew.new(callback, start_val, end_val, time_sec, q)',
        doc: 'Moves from start_val to end_val over time_sec, calling callback(value) in steps of q (default 1). Returns an id.'
    },
    {
        group: 'slew',
        kind: 'function',
        name: 'slew.to',
        sig: 'slew.to(id, end_val, time)',
        doc: 'Sends a running slew to a new destination from where it is now, optionally with a new time.'
    },
    {
        group: 'slew',
        kind: 'function',
        name: 'slew.freeze',
        sig: 'slew.freeze(id)',
        doc: 'Pauses the slew; slew.to() resumes it.'
    },
    { group: 'slew', kind: 'function', name: 'slew.allfreeze', sig: 'slew.allfreeze()', doc: 'Pauses all slews.' },
    { group: 'slew', kind: 'function', name: 'slew.stop', sig: 'slew.stop(id)', doc: 'Stops and removes the slew.' },
    {
        group: 'slew',
        kind: 'function',
        name: 'slew.allstop',
        sig: 'slew.allstop()',
        doc: 'Stops and removes all slews.'
    },

    // pset
    {
        group: 'pset',
        kind: 'function',
        name: 'pset_init',
        sig: 'pset_init(name)',
        doc: 'Sets the name of the preset files read and written below (pset_<name>_<n>.lua).'
    },
    {
        group: 'pset',
        kind: 'function',
        name: 'pset_write',
        sig: 'pset_write(index, table)',
        doc: 'Saves table as preset number index.'
    },
    {
        group: 'pset',
        kind: 'function',
        name: 'pset_read',
        sig: 'table = pset_read(index)',
        doc: 'Returns preset number index, or nil if there is none.'
    },
    {
        group: 'pset',
        kind: 'function',
        name: 'pset_delete',
        sig: 'pset_delete(index)',
        doc: 'Deletes preset number index.'
    },

    // utils
    {
        group: 'utils',
        kind: 'function',
        name: 'dostring',
        sig: 'dostring(lua_command)',
        doc: 'Runs a string as Lua code.'
    },
    {
        group: 'utils',
        kind: 'function',
        name: 'get_time',
        sig: 'get_time()',
        doc: 'Returns the time in seconds, with microsecond precision.'
    },
    {
        group: 'utils',
        kind: 'function',
        name: 'ps',
        sig: 'ps(formatted_string, ...)',
        doc: 'Prints a formatted string, like printf (string.format).'
    },
    { group: 'utils', kind: 'function', name: 'pt', sig: 'pt(table)', doc: "Prints a table's keys and values." },
    {
        group: 'utils',
        kind: 'function',
        name: 'clamp',
        sig: 'clamp(n, min, max)',
        doc: 'Returns n limited to min..max.'
    },
    {
        group: 'utils',
        kind: 'function',
        name: 'round',
        sig: 'round(n, quant)',
        doc: 'Returns n rounded to the nearest multiple of quant (default 1).'
    },
    {
        group: 'utils',
        kind: 'function',
        name: 'linlin',
        sig: 'linlin(n, slo, shi, dlo, dhi)',
        doc: 'Maps n from the range slo..shi to dlo..dhi.'
    },
    {
        group: 'utils',
        kind: 'function',
        name: 'wrap',
        sig: 'wrap(n, min, max)',
        doc: 'Returns n wrapped into min..max.'
    },

    // system
    { group: 'system', kind: 'function', name: 'help', sig: 'help()', doc: 'Prints the API summary.' },
    {
        group: 'system',
        kind: 'function',
        name: 'device_id',
        sig: 'device_id()',
        doc: 'Returns the device name, e.g. "grid".'
    },
    {
        group: 'system',
        kind: 'function',
        device: 'extended',
        name: 'device_features',
        sig: 'device_features()',
        doc: "What this device has, as a table: api (an integer raised with each addition to the Lua API), ports (the MIDI port names) and sysex (the largest received). Then come the device's own. parterre adds board and grid = {cols, rows}. achene adds encoders, keys, screen = {w, h}, board, ii and cv."
    },
    {
        group: 'system',
        kind: 'function',
        name: 'device_version',
        sig: 'device_version()',
        doc: 'Returns the firmware version.'
    },
    { group: 'system', kind: 'function', name: 'device_reset', sig: 'device_reset()', doc: 'Reboots the device.' },
    { group: 'system', kind: 'function', name: 'ls', sig: 'ls()', doc: 'Lists the files.' },
    { group: 'system', kind: 'function', name: 'cat', sig: 'cat(file)', doc: 'Prints a file.' },
    { group: 'system', kind: 'function', name: 'rm', sig: 'rm(file)', doc: 'Deletes a file.' },
    { group: 'system', kind: 'function', name: 'mem', sig: 'mem()', doc: 'Prints the memory Lua uses, in KB.' },
    { group: 'system', kind: 'function', name: 'gc', sig: 'gc()', doc: 'Runs a full garbage collection, then mem().' },
    {
        group: 'system',
        kind: 'function',
        name: 'require',
        sig: 'require(file)',
        doc: 'Runs a file and returns what it returns.'
    },
    {
        group: 'system',
        kind: 'function',
        name: 'first',
        sig: 'first(file)',
        doc: 'Makes file run at startup (writes init.lua). first() with no file removes init.lua.'
    },

    // files (the C functions behind ls/cat/rm/require)
    {
        group: 'files',
        kind: 'function',
        name: 'fs_list_files',
        sig: 'fs_list_files()',
        doc: 'Returns a table of file names.'
    },
    {
        group: 'files',
        kind: 'function',
        name: 'fs_read_file',
        sig: 'fs_read_file(name)',
        doc: "Returns a file's contents as a string, or false."
    },
    {
        group: 'files',
        kind: 'function',
        name: 'fs_write_file',
        sig: 'fs_write_file(name, text)',
        doc: 'Writes text to a file, replacing it.'
    },
    {
        group: 'files',
        kind: 'function',
        name: 'fs_run_file',
        sig: 'fs_run_file(name)',
        doc: 'Runs a Lua file and returns its results.'
    },
    { group: 'files', kind: 'function', name: 'fs_remove_file', sig: 'fs_remove_file(name)', doc: 'Deletes a file.' },
    {
        group: 'files',
        kind: 'function',
        name: 'fs_file_size',
        sig: 'fs_file_size(name)',
        doc: "Returns a file's size in bytes."
    },
    {
        group: 'files',
        kind: 'function',
        name: 'fs_free_space',
        sig: 'fs_free_space()',
        doc: 'Returns the free space in bytes.'
    },
    { group: 'files', kind: 'function', name: 'fs_reformat', sig: 'fs_reformat()', doc: 'Erases every file.' },

    // parterre firmware (0.4+; before, every one of these was og_*). gh_* are
    // the calls greenhouse uses; achene has them too, except gh_key and
    // gh_mirror (grids only, so they're marked parterre).
    {
        group: 'parterre',
        kind: 'function',
        device: 'parterre',
        name: 'pt_set_mode',
        sig: 'pt_set_mode(m)',
        doc: '0 = iii, 1 = monome serial (norns, serialosc). Saves the mode and reboots.'
    },
    {
        group: 'parterre',
        kind: 'function',
        device: 'parterre',
        name: 'pt_keypads',
        sig: 'pt_keypads()',
        doc: 'Returns a bitmask of the keypad boards that answer. Open Grid kit builds only.'
    },
    {
        group: 'parterre',
        kind: 'function',
        device: 'parterre',
        name: 'pt_i2c_stats',
        sig: 'pt_i2c_stats(reset)',
        doc: 'Prints and returns the keypad bus figures since boot: clock Hz, scans per second, scan avg/max µs, LED write avg/max µs, transfers, failed attempts, failed transfers, boards dropped, stuck buses cleared. With reset true it prints, then counts again from now. Open Grid kit builds only.'
    },
    {
        group: 'parterre',
        kind: 'function',
        device: 'parterre',
        name: 'pt_key_adc',
        sig: 'pt_key_adc(x, y)',
        doc: "Returns a key's last ADC reading, 0-4095 (lower when pressed). monome grid builds only."
    },
    {
        group: 'parterre',
        kind: 'function',
        device: 'parterre',
        name: 'pt_grid_stats',
        sig: 'pt_grid_stats(reset)',
        doc: 'Prints and returns full key scans per second, samples skipped (late interrupts), LED writes and failed LED writes. With reset true it prints, then counts again from now. monome grid builds only.'
    },
    {
        group: 'parterre',
        kind: 'function',
        device: 'parterre',
        name: 'pt_led',
        sig: 'pt_led(r, g, b)',
        doc: 'Sets the status LED color (0-255 each). pt_led() returns it to the mode color.'
    },
    {
        group: 'greenhouse tools',
        kind: 'function',
        device: 'greenhouse',
        name: 'gh_mem',
        sig: 'gh_mem(quiet)',
        doc: 'Prints the C heap in KB and returns free, largest, used, peak, total, high_water (bytes). gh_mem(true) only returns them. On achene it also prints Lua\'s own memory and its exact peak since the script started, and returns them after the others (lua, lua_peak). gh_mem("reset") starts that peak again, to measure one action. The high water counts from power-up and survives a VM restart.'
    },
    {
        group: 'greenhouse tools',
        kind: 'function',
        device: 'parterre',
        name: 'gh_key',
        sig: 'gh_key(x, y, z)',
        doc: 'Injects a key event as if pressed on the grid (1-based; z 1 press, 0 release). Grids only: achene has ach_key.'
    },
    {
        group: 'greenhouse tools',
        kind: 'function',
        device: 'parterre',
        name: 'gh_mirror',
        sig: 'gh_mirror(on)',
        doc: "Streams LED frames as ^^grid(...) lines (greenhouse's grid view). Sends one frame at once. Turns itself off when the serial port closes. Grids only: achene has ach_mirror."
    },
    {
        group: 'greenhouse tools',
        kind: 'function',
        device: 'greenhouse',
        name: 'gh_dump_file',
        sig: 'gh_dump_file(name)',
        doc: 'Prints a file as base64 lines (128 characters each), then "size crc32" (CRC-32 as 8 hex digits) on a line of its own, and returns size, crc32. Reads in small pieces, so it works on files too big for cat() (used by backups).'
    },
    {
        group: 'greenhouse tools',
        kind: 'function',
        device: 'greenhouse',
        name: 'gh_rename_file',
        sig: 'gh_rename_file(old, new)',
        doc: 'Renames a file in one step (one littlefs operation, safe against a power cut), replacing new if it exists. Returns true, or nil and a message.'
    },
    {
        group: 'greenhouse tools',
        kind: 'function',
        device: 'greenhouse',
        name: 'gh_board',
        sig: 'gh_board()',
        doc: 'Returns the board this firmware is built for, e.g. "rp2040_zero" or "pico2" (picks the update file).'
    },
    {
        group: 'greenhouse tools',
        kind: 'function',
        device: 'greenhouse',
        name: 'gh_midi_monitor',
        sig: 'gh_midi_monitor(on)',
        doc: 'Reports every MIDI message sent and received as ^^midi(<i|o>,<b1>,<b2>,<b3>) lines, bytes in hex (the MIDI monitor). Off by default.'
    },
    {
        group: 'greenhouse tools',
        kind: 'function',
        device: 'greenhouse',
        name: 'gh_midi_counts',
        sig: 'gh_midi_counts(on)',
        doc: 'Reports ^^midic(<in>,<out>,<bpm x10>) lines: message totals since boot and the clock tempo (0 without a recent clock), at most twice a second and only when they change.'
    },
    {
        group: 'achene',
        kind: 'event',
        device: 'achene',
        name: 'event_enc',
        sig: 'event_enc(n, d)',
        doc: 'Define this to handle encoder n (1-based) turning d detents. Positive is clockwise. achene sums the steps per main-loop pass, so a fast spin is one call with a bigger d.'
    },
    {
        group: 'achene',
        kind: 'event',
        device: 'achene',
        name: 'event_enc_key',
        sig: 'event_enc_key(n, z)',
        doc: "Define this to handle encoder n's push: z is 1 pressed, 0 released."
    },
    {
        group: 'achene',
        kind: 'event',
        device: 'achene',
        name: 'event_key',
        sig: 'event_key(n, z)',
        doc: 'Define this to handle key n (1-based): z is 1 pressed, 0 released.'
    },
    {
        group: 'achene keys',
        kind: 'function',
        device: 'achene',
        name: 'key_led',
        sig: 'key_led(n, r, g, b)',
        doc: "Sets key n's LED colour (0-255 each), shown at the next key_led_refresh()."
    },
    {
        group: 'achene keys',
        kind: 'function',
        device: 'achene',
        name: 'key_led_all',
        sig: 'key_led_all(r, g, b)',
        doc: 'Sets every key LED to one colour, shown at the next key_led_refresh().'
    },
    {
        group: 'achene keys',
        kind: 'function',
        device: 'achene',
        name: 'key_led_get',
        sig: 'key_led_get(n)',
        doc: "Returns key n's LED colour as r, g, b."
    },
    {
        group: 'achene keys',
        kind: 'function',
        device: 'achene',
        name: 'key_led_refresh',
        sig: 'key_led_refresh()',
        doc: 'Sends the key LED colours to the LEDs.'
    },
    {
        group: 'achene keys',
        kind: 'function',
        device: 'achene',
        name: 'key_led_budget',
        sig: 'key_led_budget(mA)',
        doc: "Sets the LEDs' current limit, at most 400 mA (250 by default): every LED is dimmed evenly to stay under it, and no script can turn that off. Returns the limit and the last frame's estimated draw, in mA."
    },
    {
        group: 'achene screen',
        kind: 'function',
        device: 'achene',
        name: 'screen_clear',
        sig: 'screen_clear()',
        doc: 'Clears the screen buffer, shown at the next screen_refresh().'
    },
    {
        group: 'achene screen',
        kind: 'function',
        device: 'achene',
        name: 'screen_pixel',
        sig: 'screen_pixel(x, y, c)',
        doc: 'Sets a pixel (0-based, 128x64): c is 1 on, 0 off, -1 invert (default 1).'
    },
    {
        group: 'achene screen',
        kind: 'function',
        device: 'achene',
        name: 'screen_line',
        sig: 'screen_line(x0, y0, x1, y1, c)',
        doc: 'Draws a line; c as for screen_pixel.'
    },
    {
        group: 'achene screen',
        kind: 'function',
        device: 'achene',
        name: 'screen_rect',
        sig: 'screen_rect(x, y, w, h, c, fill)',
        doc: "Draws a rectangle's outline, or fills it with fill true. c as for screen_pixel."
    },
    {
        group: 'achene screen',
        kind: 'function',
        device: 'achene',
        name: 'screen_circle',
        sig: 'screen_circle(x, y, r, c, fill)',
        doc: 'Draws a circle of radius r around x, y: its outline, or filled with fill true. c as for screen_pixel (each pixel drawn once, so -1 inverts cleanly).'
    },
    {
        group: 'achene screen',
        kind: 'function',
        device: 'achene',
        name: 'screen_bitmap',
        sig: 'screen_bitmap(x, y, w, h, bits, c)',
        doc: 'Draws a 1-bit image w x h from the string bits: row by row from the top, MSB first, each row padded to whole bytes (the drawBitmap layout of Adafruit GFX). Set bits are drawn with c (as for screen_pixel). Clear bits leave the screen as it is. Too few bytes is an error.'
    },
    {
        group: 'achene screen',
        kind: 'function',
        device: 'achene',
        name: 'screen_text',
        sig: 'screen_text(x, y, s, c)',
        doc: "Draws text in an 8-row line from y down (the norns font's baseline is y + 6). Returns the x after it. c as for screen_pixel."
    },
    {
        group: 'achene screen',
        kind: 'function',
        device: 'achene',
        name: 'screen_text_width',
        sig: 'screen_text_width(s)',
        doc: 'Width of s in pixels in the current font, including the 1 px gap after it.'
    },
    {
        group: 'achene screen',
        kind: 'function',
        device: 'achene',
        name: 'screen_font',
        sig: 'screen_font(n, scale)',
        doc: 'Picks the font: 1 norns (default, proportional), 2 a fixed 5x7. scale 1-4 (default 1) draws each font pixel as a scale x scale block. So a line is 8 x scale rows tall and screen_text_width grows by the same factor.'
    },
    {
        group: 'achene screen',
        kind: 'function',
        device: 'achene',
        name: 'screen_refresh',
        sig: 'screen_refresh()',
        doc: 'Shows what was drawn. Only the pages that changed go to the OLED.'
    },
    {
        group: 'achene screen',
        kind: 'function',
        device: 'achene',
        name: 'screen_contrast',
        sig: 'screen_contrast(v)',
        doc: "Sets the OLED's contrast, 0-255."
    },
    {
        group: 'achene screen',
        kind: 'function',
        device: 'achene',
        name: 'screen_invert',
        sig: 'screen_invert(on)',
        doc: 'Inverts the whole OLED (hardware, no redraw).'
    },
    {
        group: 'achene screen',
        kind: 'function',
        device: 'achene',
        name: 'screen_type',
        sig: 'screen_type(t)',
        doc: 'Sets the OLED controller: "ssd1309" (the 2.42" module, default), "sh1106" or "ssd1306". Returns true: the screen is on SPI, which can\'t tell whether one answered.'
    },
    {
        group: 'achene screen',
        kind: 'function',
        device: 'achene',
        name: 'screen_present',
        sig: 'screen_present()',
        doc: 'true if an OLED answered at start-up or the last screen_type().'
    },
    {
        group: 'achene',
        kind: 'function',
        device: 'achene',
        name: 'enc_count',
        sig: 'enc_count()',
        doc: 'How many encoders achene has: 12.'
    },
    {
        group: 'achene',
        kind: 'function',
        device: 'achene',
        name: 'key_count',
        sig: 'key_count()',
        doc: 'How many keys achene has: 16.'
    },
    {
        group: 'achene',
        kind: 'function',
        device: 'achene',
        name: 'ach_board_rev',
        sig: 'ach_board_rev()',
        doc: "The board's revision, read from its straps: 0 for rev A, 1 for rev 1.1."
    },
    {
        group: 'achene',
        kind: 'function',
        device: 'achene',
        name: 'ach_led',
        sig: 'ach_led(r, g, b)',
        doc: "Takes over the board's status LED (0-255 each, brightness from the brightest channel). ach_led() gives it back."
    },
    {
        group: 'achene',
        kind: 'function',
        device: 'achene',
        name: 'ach_enc',
        sig: 'ach_enc(n, d)',
        doc: "Injects an encoder turn of d detents (clamped to ±1000), as if from the hardware (greenhouse's achene view, tests)."
    },
    {
        group: 'achene',
        kind: 'function',
        device: 'achene',
        name: 'ach_enc_key',
        sig: 'ach_enc_key(n, z)',
        doc: 'Injects an encoder push or release, as if from the hardware.'
    },
    {
        group: 'achene',
        kind: 'function',
        device: 'achene',
        name: 'ach_key',
        sig: 'ach_key(n, z)',
        doc: 'Injects a key press or release, as if from the hardware.'
    },
    {
        group: 'achene',
        kind: 'function',
        device: 'achene',
        name: 'ach_inputs',
        sig: 'ach_inputs()',
        doc: 'Prints the raw input chain (1 = open) and the scan rate: the quickest wiring check.'
    },
    {
        group: 'achene',
        kind: 'function',
        device: 'achene',
        name: 'ach_home',
        sig: 'ach_home()',
        doc: 'Goes home, as holding E1 + E8 pushed for a second does: all notes off on every channel, LEDs and screen cleared, Lua restarted with lib.lua and init.lua.'
    },
    {
        group: 'achene',
        kind: 'function',
        device: 'achene',
        name: 'ach_from_home',
        sig: 'ach_from_home()',
        doc: 'true once after going home (so a launcher can skip its autostart), false after any other start.'
    },
    {
        group: 'achene',
        kind: 'function',
        device: 'achene',
        name: 'ach_launcher',
        sig: 'ach_launcher()',
        doc: 'Runs the launcher built into the firmware, from a script or the REPL.'
    },
    {
        group: 'achene',
        kind: 'function',
        device: 'achene',
        name: 'ach_tools',
        sig: 'ach_tools()',
        doc: "The firmware's built-in tools (the hardware test, CV calibration), as {name, first line} pairs: the launcher's tools page."
    },
    {
        group: 'achene',
        kind: 'function',
        device: 'achene',
        name: 'ach_tool',
        sig: 'ach_tool(name)',
        doc: 'Runs a built-in tool from the firmware\'s copy, as fs_run_file runs a file: ach_tool("test.lua"), ach_tool("cv_cal.lua"). Tools are never files on the device.'
    },
    {
        group: 'achene',
        kind: 'function',
        device: 'achene',
        name: 'ach_read_head',
        sig: 'ach_read_head(name, n)',
        doc: "Returns a file's first n bytes (default 256, at most 4096), stopping at a NUL. nil if there's no such file. Reads a big script's first line or its VERSION line without loading it whole."
    },
    {
        group: 'achene sync and thru',
        kind: 'event',
        device: 'achene',
        name: 'event_sync',
        sig: 'event_sync()',
        doc: "Define this to hear each pulse at the sync in jack. The pulse also arrives as MIDI clock in event_midi when sync_in_config's clock is on."
    },
    {
        group: 'achene sync and thru',
        kind: 'function',
        device: 'achene',
        name: 'sync_out_config',
        sig: 'sync_out_config(ppqn, ms, follow)',
        doc: 'Sets the sync out jack: a pulse every 24/ppqn MIDI clocks (ppqn divides 24, default 2), ms long (1-1000, default 15). It follows "auto" (the clock received while one arrives, else the one sent, the default), "received", "sent" or "off". Keeps what is left out. Returns ppqn, ms, follow. Start restarts the count, and Stop holds the pulses.'
    },
    {
        group: 'achene sync and thru',
        kind: 'function',
        device: 'achene',
        name: 'sync_in_config',
        sig: 'sync_in_config(ppqn, clock)',
        doc: "Sets the sync in jack: pulses at ppqn (divides 24, default 2). With clock true (default) each pulse becomes MIDI clock received, its 24/ppqn clocks spread over the last pulse's interval. Returns ppqn, clock."
    },
    {
        group: 'achene sync and thru',
        kind: 'function',
        device: 'achene',
        name: 'sync_pulse',
        sig: 'sync_pulse()',
        doc: 'Sends one pulse at sync out now (works with follow "off").'
    },
    {
        group: 'achene sync and thru',
        kind: 'function',
        device: 'achene',
        name: 'midi_thru',
        sig: 'midi_thru(usb_trs, trs_usb, trs_trs, clock)',
        doc: "Passes incoming MIDI on in C, before the script sees it: USB to TRS, TRS to USB, TRS to TRS. clock true passes real time and song position too (the sync jack's clock never). A missing argument is off, and all are off at power-up. midi_thru() returns the four."
    },

    // achene ii
    {
        group: 'achene ii',
        kind: 'function',
        device: 'achene',
        name: 'ii_tx',
        sig: 'ii_tx(addr, bytes)',
        doc: 'Queues an ii message for the follower at addr (0-127): bytes is a string of 1-16 bytes, the command first, then its arguments as the follower reads them (string.pack builds them, and lib_ii.lua does it for Just Friends, TXo and ER-301). Sent from C without waiting on the bus. Returns false when the queue (32) is full. The console reports once a follower that never answers.'
    },
    {
        group: 'achene ii',
        kind: 'function',
        device: 'achene',
        name: 'ii_query',
        sig: 'ii_query(addr, bytes, n)',
        doc: 'Queues an ii question: sends bytes as ii_tx does, then reads n bytes (1-16) back, which arrive in event_ii. Returns false when the queue is full.'
    },
    {
        group: 'achene ii',
        kind: 'event',
        device: 'achene',
        name: 'event_ii',
        sig: 'event_ii(addr, cmd, answer)',
        doc: "Define this to get the answers to ii_query: the follower's address, the question's command byte, and the answer as a string of its bytes, or nil when the follower didn't answer. lib_ii.lua's ii.event decodes the answers to its getters."
    },
    {
        group: 'achene ii',
        kind: 'function',
        device: 'achene',
        name: 'ii_speed',
        sig: 'ii_speed(khz)',
        doc: 'Sets the ii bus speed, 10-400 kHz (100 at start-up, right for Eurorack ribbons, or 400 on a short bus). Returns it. ii_speed() only returns it.'
    },
    // achene cv
    {
        group: 'achene cv',
        kind: 'function',
        device: 'achene',
        name: 'cv',
        sig: 'cv(n, volts)',
        doc: "Sends CV output n (1-8, 9-16 on a second expander) toward volts, -5 to 5 (clamped), at its slew time. It is calibrated, so 1 V is an octave. Returns where the output is now. cv(n) only returns it. A 1 kHz timer in C does the glide and the writes. An error when n isn't there: run cv_config first."
    },
    {
        group: 'achene cv',
        kind: 'function',
        device: 'achene',
        name: 'cv_slew',
        sig: 'cv_slew(n, ms)',
        doc: 'Sets the time a change of CV n takes, 0 (at once, the default) to 60000 ms, in a straight line. Returns it. cv_slew(n) only returns it.'
    },
    {
        group: 'achene cv',
        kind: 'function',
        device: 'achene',
        name: 'gate',
        sig: 'gate(n, on)',
        doc: 'Sets gate output n high (true, or a number other than 0) or low (false, nil or 0). Returns it as true or false. gate(n) only returns it. A trigger is a gate set high and set low again from a metro or clock coroutine a few ms later.'
    },
    {
        group: 'achene cv',
        kind: 'function',
        device: 'achene',
        name: 'cv_cal',
        sig: 'cv_cal(n, offset, scale)',
        doc: "Saves CV n's calibration to flash: the output is made from volts × scale + offset (offset under 1 V, scale 0.8-1.25, 1 if left out). cv_cal(n, false) clears it. cv_cal(n) returns offset, scale. The cv_cal tool (ach_tool('cv_cal.lua')) measures them."
    },
    {
        group: 'achene cv',
        kind: 'function',
        device: 'achene',
        name: 'cv_config',
        sig: 'cv_config(units)',
        doc: 'Says how many CV expanders are chained on the header (0, 1 or 2, with 8 CVs and 8 gates each) and saves it to flash. Returns units. cv_config() only returns it. device_features().cv follows it.'
    },
    {
        group: 'achene',
        kind: 'function',
        device: 'achene',
        name: 'ach_mirror',
        sig: 'ach_mirror(on)',
        doc: "Streams the key LEDs as ^^achled(<rrggbb per key>) when they change. Streams each changed screen page as ^^achscr(<page 0-7>,<256 hex>) (128 column bytes, bit 0 the top row). It is for greenhouse's achene view. Sends everything once when turned on, and turns itself off when the serial port closes."
    }
];

/** Lua names offered without docs (keywords and the standard library). */
export const LUA_KEYWORDS = [
    'and',
    'break',
    'do',
    'else',
    'elseif',
    'end',
    'false',
    'for',
    'function',
    'goto',
    'if',
    'in',
    'local',
    'nil',
    'not',
    'or',
    'repeat',
    'return',
    'then',
    'true',
    'until',
    'while'
];

export const LUA_GLOBALS = [
    'print',
    'pairs',
    'ipairs',
    'next',
    'select',
    'type',
    'tostring',
    'tonumber',
    'pcall',
    'error',
    'assert',
    'setmetatable',
    'getmetatable',
    'rawget',
    'rawset',
    'collectgarbage',
    'string.format',
    'string.sub',
    'string.len',
    'string.rep',
    'string.byte',
    'string.char',
    'string.find',
    'string.match',
    'string.gmatch',
    'string.gsub',
    'string.lower',
    'string.upper',
    'table.insert',
    'table.remove',
    'table.concat',
    'table.sort',
    'table.unpack',
    'math.floor',
    'math.ceil',
    'math.abs',
    'math.min',
    'math.max',
    'math.random',
    'math.randomseed',
    'math.sqrt',
    'math.fmod',
    'math.huge',
    'math.pi',
    'math.sin',
    'math.cos',
    'math.tointeger'
];

/**
 * The entries that apply to a device.
 * `tools`: the firmware has greenhouse's tools (parterre, achene); parterre's
 * own pt_* calls then also show on grids.
 * @param {{ deviceId?: string | null, tools?: boolean }} device
 * @returns {ApiEntry[]}
 */
export function apiFor({ deviceId = null, tools = false } = {}) {
    return III_API.filter((entry) => {
        if (entry.device === 'greenhouse' || entry.device === 'extended') return tools;
        if (entry.device === 'parterre') return tools && (!deviceId || deviceId === 'grid');
        if (entry.device && deviceId && entry.device !== deviceId) return false;
        return true;
    });
}

/**
 * Parameter names of a signature: "grid_led(x, y, z, rel)" -> ["x", "y", "z", "rel"].
 * @param {string} sig
 * @returns {string[]}
 */
export function paramsOf(sig) {
    const match = sig.match(/\(([^)]*)\)/);
    if (!match || !match[1].trim()) return [];
    return match[1]
        .split(',')
        .map((p) => p.trim())
        .filter((p) => p && p !== '...');
}
