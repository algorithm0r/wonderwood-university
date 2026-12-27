/** Global Parameters — single namespace for shared constants */
// The cats' sheets: one grid for every cat (ART.md; ASSETS.md, cats), its colourway the image
function catArt(image) {
    return { image, w: 32, h: 32, anims: {
        walk: { rows: { E: 0, S: 1, N: 2 }, frames: 4, fps: 6 }, run: { rows: { E: 3, S: 4, N: 5 }, frames: 8, fps: 12 },
        groom: { row: 6, frames: 12, fps: 6 }, sleep: { row: 7, frames: 10, fps: 2 }, sit: { row: 8, frames: 8, fps: 3 },
        yawn: { row: 9, frames: 11, fps: 5, once: true } } };
}

const params = {
    UI_HEIGHT:          88,  // px reserved at top for HUD (64 main + the timeline strip)
    TIMELINE_HEIGHT:    24,  // px, the day timeline under the HUD, tall enough for a line of text
    MINUTES_PER_SECOND:  2,  // game minutes per real second

    // Art (see ART.md)
    ART_SCALE:    2,   // art pixels → world pixels: 32px art tiles fill the 64px grid
    ART_TILE:    32,   // art tile size (px)
    CHAR_CELL:   72,   // character sheet cell (px), the same in every state's sheet
    CHAR_FOOT_Y: 69,   // feet line inside a cell
    // A character's states, one sheet each (entities/charactersheets.js): frames per row, cycle
    // speed, and rows: 8 directions (S SE E NE N NW W SW) or 1, facing N (back to the viewer, at a
    // desk). A state a character has no sheet for falls back along `fallback`; one that falls back
    // to walk shows walk frame 0, standing
    CHAR_STATES: {
        walk: { frames: 6, fps: 9, rows: 8 },
        idle: { frames: 4, fps: 4, rows: 8, fallback: 'walk' },
        talk: { frames: 4, fps: 6, rows: 8, fallback: 'idle' },
        type: { frames: 4, fps: 8, rows: 1, fallback: 'idle' },
        sit:  { frames: 1, fps: 1, rows: 1, fallback: 'idle' },
        work:    { frames: 4, fps: 6, rows: 1, fallback: 'idle' },   // at a counter or bench, one facing
        write:   { frames: 4, fps: 4, rows: 1, fallback: 'sit' },    // writing at a table, seated
        perform: { frames: 6, fps: 8, rows: 1, fallback: 'idle' },   // Finn's strum
    },
    // A gesture (GestureSystem; CHARACTER_SHEETS' gestures): its strip's frames a second, its frames at
    // least and most (design/visual-pass/PLAN.md: a strip of 4 to 8 cells, facing south), and the s
    // between two at work done standing, least and most (rarer than idle's, the person's own `every`)
    GESTURE: { fps: 6, frames: [4, 8], work: [60, 90], near: 96 },   // near: how close the player stands for a gesture aimed at them (px)
    // How the trees grow where they stand (entities/props.js, TREE_GROWTH; lists.md §3): a cell DEEP
    // steps or more into its stand is old. A snag stands in one in SNAG.every of Larch Hill's deep
    // tall-fir cells (`across` its stands: at least one, at most SNAG.most), none within SNAG.clear
    // cells of a path; the old bigleaf maple likewise, in each stand (BIGLEAF). Understorey: a plant
    // on one in UNDERSTOREY.every of the grass cells south, east or west of an edge fir (never north,
    // where its crown hides it), by hash, up to `jitter` px off its place: `shade` beside it (east or
    // west, where it loses the sun half the day) or where a solid tile (a tree, a wall) stands within
    // `shadow` cells south (the sun's in the south), else `sun`, by hash
    TREES: {
        DEEP: 3,
        SNAG: { every: 40, most: 2, clear: 2, across: true },
        BIGLEAF: { every: 4, most: 2 },
        UNDERSTOREY: { every: 2, shadow: 2, shade: ['swordFern'], sun: ['salal', 'oregonGrape'], jitter: 14 },
        // a seeded maple's room (maple v2, alone in its class): no second within this many cells
        // across and down, the crown being about three cells wide
        SEEDED: { cols: 3, rows: 2 },
    },
    // The background crowd (CrowdSystem; design/visual-pass/lists.md §7): scenery, dressed by seed
    // from the wardrobe. ROSTER: the seeds it dresses (the regulars; none twice in view); EVERY: s
    // between counts (ROSTER_SEED the first); FADE: s to appear or go; BUDGET: ms a frame spent dressing; SPEED: px/s, FAST
    // its share in rain; CLEAR: px kept from a named person. OUT: walkers on the outdoor paths, by
    // [least, most]: at a class change (CHANGE min round each hour and half hour, weekdays 8–5),
    // between, in the evening (EVENING on), in a QUIET part (Larch Hill and the waterfront, rows),
    // a downpour; WEEKEND and SHOWER their shares on campus; none after NIGHT. ROOMS: by room name,
    // its counts only: [days, from, to, least, most] by the clock's hour, the first that holds ('all',
    // 'wk' weekdays, 'we', 'thu', 'fri', 'wk1' week 1), and 'line' where a line forms then, behind the
    // room's `line` station (the café's from 7:40, after Marriott's 7:30); `rain` adds one in rain. Whether a room is open is its building's own
    // `hours` (maps/campus.js), and it empties CLOSING hours before it shuts. A line is LINE_STEP px a
    // person, bending round what stands in its way. ALONE: someone's place to themselves (Webb's
    // staircase about 6 PM, scene 3): while `who` is inside its cells on its days and hours, no
    // walker's way enters them and any walker there goes. STAIRS: with the Grand Staircase's
    // flights (cols, rows) in view, that many of the walkers take them, up or down, by the hour as OUT's;
    // a share PAIR in twos, SIDE px apart. DOORS: outside a building's doors for BEFORE game minutes
    // before each class held at its stations, `count` standing in twos and threes, facing in, half in
    // rain. LAWNS: dry autumn afternoons on campus, `pairs` more crossing the grass in twos, at SLOW
    // the pace, within the view's cap (CAP: by day, CAP_CHANGE at a class change)
    CROWD: {
        ROSTER: 20, ROSTER_SEED: 9000, EVERY: 1, FADE: 0.5, BUDGET: 3, SPEED: 70, FAST: 1.6, CLEAR: 48,
        CLOSING: 0.25, LINE_STEP: 56,
        OUT: { change: [6, 10], between: [1, 3], evening: [0, 1], quiet: [1, 3], downpour: [1, 2],
               CHANGE: 5, EVENING: 19, NIGHT: 23, WEEKEND: 0.5, SHOWER: 0.5, QUIET: [[3, 35], [88, 99]], CAP: 10, CAP_CHANGE: 12 },
        ALONE: [{ who: 'Dr. Webb', days: 'wk', from: 17.5, to: 19.5, cols: [31, 38], rows: [38, 76] }],
        STAIRS: { cols: [33, 36], rows: [38, 76], change: [6, 10], between: [1, 2], evening: [0, 1], PAIR: 0.4, SIDE: 22 },
        DOORS: { 'Lecture Hall': { count: [4, 6], BEFORE: 10 } },
        LAWNS: { pairs: [1, 2], from: 12, to: 17, SLOW: 0.6 },
        ROOMS: {
            'Campus Cafe':   { line: 'cafe-counter', rain: true, hours: [['all', 7 + 40 / 60, 8.5, 0, 2, 'line'], ['all', 8.5, 10, 3, 5, 'line'], ['all', 14, 16, 3, 4], ['all', 18, 20, 0, 2], ['all', 10, 18, 1, 3]] },
            'Library':       { rain: true, hours: [['thu', 16, 17, 0, 2], ['thu', 19, 23, 6, 6], ['wk', 12, 17, 3, 5]] },
            'CS Lab':        { hours: [['thu', 18, 23, 10, 12], ['all', 8, 23, 2, 4]] },
            'Bookstore':     { hours: [['wk1', 9, 17, 3, 5], ['all', 9, 17, 0, 1]] },
            'Registration':  { hours: [['wk1', 8, 17, 4, 8], ['all', 8, 17, 0, 2]] },   // add/drop week: waiting on the benches, a number in hand
            'Dorm':          { rain: true, hours: [['all', 18, 24, 2, 3]] },
            'The Ballast':   { hours: [['fri', 20, 23, 6, 8], ['all', 17, 24, 2, 3]] },
            'Sandwich Shop': { line: 'sandwich-counter', hours: [['all', 12, 13, 3, 4, 'line'], ['all', 10, 18, 0, 1]] },
        },
    },
    // The small scenes (SmallSceneSystem; CONTENT.md §5, "Small scenes"): two or more of the cast
    // sharing gestures at a place and hour, a drawing only. Each: `at` a station (its middle is the
    // place), `days` (daysHold), `from` and `to` in game minutes since 6:00 (as a gig's), `comes`
    // whom it brings there (their gigs: sceneGigs), and `steps`, who does what at once, each done
    // when everyone in it is: a gesture of theirs by name, ['talk', s] facing the step's other
    // talker, or ['wait', s]. NEAR px: the cast still and that close to the place to begin; MAX s a
    // scene may run; CLEAR px: the crowd keeps that far off a scene's place while its window is
    // open, and a room holding one fills at most half its seats
    SCENES: {
        NEAR: 160, MAX: 30, CLEAR: 128,
        LIST: [
            // 1: Dani has it poured and points; he takes the mug. Tuesdays and Thursdays: his 9:00
            // lecture has him on the stairs by 7:20 the other weekdays
            { name: 'The first regular', at: 'cafe-counter', days: ['tue', 'thu'], from: 90, to: 110, comes: ['Dr. Marriott'],
              steps: [{ 'Dani Reyes': 'point' }, { 'Dr. Marriott': ['wait', 2] }, { 'Dr. Marriott': 'coffee' }] },
            // 2: he reads the board twice; she waits with the towel and doesn't point; then they talk
            { name: 'Something different', at: 'cafe-counter', days: 'wk', from: 120, to: 140, comes: ['Dr. Chebib'],
              steps: [{ 'Dr. Chebib': 'menu', 'Dani Reyes': 'towel' }, { 'Dr. Chebib': 'menu' }, { 'Dr. Chebib': ['talk', 5], 'Dani Reyes': ['talk', 5] }] },
        ],
    },
    CHAR_HEAD_Y:  2,   // top of the head inside a cell
    // A character seated at work draws this far (art px) below its seat's anchor, and is cut off
    // at the seat's base line: sit and type frames come out at standing height, so this puts the
    // head at seated height and keeps the legs from showing under the chair (draw only)
    SEAT_DROP:    8,
    SEAT_HIPS:   20,   // art px from a character's feet up to its hips (the sheets' row 49 over CHAR_FOOT_Y)
    // Seated side on at a table (the wardrobe's sit sheet, its east row; the west row its mirror):
    // the thigh's underside on art row `thigh`, resting on the chair's seat, and the seat under it
    // from x `seat[0]` to `seat[1]`, left of the cell's middle facing east
    SIT: { thigh: 54, seat: [24, 36] },
    // A back-wall window is hidden by a standing piece in front of it whose drawn top is more than
    // HIDE px above the wall's base, or a hung one across it (kitWindows); FRAME is where a window's
    // frame lies across its column (px), for a kit that hasn't measured its own (`frame`)
    WINDOWS: { HIDE: 100, FRAME: [14, 50] },
    SURFACE_APART: 6,   // cells: no two of a ground surface's marks alike nearer (maps/autotile.js)
    // The ground's wear (maps/autotile.js, wearGround): a surface's busiest SHARE of its cells by
    // the baked week's steps (maps/wear_counts.js) wears, with the fixed places: the cell outside
    // each door, the ground under the SEATS outside, and the cell in front of each of the COUNTERS
    // and each station
    WEAR: { SHARE: 0.05, SEATS: ['parkBench', 'busShelter', 'bikeRack'],
            COUNTERS: ['kitchenCounter', 'cafeCounter', 'sandwichCounter', 'barCounter', 'coffeeCounter', 'windowCounter',
                       'circulationDesk', 'hotelDesk', 'registrationDesk'] },
    CULL_MARGIN: 384,  // px beyond the view still drawn: covers the tallest prop above its base
    PROP_VARIANT_NEAR: 96,   // px: two props of a type whose base points are this close differ in variant where they can (withVariants)
    // E's one reach: px from the player's centre to a station, shop, bed or person it acts on
    // (interactTarget); an open talk or shop closes once the player is LEAVE_RADIUS away
    INTERACT_RADIUS: 52,
    LEAVE_RADIUS:    78,  // 1.5 x INTERACT_RADIUS
    SEAT_FRONT:      24,  // px in front of a solid seat (a bench) its reading point stands (game.readSeats)
    GIG_EARLY:        5,  // game minutes early an NPC means to reach a gig (a lecture's board), over its walk there
    // The player's walk, px/s: from the dorm bed to a Lecture Hall desk (97-104 cells) is 57-61 game
    // minutes, so the default alarm's wake makes Monday's 9:00 lecture with minutes to spare
    // (pilot_check, walkToLecture; 180 made it 69-74, after its 9:10)
    PLAYER_SPEED:   216,
    // The player the game begins with when no one chooses (the character creator's blank name and
    // its first look; headlessGame's; startGame() with nothing): Alex Chen, his look rebuilt from
    // the wardrobe (design/character-creator.md §3)
    PLAYER_NAME: 'Alex Chen',
    PLAYER_OUTFIT: { skin: '#f0b795', hair: { piece: 'short_dark_hair', colour: '#2c2a2e' },
                     top: { piece: 'plain_grey_hoodie', colour: '#8b8f97' }, bottoms: { piece: 'blue_jeans', colour: '#3f5f86' },
                     shoes: { piece: 'white_sneakers', colour: '#e8e6e0' }, back: { piece: 'dark_navy_backpack', colour: '#3c5a7c' } },
    // The character creator's screen (creator.js; design/character-creator.md §1), in px on its W × H:
    // the paper panel's box (its rim outside it, 40,30 to 920,510) on the dark GROUND; the line
    // between the columns (SPLIT) and the left one's middle; the title, the figure (the character
    // cell at FIGURE times, from FIGURE_Y), its turn arrows and walk key, and the note (its first
    // line's middle, two lines at most); the right column's rows from TOP (the name's height, a
    // row's, a section rule's), a row's label, value (a stepper with STEP px between its arrows, or
    // swatches, PITCH apart) and right end (⚠); the buttons; the keys line under the panel; letters
    // in a name; and the ms a frame spent dressing the figure
    CREATOR: {
        W: 960, H: 540, GROUND: '#0d0d1a',
        PANEL: { x: 60, y: 50, w: 840, h: 440 }, SPLIT: 380, LEFT_MID: 210,
        TITLE_Y: 76, FIGURE: 4, FIGURE_Y: 92, TURN: { x: 121, y: 386, w: 178 }, WALK_Y: 432,
        NOTE: { x: 64, y: 458, w: 308 },
        TOP: 56, NAME: 32, ROW: 22, RULE: 10, LABEL: 396, VALUE: 488, RIGHT: 884,
        STEP: 176, SWATCH: 16, PITCH: 22,
        BUTTON: { Y: 452, H: 24, PAD: 16, GAP: 24 },
        KEYS_Y: 514, KEYS_GAP: 18,
        KEYS: [[['\u2191', '\u2193'], 'choose'], [['\u2190', '\u2192'], 'change'], [['Q', 'E'], 'turn'], [['Space'], 'walk'], [['R'], 'surprise me'], [['Enter'], 'next or press']],
        NAME_MAX: 32, BUDGET: 3,
    },
    // How a person meets what blocks (systems/movement.js, design/collision.md §3): the collider
    // is the FEET, a box at the bottom centre of the 48 x 48 draw box ({ w, h, x, y }: size and
    // offset), so only the feet meet things and the body overlaps what's behind it; a move along
    // one axis that's blocked looks up to NUDGE px sideways for a way round (a third of a tile)
    MOVE: { FEET: { w: 28, h: 14, x: 10, y: 32 }, NUDGE: 22 },
    // A save (systems/save.js): its shape's VERSION, bumped whenever a saved component or the
    // world's shape changes (a save from another is refused), and the local-storage KEY the named
    // saves are kept under
    SAVE: { VERSION: 4, KEY: 'professor-life-sim:save' },     // 4: skills in hundredths of a point (item 80); 3: NPCState has the brain's chosen task and the minute it chose (item 65)
    // Dev tools (systems/devpanel.js): ON in the repo, off in a published build (tools/publish.sh
    // turns it off, and with it the panel); KEY opens the panel. A skip steps the game SKIP_DT s a
    // frame (setup.js, skipTo); run by the game's own loop, it takes SKIP_MS ms of those steps a
    // frame, then draws (skipFrame)
    DEV: { ON: false, KEY: '`', SKIP_DT: 1 / 10, SKIP_MS: 30 },
    ALARM_DEFAULT:    8,  // the bed's alarm, as it opens (SleepSystem: one of ALARM_HOURS)
    NAME_RADIUS:    192,  // px from the player within which a building's name shows, by its door

    // A prop drawn taller than FADE_HEIGHT (world px; a cell and a half, so walk-on steps and low
    // furniture stay solid) fades to FADE_ALPHA while it hides the player, easing over FADE_TIME s
    FADE_HEIGHT: 96,
    FADE_ALPHA:  0.4,
    FADE_TIME:   0.15,

    // A kit wall's face, art px (design/doors.md §1): the kits' piece cells, their faces' rects and
    // the pieces hung on a back wall follow from it (maps/buildingkit.js, entities/props.js). Every
    // kit is at full height, 84 (the kits were made at 42)
    KIT_WALL_FACE: 84,

    // What ties a scene's pieces together (systems/contact.js; ART.md, "Union"). Lengths in art px.
    // INK the shadows' colour, a warm near-black; WALL and SIDE a room's shade out from its back and
    // side walls, as [px, alpha] steps; GROUND and ONWALL the alphas of what stands or hangs; LEAN
    // how far a shadow falls right and down; TOUCH how near its foot line a thing touches the ground;
    // DEEP the deepest a flat shadow gets; PERSON a person's half width; TREE the height from which a
    // plant's shade is its crown's; AGAINST how near a back wall (world px) a prop throws on it;
    // WINDOW the day through a back window: `top` px out from the wall, `h` long, two panes and a bar
    CONTACT: {
        INK: '#1a1020', WALL: [[3, 0.34], [5, 0.2], [8, 0.1]], SIDE: [[3, 0.2], [4, 0.09]],
        GROUND: 0.34, ONWALL: 0.38, LEAN: [3, 2], TOUCH: 7, DEEP: 11, PERSON: 11, TREE: 90, AGAINST: 12,
        WINDOW: { color: '#fff0c8', alpha: 0.2, rain: 0.35, top: 14, h: 38, bar: 18, pane: 7, lean: 0.35 },
    },
    // The showpiece trees (design/campus-layout.md §9.6): a tree of these types, as its cell's
    // tree zone gives it, must stand clear of every back wall's reach, trunk and all (strip_check);
    // any other may stand behind a wall, its crown over the roofline
    SHOWPIECE_TREES: ['cherry', 'autumn'],

    // Seasons (design/seasons.md): the quarter's season holds all quarter (seasonOf); a winter day
    // is a snow day one in SNOW_DAY_ODDS, by a hash of the day, never in finals week (weatherOf).
    // The scattered decals come and go with the season: each lies on 1 in N of its cells, 0 none
    // (streetDecals: leaves beside any tree, petals under and beside the cherries)
    SEASONS: ['fall', 'winter', 'spring', 'summer'],
    SNOW_DAY_ODDS: 20,
    SEASON_DECALS: {
        leaves:  { fall: 4,  winter: 8, spring: 0,  summer: 12 },
        petals:  { fall: 0,  winter: 0, spring: 3,  summer: 0 },
        puddles: { fall: 12, winter: 6, spring: 12, summer: 0, rain: 6 },   // rain: on a rain day, any season
    },

    // Rain (design/rain.md): a rain day is the day's weather (weatherOf: snow first, then rain on
    // RAIN_CHANCE[season] percent of days, by a hash of its own). On one, each clock hour falls at a
    // strength from SPELLS (0 a break, 0.4 drizzle, 0.7 steady, 1 a downpour), eased in over EASE
    // minutes (rainOf); the day is OVERCAST in place of DAY and GOLDEN (daylightOf); the ground
    // outdoors is shaded WET_PAVED or WET_GRASS, pools there are WET_GAIN strong, and puddles lie at
    // SEASON_DECALS.puddles.rain. Streaks: DENSITY per px² of view at strength 1, LEN px long,
    // falling SPEED px/s with SLANT px across per px down; DAY_STREAK at DAY_ALPHA by day, the
    // ambient lifted by NIGHT_LIFT at NIGHT_ALPHA in the dark, a light's colour up to LIT_ALPHA in
    // its reach (a lamp's reaches LAMP_UP px above its pool, to its globes). Splashes on paving and
    // rings on water: SPLASH_DENSITY, each SPLASH_TIME s; two rings in each puddle, RING_TIME s
    // each. Halos swell HALO_GAIN. An umbrella's canopy is centred UMBRELLA.y art px above the
    // foot, `lean` art px toward the facing (Rain)
    RAIN_CHANCE: { fall: 50, winter: 50, spring: 33, summer: 10 },
    RAIN: {
        SPELLS: [0, 0.4, 0.4, 0.7, 0.7, 1], EASE: 10,
        OVERCAST: [196, 202, 214], WET_PAVED: [222, 224, 232], WET_GRASS: [240, 242, 244], WET_GAIN: 1.3,
        DENSITY: 1 / 1800, LEN: 20, SPEED: 1000, SLANT: -0.2,
        DAY_STREAK: [214, 222, 236], DAY_ALPHA: 0.34, NIGHT_LIFT: 1.9, NIGHT_ALPHA: 0.16, LIT_ALPHA: 0.95, LAMP_UP: 236,
        SPLASH_DENSITY: 1 / 9000, SPLASH_TIME: 0.3, RING_TIME: 0.8, HALO_GAIN: 1.3,
        UMBRELLA: { y: 67, lean: 2 },
    },

    // Steam off the street on winter mornings (before STEAM.until) and smoke off the lit houses on
    // fall and winter evenings (from SMOKE.from hours before sunset) (Wisps, design/ambient-life.md
    // §3): each source's `puffs` along a `life` s cycle, soft discs overlapping into a column, each
    // rising `rise` art px, drifting `drift` east and wandering up to `wander` either way as it goes,
    // growing from `size[0]` to `size[1]` art px across, `alpha` at most, fading in over FADE_IN of
    // its life and out; `gaps` of them skipped each cycle, so steam breaks up. Their colour times the
    // ambient, never darker than a character's (LIGHT.CHAR_MIN)
    WISPS: {
        FADE_IN: 0.15,
        STEAM: { until: 10, puffs: 12, life: 1.8, rise: 18, drift: 0, wander: 8, size: [6, 16], gaps: 0.25,
                 color: [250, 252, 255], alpha: 0.6 },
        SMOKE: { from: 1, puffs: 28, life: 6, rise: 70, drift: 18, wander: 4, size: [4, 14], gaps: 0,
                 color: [206, 206, 212], alpha: 0.7 },
    },

    // Ambient life (design/ambient-life.md): each kind lives on its habitat's cells (CritterSystem's
    // named rules), is about in its seasons, `hours` ('day': sunrise to sunset; 'always'; the
    // daylight phases it's out in; or either by season) and weather (`snow` 0: never on a snow day;
    // `rain`: its count's share in drizzle, steady rain and a downpour; `winter`: its count's share
    // in winter), up to `map` near the view and `view` in it (VIEW_MAX of all kinds), in groups of
    // `group`; it flees any agent within `flee` px, walking at `walk` px/s and fleeing at `run`, to
    // its `cover` (a bird: the air; a kind with a cover rule: there, where it's hidden, and it comes
    // out `back` s after, once no one's within `flee` of it; else open ground or water, as its
    // `fleeTo` rule has it). It rests `rest` s at a time, in one of its `idles`. A bird (`flies`)
    // takes off and lands over CLIMB s (its own `climb`, if slower), flying CLIMB_ALT px up, its
    // shadow SHADOW dark beneath it; a gull (`fly: 'day'`) stays put at night.
    // `art`: its sheet, in w × h art px cells, facing east (mirrored heading west), and its `anims`
    // by name: a `row` (or `rows` by facing, E, S and N), its `frames` and `fps`, and `once` for one
    // played through and then back to rest; `foot` the ground line's row in a cell, if not its
    // bottom; `images` for a kind in more than one colourway, picked per animal. A bird's `fly`
    // sheet is laid out as FLIGHT: a take-off frame, a flap's frames (first to last, looped at its
    // fps) and a glide. A kind with no art isn't about. The crow commute: at dusk in fall and winter,
    // COMMUTE.birds crows cross the sky eastward, high, over COMMUTE.minutes game minutes, flapping
    // COMMUTE.flap s of every COMMUTE.beat and gliding the rest. A squirrel climbs its trunk at
    // TRUNK.speed art px/s to the crown (TRUNK.crown, by tree or its drawing, art px over the foot), fading into
    // it over its last TRUNK.fade px; a cat fades into its cover over HIDE s
    CRITTERS: {
        VIEW_MAX: 8, MARGIN: 3, CLIMB: 0.5, CLIMB_ALT: 48, SHADOW: 0.22, HIDE: 0.6,
        FLIGHT: { takeoff: 0, flap: [1, 4], glide: 5 },
        COMMUTE: { birds: [12, 20], minutes: 20, after: 10, alt: [0.08, 0.3], speed: 160, beat: 2, flap: 1.3 },
        TRUNK: { speed: 30, fade: 12, crown: { maple: 62, maple_v2: 54, maple_v3: 53, cherry: 44, autumn: 52 } },
        crow:     { habitat: 'lawn', flies: true, hours: 'day', map: 10, view: 4, group: [2, 4], flee: 96, walk: 30, run: 180, back: 40,
                    idles: ['idle', 'idle', 'caw'],
                    art: { image: 'sprites/props/crow_loop.png', w: 12, h: 12, anims: { idle: { frames: 4, fps: 2 },
                           caw: { row: 1, frames: 4, fps: 5, once: true }, walk: { row: 2, frames: 4, fps: 8 } },
                           fly: { image: 'sprites/props/crow_fly.png', w: 16, h: 14, fps: 10 } } },
        // Pigeons (lists.md §5): a flock of 4 or 5 on Customs Plaza's pavers or the rail line by day,
        // no two alike (`flock`: each a colourway of its own), lifting together when someone comes
        // within 96 px and landing again 6 to 10 cells off (`lands`), any way but back toward whoever
        // it was (`away`; along the rail line, a strip, the far side has none). Each colourway flies
        // on its own strip, in the crow's timing
        pigeon:   { habitat: 'pavers', flies: true, flock: true, lands: [6, 10], away: -0.3, hours: 'day', map: 12, view: 6, group: [4, 5], flee: 96,
                    walk: 20, run: 200, back: 40, rest: [2, 6],
                    art: { images: ['pigeon', 'pigeon_check', 'pigeon_red', 'pigeon_white', 'pigeon_dark']
                                       .map(n => ({ image: `sprites/props/${n}.png`, fly: `sprites/props/${n}_fly.png` })), w: 12, h: 12, anims: {
                           idle: { row: 0, frames: 4, fps: 3 }, walk: { row: 1, frames: 4, fps: 8 } },
                           fly: { image: 'sprites/props/pigeon_fly.png', w: 16, h: 14, fps: 10 } } },
        gull:     { habitat: 'perch', flies: true, hours: 'always', fly: 'day', map: 10, view: 4, winter: 2, flee: 128, run: 200, back: 60,
                    idles: ['idle', 'idle', 'call'],
                    // the first-winter young, one gull in three in fall and winter (lists.md §5), with its own flight
                    art: { images: ['sprites/props/gull_loop.png', 'sprites/props/gull_loop.png',
                                    { image: 'sprites/props/gull_juv_loop.png', fly: 'sprites/props/gull_juv_fly.png', seasons: ['fall', 'winter'] }],
                           w: 18, h: 16, anims: { idle: { frames: 4, fps: 1 }, call: { row: 1, frames: 4, fps: 4, once: true } },
                           fly: { image: 'sprites/props/gull_fly.png', w: 24, h: 18, fps: 6 } } },
        squirrel: { habitat: 'underTrees', cover: 'trunk', hours: 'day', map: 6, view: 2, winter: 0.5, rain: [1, 0.5, 0], snow: 0,
                    flee: 128, walk: 60, run: 220, back: 30, idles: ['idle', 'idle', 'alert'],
                    // grey, the fox squirrel and the black morph, one in four (lists.md §5)
                    art: { images: ['sprites/props/squirrel.png', 'sprites/props/squirrel.png', 'sprites/props/squirrel_fox.png', 'sprites/props/squirrel_black.png'],
                           w: 16, h: 16, anims: {
                        idle: { row: 0, frames: 4, fps: 4 }, walk: { row: 1, frames: 4, fps: 10 },
                        run: { row: 1, frames: 4, fps: 16 }, climb: { row: 2, frames: 2, fps: 8 }, alert: { row: 3, frames: 4, fps: 3, once: true } } } },
        catTabby: { habitat: 'porch', porch: 'houseCream', cover: 'porch', animal: 'tabby', map: 1, view: 1, rain: [0, 0, 0], snow: 0,
                    hours: { spring: 'day', summer: 'day', fall: ['dusk', 'night', 'dawn'], winter: ['dusk', 'night', 'dawn'] },
                    flee: 160, walk: 40, run: 60, back: 90, idles: ['groom', 'sleep', 'sleep', 'sit', 'yawn'], rest: [8, 30],
                    art: catArt('sprites/props/cat_tabby.png') },
        // The same tabby in its other hours, on Ruth's sill over her bed (window 25, `sill`; 28 has the TV, 30 the counter): one
        // animal with the porch's (`animal`), so it's never in both places. Behind glass, it never flees
        catTabbySill: { habitat: 'sill', sill: { finish: 'ruth', col: 25 }, animal: 'tabby', map: 1, view: 1, flee: 0,
                    hours: { spring: ['dusk', 'night', 'dawn'], summer: ['dusk', 'night', 'dawn'], fall: 'day', winter: 'day' },
                    idles: ['sleep', 'sleep', 'groom', 'sit'], rest: [8, 30], art: catArt('sprites/props/cat_tabby.png') },
        catBlack: { habitat: 'ballastLot', cover: 'cars', hours: ['dusk', 'night', 'dawn'], map: 1, view: 1, rain: [0, 0, 0], snow: 0,
                    flee: 160, walk: 40, run: 60, back: 90, idles: ['groom', 'sleep', 'sleep', 'sit', 'yawn'], rest: [8, 30],
                    art: catArt('sprites/props/cat_black.png') },
        // The visual pass's cats (lists.md §5): the ginger on the first condo's step by day, going in
        // at its door (whose it is, the content writer's); the tuxedo at the teal house's porch
        catGinger: { habitat: 'step', step: 'condo', cover: 'door', hours: 'day', map: 1, view: 1, rain: [0, 0, 0], snow: 0,
                    flee: 160, walk: 40, run: 60, back: 90, idles: ['groom', 'sit', 'sit', 'sleep', 'yawn'], rest: [8, 30],
                    art: catArt('sprites/props/cat_ginger.png') },
        // the grey is Pickle, the café flyer's lost cat (CONTENT §8): glimpsed behind the condos at
        // night, under a hedge or a bin, and gone at half again the tabby's distance
        catGrey:  { habitat: 'condoBack', cover: ['hedges', 'bins'], hours: ['dusk', 'night', 'dawn'], map: 1, view: 1, rain: [0, 0, 0], snow: 0,
                    flee: 240, walk: 40, run: 60, back: 90, idles: ['groom', 'sit', 'sit', 'yawn'], rest: [8, 30],
                    art: catArt('sprites/props/cat_grey.png') },
        catTuxedo: { habitat: 'porch', porch: 'houseTeal', cover: 'porch', hours: ['dusk', 'night', 'dawn'], map: 1, view: 1, rain: [0, 0, 0], snow: 0,
                    flee: 160, walk: 40, run: 60, back: 90, idles: ['groom', 'sleep', 'sit', 'yawn'], rest: [8, 30],
                    art: catArt('sprites/props/cat_tuxedo.png') },
        duck:     { habitat: 'seawallWater', fleeTo: 'openWater', hours: ['day', 'dusk'], map: 5, view: 5, winter: 2, group: [3, 5],
                    flee: 96 + 64, walk: 12, run: 30, back: 60, idles: ['idle', 'idle', 'dabble'],   // 96 from the seawall's edge
                    // the mallards, joined in winter by American wigeons, a pair in about three birds (lists.md §5)
                    art: { images: ['sprites/props/duck.png', 'sprites/props/duck_hen.png', 'sprites/props/duck.png', 'sprites/props/duck_hen.png',
                                    { image: 'sprites/props/wigeon.png', seasons: ['winter'] }, { image: 'sprites/props/wigeon_hen.png', seasons: ['winter'] }],
                           w: 24, h: 16, foot: 13, anims: {
                        idle: { row: 0, frames: 4, fps: 3 }, walk: { row: 0, frames: 4, fps: 4 }, run: { row: 0, frames: 4, fps: 8 },
                        dabble: { row: 1, frames: 4, fps: 3, once: true } } } },
        heron:    { habitat: 'shallows', flies: true, fleeTo: 'away', climb: 1.2, hours: ['dawn', 'dusk'], map: 1, view: 1, snow: 0,
                    flee: 256, walk: 8, run: 90, back: 300, idles: ['idle', 'idle', 'strike', 'preen'], rest: [4, 12],
                    // a young of the year one time in three, summer and fall: browner, no plume (its own flight)
                    art: { images: ['sprites/props/heron.png', 'sprites/props/heron.png',
                                    { image: 'sprites/props/heron_juv.png', fly: 'sprites/props/heron_juv_fly.png', seasons: ['summer', 'fall', 'winter'] }],
                        w: 28, h: 40, anims: {
                        idle: { row: 0, frames: 4, fps: 1 }, walk: { row: 1, frames: 4, fps: 3 }, strike: { row: 2, frames: 4, fps: 6, once: true },
                        preen: { row: 3, frames: 4, fps: 2, once: true } },
                        fly: { image: 'sprites/props/heron_fly.png', w: 40, h: 28, fps: 3 } } },
        // The visual pass's new kinds (lists.md §5). The raccoon: by the bins and the Ballast lot
        // dusk to dawn, under the nearest porch or parked car (the Ballast lot's) by day or when frightened, walking there unhurried
        // and trotting when it's fled
        raccoon:  { habitat: 'bins', cover: ['porches', 'cars'], hours: ['dusk', 'night', 'dawn'], map: 3, view: 2,
                    flee: 128, walk: 30, run: 90, back: 120, idles: ['forage', 'forage', 'sit'], rest: [4, 14],
                    art: { images: ['sprites/props/raccoon.png', 'sprites/props/raccoon_grey.png'], w: 48, h: 48, anims: {
                        walk: { rows: { E: 0, S: 1, N: 2 }, frames: 4, fps: 6 }, run: { rows: { E: 3, S: 4, N: 5 }, frames: 8, fps: 12 },
                        forage: { row: 6, frames: 7, fps: 6 }, sit: { row: 7, frames: 8, fps: 4 } } } },
        // The cottontail: Larch Hill's lawns at dawn and dusk, spring to fall, to the nearest hedge
        // when frightened; the wild one mostly, now and then a feral white or black
        cottontail: { habitat: 'larchLawns', cover: 'hedges', hours: ['dawn', 'dusk'], winter: 0, map: 3, view: 2, snow: 0,
                    flee: 128, walk: 40, run: 160, back: 60, idles: ['idle', 'nibble', 'nibble'], rest: [3, 10],
                    art: { images: ['sprites/props/rabbit.png', 'sprites/props/rabbit.png', 'sprites/props/rabbit.png',
                                    'sprites/props/rabbit_white.png', 'sprites/props/rabbit_black.png'], w: 32, h: 32, anims: {
                        idle: { row: 0, frames: 1, fps: 1 }, walk: { rows: { E: 0, S: 1, N: 2 }, frames: 8, fps: 10 },
                        run: { rows: { E: 0, S: 1, N: 2 }, frames: 8, fps: 18 }, nibble: { row: 3, frames: 7, fps: 5 } } } },
        // The harbour seal: by day, hauled out on a dock float or swimming near the floats and the
        // log boom; frightened, it dives where it is and surfaces DIVE cells further out, swimming
        seal:     { habitat: 'floats', dives: [4, 6], hours: 'day', map: 1, view: 1, flee: 128, back: 20, rest: [6, 20],
                    art: { image: 'sprites/props/seal.png', w: 48, h: 24, anims: {
                        hauled: { row: 0, frames: 4, fps: 1 }, swim: { row: 1, frames: 4, fps: 2 }, dive: { row: 2, frames: 4, fps: 3, once: true } } } },
        // The banana slug: on the woods' floor and the paths beside it and by the nurse logs, on a
        // rain day and the morning after one (`wet`: until that hour), spring to fall. It never
        // flees: it can't
        slug:     { habitat: 'woodsFloor', wet: 12, hours: 'always', winter: 0, snow: 0, map: 6, view: 2, flee: 0, walk: 6, back: 0,
                    idles: ['idle', 'idle', 'still'], rest: [10, 30],
                    art: { image: 'sprites/props/banana_slug.png', w: 16, h: 8, anims: {
                        idle: { row: 1, frames: 1, fps: 1 }, still: { row: 1, frames: 4, fps: 2, once: true }, walk: { row: 0, frames: 4, fps: 2 } } } },
        // The Steller's jay: hopping on the ground under the firs at the woods' edges by day, and up
        // into the nearest of them when someone comes; louder in fall (its `idles` by season)
        jay:      { habitat: 'firEdge', cover: 'firs', flies: true, hours: 'day', map: 4, view: 2, flee: 128, walk: 30, run: 180, back: 20,
                    idles: { fall: ['idle', 'caw', 'caw'], all: ['idle', 'idle', 'caw'] },
                    art: { image: 'sprites/props/stellers_jay_loop.png', w: 12, h: 12, anims: { idle: { frames: 4, fps: 2 },
                           caw: { row: 1, frames: 4, fps: 5, once: true }, walk: { row: 2, frames: 4, fps: 8 } },
                           fly: { image: 'sprites/props/stellers_jay_fly.png', w: 16, h: 14, fps: 10 } } },
        // The cormorant: on the pilings with the gulls by day (their seeds, one bird to a piling),
        // its wings held out to dry; it goes for anyone within 160 px, piling or not (`wary`)
        cormorant: { habitat: 'pilings', flies: true, wary: true, hours: 'day', map: 3, view: 2, flee: 160, run: 150, back: 60,
                    idles: ['idle', 'idle', 'dry'], rest: [4, 12],
                    art: { image: 'sprites/props/cormorant.png', w: 36, h: 28, anims: {
                        idle: { row: 0, frames: 4, fps: 1 }, dry: { row: 1, frames: 8, fps: 1, once: true } },
                        fly: { image: 'sprites/props/cormorant_fly.png', w: 32, h: 20, fps: 6 } } },
        // The bald eagle: still on the snag's spike (tallFir v3) by day, on some days (`days`: the
        // share of a season's days, most in winter); it lifts off slowly over the trees toward the water
        eagle:    { habitat: 'snag', flies: true, fleeTo: 'water', climb: 2.5, hours: 'day', days: { winter: 0.6, all: 0.2 }, map: 1, view: 1,
                    flee: 256, run: 70, back: 300, idles: ['idle'], rest: [6, 20],
                    art: { image: 'sprites/props/bald_eagle.png', w: 28, h: 36, anims: { idle: { row: 0, frames: 4, fps: 1 } },
                           fly: { image: 'sprites/props/bald_eagle_fly.png', w: 48, h: 26, fps: 4 } } },
        // Where on the snag the eagle grips (art px from the tree's foot: across, up): the dead
        // spike's side under its top, where its own stub of branch meets it
        SNAG_PERCH: [4, 158],
        // A back-wall window's inside sill, art px up from the wall's base (the house finishes' sash)
        SILL_UP: 11,
    },

    // Day and night (design/day-night.md §1): light by clock hour (6 to 26, 2 AM). The scene is
    // multiplied by an ambient colour (white: unchanged) blended through the day's keyframes, set
    // from the season's sunrise and sunset (clock hours; daylightOf). The lamps are on from
    // LAMPS_ON minutes from sunset to LAMPS_OFF minutes from sunrise (lampsOn). No character is
    // drawn darker than CHAR_MIN. A lit room (an open building's: buildingOpen) takes ROOM light
    // where it's brighter than the ambient, and its doors throw SPILL; while a gig runs in it, its
    // house lights are down (GIG_ROOM, at any hour) and a SPOT lights the stage. A sprite's tinted
    // copy is kept by its light rounded to TINT_STEP, up to TINT_KEEP copies an image, and at most
    // TINT_BUDGET new copies are made a frame (Lighting)
    DAYLIGHT: { fall:   { sunrise: 7.25, sunset: 17.5 }, winter: { sunrise: 7.75, sunset: 16.25 },
                spring: { sunrise: 6,    sunset: 20.25 }, summer: { sunrise: 5.5, sunset: 21 } },
    LIGHT: {
        DAY: [255, 255, 255], GOLDEN: [255, 222, 178], DUSK: [150, 128, 168], DAWN: [170, 150, 180],
        NIGHT: [70, 82, 135], LATE: [52, 62, 110], SNOW_NIGHT: [96, 108, 158],   // a snow day's night, lit by the snow
        DAWN_BEFORE: 30, DAWN_AFTER: 20, GOLDEN_FOR: 60, DUSK_FOR: 35,   // minutes
        LATE_FROM: 23, LATE_RAMP: 60,                                    // clock hour, minutes
        LAMPS_ON: -10, LAMPS_OFF: 10,                                    // minutes from sunset, from sunrise
        CHAR_MIN: [150, 150, 175],
        ROOM: [255, 236, 200],                                           // a lit room: warm, near full
        // A lit building's door throws a warm wedge onto the ground outside, `reach` px from the
        // wall (`northReach` from a back wall's top, across the back strip to the street behind),
        // widening `spread` px each side, from `strength` at the door to nothing
        SPILL: { reach: 96, northReach: 170, spread: 24, strength: 0.8 },
        // The lights things throw while they're lit (a prop type's `lit`): a pool of `color`,
        // `radius` px, squashed to `squash` high for the 3/4 view, from full at its centre to
        // nothing at its edge (the ground takes it whole, a sprite standing in it `spriteGain` of
        // it), and a halo at each of the thing's halo points, `halo` px, from `haloStrength` to
        // nothing. A light without a radius throws no pool
        LAMP:    { color: [255, 214, 150], radius: 150, squash: 0.7, spriteGain: 0.4, halo: 26, haloStrength: 0.45 },
        NEON:    { color: [255, 96, 176],  radius: 96,  squash: 0.7, spriteGain: 0.4, halo: 30, haloStrength: 0.35 },
        JUKEBOX: { color: [255, 196, 120], radius: 56,  squash: 0.7, spriteGain: 0.3 },
        SHELTER: { color: [176, 206, 255], radius: 90,  squash: 0.7, spriteGain: 0.4 },
        SMALL:   { color: [255, 200, 130], radius: 60,  squash: 0.7, spriteGain: 0.3 },   // a lava lamp, a floor lamp
        UPLIGHT: { color: [255, 226, 176], radius: 72,  squash: 0.7, spriteGain: 0.8 },   // the W's, washing its face
        DIAL:    { color: [255, 232, 176], halo: 40, haloStrength: 0.45 },              // the Customs House's backlit dial
        GIG_ROOM: [120, 84, 110],
        // The ground outdoors is wet (design/day-night.md §3.2): a pool there is WET_GAIN[season]
        // strong (1 if none; never on a snow day, when snow scatters the light), and a puddle in
        // one glints, drawn again in the pool's colour at GLINT of its strength
        WET_GAIN: { winter: 1.25 }, GLINT: 0.7,
        SPOT:    { color: [255, 240, 210], radius: 110, squash: 0.7, spriteGain: 1 },
        TINT_STEP: 8, TINT_KEEP: 6, TINT_BUDGET: 24,
    },

    // The systems core (design/systems-core.md; DEVPLAN items 59, 60 and 80). Every value is a whole
    // number. A skill is points on 0–1000 (one course per 100-point band: "The skill scale and the
    // reps budget"), kept as XP in hundredths of a point (XP_PER_POINT), and a task's difficulty is
    // in points. The rate rule and the tent read the gap g = s − d in CHUNKs, scaled continuously
    // from points. XP per step is the quality gained × the TENT at the gap. A container's goal
    // state scores JUDGE's ON_TIME, LATE or MISSED when it closes, plus TARGET, MIN or BELOW for
    // its quality against the marks of the task that made it. Each stakeholder's favor moves by
    // the score × its weight
    CORE: {
        XP_PER_POINT: 100,      // XP is hundredths of a skill point: a skill's points are ⌊XP ÷ 100⌋
        CHUNK: 25,              // the unit the rate and the tent read the gap in, in points (only a unit)
        // The learning tent (design "Learning"): XP per quality at gap g = s − d, `height` at
        // `peak`, falling evenly to 0 at `easy` (above it) and `hard` (below it). The three are in
        // chunks (read per point: × CHUNK), the height in XP (hundredths of a point) per quality
        TENT: { peak: -1, easy: 1, hard: -3, height: 250 },
        // A task's zone against you (DEVPLAN item 81, zoneOf): your zone is a task whose expected
        // learning a step is at least `share` (a fraction, [over, under]) of the most any task gives;
        // below it, too easy (the task under you), a stretch (over you) or out of reach (over you,
        // teaching nothing). Each band's name, as its tag reads, and colour (the UI's own: on paper,
        // onPaper's)
        ZONE: { share: [1, 2], bands: {
            zone:    { name: 'your zone',    color: '#81c784' },
            easy:    { name: 'too easy',     color: '#a0c4ff' },
            stretch: { name: 'a stretch',    color: '#ffc107' },
            reach:   { name: 'out of reach', color: '#ef5350' } } },
        // An optional input at or above its own target adds a chunk of skill for the task that uses
        // it, in the rate and the tent; below its target, none (design "Inputs")
        // Stations (design "Stations", core/station.js): how a station plays, and by station type
        // its step (game minutes; 0 is one press) and mode. Every station on the map has a row.
        // Its capacity is how many map stations share its pool (maps/campus.js `pool`). A type
        // that's a `seat` is a place to sit, where a carried station is worked too; a `carried`
        // type has no place on the map: it's an item you hold (a book), worked at any seat
        MODES: ['active', 'triggered', 'passive', 'submit'],
        STATIONS: {
            'computer-lab':       { step: 10, mode: 'active' },
            'lab-bench':          { step: 10, mode: 'active' },
            'library-terminal':   { step: 10, mode: 'active' },
            'office-desk':        { step: 0,  mode: 'submit' },     // the hand-in, at the instructor's desk
            'dorm-desk':          { step: 10, mode: 'active', seat: true },
            'classroom-board':    { step: 10, mode: 'active' },
            'classroom-desk':     { step: 2,  mode: 'passive', seat: true },     // the lecture's short step (the spec's PILOT.NOTE_STEP_MIN)
            'cafe-seating':       { step: 10, mode: 'passive', seat: true },
            'pub-table':          { step: 10, mode: 'passive', seat: true },
            'bar-counter':        { step: 10, mode: 'passive' },
            'bed':                { step: 0,  mode: 'submit' },
            'registration-desk':  { step: 0,  mode: 'submit' },
            'cafe-counter':       { step: 0,  mode: 'submit' },
            'sandwich-counter':   { step: 0,  mode: 'submit' },
            'bookstore-register': { step: 0,  mode: 'submit' },
            // The CS 101 pilot's (DEVPLAN item 66)
            'print-tray':         { step: 0,  mode: 'submit' },     // collect your printout
            'hand-in-box':        { step: 0,  mode: 'submit' },
            'card-catalogue':     { step: 10, mode: 'active' },     // look a book up, as at the terminal
            // a book's shelf, one for each chapter's book (entities/pilot.js shelfOf): take a copy
            ...Object.fromEntries([1, 2, 3, 4].map(n => [`library-stacks-${n}`, { step: 0, mode: 'submit' }])),
            'reading-table':      { step: 10, mode: 'active', seat: true },     // practise, debug on paper; a seat to read at
            'book':               { step: 10, mode: 'active', carried: true },  // a book you hold: read it at any seat
            'book-return':        { step: 0,  mode: 'submit' },
            // The café job's (DEVPLAN item 62a): a shift, worked by being behind the bar
            'cafe-bar':           { step: 10, mode: 'passive' },
            'notice-board':       { step: 0,  mode: 'submit' },     // read what's pinned up (NPCDialogueSystem)
            // The study group's (DEVPLAN item 72): a session, attended by sitting at the library's table
            'study-group':        { step: 10, mode: 'passive', seat: true },
            // A keeper's side of a shop's counter (DEVPLAN item 65 (d)): a post worked by being there
            'staff-post':         { step: 10, mode: 'passive' },
        },
        JUDGE: { ON_TIME: 2, LATE: 1, MISSED: -2, TARGET: 1, MIN: 0, BELOW: -1 },
    },

    // Courses on the core (entities/courses.js, systems/courses.js; DEVPLAN item 61). A course is
    // a commitment container: a window for each lecture and exam of the quarter's active weeks,
    // judged by its instructor when the quarter closes. Each lecture's end spawns a homework
    // project, due HW_DUE_DAYS later and judged when it's handed in. Times are absolute game
    // minutes (clockMinute), DAY_MINUTES to a day. Defaults, not settled numbers
    COURSES: {
        DAY_MINUTES:     1440,
        HW_DUE_DAYS:     7,
        COURSE_WEIGHT:   1,        // the instructor's weight judging the course (attendance, exams)
        HW_WEIGHT:       2,        // ... judging a homework
        HANDOUT:         3,        // a handout's quality: the instructor's teaching
        ATTEND_MISSABLE: 10,       // lecture minutes you can miss and still count as attending
        EXAM_MINUTES:    50,
        HW_LEVEL:   [25, 25, 50, 50, 75],  // homework difficulty in points by week (week 1 first; the last holds after)
        EXAM_LEVEL: [25, 25, 50, 50],      // exam difficulty in points by week (item 61's courses, until 76–78)
    },

    // The CS 101 pilot week (DEVPLAN item 66; design/systems-core.md, "A week of CS 101" and "Make
    // → check → fix"; entities/pilot.js, systems/pilot.js). CS 101 runs this way every week of the
    // quarter; the other courses keep item 61's. Every value is a default, not a settled number.
    // Kinds are numbered from 1 into KINDS. Times are game minutes; a day's minute counts from 6:00
    PILOT: {
        COURSE: 'cs-101',
        KINDS: ['variables', 'conditionals', 'loops', 'functions'],
        // by week (week 1 first; the last holds after), then lecture day (Mon, Wed): the kinds it
        // covers, one new kind a week (DEVPLAN item 75; CONTENT §1). Example i of a lecture is on
        // kinds[i % kinds.length], so the order is the board's
        LECTURE_KINDS: [{ 2: [1], 4: [1, 2] }, { 2: [2], 4: [2, 3] }, { 2: [3], 4: [3, 2] }, { 2: [4], 4: [1, 2, 3, 4] }],
        EXAMPLES_PER_LECTURE: 4,
        EXAMPLE_WINDOW: { base: 3, perLevel: 1 },       // an example's minutes up: base + per level of the instructor's teaching
        INSTRUCTOR_LEVEL: { 'Dr. Marriott': 2 },        // teaching levels, until NPCs carry XP (item 65)
        // Every source offers difficulties around its week's level, L = CHUNK × the week (DEVPLAN
        // item 80, "Spread"), in points: offsets from L, in order (the examples in board order; the
        // homework's easier, core and harder problems), or a range drawn from evenly (the Friday
        // exam's and the practice exam's questions), or the final's own range. Defaults, tentative
        SPREAD: { examples: [-15, -5, 5, 15], tutoring: [0], homework: [-15, 0, 15], exam: [-25, 25], final: [50, 100] },
        BOARD: 'classroom-board',                       // the lecture's board: its examples run while the instructor is at it
        ATTEND_EARLY: 60,                               // minutes before a lecture its line (sit at a desk by start + ATTEND_MISSABLE) is on the work list
        NOTES: { min: 1, target: 3, max: 24 },          // the marks of your notes on a kind: they keep growing all quarter
        EXAM_QUESTIONS: 6,
        EXAM_MIN: 50,
        QUESTION_STEP: 5,                               // a question's step, in minutes, wherever it's worked (its own, not the desk's)
        // The final: in the quarter's finals week, on `day` from `startMinute` for `minutes`, its
        // `questions` dealt evenly over every kind lectured (item 61's judging decides what it counts
        // for). That week has no lectures, homework or practice exam; office hours offer tutoring
        FINAL: { weekType: 'finals', day: 2, startMinute: 3 * 60, minutes: 120, questions: 12 },
        QUESTION_POINTS: [1, 2],                        // a question's points (its max quality), drawn in this range
        PRACTICE_FROM: ['wednesday', 'office-hours'],   // where the practice exam comes from
        PRACTICE_AT: ['dorm-desk', 'reading-table'],    // where it's worked
        READ_LEVEL: 0,                                  // a textbook chapter's difficulty: the first task met, at your level
        BUGS: { base: 15, perChunk: 10, perQuality: 2, floor: 3 },   // in tenths of a bug: the mean is base + perChunk × chunks above you (continuous, rounded down) − perQuality × the writing's quality, at least floor
        HOME_PC: false,                                 // test runs at home too (else only on the lab's machines)
        PAPER_AT: ['reading-table'],                    // debugging on paper, with a printout
        PRINT_FROM: ['computer-lab', 'library-terminal'],
        PRINT_ROOM: 'print-tray',                       // the printer's station (the CS Lab's, in its front corner)
        PRINT_JOB_MIN: 5,                               // minutes the printer takes over a job
        PRINT_TRAFFIC: { max: 3 },                      // other people's jobs ahead of yours: a seeded draw, 0..max
        COPIES: 2,                                      // the library's copies of each chapter's book
        LOAN_DAYS: 1,                                   // a library loan is due back this many days after you take it
        // a used textbook (shop 'textbook-used'): a 1-in-`chance` (seeded by the copy) it carries a
        // former owner's margin notes on a `kinds` range of chapters, each of `quality` in range
        MARGIN_NOTES: { chance: 2, kinds: [1, 2], quality: [1, 2], by: 'a former student' },
        OWNED_BOOK: 'textbook',                         // the textbook you buy (used or new): reads every chapter, never due
        BORROW_TRAFFIC: { chance: 3, days: 1 },         // each morning, a 1-in-chance a borrower takes a copy, for days
        SUBMIT_NEEDS_PRINTOUT: true,
        BUG_COST: 1,                                    // judged quality lost per hidden bug
        HW_DUE: { day: 6, minute: 11 * 60 },            // Friday 17:00
        HW_WEIGHT: 3,                                   // Marriott's weight judging the assignment
        OFFICE_HOURS: [{ day: 3, from: 8 * 60, to: 10 * 60 }, { day: 5, from: 8 * 60, to: 10 * 60 }],   // Tue, Thu 14:00–16:00
        EXTENSION_FAVOR: 2,
        EXTENSION_DAYS: 2,
        START_FAVOR: 2,

        // The words, CONTENT §1 (4c1abda). Each worked example's board title, by week (the last
        // holds after), lecture day, and example number
        EXAMPLES: [
            { 2: ['cups = 2 — a box called cups, with a 2 in it', 'cups = cups + 1 — take what\'s in cups, add one, put it back',
                  'a = 3; b = a; a = 5 — so what\'s in b?', 'Swap two cups of coffee: t = a; a = b; b = t — you need a third cup'],
              4: ['hour = 14 — the clock is a variable too', 'if (hour >= 7 && hour < 20) — is the café open?',
                  'price = 2; paid = 5; change = paid - price', 'if (paid >= price) — can you buy the coffee?'] },
            { 2: ['if (year % 4 == 0) — every four years…', '…except centuries: year % 100 != 0',
                  '…except every four hundred: so 2000 is a leap year', 'else if: score → A, B, C'],
              4: ['if (temp < 68) heat = ON', 'while (temp < 68) temp = temp + 1 — the heater, a degree at a time',
                  'and if it overshoots? if (temp > 72) heat = OFF', 'count down: for (n = 10; n > 0; n--)'] },
            { 2: ['for (i = 1; i <= 100; i++) total = total + i', 'Check it another way: 100 × 101 / 2 = 5050, same as the loop?',
                  'a ball dropped from 10 feet bounces back half as high: while (h > 1) — how many bounces?',
                  'while (i < 10) with no i++ — the loop that never stops'],
              4: ['the light, forever: while (1)', 'if (color == GREEN) … else if (color == YELLOW) …',
                  'run it for an hour, one tick a second: for (t = 0; t < 3600; t++)', 'count the reds: if (color == RED) reds++'] },
            { 2: ['max(a, b) — the bigger of two', 'isLeapYear(year) — week 2\'s ifs, with a name on them',
                  'square(square(2)) — calls inside calls', 'x inside f() stays in f()'],
              4: ['a cell is a variable: alive or dead', 'the rules: live + 2 or 3 neighbors → lives; dead + 3 → born; else dead',
                  'generation after generation', 'neighbors(row, col)'] },
        ],
        // The course grade (item 80): the shares of the homework (each one's quality over its target,
        // at most 1; one not handed in, 0), the Friday exams and the final, in percent (Chris 12-09)
        GRADE: { homework: 40, exams: 20, final: 40 },
        // The week's programming assignment (by week): three problems, one to write and hand in
        // (SPREAD.homework, in PROBLEM_NAMES' order), each its title and the handout's prompt (CONTENT
        // §1, 11685dc). The core's is the week's own; one with none of its own shows the core's
        PROBLEM_NAMES: ['easier', 'core', 'harder'],
        HOMEWORK: [
            { title: 'Making Change', prompt: 'Given a price and what the customer paid, print the change in quarters, dimes, nickels and pennies. Use / and %. 87 cents back from a dollar is 3 quarters, 1 dime, 0 nickels and 2 pennies.',
              easier: { title: 'Fahrenheit to Celsius', prompt: 'Read a temperature in Fahrenheit and print it in whole degrees Celsius: C = (F − 32) × 5 / 9. 50 is 10, and 100 is 37, because / drops the fraction.' },
              harder: { title: 'The Register', prompt: 'Read three prices in cents, add 8% tax to the total, rounded to the nearest cent, and print the change from a twenty in tens, fives, ones, quarters, dimes, nickels and pennies. $2.49, $3.75 and $1.10 come to $7.93, and the change is a ten, two ones, a nickel and two pennies.' } },
            { title: 'Leap Years', prompt: "Read a year, and print whether it's a leap year. Test it on 1900, 1996, 1999 and 2000. Get 2000 right.",
              easier: { title: 'Letter Grades', prompt: 'Read a score out of 100 and print its letter: A for 90 and up, B for 80, C for 70, D for 60, F below that. Test it on 89, 90 and 59.' },
              harder: { title: 'Is It a Date?', prompt: "Read a month, a day and a year, and print whether it's a real date. February 29 was one in 1996 and wasn't in 1900. Month 13 and April 31 never are." } },
            { title: 'Doubling Your Debt', prompt: 'You owe $500 on a credit card at 1.5% a month, and pay nothing. Print what you owe each month until it reaches $1,000. How many months does it take?',
              easier: { title: 'The Rent Jar', prompt: "Put $25 in a jar every week. Print what's in it each week until it reaches $400. How many weeks does it take?" },
              harder: { title: 'Paying It Off', prompt: "You owe $500 on a credit card at 1.5% a month, and you pay $20 a month. Print what you owe after each payment until it's paid. How many months, and how much did you pay in all?" } },
            { title: 'A Month on One Page', prompt: 'Write isLeapYear(year) and daysInMonth(month, year), and use them to print a month as a calendar, given the weekday it starts on.',
              easier: { title: 'Making Change, Again', prompt: 'Write coins(cents, size), which returns how many coins of that size fit, and use it to redo Making Change. The remainder is still yours to work out.' },
              harder: { title: 'Any Month, Any Year', prompt: "Write dayOfWeek(month, day, year) by counting days from January 1, 1901, a Tuesday. Use it with isLeapYear and daysInMonth to print any month from 1901 on, laid out as the core's is. September 1996 starts on a Sunday." } },
        ],
        // A question's stem, by kind and the week it's drawn for (week 1 first; the last holds after,
        // and the final's is the last): two a week, one drawn with the question (seeded by it)
        STEMS: {
            variables: [["x = 4; y = x + 2; x = 10. What's y?", 'Swap a and b. You may use one more variable.'],
                        ['a = 7; b = 2. What are a / b and a % b?', "n = 5; n = n * 2; n = n - 3; n = n % 4. What's n?"],
                        ['Swap a and b without a third variable.', "x = 7; x = x / 2 * 2. What's x, and why isn't it 7?"]],
            conditionals: [["Print 'ok' if age is 21 or over.", 'x = 0. Which branch runs: if (x > 0) … else if (x < 0) … else …?'],
                           ['Is 1900 a leap year? Write the test.', 'Rewrite these two nested ifs as one condition.'],
                           ['Write the whole leap-year test as one condition.', 'if (x > 5 || x < 10) is always true. Fix what the writer meant.']],
            loops: [['How many times does for (i = 0; i < 10; i++) run?', 'Print the numbers 1 to 20.'],
                    ['Add up the even numbers from 2 to 100.', 'This loop never stops. Fix it.'],
                    ['How many times does for (i = 1; i < 100; i = i * 2) run?', 'Print the times table from 1 × 1 to 9 × 9.']],
            functions: [['Write a function that returns the larger of two numbers.', 'What does square(square(2)) return?'],
                        ['Write daysInMonth(month, year).', 'x = 1, then f() sets its own x = 5. What does printing x show afterward?'],
                        ['Write isPrime(n), and use it to print the primes under 50.', "f(0) returns 0, and f(n) returns n + f(n - 1). What's f(4)?"]],
        },
        // The instructor's lines: at the board through an exam and the final (ambient, while they
        // proctor it), handing out the practice exam (a toast), and while you're tutored on a kind
        LINES: {
            exam: "All right. Six questions, fifty minutes. You don't have to do them in order. Do the ones you know first, so you're not stuck on one at the end.",
            final: "All right, last one. Twelve questions, two hours. It's everything, so if you skipped a week, you'll probably find out which one.",
            practice: "All right, so this is a practice exam. It doesn't count, and what you get right goes into your notes.",
            tutor: {
                variables: "So a variable holds one thing. Put a new thing in, and the old one's gone. Okay? Let's try one.",
                conditionals: "Let's say the café opens at 7. So at 6:59 it's closed, and at 7:00 it's open. Where does the line go? Well, right at 7, so it's >=. That's probably where your bug is.",
                loops: 'So every loop needs sort of three things. Where it starts, when it stops, and how it gets from one to the next. Forget the third one and it never stops.',
                functions: 'So a function is sort of a few lines with a name on them. The second time you need them, you just say the name.',
            },
        },
    },

    // The first job, the café barista (DEVPLAN item 62a; design/systems-core.md, "The first job";
    // entities/job.js, systems/job.js). A job is a container whose windows are the shifts its
    // manager assigns, each shift a child judged at its end by the manager. Times are game minutes,
    // a day's counted from 6:00. The favor numbers are the designer's doubled ones, settled by Chris
    // (favor's scale as a whole is item 64): a shift scores the core's JUDGE × SHIFT_WEIGHT, worked
    // +4, late +2, missed -4; a block, a drop and a quit cost what they say. The rest are defaults
    JOB: {
        ID: 'cafe',
        LABEL: 'Café barista',
        MANAGER: 'Dani Reyes',
        STATION: 'cafe-bar',                            // where a shift is worked
        COUNTER: 'cafe-counter',                        // where you ask, block, drop and quit (its shop panel)
        BOARD: 'cafe-board',                            // the café's bulletin board, with the help-wanted notice
        // the times a shift can be, from which the manager assigns: Tue and Thu 16:00-20:00, Sat
        // and Sun 8:00-12:00 (day Sun = 1)
        SLOTS: [{ day: 3, from: 600, to: 840 }, { day: 5, from: 600, to: 840 },
                { day: 7, from: 120, to: 360 }, { day: 1, from: 120, to: 360 }],
        DRAW_AT: { day: 1, minute: 660 },               // each Sunday 17:00: the coming period's shifts
        SHIFTS: [1, 3],                                 // a worker's shifts a period, drawn uniformly in this range
        SLOT_STAFF: 1,                                  // workers a slot takes
        BLOCK_MAX: 2,                                   // slots you may block a period
        WEEKS: ['active'],                              // the week types shifts run in
        HOOK: { week: 1, day: 4, minute: 0 },           // from Wednesday 6:00 of week 1, the café is hiring
        HOOK_LINE: "We're short-staffed. Ask at the counter if you want shifts.",
        NOTICE: ['HELP WANTED — Campus Café', 'Barista shifts, afternoons and weekend mornings. $30 a shift.',
                 'Ask Dani at the counter.'],
        PAY: 30,                                        // a full shift's pay, in dollars
        GRACE_STEPS: 1,                                 // steps short a shift can be and still count as worked
        LINE_EARLY: 60,                                 // minutes before a shift its line is up (as a lecture's: ATTEND_EARLY)
        SHIFT_WEIGHT: 2,                                // the manager's weight judging a shift
        BLOCK_FAVOR: -2,
        DROP_FAVOR: -3,
        QUIT_FAVOR: -4,
        START_FAVOR: 0,
        FLOOR: -6,                                      // the job holds while the manager's favor is at or above this
    },

    // Jordan's study group on the course he took with you (DEVPLAN item 72; entities/studygroup.js;
    // the words are CONTENT §4's). Favor is 62a's stopgap scale (WEIGHT on the core's JUDGE: +4,
    // +2, -4) and has no floor (Chris 12-09: a stopgap); item 64 sets the real one
    GROUP: {
        LEADER: 'Jordan Burman',
        STATION: 'study-group',                         // where a session is attended: the library's table
        BOARD: 'dorm-board',                            // the dorm lobby's board, where the sign-up sheet goes
        SESSION: { day: 5, from: 600, to: 720 },        // Thursdays 16:00-18:00 (day Sun = 1), in active weeks
        OFFER: { week: 1, day: 3, minute: 0 },          // the offer and the sheet: from 6:00 the day after Jordan enrols, not before Tuesday of week 1
        GRACE_STEPS: 1,                                 // steps short a session can be and still count as attended
        WEIGHT: 2,                                      // Jordan's weight judging a session
        LEAVE_FAVOR: -4,
        OFFER_LINE: "We're both in CS 101, right? I'm putting a study group together \u2014 Thursdays at 4, library. Sheet's on the board if you want in.",
        SHEET: ['CS 101 STUDY GROUP', 'Thursdays 4\u20136 PM, the library \u2014 the big table.',
                "Bring your notes. Bring whatever you're stuck on.", 'Sign below. \u2014 Jordan'],
        SHEET_LEADER: 'Jordan B.',
        SIGN_UP: { name: 'Sign up', desc: 'Thursdays 4\u20136 PM, the library' },
        LEAVE: { name: 'Leave the group', desc: 'Your Thursdays are your own again' },
        JOINED: "You're on the sheet. Study group, Thursdays 4\u20136 PM, the library.",
        REJOINED: "You're back on the sheet.",
        LEFT: "You're off the sheet.",
        // by week, 1-4 (the last holds after): his opening, then a line for each kind covered; his
        // line all session when you're not signed up; his parting word if you came; his line from
        // the Friday after one you missed
        TALK: {
            opening: ["You came! Okay. I wrote these on the bus this morning, so they're all about the bus.",
                      'Parking this week. Two-hour limit downtown, and the guy who chalks the tires.',
                      'Marriott said a traffic light is just a loop with conditionals inside. Now I see it on every corner.',
                      'Last one before finals. I tried to do a whole route. It got big.'],
            variables: ['Variables first. The fare, what\'s in your pocket, your change. Three boxes with numbers in them.',
                        'When you parked, and how long you\'re allowed. Two numbers.',
                        'The light\'s color, and how long it\'s been that color. That\'s all a light knows.',
                        'Stops, times, how many people on board.'],
            conditionals: ["Exact change, you get on. No exact change, the driver can't make change. That's an if.",
                           "Over two hours, ticket. Under, no ticket. So do you get one? Depends what time it is. That's the whole thing.",
                           "Green, yellow, red. What does the car do? Yellow's the interesting one.",
                           "Someone pulls the cord: stop. Nobody does: don't."],
            loops: ["A bus every twenty minutes from 6:10. Write down every one before noon. Or make the computer do it. That's a loop.",
                    'The chalk guy walks the block every half hour. List his rounds till six.',
                    'Run the light for an hour. How many times is it red?',
                    "Stop by stop, end to end. That's the route."],
            functions: [null,
                        "Write 'ticket or not' once, and run it on every car on the block.",
                        "One light's a function. A street is four calls to it. A city is... okay, a lot of calls.",
                        'Board, get off, next stop. Three functions, one route.'],
        },
        ALONE: ['Just me and the bus problems this week.', "Just me and the parking problems. It's fine. They're good problems.",
                'Just me and the traffic lights.', 'Just me and a whole bus route. Wish me luck.'],
        PARTING: ["That was actually fun? Exam's tomorrow. Same time next week.", 'We should do this before every exam. Oh wait, we do.',
                  'I made thirty problems. We did five. Next week we do thirty.', "Good luck tomorrow. I'm keeping the sheet up next quarter, if you're in."],
        MISSED: ["Missed you Thursday. We did the bus. There's always next week.", "Missed you. Parking. You didn't miss much. You missed a little.",
                 "Missed you. I made thirty problems, so there's plenty left.", "Missed you Thursday. Sheet's up next quarter, if you're in."],
        // Travis, in the library till 5: his line in a session's first hour, by week (about the group, not to you)
        NEIGHBOR: { who: 'Travis Whitfield', minutes: 60, lines: [
            "Bus schedules? That bus is never on time. There's a whole distribution in that.",
            "Jordan's study group is the loudest thing in this library. I'm not getting anything done anyway.",
            "A traffic light's a queue. Ask me about queues sometime. Actually don't, I'll never leave.",
            "Last week before finals. I remember that week. I'm still kind of in it."] },
    },

    // NPCs on containers (DEVPLAN item 65; design/systems-core.md, "NPCs"; systems/npc.js, the
    // brain). An NPC with commitments works the tasks of its containers: the open ones whose needs
    // are met, and the windows opening within its walk there plus GIG_EARLY, only within its DAY
    // (minutes of the day, from 6:00; outside it the stand-in schedule sends it home). The window
    // that ends soonest wins, its time to go divided by its kind's WEIGHT (job, course, group); a
    // tie goes to a line, then to the NPC's PREFERred stations (first first: Jordan's homework at
    // the CS Lab before his dorm desk), then to the nearest. Defaults, the designer's, for review
    NPC: {
        DAY: { from: 0, to: 17 * 60 },
        WEIGHT: { job: 1, course: 1, group: 1 },
        PREFER: { 'Jordan Burman': ['computer-lab', 'dorm-desk'] },
    },

    // Standing jobs (DEVPLAN item 65 (c); entities/posts.js): a post is a job with fixed weekly
    // hours and no draw, held by whoever holds `staffs:<post>` from the start. Each is worked at
    // its station (`at`, one map station; else any of its type, `station`), its hours its holder's
    // work hours each day (npc.workHours) unless it says otherwise, and `within` moves a part of
    // given weekdays ({ days: Sun = 1, from, to: minutes of the day }) to another station. A
    // shop's post (`shop`, its customer station) opens it: the shop serves while its keeper's run
    // at the post is on (systems/shop.js). Its shifts are judged by its `employer` (an institution,
    // with no body) into favor, unseen for now; `place` names it in a line
    POSTS: {
        cafe:      { label: 'Work the café counter', place: 'the café counter', employer: 'Campus Café',
                     station: 'staff-post', at: 'cafe-post', shop: 'cafe-counter' },
        bookstore: { label: 'Work the register', place: 'the bookstore register', employer: 'Campus Bookstore',
                     station: 'staff-post', at: 'bookstore-post', shop: 'bookstore-register' },
        sandwich:  { label: 'Work the sandwich counter', place: 'the sandwich counter', employer: "Owen's Sandwich Shop",
                     station: 'staff-post', at: 'sandwich-post', shop: 'sandwich-counter' },
        'cs-lab':  { label: 'Run the CS Lab', place: 'the CS Lab', employer: 'CS department', station: 'computer-lab' },
        // Travis's thesis, a post with no pay: the library terminal; his analyses at a CS Lab
        // computer Tue and Thu 13:00-15:00 (CONTENT: "the stats lab")
        thesis:    { label: 'Work on the thesis', place: 'the library terminal', employer: 'Statistics department',
                     station: 'library-terminal', at: 'library-terminal',
                     within: [{ days: [3, 5], from: 7 * 60, to: 9 * 60, station: 'computer-lab', place: 'the CS Lab' }] },
    },

    // The pointer (ProjectUISystem.drawNext): the tracked container's next stations outlined in
    // COLOR (the menu's selection gold) inside a RIM of dark, so it reads on any ground, its alpha
    // pulsing between ALPHA's ends every PULSE s; off
    // screen, an arrow ARROW px long, EDGE px inside the view's edge
    POINTER: { COLOR: '#f5c842', RIM: '#1a1a2e', ALPHA: [0.6, 1], PULSE: 1.4, ARROW: 24, EDGE: 40 },

    // Music (systems/music.js): the theme is written in scale degrees (0 the tonic, 7 the octave),
    // and each season's KEYS entry (a tonic, a mode from MODES, a tempo in BPM) colours the one
    // score. A voice's notes sit in the octave from its LOW (MIDI): the lead's tonic, the bass's and
    // the arpeggio's chord roots. The state picks the layers (musicLayers): night drops the drums,
    // plays at NIGHT_TEMPO and moves the lead to the triangle; rain drops the hats and closes the
    // low-pass to RAIN_CUTOFF Hz; winter rings the lead like a bell (BELL s decay); a snow day lifts
    // the arpeggio an octave and rings it too (SPARKLE); indoors closes the low-pass to
    // INDOOR_CUTOFF and plays at INDOOR_GAIN. A change lands on the next bar, a new key (the
    // season) on the next phrase, and the filter and level glide there over GLIDE s. LOOKAHEAD s of
    // notes are scheduled each frame. VOLUME is the master's starting level in whole steps of
    // VOLUME_STEPS (- and = step it; VOLUME_SHOW s the HUD shows it), MIX each voice's level, DUTY the pulse
    // waves' duty cycles, ATTACK and RELEASE every note's ramps (s) so nothing clicks; the kick is
    // a triangle dropping KICK.from to KICK.to Hz over KICK.time s, the snare and hat filtered noise
    MUSIC: {
        VOLUME: 5, VOLUME_STEPS: 10, VOLUME_SHOW: 1.5, LOOKAHEAD: 0.2, GLIDE: 0.05,
        // Begin starts it muted (for dev testing; M turns it on), its level on the HUD for START_SHOW s
        START_MUTED: true, START_SHOW: 6,
        MODES: { ionian: 0, dorian: 1, phrygian: 2, lydian: 3, mixolydian: 4, aeolian: 5, locrian: 6 },
        KEYS: { fall:   { tonic: 62, mode: 'dorian',     bpm: 92 },
                winter: { tonic: 69, mode: 'aeolian',    bpm: 80 },
                spring: { tonic: 60, mode: 'ionian',     bpm: 100 },
                summer: { tonic: 67, mode: 'mixolydian', bpm: 108 } },
        LOW: { lead: 65, arp: 55, bass: 36 },
        NIGHT_TEMPO: 0.85, OPEN_CUTOFF: 18000, RAIN_CUTOFF: 1600, INDOOR_CUTOFF: 800, INDOOR_GAIN: 0.55,
        BELL: 0.22, SPARKLE: 0.08,
        MIX:  { lead: 0.16, arp: 0.05, bass: 0.2, kick: 0.4, snare: 0.3, hat: 0.06 },
        DUTY: { lead: 0.25, arp: 0.125 },
        ATTACK: 0.005, RELEASE: 0.03,
        KICK:  { from: 150, to: 45, time: 0.12 },
        SNARE: { freq: 1800, q: 0.8, decay: 0.05 },
        HAT:   { freq: 7000, decay: 0.015 },
    },

    // Map cell tile indices. STAIR, PAVERS and RAIL are built ground: walkable, one flat tile each.
    // GRAVEL is a vacant lot: walkable, gone to weeds. SEAWALL is the first water row under a
    // quayside: impassable, drawn as the wall's face; SEAWALL_SIDE is water along a quay's side
    TILES: { GRASS: 0, PATH: 1, WALL: 2, FLOOR: 3, DOOR: 4, WATER: 5, TREE: 6, STAIR: 7, PAVERS: 8, RAIL: 9, GRAVEL: 10,
             SEAWALL: 11, SEAWALL_SIDE: 12, ASPHALT: 13 },
};

// Convenience aliases (available globally after util.js loads)
const UI_HEIGHT     = params.UI_HEIGHT;
const DAY_NAMES     = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const randomInt = n => Math.floor(Math.random() * n);

const rgb  = (r, g, b)    => `rgba(${r}, ${g}, ${b})`;
const rgba = (r, g, b, a) => `rgba(${r}, ${g}, ${b}, ${a})`;
const hsl  = (h, s, l)    => `hsl(${h}, ${s}%, ${l}%)`;

/** Creates an alias for requestAnimationFrame for backwards compatibility */
window.requestAnimFrame = (() => {
    return window.requestAnimationFrame ||
        window.webkitRequestAnimationFrame ||
        window.mozRequestAnimationFrame ||
        window.oRequestAnimationFrame ||
        window.msRequestAnimationFrame ||
        ((callback, element) => {
            window.setTimeout(callback, 1000 / 60);
        });
})();

const getDistance = (p1, p2) =>
    Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));

/** Whether the player's centre is within `radius` of `point` */
const nearPlayer = (game, point, radius) => getDistance(entityCentre(game.player), point) < radius;

/** An entity's centre, its box's middle (what E's reach is measured from) */
const entityCentre = e => ({ x: e.position.x + (e.drawWidth || 48) / 2, y: e.position.y + (e.drawHeight || 48) / 2 });

/** Whether a station (or any point) is in an entity's reach: INTERACT_RADIUS from its centre */
const inReach = (entity, station) => getDistance(entityCentre(entity), station) < params.INTERACT_RADIUS;

/** An entity as the core's doer: its name, and its skills' XP (read and added to by TaskRun) */
const doerOf = e => ({ id: e.agent.name, xp: e.skills.xp });

/** The open containers someone holds: their courses, and each course's homework; their jobs,
 *  and each job's shifts; their study group, and its sessions; a post and its shifts, and what
 *  they teach (entities/posts.js). A closed one, graded, is left out */
const containersOf = (game, who) =>
    [...game.courses, ...(game.jobs || []), ...(game.groups || []), ...(game.posts || []), ...(game.teaching || [])]
        .flatMap(c => [c, ...c.children]).filter(c => c.holder === who && !c.closedIn(game.world));

/** Whether something is the player's own (`who`, a holder or a doer): every toast, notice and
 *  day-summary line comes from the player's containers and runs only (DEVPLAN item 65 (h)) */
const playersOwn = (game, who) => !!game.player && game.player.agent.name === who;

/** The sessions of someone's courses, the shifts of their jobs and their study group's sessions in
 *  a week, as calendar blocks: { dayOfWeek, startMinute, duration, kind ('class' | 'exam' |
 *  'shift' | 'group'), label, place, domainSkill } (their course's windows, their shifts') */
const sessionBlocks = (game, who, week) => [...game.courses, ...[...(game.jobs || []), ...(game.groups || [])].flatMap(j => j.children)]
    .filter(c => c.holder === who).flatMap(c =>
    c.windows.filter(w => w.kind === 'class' || w.kind === 'exam' || w.kind === 'shift' || w.kind === 'group')
        .map(w => ({ w, at: minuteParts(w.from) })).filter(b => b.at.week === week).map(({ w, at }) => ({
        dayOfWeek: at.day, startMinute: at.minute, duration: w.to - w.from, kind: w.kind,
        label: c.label, place: sessionPlace(game, c, w), domainSkill: c.course ? c.course.domainSkill : null })));

/** The session (a lecture's or exam's window) an attending window (or anything else keyed by a
 *  session) is for */
const sessionOf = (c, w) => c.windows.find(x => (x.kind === 'class' || x.kind === 'exam') && x.key === w.key);

/** The building a course's session window (a lecture, an exam, its attending) is in, by name:
 *  where its tasks are worked, else the course's own station type; '' off the map */
function sessionPlace(game, c, w) {
    const b = buildingOf(game, (w.tasks[0] || {}).station || c.course.location);
    return b ? b.name : '';
}

/** A task's state for its doer, with the quality of its own work so far: 'complete' (nothing
 *  more to gain: its work at max; a task that takes something, once you hold it; or, a task with
 *  no work of its own, its events all happened),
 *  'locked' (a required need unmet), 'in-progress' (unfinished work of its own), else 'available' */
function workStatus(world, doer, task) {
    const work = task.resumes(world, doer), quality = work ? work.quality : 0;
    const events = task.produces.filter(p => p.event);
    const took = task.produces.find(p => p.take);
    const done = task.produces.some(p => p.resume) ? quality >= task.quality.max
               : took ? world.held(doer.id, took.take).some(i => !took.mine || i.maker === doer.id)   // you have it
               : events.length > 0 && events.every(p => world.happened(doer.id, p.event) !== undefined);
    if (done) return { status: 'complete', quality };
    if (task.missing(world, doer).length) return { status: 'locked', quality };
    return { status: work ? 'in-progress' : 'available', quality };
}

/** Whether `task` hands work in: it gives what was made to its course's instructor (Drop in the
 *  Box, a homework's hand-in). The prompt says "Hand in — <container>" for these only; every other
 *  quick task (collect a printout, take a book) is named by its own label */
const handsIn = (task, container) => !!container.course && task.produces.some(p => p.give && p.to === container.course.instructor);

/** The station types of the tasks to do next in `container`, toward its goals: the pointer
 *  (ProjectUISystem.drawNext). Pure. It works back from each goal not yet reached through the
 *  tasks open now (its windows that are open): a goal or need is met by a task that produces it
 *  (an item, a taking or handing-on of one, an event, favor; an effect only through what it
 *  declares it `yields`, and not while that's `pending`); a task that can start now (its required
 *  needs held) and isn't done is a first step; one that can't needs each unmet need met first
 *  (by its cheapest way), and leads nowhere if any can't be. The answer is every unmet goal's
 *  first steps' stations (after the lookups, every book's shelf), less a step that gives away what
 *  another step needs (a book stays out while it's still to be read). A need on work in progress
 *  (an item a task here resumes) counts as met only at that task's target, so the pointer stays
 *  on the work until it's good enough. A goal no task here makes (an exam's mark, which the
 *  exam's clock collects from its answers) is worked toward by its own window's tasks: each that
 *  can start and isn't done is a first step. A container with no goals points at each task it
 *  offers that can start and isn't done. Empty when nothing can start */
function nextStations(world, doer, container) { return [...new Set(nextTasks(world, doer, container).map(t => t.station))]; }

/** Whether a task is worth starting or carrying on for its doer: it can start and isn't done, and
 *  its own work, if it has begun, isn't yet at its target (good enough) */
function readyFor(world, doer, t) {
    const { status, quality } = workStatus(world, doer, t);
    return status === 'available' || (status === 'in-progress' && !(t.quality.target > 0 && quality >= t.quality.target));
}

/** The tasks to do next in `container`, toward its goals (nextStations' steps, as tasks: the
 *  pointer, and an NPC's brain, systems/npc.js) */
function nextTasks(world, doer, container) {
    const offers = container.offered(world.now), tasks = offers.map(o => o.task), who = doer.id;
    const ready = t => readyFor(world, doer, t);
    const windows = [...new Set(offers.map(o => o.window))], goals = windows.flatMap(w => w.goals);
    if (!goals.length) return tasks.filter(ready);
    const wip = new Map(tasks.flatMap(t => t.produces.filter(p => p.item && p.resume).map(p => [p.item, t.quality.target])));
    const met = n => world.holds(n, who, doer.xp) &&
        (!n.item || n.from || !wip.has(n.item) || world.held(who, n.item).some(i => i.quality >= wip.get(n.item)));
    const makes = (t, c) => t.produces.some(p =>
        c.event        ? p.event === c.event
      : c.favor        ? p.favor && p.favor.of === c.favor.of && p.favor.by > 0
      : c.absent       ? p.give === c.item
      : c.from         ? p.yields === c.item && !world.items.some(i => i.kind === p.pending && i.maker === who) ||
                         p.give === c.item && p.to === c.from
      : c.holder && c.holder !== container.holder ? p.give === c.item && p.to === c.holder
      : c.item         ? p.item === c.item || p.take === c.item
      : false);
    // the cheapest way to meet `c` without the tasks in `path`: { cost, steps }, or null
    const plan = (c, path) => {
        let best = null;
        for (const t of tasks) {
            if (path.has(t) || !makes(t, c)) continue;
            const unmet = t.needs.filter(n => n.required && !met(n));
            let r = unmet.length ? { cost: 1, steps: [] } : ready(t) ? { cost: 0, steps: [t] } : null;
            for (const n of unmet) {
                const sub = r && plan(n, new Set([...path, t]));
                r = sub && { cost: Math.max(r.cost, sub.cost + 1), steps: [...r.steps, ...sub.steps] };
            }
            if (!r) continue;
            if (!best || r.cost < best.cost) best = r;
            else if (r.cost === best.cost) best = { cost: r.cost, steps: [...best.steps, ...r.steps] };
        }
        return best;
    };
    const firsts = (w, g) => tasks.some(t => makes(t, g)) ? (plan(g, new Set()) || { steps: [] }).steps : w.tasks.filter(ready);
    const steps = [...new Set(windows.flatMap(w => w.goals.filter(g => !container.reached(world, g)).flatMap(g => firsts(w, g))))];
    const needs = t => t.needs.filter(n => n.required && n.item && !n.from).map(n => n.item);
    return steps.filter(t => !t.produces.some(p => p.give && steps.some(o => o !== t && needs(o).includes(p.give))));
}

/** A sprite frame's outline: a canvas (art px, OUTLINE_PAD wider each way) holding a 1 px ring of
 *  `color` round the frame's top `rows` rows' opaque pixels, and a 1 px ring of `edge` outside it,
 *  so it reads on any ground (gold on a wood floor needs its dark edge); nothing over the sprite.
 *  Made once per image, frame and cut */
const OUTLINES = new Map(), OUTLINE_PAD = 2;
function outlineOf(sprite, rows, color, edge) {
    const img = sprite.image, w = sprite.frameWidth, h = Math.round(rows), pad = OUTLINE_PAD;
    const key = `${img.src || img.width}|${sprite.frameX}|${sprite.frameY}|${w}|${h}|${color}|${edge}`;
    if (OUTLINES.has(key)) return OUTLINES.get(key);
    const c = document.createElement('canvas');
    c.width = w + 2 * pad;
    c.height = h + 2 * pad;
    const g = c.getContext('2d');
    // the frame's silhouette grown by r px (a diamond of offsets), in one colour, laid over c
    const grown = (r, fill) => {
        const t = document.createElement('canvas');
        t.width = c.width;
        t.height = c.height;
        const tg = t.getContext('2d');
        for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++)
            if (Math.abs(dx) + Math.abs(dy) <= r) tg.drawImage(img, sprite.frameX, sprite.frameY, w, h, pad + dx, pad + dy, w, h);
        tg.globalCompositeOperation = 'source-in';
        tg.fillStyle = fill;
        tg.fillRect(0, 0, t.width, t.height);
        g.drawImage(t, 0, 0);
    };
    grown(2, edge);
    grown(1, color);
    g.globalCompositeOperation = 'destination-out';
    g.drawImage(img, sprite.frameX, sprite.frameY, w, h, pad, pad, w, h);
    OUTLINES.set(key, c);
    return c;
}

/** The building a map station stands in (`station`: its id, else the first of that type), or null */
function buildingOf(game, station) {
    const s = game.stationMap[station] || Object.values(game.stationMap).find(x => x.type === station);
    return s && game.currentLevel.buildings.find(b =>
        s.x >= b.col * 64 && s.x < (b.col + b.width) * 64 && s.y >= b.row * 64 && s.y < (b.row + b.height) * 64) || null;
}

/** What an NPC says over its head: a scene's line for now (NPCState.says), else what the world
 *  has it say by its state (saysOf), else its own ambient line */
const speechOf = (game, e) => e.npcState.says || saysOf(game, e) || e.npc.speechText;

/** What the world has someone say now (DEVPLAN item 72 (f)): the first row for them whose `when`
 *  holds, of the lines by state each thing that has them keeps ({ who, when(game, e), line: text,
 *  or line(game, e) }; a row with no `who` is anyone's: the café's, JOB_SAYS; the study group's,
 *  GROUP_SAYS; a lecturer's at the board, TEACH_SAYS); else null */
function saysOf(game, e) {
    const who = e && e.agent && e.agent.name;
    const row = who && game.world && game.player && [...JOB_SAYS, ...GROUP_SAYS, ...TEACH_SAYS]
        .find(r => (r.who === undefined || r.who === who) && r.when(game, e));
    return row ? (typeof row.line === 'function' ? row.line(game, e) : row.line) : null;
}

/** A toast, newest on top, at most five */
function notify(game, message, timer = 4) {
    game.notifications.unshift({ message, timer });
    if (game.notifications.length > 5) game.notifications.pop();
}

/** Says something once: a toast the first time `key` comes up for `who` (their `told:<key>`
 *  event), never again, a reload included */
function tell(game, who, key, message, timer = 4) {
    if (game.world.happened(who, `told:${key}`) !== undefined) return;
    game.world.happen(who, `told:${key}`);
    notify(game, message, timer);
}

/** A game minute as the time of day: "9:00 AM" */
const clockText = m => timeOfDay(DAY_START_HOUR + minuteParts(m).minute / 60);

/** A game minute as the day and time of day: "Mon 9:00 AM" */
function whenText(m) {
    return `${DAY_NAMES[minuteParts(m).day - 1]} ${clockText(m)}`;
}

/** The names of the things that are items only to be held (a shop's goods are named by its catalog) */
const ITEM_NAMES = { 'dorm-key': { name: 'Dorm Key', type: 'key' } };

/** What `who` carries, all the world's items, as the inventory's rows { id, name, type, quantity |
 *  note }: things given or bought (a kind ITEM_NAMES or a shop's catalog names: one row a kind,
 *  with how many), then the books (a library loan's due date, or overdue; "yours" for their own) */
function carriedItems(world, who) {
    if (!world) return [];
    const goods = Object.values(SHOP_CATALOGS).flatMap(c => c.items).filter(i => !i.effect && !i.own);
    const named = kind => ITEM_NAMES[kind] || goods.find(i => i.id === kind);
    const things = [...new Set(world.items.filter(i => i.holder === who && named(i.kind)).map(i => i.kind))]
        .map(kind => ({ id: kind, name: named(kind).name, type: named(kind).type, quantity: world.held(who, kind).length }));
    return [...things, ...world.items.filter(i => i.holder === who && (i.kind === params.PILOT.OWNED_BOOK || i.kind.startsWith('book:'))).map(i =>
        i.kind === params.PILOT.OWNED_BOOK ? { id: i.used ? 'textbook-used' : 'textbook-new', name: `Textbook (${i.used ? 'used' : 'new'})`, type: 'book', note: 'yours' }
      : { id: 'library-book', name: `${i.kind.split(':').pop()} (library)`, type: 'book',
          note: i.due === undefined ? '' : world.now > i.due ? 'overdue' : `due ${whenText(i.due)}` })];
}

/** The work list's entries for the player, in order: each open container that isn't done (its
 *  goals met) with something open now, and its rows: a task offered at several stations is one
 *  row, its best status (not locked, if any is), and says where it's done (`where`: each station
 *  type's name, as the map names it, or any seat for a carried one, and the task's own `note`,
 *  a loan's due date); a locked task with nothing to grade is left out. A container that lists
 *  ahead (`ahead`: a job's assigned shifts; a study group's sessions, from `aheadFrom`, the week
 *  before) lists its windows still to come too, each its first task, 'ahead' (it can't be worked yet).
 *  [{ c, rows: [{ task, window, status, quality, where }] }] */
function workLists(game) {
    const W = game.world, doer = doerOf(game.player);
    const byLabel = rows => [...new Set(rows.map(r => r.task.label))].map(label => {
        const same = rows.filter(r => r.task.label === label);
        const where = [...new Set(same.map(r => r.task.station))].map(type => (params.CORE.STATIONS[type] || {}).carried ? 'any seat'
            : (Object.values(game.stationMap).find(s => s.type === type) || { name: type }).name);
        const row = same.find(r => r.status !== 'locked') || same[0], note = row.task.note && row.task.note(W, doer.id);
        return { ...row, where: (note ? `${note} \u00b7 ` : '') + where.join(' or ') };
    });
    const ahead = c => c.ahead && !(W.now < c.aheadFrom) ? c.windows.filter(w => w.from !== undefined && w.from > W.now && w.tasks.length)
        .map(w => ({ task: w.tasks[0], window: w, status: 'ahead', quality: 0 })) : [];
    return containersOf(game, doer.id).filter(c => !c.met(W)).map(c => ({ c,
        rows: byLabel([...c.offered(W.now).map(o => ({ task: o.task, window: o.window, ...workStatus(W, doer, o.task) })), ...ahead(c)])
            .filter(r => !(r.task.quality.max === 0 && r.status === 'locked')) }))
        .filter(l => l.rows.length);
}

/** The container the player is tracking (its stations lit: ProjectUISystem.drawNext): the one
 *  picked with T (their Settings' `tracked`, its id) while it's on the work list; else, once
 *  that's done or with none picked, a lecture you can still attend (its line is up from
 *  ATTEND_EARLY before), else the list's top entry; null with nothing on it */
function trackedOf(game, lists = workLists(game)) {
    const picked = game.player.settings.tracked;
    return (lists.find(l => l.c.id === picked) || lists.find(l => l.rows.some(r => r.window.kind === 'attend'))
        || lists[0] || { c: null }).c;
}

/** Where an entity is drawn standing: the bottom-centre of its box, or for a character seated at
 *  work, just behind its seat (animator.seat, the seat's base point, set by AnimationSystem), so
 *  the seat draws over it. Drawing only: position and collision stay with the box */
const groundPoint = e => {
    const seat = e.animator && e.animator.seat, stand = e.animator && e.animator.stand;
    if (stand) return { x: stand.x, y: stand.sort };
    return seat ? { x: seat.x, y: seat.y - 2 } : { x: e.position.x + e.drawWidth / 2, y: e.position.y + e.drawHeight };
};

/** Ground line of anything drawn standing. Draw order is by this. */
const footY = e => groundPoint(e).y;

/** World-space box { x, y, w, h } an entity's sprite frame is drawn into: its ground point on the
 *  entity's ground point (a mirrored one's mirrored with it, so an off-centre trunk keeps its foot). A box stops at a cut line, so h may be less than the frame's (the draw
 *  takes the frame's top h / ART_SCALE rows): a seated character's sinks SEAT_DROP and is cut at
 *  its seat's base line; a prop with clipY is cut there (the map's top edge trees) */
const spriteBox = e => {
    const s = e.sprite, scale = params.ART_SCALE, g = groundPoint(e);
    const seat = e.animator && e.animator.seat;
    const x = Math.round(g.x - (e.flip ? s.frameWidth - s.footX : s.footX) * scale);
    const stand = e.animator && e.animator.stand;       // on a platform: feet on its stand point
    const y = Math.round((stand ? stand.y : g.y + (seat ? params.SEAT_DROP * scale : 0)) - s.footY * scale);
    const full = s.frameHeight * scale, cut = seat ? seat.y : e.clipY;
    const h = cut === undefined ? full : Math.max(0, Math.min(full, Math.floor((cut - y) / scale) * scale));
    return { x, y, w: s.frameWidth * scale, h };
};

/** World y of the top of what an entity draws: the head for a sprite (CHAR_HEAD_Y art px below
 *  its frame's top, so it sinks with a seated figure), the box otherwise. A name tag, a speech
 *  bubble and a task prompt stack up from here, over the figure, never across it */
const headTop = e => e.sprite && e.sprite.image ? spriteBox(e).y + params.CHAR_HEAD_Y * params.ART_SCALE : e.position.y;

/** A person's collider: their feet (params.MOVE.FEET) */
const feetCollider = () => { const F = params.MOVE.FEET; return new Collider(F.w, F.h, F.x, F.y); };

/** World-space collision box { x, y, w, h } of an entity's collider, at (x, y) or where it stands */
const colliderBox = (e, x = e.position.x, y = e.position.y) =>
    ({ x: x + e.collider.offsetX, y: y + e.collider.offsetY, w: e.collider.width, h: e.collider.height });

/** What E acts on this frame: of everything in the player's reach (the work station
 *  TaskInteractionSystem found, shops and the registration desk, a notice board, the bed, people), the one the player faces wins (within
 *  about 45 degrees of its facing), then a station, shop or bed over someone to talk to, then the
 *  nearest. { kind: 'station' | 'shop' | 'desk' | 'notice' | 'bed' | 'npc', station | entity, dist } or null */
function interactTarget(game, workNear) {
    const player = game.player;
    if (!player) return null;
    const c = { x: player.position.x + player.drawWidth / 2, y: player.position.y + player.drawHeight / 2 };
    const reach = (kind, at, ref) => { const dist = getDistance(c, at); return dist < params.INTERACT_RADIUS ? { kind, ...ref, at, dist } : null; };
    const stations = Object.values(game.stationMap || {});
    const bed = game.stationMap && game.stationMap.bed;
    const found = [
        workNear && reach('station', workNear.station, { station: workNear.station }),
        ...stations.filter(s => SHOP_CATALOGS[s.type]).map(s => reach('shop', s, { station: s })),
        ...stations.filter(s => s.type === 'registration-desk').map(s => reach('desk', s, { station: s })),
        ...stations.filter(s => s.type === 'notice-board').map(s => reach('notice', s, { station: s })),
        bed && reach('bed', bed, { station: bed }),
        ...game.entities.filter(e => e.npc && e.agent && e.position)
            .map(e => reach('npc', { x: e.position.x + e.drawWidth / 2, y: e.position.y + e.drawHeight / 2 }, { entity: e })),
    ].filter(Boolean);
    const f = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[player.facing && player.facing.direction] || [0, 1];
    const faced = t => t.dist > 0 && ((t.at.x - c.x) * f[0] + (t.at.y - c.y) * f[1]) / t.dist > 0.7;   // underfoot isn't faced
    const rank = t => (faced(t) ? 0 : 2) + (t.kind === 'npc' ? 1 : 0);
    found.sort((a, b) => rank(a) - rank(b) || a.dist - b.dist);
    return found[0] || null;
}

/** Boxes overlap when they share area; touching edges don't count */
const boxesOverlap = (a, b) =>
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Cell range { c0, c1, r0, r1 } (inclusive) a box covers on a grid of ts-px cells */
const boxCells = (box, ts) => ({
    c0: Math.floor(box.x / ts), c1: Math.ceil((box.x + box.w) / ts) - 1,
    r0: Math.floor(box.y / ts), r1: Math.ceil((box.y + box.h) / ts) - 1,
});

// Whether a set of "c,r" cells holds one other than (c, r) within `cols` across and `rows` down
function cellNear(cells, c, r, cols, rows) {
    for (let y = r - rows; y <= r + rows; y++)
        for (let x = c - cols; x <= c + cols; x++)
            if ((x !== c || y !== r) && cells.has(`${x},${y}`)) return true;
    return false;
}

/** Fixed pseudo-random 32-bit hash of a grid cell: the same cell always gets the same variation */
const cellHash = (c, r) => {
    let h = Math.imul(c, 374761393) + Math.imul(r, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
};

/** Fixed pseudo-random 32-bit hash of a string (FNV-1a): the same name always gets the same variation */
const nameHash = s => {
    let h = 2166136261;
    for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
    return h >>> 0;
};

/** One of a list (or the one value), picked for cell (c, r) by cellHash: a value listed twice
 *  is picked twice as often */
const hashPick = (list, c, r) => {
    const all = [].concat(list);
    return all[cellHash(c, r) % all.length];
};

/** The season: the quarter's (quarters 1-4 are fall, winter, spring, summer, and round again) */
const seasonOf = quarter => params.SEASONS[(quarter.number - 1) % params.SEASONS.length];

/** The day's weather, by hashes of the day and the quarter, so it's fixed for a playthrough:
 *  'snow' on a winter snow day (never in finals week), else 'rain' on a rain day (RAIN_CHANCE
 *  percent of the season's days, by a hash of its own), else null */
const weatherOf = (quarter, clock) => {
    const day = (clock.week - 1) * 7 + clock.day, season = seasonOf(quarter);
    const snow = season === 'winter' && !quarter.isFinalsWeek(clock.week) &&
                 cellHash(day, quarter.number) % params.SNOW_DAY_ODDS === 0;
    if (snow) return 'snow';
    // the salt keeps the opening days dry and brings rain mid-week (week 1: Wednesday, Thursday)
    return cellHash(day + 7996, quarter.number) % 100 < params.RAIN_CHANCE[season] ? 'rain' : null;
};

/** How hard it rains in clock hour h of the day (6 to 25), 0 to 1: one of RAIN.SPELLS by a hash
 *  of the day and the hour */
const rainSpell = (quarter, clock, h) => {
    const S = params.RAIN.SPELLS, day = (clock.week - 1) * 7 + clock.day;
    return S[cellHash(day * 32 + Math.floor(h), quarter.number + 104729) % S.length];
};

/** How hard it's raining now, 0 to 1: 0 but on a rain day; else the hour's spell, eased in from
 *  the hour before's over RAIN.EASE minutes. Worked out, never kept */
const rainOf = (quarter, clock) => {
    if (weatherOf(quarter, clock) !== 'rain') return 0;
    const h = clockHour(clock), now = rainSpell(quarter, clock, h);
    const into = (h - Math.floor(h)) * 60, ease = params.RAIN.EASE;
    if (into >= ease || h < DAY_START_HOUR + 1) return now;
    const before = rainSpell(quarter, clock, h - 1);
    return before + (now - before) * into / ease;
};

/** The game's look, the keys its art is picked by: night while it's dark (the lamps are on), then
 *  the weather, then the season (SeasonSystem sets all three each tick) */
const lookOf = game => [game.dark && 'night', game.weather, game.season];

/** An entry's image for a look ([night, weather, season]): the first key its `seasons` lists (the
 *  variants that exist), drawn from the base image's file with the key before .png
 *  (tree_maple.png → tree_maple_winter.png), else the base image */
const seasonalImage = (def, look) => {
    const key = def.seasons && look.find(k => def.seasons.includes(k));
    return key ? def.image.replace(/\.png$/, `_${key}.png`) : def.image;
};

/** Every image an entry may draw: its base and each variant it lists */
const seasonalImages = def => [def.image, ...(def.seasons || []).map(k => seasonalImage(def, [k]))];

/** One of a lit entry's masks (design/day-night.md §5), on the same canvas and frames as its base
 *  image: 'glow', its emitting pixels only (lamp_post.png → lamp_post_glow.png), or 'wash', light
 *  added over it (the Customs House's tower); they're drawn in the order the entry lists them */
const maskImage = (def, mask) => def.image.replace(/\.png$/, `_${mask}.png`);

/** The clock's hour of the day, in fractions: 6 (6 AM) to 26 (2 AM) */
const clockHour = clock => DAY_START_HOUR + clock.gameMinute / 60;
// A clock's hands at an hour (clockHour) as the image px they cover, from its top-left: each a 1 px
// line from the pivot, the minute hand turned by the hour's fraction, the hour hand by the hour of 12
function clockHandPixels(hands, hour) {
    const [cx, cy] = hands.pivot, px = new Map();
    for (const [length, turn] of [[hands.minute, hour % 1], [hands.hour, (hour % 12) / 12]]) {
        const a = turn * 2 * Math.PI;
        for (let t = 0; t <= length; t += 0.25) {
            const x = Math.floor(cx + t * Math.sin(a)), y = Math.floor(cy - t * Math.cos(a));
            px.set(`${x},${y}`, [x, y]);
        }
    }
    return [...px.values()];
}

/** Days by tag, as clock.day numbers them (Sunday 1): 'all', 'wk' weekdays, 'we', or one day */
const DAY_TAGS = { all: [1, 2, 3, 4, 5, 6, 7], wk: [2, 3, 4, 5, 6], we: [1, 7], sun: [1], mon: [2], tue: [3], wed: [4], thu: [5], fri: [6], sat: [7] };
/** The day numbers a tag, or a list of tags, names */
const dayNumbers = days => [].concat(days).flatMap(t => DAY_TAGS[t] || []);
/** Whether today is among `days` (a tag or a list of them; 'wk1' is any day of week 1) */
const daysHold = (days, clock) => [].concat(days).some(t => t === 'wk1' ? clock.week === 1 : (DAY_TAGS[t] || []).includes(clock.day));

/** A small scene's cast (params.SCENES): everyone in any of its steps */
const sceneCast = scene => [...new Set(scene.steps.flatMap(Object.keys))];
/** Whether a small scene's window is open now: one of its days, between its from and to */
const sceneOpen = (scene, clock) => daysHold(scene.days, clock) && clock.gameMinute >= scene.from && clock.gameMinute < scene.to;
/** The gigs the small scenes bring someone to (each scene that `comes` for them): on each of its
 *  days, over its window, standing at its station's cell. `stations`: the level's */
const sceneGigs = (name, stations) => params.SCENES.LIST.filter(s => (s.comes || []).includes(name)).flatMap(s => {
    const at = stations.find(st => st.id === s.at);
    return dayNumbers(s.days).map(day => ({ day, from: s.from, to: s.to, at: { x: Math.floor(at.x / 64) * 64, y: Math.floor(at.y / 64) * 64 }, pose: 'idle' }));
});

/** The clock as one absolute game minute (week 1, day 1, 6:00 is 0): the core's time, the world's
 *  `now` and every container window. A day is params.COURSES.DAY_MINUTES of them */
const clockMinute = clock => ((clock.week - 1) * 7 + clock.day - 1) * params.COURSES.DAY_MINUTES + clock.gameMinute;

/** An absolute game minute (clockMinute) back as { week, day, minute }, minute from 6:00 */
const minuteParts = m => {
    const D = params.COURSES.DAY_MINUTES, days = Math.floor(m / D);
    return { week: Math.floor(days / 7) + 1, day: days % 7 + 1, minute: m - days * D };
};

/** An hour as the HUD reads it: 17.5 → "5:30 PM", 25 → "1:00 AM" */
const timeOfDay = hour => {
    const minutes = Math.round(hour * 60), h24 = Math.floor(minutes / 60) % 24, m = minutes % 60;
    return `${h24 % 12 || 12}:${String(m).padStart(2, '0')} ${h24 < 12 ? 'AM' : 'PM'}`;
};

/** The light at clock hour h in a season and weather (design/day-night.md §1.1, §3.2): { phase,
 *  ambient }. The ambient blends in RGB between keyframes set from the season's sunrise R and
 *  sunset S, and each keyframe opens its phase: night until R - DAWN_BEFORE, then NIGHT → DAWN (at
 *  the dawn's middle) → DAY by R + DAWN_AFTER; DAY → GOLDEN over the hour before S; GOLDEN → DUSK
 *  (at the dusk's middle) → NIGHT by S + DUSK_FOR; NIGHT → LATE from LATE_FROM, held to the day's
 *  end. On a snow day the night is SNOW_NIGHT, and late night darkens from it by the same ratio
 *  as any other (LATE × SNOW_NIGHT / NIGHT, channel by channel); on a rain day DAY and GOLDEN are
 *  OVERCAST */
const daylightOf = (h, season, weather) => {
    const L = params.LIGHT, { sunrise: R, sunset: S } = params.DAYLIGHT[season], min = 1 / 60;
    const snow  = weather === 'snow', rain = weather === 'rain';
    const NIGHT = snow ? L.SNOW_NIGHT : L.NIGHT;
    const LATE  = snow ? L.LATE.map((v, c) => Math.round(v * L.SNOW_NIGHT[c] / L.NIGHT[c])) : L.LATE;
    // Under cloud there's no golden hour: overcast all day, then dusk
    const DAY = rain ? params.RAIN.OVERCAST : L.DAY, GOLDEN = rain ? params.RAIN.OVERCAST : L.GOLDEN;
    const keys = [
        [R - L.DAWN_BEFORE * min,                       NIGHT,    'dawn'],
        [R + (L.DAWN_AFTER - L.DAWN_BEFORE) / 2 * min,  L.DAWN,   'dawn'],
        [R + L.DAWN_AFTER * min,                        DAY,      'day'],
        [S - L.GOLDEN_FOR * min,                        DAY,      rain ? 'day' : 'golden hour'],
        [S,                                             GOLDEN,   'dusk'],
        [S + L.DUSK_FOR / 2 * min,                      L.DUSK,   'dusk'],
        [S + L.DUSK_FOR * min,                          NIGHT,    'night'],
        [L.LATE_FROM,                                   NIGHT,    'late night'],
        [L.LATE_FROM + L.LATE_RAMP * min,               LATE,     'late night'],
    ];
    const i = keys.findLastIndex(([at]) => at <= h);
    if (i < 0) return { phase: 'night', ambient: NIGHT };
    const [at, from, phase] = keys[i], next = keys[i + 1];
    if (!next) return { phase, ambient: from };
    const t = (h - at) / (next[0] - at);
    return { phase, ambient: from.map((v, c) => Math.round(v + (next[1][c] - v) * t)) };
};

/** A building's hours today, [open, close] in clock hours, or null if it's closed all day: its
 *  `daily` hours, else its `weekends` on Saturday and Sunday and its `weekdays` otherwise */
const hoursToday = (b, clock) => {
    const h = b.hours;
    if (!h) return null;
    if (h.daily) return h.daily;
    return (['Sat', 'Sun'].includes(clock.getDayName()) ? h.weekends : h.weekdays) || null;
};

/** Whether a building is open now, within its hours today */
const buildingOpen = (b, clock) => {
    const today = hoursToday(b, clock), h = clockHour(clock);
    return !!today && h >= today[0] && h < today[1];
};

/** Whether the street lamps are on at clock hour h in a season: a photocell, on from LAMPS_ON
 *  minutes from sunset to LAMPS_OFF minutes from sunrise */
const lampsOn = (h, season) => {
    const L = params.LIGHT, { sunrise, sunset } = params.DAYLIGHT[season];
    return h >= sunset + L.LAMPS_ON / 60 || h < sunrise + L.LAMPS_OFF / 60;
};

// ── Music (systems/music.js) ────────────────────────────────────────────────────────────────────

/** A mode's seven degrees as semitones above its tonic: the major scale's, rotated to start on
 *  the mode's degree of it (MUSIC.MODES: dorian is the major scale from its 2nd) */
const modeScale = mode => {
    const MAJOR = [0, 2, 4, 5, 7, 9, 11], r = params.MUSIC.MODES[mode];
    return MAJOR.map((_, i) => (MAJOR[(i + r) % 7] - MAJOR[r] + 12) % 12);
};

/** Semitones above the tonic of scale degree d in a scale (0 the tonic, 7 the octave, -1 the
 *  degree below the tonic) */
const degreeStep = (d, scale) => 12 * Math.floor(d / 7) + scale[((d % 7) + 7) % 7];

/** The root degree (0-6) of the chord on degree n: thirds stacked within the mode, but a
 *  diminished triad gives way to the chord on n - 2. The diminished triad is the top of that
 *  chord's seventh (vii° is a V7 without its root), so the swap keeps its pull and two of its notes */
const chordRoot = (n, scale) => {
    const third = degreeStep(n + 2, scale) - degreeStep(n, scale);
    const fifth = degreeStep(n + 4, scale) - degreeStep(n, scale);
    const r = third === 3 && fifth === 6 ? n - 2 : n;
    return ((r % 7) + 7) % 7;
};

/** The degrees (0-6) of the chord on root degree r: root, third, fifth */
const chordTones = r => [r, r + 2, r + 4].map(d => d % 7);

/** Hz of MIDI note m (A4, 69, is 440) */
const midiHz = m => 440 * Math.pow(2, (m - 69) / 12);

/** What the music hears of the game: the season, night (the lamps on), rain falling now, a snow
 *  day, and whether the player stands in a room */
const musicState = game => ({
    season:  game.season,
    night:   !!game.dark,
    rain:    rainOf(game.quarter, game.clock) > 0,
    snow:    game.weather === 'snow',
    indoors: !!(game.player && roomAt(game.rooms, groundPoint(game.player).x, groundPoint(game.player).y)),
});

/** The layers a music state plays (params.MUSIC says why): which voices, how the lead and the
 *  arpeggio sound, the tempo's factor, the low-pass cutoff and the level */
const musicLayers = s => {
    const M = params.MUSIC;
    return {
        lead:   s.night ? 'triangle' : 'pulse',
        bell:   s.season === 'winter',
        arp:    s.snow ? 'sparkle' : 'pulse',
        bass:   true,
        kick:   !s.night,
        snare:  !s.night,
        hat:    !s.night && !s.rain,
        tempo:  s.night ? M.NIGHT_TEMPO : 1,
        cutoff: Math.min(M.OPEN_CUTOFF, s.rain ? M.RAIN_CUTOFF : Infinity, s.indoors ? M.INDOOR_CUTOFF : Infinity),
        gain:   s.indoors ? M.INDOOR_GAIN : 1,
    };
};

/** A music state and its layers in a line, for seeMusic and the checks */
const describeMusic = (s, L) => {
    const state  = [s.season, s.night ? 'night' : 'day', s.rain && 'rain', s.snow && 'snow', s.indoors && 'indoors'];
    const voices = [`lead ${L.lead}${L.bell ? ' bell' : ''}`, `arp ${L.arp}`, 'bass', L.kick && 'kick', L.snare && 'snare', L.hat && 'hat'];
    return `${state.filter(Boolean).join(' ')} → ${voices.filter(Boolean).join(', ')}; ` +
           `tempo ×${L.tempo}, low-pass ${L.cutoff} Hz, level ${L.gain}`;
};

/** Character sheet row for a screen-space velocity (y down): 0 S, 1 SE, 2 E, 3 NE, 4 N, 5 NW, 6 W, 7 SW */
const dirIndex8 = (dx, dy) => (Math.round(Math.atan2(dx, dy) / (Math.PI / 4)) + 8) % 8;

// The view, world px: the canvas below the HUD, at the camera; and whether a point is in a box
function viewBox(game) {
    const cv = game.ctx.canvas;
    return { x: game.camera.x, y: game.camera.y, w: cv.width, h: cv.height - UI_HEIGHT };
}
const inBox = (p, b) => p.x >= b.x && p.x < b.x + b.w && p.y >= b.y && p.y < b.y + b.h;

/** Tracks per-key edge transitions (just-pressed detection).
 *  Call tap() each frame — returns true only on the first frame the key is down.
 *  Case variants handled automatically (e matches 'e' and 'E'). */
class KeyEdge {
    constructor() { this._prev = {}; }

    tap(key, gameKeys) {
        const isDown = !!(gameKeys &&
            (gameKeys[key] || gameKeys[key.toLowerCase()] || gameKeys[key.toUpperCase()]));
        const was        = !!this._prev[key];
        this._prev[key]  = isDown;
        return isDown && !was;
    }

    held(key, gameKeys) {
        return !!(gameKeys &&
            (gameKeys[key] || gameKeys[key.toLowerCase()] || gameKeys[key.toUpperCase()]));
    }
}

/** Convert a quality-fraction to a letter grade (a work's quality over its target) */
function gradeFromPct(pct) {
    if (pct >= 1.30) return 'A+++';
    if (pct >= 1.15) return 'A++';
    if (pct >= 1.00) return 'A+';
    if (pct >= 0.90) return 'A';
    if (pct >= 0.80) return 'B';
    if (pct >= 0.70) return 'C';
    if (pct >= 0.60) return 'D';
    return 'F';
}

/** Convert a hex color string to an "r,g,b" string for use in rgba(). */
function hexToRgb(hex) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `${r},${g},${b}`;
}

/** Drives a linear sequence of named phases, for `who`, its place in them the world's events (so
 *  it's state, saved with the world): a phase is done once `<prefix>:<id>` has happened, set by
 *  its condition holding (polled each frame) or by `complete` (a choice in its scene), and the
 *  whole sequence once every phase is, or `<prefix>:done` has (`end`: declined).
 *  Each phase: { id, begin(game)?, onEnter(game)?, condition(game)? }. begin is the phase's
 *  one-time change to the world, made the first time it's entered and recorded
 *  (`<prefix>:<id>:begun`), so a load doesn't make it again. onEnter only shows the phase (its
 *  scene panel): it fires on entering it, and again after a load (the runner holds no fact:
 *  `entered` is only which phase it last opened) */
class PhaseRunner {
    constructor(prefix, who, phases) {
        this.prefix  = prefix;
        this.who     = who;
        this.phases  = phases;
        this.entered = null;
    }

    // Whether a phase (by id) is done, and the first phase that isn't (null once all are)
    passed(world, id) { return world.happened(this.who, `${this.prefix}:${id}`) !== undefined; }
    phase(world) {
        if (world.happened(this.who, `${this.prefix}:done`) !== undefined) return null;
        return this.phases.find(p => !this.passed(world, p.id)) || null;
    }
    done(world) { return !this.phase(world); }

    complete(world, id) { world.happen(this.who, `${this.prefix}:${id}`); }
    end(world)          { world.happen(this.who, `${this.prefix}:done`); }

    update(game) {
        const phase = this.phase(game.world);
        if (!phase) return;
        if (this.entered !== phase.id) {
            this.entered = phase.id;
            const begun = `${this.prefix}:${phase.id}:begun`;
            if (phase.begin && game.world.happened(this.who, begun) === undefined) { phase.begin(game); game.world.happen(this.who, begun); }
            if (phase.onEnter) phase.onEnter(game);
        }
        if (phase.condition && phase.condition(game)) this.complete(game.world, phase.id);
    }
}

// Text (formats-font note): every string the game draws goes through drawText in a named style,
// and every width through textWidth, in Campus Terminal 8: an 8 art px bitmap font
// (sprites/ui/font_campus_terminal_8.png), drawn at ART_SCALE like everything else. Its cells run
// 8 to a row in `glyphs` order, black ink on clear; each glyph's ink starts `left` px into its
// cell and it advances its ink width + 1 (tools/font_table.py writes the table from the atlas).
// Capitals stand 6 px on the baseline (row 6); descenders reach row 8; a line is 10 px. A
// character the font lacks draws as `?`, so a gap shows instead of vanishing.
const FONT = {
    image: 'sprites/ui/font_campus_terminal_8.png', cell: 8, columns: 8, baseline: 6, cap: 6, line: 10,
    glyphs:  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.,!?:;\'"-+()0123456789/%*=_$#&<>@[\\]^`{|}~\u2014\u2013\u2026\u00b7\u00e9\u00e1\u2019\u00d7\u2713\u25b6\u25c0\u25b7\u25cb\u2192\u2190\u2191\u2193\u26a0\u2605\u2717',
    left:    { 2: 'Iabcdefghijklnopqrstuvxyz"-1<', 3: '.,!:;\'()' },      // else 1
    advance: { 2: '.,!:;\'|\u00b7', 3: ' ()[]`\u2019', 4: 'Ifijlt"1<>', 5: 'abcdeghknopqrsuvxyz-{}\u2013\u00e9\u00e1', 7: '\u2713', 8: '\u2014' },  // else 6
};
// Each character's { sx, sy, w, advance } in art px (w its ink), built once from FONT
const FONT_METRICS = (() => {
    const of = (table, ch, fallback) => Number(Object.keys(table).find(k => table[k].includes(ch)) ?? fallback);
    const m = new Map();
    [...FONT.glyphs].forEach((ch, i) => {
        const left = of(FONT.left, ch, 1), advance = of(FONT.advance, ch, 6);
        m.set(ch, { sx: (i % FONT.columns) * FONT.cell + left, sy: Math.floor(i / FONT.columns) * FONT.cell, w: advance - 1, advance });
    });
    m.set(' ', { sx: 0, sy: 0, w: 0, advance: 3 });
    return m;
})();
const glyphOf = ch => FONT_METRICS.get(ch) || FONT_METRICS.get('?');
const TEXT_LINE = FONT.line * params.ART_SCALE;    // px from one line of text to the next
const BUBBLE_PAD  = 6;                              // px either side of a speech bubble's text
const BUBBLE_TAIL = 12;                             // px a speech bubble's tail reaches below it
const BUBBLE_WIDTH = 360;                           // px of text a speech bubble's line holds before it wraps

// The styles the sites name. Every style draws the one font at ART_SCALE (no second size: ART.md
// §2); titles (panel and HUD titles, the clock) are set apart by a 1 art px drop shadow, their
// colour coming from the site. The other names are what the sites called their canvas fonts, kept
// so a later pass can tell emphasis apart
const TEXT_SHADOW = 'rgba(0, 0, 0, 0.35)';
const TEXT_STYLES = {
    tiny: {}, micro: {}, small: {}, note: {}, body: {}, text: {}, large: {}, heading: {},
    noteBold: {}, bodyBold: {}, textBold: {}, largeBold: {},
    headingBold: { shadow: true }, title: { shadow: true }, titleLarge: { shadow: true }, clock: { shadow: true },
};

// A copy of an image tinted to a colour, on a canvas of its size: 'source-in' paints its pixels
// flat in the colour (the font's black ink), 'multiply' shades them by it (the name plate, the
// night), keeping their alpha
function tintedCopy(img, color, mode) {
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const t = c.getContext('2d');
    t.drawImage(img, 0, 0);
    t.globalCompositeOperation = mode;
    t.fillStyle = color;
    t.fillRect(0, 0, c.width, c.height);
    if (mode !== 'source-in') { t.globalCompositeOperation = 'destination-in'; t.drawImage(img, 0, 0); }
    return c;
}

// An asset tinted to a colour, made once per path, colour and mode (tintedCopy)
const TINTS = new Map();
function tintImage(path, color, mode) {
    const key = path + '|' + mode + '|' + color;
    if (!TINTS.has(key)) TINTS.set(key, tintedCopy(ASSET_MANAGER.getAsset(path), color, mode));
    return TINTS.get(key);
}

/** Draws `text` at x, y in a TEXT_STYLES style: y is the line as the context's textBaseline says
 *  (alphabetic: the baseline; middle: the capitals' middle; top: their top), x as its textAlign
 *  says. It takes the colour and alignment it's given, or the context's current ones */
function drawText(ctx, text, x, y, style, color, align) {
    if (color !== undefined) ctx.fillStyle = color;
    if (align !== undefined) ctx.textAlign = align;
    const k = params.ART_SCALE, str = String(text), w = textWidth(str, style);
    const a = ctx.textAlign, b = ctx.textBaseline;
    const left = Math.round(a === 'center' ? x - w / 2 : a === 'right' || a === 'end' ? x - w : x);
    const top  = Math.round(b === 'middle' ? y - FONT.cap / 2 * k : b === 'top' || b === 'hanging' ? y
                          : b === 'bottom' || b === 'ideographic' ? y - FONT.cell * k : y - FONT.baseline * k);
    const run = (tint, dx, dy) => {
        let pen = left + dx;
        for (const ch of str) {
            const g = glyphOf(ch);
            if (g.w > 0) ctx.drawImage(tint, g.sx, g.sy, g.w, FONT.cell, pen, top + dy, g.w * k, FONT.cell * k);
            pen += g.advance * k;
        }
    };
    if (TEXT_STYLES[style].shadow) run(tintImage(FONT.image, TEXT_SHADOW, 'source-in'), k, k);
    run(tintImage(FONT.image, ctx.fillStyle, 'source-in'), 0, 0);
}

/** Width in px of `text` drawn in a TEXT_STYLES style */
function textWidth(text, style) {
    let w = 0;
    for (const ch of String(text)) w += glyphOf(ch).advance;
    return w * params.ART_SCALE;
}

/** `text` broken into lines no wider than maxW px, at spaces */
function wrapText(text, maxW, style) {
    const lines = [];
    for (const para of String(text).split('\n')) {      // a line break is kept
        let line = '';
        for (const word of para.split(' ')) {
            const test = line ? line + ' ' + word : word;
            if (line && textWidth(test, style) > maxW) { lines.push(line); line = word; }
            else line = test;
        }
        lines.push(line);
    }
    return lines.filter((l, i) => l || i < lines.length - 1);
}

/** `text` as it fits in maxW px: whole, or cut short with an ellipsis */
function fitText(text, maxW, style) {
    let s = String(text);
    if (textWidth(s, style) <= maxW) return s;
    while (s && textWidth(s + '\u2026', style) > maxW) s = s.slice(0, -1);
    return s.trimEnd() + '\u2026';
}

// UI panels (formats-animation-ui note, design/ui-assets.md): every panel, dialogue box, chip,
// bubble and the HUD bar draws through drawPanel by kind, as a 9-slice of the UI frame sheet
// (UI_FRAMES, sprites/ui/ui_frames.json). A kind is paper (cream in a wood frame: what the player
// reads), dark (slate in a thin rim: what sits over the world, and the dense grids) or the wood
// sign plank (design/ui-assets.md §1).
//
// Each kind also carries its inks, the colours the sites draw on it with: title, text, dim,
// faint, hint and rule (the caller's accent, a speaker's or a shop's, is its own). Colours that
// mean something (status, money, skills, the timeline and calendar entries, task modes) stay at
// the sites

// The frame sheet's pieces in art px: the source rect, how far in each border goes (a 3-slice, the
// HUD strip, has no top or bottom border) and its rim, the frame's width outside the cream or
// slate it holds. A panel's box is that inner area, the one its site lays out on: the rim stands
// outside it, so a site's layout doesn't depend on its frame. The HUD strip lies on the screen's
// top edge, so it has none. A textured piece (`tile`, the sign's wood grain) repeats its edges and
// centre at ART_SCALE instead of stretching them
const UI_FRAMES = {
    image: 'sprites/ui/ui_frames.png',
    // l and t are 11, not the JSON's 10: the 1 px inner shadow on the top and left is edge, not middle
    panel:          { sx: 0, sy: 0, w: 48, h: 48, l: 11, t: 11, r: 10, b: 10, rim: 10 },
    dialogue:       { sx: 48, sy: 0, w: 48, h: 48, l: 11, t: 11, r: 10, b: 10, rim: 10 },   // a ledge top left for the plate
    nameplate:      { sx: 96, sy: 0, w: 32, h: 12, l: 4, t: 0, r: 4, b: 0, rim: 0, tile: true },
    dark:           { sx: 144, sy: 0, w: 48, h: 48, l: 8, t: 8, r: 8, b: 8, rim: 3 },
    hud:            { sx: 192, sy: 0, w: 48, h: 44, l: 8, t: 0, r: 8, b: 0, rim: 0 },
    chip:           { sx: 240, sy: 0, w: 16, h: 16, l: 4, t: 4, r: 4, b: 4, rim: 2 },
    bubble:         { sx: 288, sy: 0, w: 16, h: 16, l: 4, t: 4, r: 4, b: 4, rim: 1 },
    sign:           { sx: 336, sy: 0, w: 24, h: 16, l: 6, t: 6, r: 6, b: 6, rim: 2, tile: true },
    keycap:         { sx: 0, sy: 96, w: 12, h: 12, l: 3, t: 3, r: 3, b: 3, rim: 0 },   // a light face over a darker lip
    // The CS 101 pilot's (ui_frames.json): the worked-example indicator over the board (a bubble,
    // its kind's glyph at `glyph`, open with the draining ring over it, then caught or missed),
    // the PRACTICE stamp, and the notebook's and the exam sheet's paper
    ind_open:       { sx: 144, sy: 96, w: 24, h: 28, glyph: [4, 4] },
    ind_caught:     { sx: 168, sy: 96, w: 24, h: 28, glyph: [4, 4] },
    ind_missed:     { sx: 192, sy: 96, w: 24, h: 28, glyph: [4, 4] },
    ind_ring:       { sx: 96, sy: 168, w: 24, h: 24, frames: 9 },     // frame k has (8 - k)/8 of the ring left
    stamp_practice: { sx: 216, sy: 96, w: 53, h: 14 },
    notebook:       { sx: 0, sy: 144, w: 48, h: 48, l: 12, t: 6, r: 4, b: 6, rim: 0, tile: true },   // rules every 6 px from y 6
    exam:           { sx: 48, sy: 144, w: 48, h: 48, l: 4, t: 14, r: 4, b: 6, rim: 0, tile: true },  // a band (rows 1-11), rules 7 px apart from y 20
};

/** Draws one whole piece of the frame sheet at ART_SCALE, its top-left at x, y: frame `n` of a strip */
function drawFramePiece(ctx, name, x, y, n = 0) {
    const k = params.ART_SCALE, p = UI_FRAMES[name];
    ctx.drawImage(ASSET_MANAGER.getAsset(UI_FRAMES.image), p.sx + n * p.w, p.sy, p.w, p.h, Math.round(x), Math.round(y), p.w * k, p.h * k);
}

/** Draws a 9-slice `piece` of `img` over x, y, w, h: corners at ART_SCALE, edges and centre
 *  stretched between them, or repeated if the piece tiles. A box smaller than the corners lets
 *  them overlap */
function drawNineSlice(ctx, img, piece, x, y, w, h) {
    const k = params.ART_SCALE, { sx, sy, l, t, r, b } = piece;
    const mw = piece.w - l - r, mh = piece.h - t - b;              // the source middle
    const cols = [[sx, l, x, l * k], [sx + l, mw, x + l * k, w - (l + r) * k], [sx + l + mw, r, x + w - r * k, r * k]];
    const rows = [[sy, t, y, t * k], [sy + t, mh, y + t * k, h - (t + b) * k], [sy + t + mh, b, y + h - b * k, b * k]];
    for (const [rsy, rsh, ry, rh] of rows) for (const [csx, csw, cx, cw] of cols) {
        if (rsh <= 0 || csw <= 0 || rh <= 0 || cw <= 0) continue;
        if (!piece.tile) { ctx.drawImage(img, csx, rsy, csw, rsh, cx, ry, cw, rh); continue; }
        // Repeat the source cell at scale k across the destination, cropping the last one
        for (let dy = 0; dy < rh; dy += rsh * k) for (let dx = 0; dx < cw; dx += csw * k) {
            const dw = Math.min(csw * k, cw - dx), dh = Math.min(rsh * k, rh - dy);
            ctx.drawImage(img, csx, rsy, dw / k, dh / k, cx + dx, ry + dy, dw, dh);
        }
    }
}

// Inks on cream paper, from the frame's own wood and fir colours. On the dark kinds the dim, faint,
// hint and rule inks keep the contrast they had on the old navy, now against the lighter slate
const PAPER_INK = { title: '#5b3628', text: '#2a2119', dim: '#5e4c3a', faint: '#7d6c55', hint: '#8a7860', rule: '#c9bc9f' };
const PANEL_LOOKS = {
    hud:      { frame: 'hud',
                ink: { title: '#e8d5a3', text: '#ccc', dim: '#b7b7cf', faint: '#666666', hint: '#575775', rule: '#5c5c79' } },
    sheet:    { frame: 'panel', ink: PAPER_INK },     // char sheet, inventory
    talk:     { frame: 'dialogue', ink: PAPER_INK },  // drawDialogue: NPC talk and scene lines
    window:   { frame: 'panel', ink: PAPER_INK },     // registration, shop
    alarm:    { frame: 'panel', ink: PAPER_INK },
    summary:  { frame: 'panel', ink: PAPER_INK },
    bubble:   { frame: 'bubble', ink: PAPER_INK },
    calendar: { frame: 'dark',
                ink: { title: '#5b9bd5', text: '#fff', dim: '#7e97a4', faint: '#6e88a1', hint: '#5a7482', rule: '#465667' } },   // rule lifted ~20% in value (audit 2 #15)
    menu:     { frame: 'dark',                         // a station's task menu
                ink: { title: '#f5c842', text: '#c0c0d0', dim: '#a7a7a7', faint: '#5e5e5e', hint: '#707070', rule: '#444460' } },
    list:     { frame: 'dark',                         // the project panel
                ink: { title: '#e8d5a3', text: '#c0c0d0', dim: '#9fa8da', faint: '#505050', hint: '#5e5e7b', rule: '#444460' } },
    chip:     { frame: 'chip', ink: { title: '#e8d5a3', text: '#e8d5a3', dim: '#b5b5b5', faint: '#696969', hint: '#696985', rule: '#50506b' } },  // prompts, notifications
    notebook: { frame: 'notebook', ink: PAPER_INK },  // the CS 101 pilot's notes, by kind
    exam:     { frame: 'exam', ink: PAPER_INK },      // its exam and practice exam sheet
    sign:     { frame: 'sign',                         // "E: Registration Office", a shop's
                ink: { title: '#f0e4c8', text: '#f0e4c8', dim: '#d8c8a8', faint: '#a89070', hint: '#a89070', rule: '#a89070' } },
};

// A colour that means something (a skill, a status, money, a speaker's or a shop's accent) keeps
// its hue on paper but darkens until it reads on the cream: 4.5:1 contrast (WCAG AA), in 5% steps
const PAPER_CREAM = [230, 220, 196];
const PAPER_COLOURS = new Map();
function onPaper(color) {
    if (PAPER_COLOURS.has(color)) return PAPER_COLOURS.get(color);
    const hex = color.length === 4 ? [...color.slice(1)].map(d => d + d) : color.slice(1).match(/../g);
    const rgb = hex.map(h => parseInt(h, 16));
    const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
                       return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const paper = lum(PAPER_CREAM);
    let f = 1;
    while ((paper + 0.05) / (lum(rgb.map(v => v * f)) + 0.05) < 4.5) f -= 0.05;
    const out = '#' + rgb.map(v => Math.round(v * f).toString(16).padStart(2, '0')).join('');
    PAPER_COLOURS.set(color, out);
    return out;
}

/** The selected row's wash (Registration's courses; the character creator's rows and buttons) over x, y, w, h */
function drawRowWash(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(245,200,66,0.10)';
    ctx.fillRect(x, y, w, h);
}

/** The colour in `list` (#rrggbb) nearest `hex`, by RGB distance */
function nearestColour(hex, list) {
    const rgb = h => h.slice(1).match(/../g).map(v => parseInt(v, 16)), [r, g, b] = rgb(hex);
    let best = list[0], least = Infinity;
    for (const c of list) {
        const [r2, g2, b2] = rgb(c), d = (r - r2) ** 2 + (g - g2) ** 2 + (b - b2) ** 2;
        if (d < least) { least = d; best = c; }
    }
    return best;
}

/** Draws a key-cap with `key` on it (the font draws the letter), its top-left at x, y; returns its width */
function drawKeycap(ctx, key, x, y) {
    const k = params.ART_SCALE, piece = UI_FRAMES.keycap;
    const w = Math.max(piece.w * k, textWidth(key, 'note') + 2 * piece.l * k);
    drawNineSlice(ctx, ASSET_MANAGER.getAsset(UI_FRAMES.image), piece, Math.round(x), Math.round(y), w, piece.h * k);
    const a = ctx.textAlign, b = ctx.textBaseline;
    ctx.textBaseline = 'alphabetic';
    drawText(ctx, key, x + w / 2, y + 16, 'note', PAPER_INK.text, 'center');
    ctx.textAlign = a; ctx.textBaseline = b;
    return w;
}

/** The text a zone tag (zoneTag) draws after what it tags: " · your zone"; none for null */
const zoneText = tag => tag ? ` · ${tag.name}` : '';

/** Draws a zone tag (zoneTag; nothing for null) as " · your zone" in its band's colour, left at x on
 *  baseline y, in `style` (the note font by default), on paper (onPaper) if `paper`; returns its width */
function drawZoneTag(ctx, tag, x, y, paper = false, style = 'note') {
    if (!tag) return 0;
    const text = zoneText(tag), a = ctx.textAlign;
    drawText(ctx, text, x, y, style, paper ? onPaper(tag.color) : tag.color, 'left');
    ctx.textAlign = a;
    return textWidth(text, style);
}

/** A course's code from its label: "CS 101 — Intro to Programming" → "CS 101" */
const courseCode = label => String(label).split(' \u2014 ')[0];

/** Draws a UI panel of `kind` (PANEL_LOOKS) around the box x, y, w, h: its fill over the box, its
 *  rim outside it */
/** A counter's E prompt (registration, a shop) on its sign plank in the HUD's prompt slot, at the
 *  foot of the screen where "E — talk" shows (E has one target, so the two never meet): never over
 *  the counter, the wall behind it, or the player standing at it. Screen space */
function drawPromptSign(game, label, ink) {
    const ctx = game.ctx;
    const sx = ctx.canvas.width / 2, bottom = ctx.canvas.height - 34;   // clear of the key help line
    const tw = textWidth(label, 'large') + 16;
    ctx.save();
    drawPanel(ctx, 'sign', sx - tw / 2, bottom - 20, tw, 20);
    ctx.fillStyle    = ink;
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    drawText(ctx, label, sx, bottom - 10, 'large');
    ctx.restore();
}

function drawPanel(ctx, kind, x, y, w, h) {
    const piece = UI_FRAMES[PANEL_LOOKS[kind].frame], o = piece.rim * params.ART_SCALE;
    // Whole pixels, so the art's pixels stay square (a site's box may come from a text width)
    [x, y, w, h] = [x, y, w, h].map(Math.round);
    drawNineSlice(ctx, ASSET_MANAGER.getAsset(UI_FRAMES.image), piece, x - o, y - o, w + 2 * o, h + 2 * o);
}

// UI icons (sprites/ui/ui_icons.png, names from ui_icons.json): 16 art px cells, 8 to a row, drawn
// at ART_SCALE. An animated icon is a run of consecutive cells at its own fps, stepped on
// game.animTime (no phase: one of each kind shows at a time)
const ICONS = {
    image: 'sprites/ui/ui_icons.png', cell: 16, columns: 8,
    cells: {
        money: 0, reputation: 1, clock: 2, calendar: 3, wb_thriving: 4, wb_stable: 5, wb_stressed: 6,
        wb_depleted: 7, wb_burning_out: 8, wb_burned_out: 9, skill_cs: 10, skill_bio: 11,
        skill_physics: 12, skill_chem: 13, skill_stats: 14, m_reading: 15, m_writing: 16, m_coding: 17,
        m_calculating: 18, m_wetlab: 19, m_teaching: 20, it_dorm_key: 21, it_notebook: 22,
        it_used_textbook: 23, it_new_textbook: 24, it_coffee: 25, it_basic_meal: 26, mode_active: 27,
        mode_triggered: 28, mode_passive: 29, mode_submit: 30, st_done: 31, st_running: 32,
        st_conflict: 33, st_locked: 34, shop_cafe: 35, shop_bookstore: 36, sleep_bed: 37,
        sleep_alarm: 38, bubble_tail: 39, arrow_left_normal: 40, arrow_right_normal: 41,
        arrow_left_selected: 42, arrow_right_selected: 43, arrow_left_pressed: 44,
        arrow_right_pressed: 45, now_caret: 46,
        continue: { at: 47, frames: 2, fps: 2 }, marker: { at: 49, frames: 2, fps: 2 }, running: { at: 51, frames: 3, fps: 4 },
        // The CS 101 pilot's: a glyph for each of PILOT.KINDS, the bug readout's states, its items,
        // a difficulty's pips, and the notebook bars' min and target ticks
        kind_variables: 54, kind_conditionals: 55, kind_loops: 56, kind_functions: 57,
        bug_unknown: 58, bug_range: 59, bug_found: 60, bug_fixed: 61,
        it_printout: 62, it_floppy: 63, it_library_book: 64, it_practice_exam: 65, it_extension_slip: 66,
        pip_on: 67, pip_off: 68, mark_min: 69, mark_target: 70,
    },
};

// The one dialogue box, for NPC talk and scene lines alike (audit #22): bottom centre of the
// screen, the speaker's portrait (frame 0 of their strip, 64 art px) at its left, their name on a
// plate tinted by their colour over its top edge, the line word-wrapped beside the portrait, and
// a footer: the choices on the left, the hint on the right with the continue arrow when there's
// more. `d` is { name, color, text, choices: [{ key, label }], hint, more }
const DIALOGUE = { w: 600, h: 168, margin: 28, pad: 16, portrait: 64 };
function drawDialogue(ctx, W, H, d, time) {
    const k = params.ART_SCALE, ink = PANEL_LOOKS.talk.ink, { pad } = DIALOGUE;
    const rim = UI_FRAMES[PANEL_LOOKS.talk.frame].rim * k;
    const x = Math.round((W - DIALOGUE.w) / 2), y = H - DIALOGUE.h - rim - DIALOGUE.margin;
    drawPanel(ctx, 'talk', x, y, DIALOGUE.w, DIALOGUE.h);

    // Portrait, then the line beside it
    const sheet = CHARACTER_SHEETS[d.name], P = DIALOGUE.portrait * k;
    let tx = x + pad;
    if (sheet && sheet.portrait) {
        ctx.drawImage(ASSET_MANAGER.getAsset(sheet.portrait), 0, 0, DIALOGUE.portrait, DIALOGUE.portrait, x + pad, y + 16, P, P);
        tx += P + pad;
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = ink.text;
    wrapText(d.text, x + DIALOGUE.w - pad - tx, 'text').forEach((line, i) => drawText(ctx, line, tx, y + 36 + i * TEXT_LINE, 'text'));

    // Name plate over the top edge, from the frame's ledge
    const plateW = textWidth(d.name, 'headingBold') + 2 * pad, plateH = UI_FRAMES.nameplate.h * k;
    const plateX = x - rim + 2 * k, plateY = y - rim - 5 * k;
    drawNineSlice(ctx, tintImage(UI_FRAMES.image, d.color || '#ffffff', 'multiply'), UI_FRAMES.nameplate, plateX, plateY, plateW, plateH);
    drawText(ctx, d.name, plateX + pad, plateY + plateH - 6, 'headingBold', PANEL_LOOKS.sign.ink.text);   // cream, as on the wood sign

    // Footer
    const fy = y + DIALOGUE.h - 12;
    if (d.choices) {
        ctx.fillStyle = ink.dim;
        drawText(ctx, d.choices.map(c => `[${c.key.toUpperCase()}] ${c.label}`).join('    '), tx, fy, 'text');
    }
    const arrow = d.more ? ICON_SIZE : 0;
    ctx.fillStyle = ink.hint;
    drawText(ctx, d.hint, x + DIALOGUE.w - pad - arrow, fy, 'note', ink.hint, 'right');
    ctx.textAlign = 'left';
    if (d.more) drawIcon(ctx, 'continue', x + DIALOGUE.w - pad - ICON_SIZE + 4, fy - 22, time);
}

// The icon each thing the game shows has: items by id, skills by key, wellbeing by state
const ITEM_ICONS = { 'dorm-key': 'it_dorm_key', notebook: 'it_notebook', 'textbook-used': 'it_used_textbook',
                     'textbook-new': 'it_new_textbook', 'library-book': 'it_library_book', coffee: 'it_coffee', 'meal-basic': 'it_basic_meal',
                     // Owen's menu, until it has its own icons: the meal plate for the meals and chowder
                     'turkey-swiss': 'it_basic_meal', 'the-cascade': 'it_basic_meal', 'clam-chowder': 'it_basic_meal' };
const SKILL_ICONS = { cs: 'skill_cs', bio: 'skill_bio', physics: 'skill_physics', chem: 'skill_chem', stats: 'skill_stats',
                      reading: 'm_reading', writing: 'm_writing', coding: 'm_coding', calculating: 'm_calculating',
                      wetLab: 'm_wetlab', teaching: 'm_teaching' };
const WELLBEING_ICONS = { thriving: 'wb_thriving', stable: 'wb_stable', stressed: 'wb_stressed', depleted: 'wb_depleted',
                          'burning-out': 'wb_burning_out', 'burned-out': 'wb_burned_out' };
const ICON_SIZE = ICONS.cell * params.ART_SCALE;   // px an icon covers on screen

/** Draws icon `name` with its cell's top-left at x, y; an animated one shows its frame at time t.
 *  At ART_SCALE by default; a list row draws its glyphs at 1 (16 px) */
function drawIcon(ctx, name, x, y, t = 0, scale = params.ART_SCALE) {
    const e = ICONS.cells[name], c = ICONS.cell;
    const i = typeof e === 'number' ? e : e.at + Math.floor(t * e.fps) % e.frames;
    ctx.drawImage(ASSET_MANAGER.getAsset(ICONS.image), (i % ICONS.columns) * c, Math.floor(i / ICONS.columns) * c, c, c,
                  x, y, c * scale, c * scale);
}

/** A building's street doors: { cols, row, front } — its front-wall door cells, or for a building
 *  whose only doors are in its back wall (a north-facing one) those (front false); null for a
 *  building without doors */
function streetDoors(level, b) {
    const isDoor = (c, r) => level.tiles[r][c] === params.TILES.DOOR;
    const cols = r => Array.from({ length: b.width }, (_, i) => b.col + i).filter(c => isDoor(c, r));
    const front = cols(b.row + b.height - 1), back = cols(b.row);
    if (front.length) return { cols: front, row: b.row + b.height - 1, front: true };
    return back.length ? { cols: back, row: b.row, front: false } : null;
}

/** Where a building shows its name: { name, x, y, door } with x, y the text's point and door the
 *  door cell's centre: below its street doors (their middle, for double doors), or above a
 *  north-facing one's wall; none for a building without doors */
/** A home's name plate from its residents' names: a doctor by surname, anyone else by first name
 *  unless another character (`everyone`, the player included) shares it, then by surname; in the
 *  possessive ("Marriott's", "Sam & Travis's"). A home no one lives in reads "Vacant" */
function homePlate(names, everyone) {
    if (!names.length) return 'Vacant';
    const first = n => n.split(' ')[0];
    const shared = n => everyone.some(o => o !== n && first(o) === first(n));
    const short = n => n.startsWith('Dr. ') ? n.slice(4) : shared(n) ? n.split(' ').slice(1).join(' ') : first(n);
    return `${names.map(short).join(' & ')}'s`;
}

function buildingSign(level, b, name = b.name) {
    const ts = level.tileSize, d = streetDoors(level, b);
    if (!d) return null;
    const x = (d.cols[0] + d.cols[d.cols.length - 1] + 1) / 2 * ts;
    return { name, x, y: d.front ? (d.row + 1) * ts + 14 : d.row * ts - 6,
             door: { x, y: (d.row + 0.5) * ts } };
}

// ── The systems core (design/systems-core.md; core/) ───────────────────────────────────────────
// Pure helpers over whole numbers. They're function declarations (not consts) so that
// tools/core_check.js can swap one out for a planted fault and put it back.

/** v, if it's a whole number; else it throws, naming `what` */
function whole(v, what = 'value') {
    if (!Number.isInteger(v)) throw new Error(`${what}: ${v} is not a whole number`);
    return v;
}

/** The type of the campus station with this id */
function stationTypeOf(id) {
    const station = CAMPUS.stations.find(s => s.id === id);
    if (!station) throw new Error(`no station ${id}`);
    return station.type;
}

/** XP as points for the player to read: whole points, or to a tenth under ten ("2.5") */
function pointsText(xp) {
    const p = xp / params.CORE.XP_PER_POINT;
    return p >= 10 ? `${Math.floor(p)}` : `${Math.floor(p * 10) / 10}`;
}

/** A skill's name for a toast: the short ones capitalised as the sheet has them ("CS") */
function skillLabel(skill) {
    return skill === 'cs' ? 'CS' : skill.charAt(0).toUpperCase() + skill.slice(1);
}

/** A skill's points from its XP (XP_PER_POINT XP, hundredths, to a point; no cap) */
function pointsOf(xp) {
    return Math.floor(whole(xp, 'xp') / params.CORE.XP_PER_POINT);
}

/** The rate rule (design/systems-core.md, "Rate", in chunks), at skill s against difficulty d, both
 *  in points: a step gains `gain` quality with chance `num` ÷ `den`, else 0. When s ≥ d it gains
 *  ⌊(s − d) ÷ CHUNK⌋, at least 1, every step. When s < d it gains 1 with chance CHUNK ÷ (d − s +
 *  CHUNK). Read by a step (stepQuality) and by what a step is expected to teach (learningOf) */
function rateOf(s, d) {
    whole(s, 'skill'); whole(d, 'difficulty');
    const C = params.CORE.CHUNK;
    return s >= d ? { gain: Math.max(1, Math.floor((s - d) / C)), num: 1, den: 1 } : { gain: 1, num: C, den: d - s + C };
}

/** The quality one step gains at s against d (rateOf), `roll` a whole number from seededRng */
function stepQuality(s, d, roll) {
    const r = rateOf(s, d);
    return r.num === r.den || whole(roll, 'roll') % r.den < r.num ? r.gain : 0;
}

/** The XP a step at s against d is expected to teach: the rate's chance × its gain × the tent at
 *  s − d (rateOf, tentXp), as a fraction [over, under] of whole numbers, so bands compare exactly */
function learningOf(s, d) {
    const r = rateOf(s, d);
    return [r.gain * r.num * tentXp(s - d), r.den];
}

/** The most XP a step of any task is expected to teach (learningOf's greatest, over every gap where
 *  the tent stands: today H ÷ 2, the plateau), a fraction [over, under] */
function mostLearning() {
    const { easy, hard } = params.CORE.TENT, C = params.CORE.CHUNK;
    let most = [0, 1];
    for (let g = hard * C; g <= easy * C; g++) {
        const e = learningOf(Math.max(g, 0), Math.max(-g, 0));
        if (e[0] * most[1] > most[0] * e[1]) most = e;
    }
    return most;
}

/** A task's zone against you (DEVPLAN item 81): at skill s against difficulty d (points; s with the
 *  task's inputs: skillFor), 'zone' when a step's expected learning is at least ZONE.share of the
 *  most any task gives; else 'easy' (d at or under s), 'stretch' (over s, still teaching) or
 *  'reach' (over s, teaching nothing). The bands fall out of the rate and the tent */
function zoneOf(s, d) {
    const [e, eu] = learningOf(s, d), [m, mu] = mostLearning(), [a, b] = params.CORE.ZONE.share;
    if (e * mu * b >= m * eu * a) return 'zone';
    return d <= s ? 'easy' : e > 0 ? 'stretch' : 'reach';
}

/** The skill (points) `agent` ({ id, xp }) would work `task` at now: theirs in its skill, plus a
 *  chunk for each optional input they hold at its target (NetTask.inputsFor, inputShift), as
 *  TaskRun.skill() has it */
function skillFor(world, agent, task) {
    return (task.skill ? pointsOf(agent.xp[task.skill] || 0) : 0) + inputShift(task.inputsFor(world, agent));
}

/** The skill the inputs a run works with add (design "Inputs"): a chunk for each at or above its
 *  own target, none below it */
function inputShift(inputs) {
    return inputs.reduce((sum, i) => sum + (i.quality >= i.target ? params.CORE.CHUNK : 0), 0);
}

/** A task's zone tag for `agent` now (zoneOf at skillFor), its band's { key, name, color }; null for
 *  a task that teaches no skill (a hand-in) */
function zoneTag(world, agent, task) {
    if (!task.skill) return null;
    const key = zoneOf(skillFor(world, agent, task), task.difficulty);
    return { key, ...params.CORE.ZONE.bands[key] };
}

/** The learning tent at gap g = s − d in points (params.CORE.TENT, its marks in chunks): its height
 *  at the peak, falling evenly per point to 0 at `easy` above it and `hard` below it, and 0
 *  beyond. In XP (hundredths of a point) per quality, rounded down to stay whole */
function tentXp(g) {
    const { peak, easy, hard, height } = params.CORE.TENT, C = params.CORE.CHUNK;
    whole(g, 'gap');
    const p = peak * C, e = easy * C, h = hard * C;
    const span = g >= p ? e - p : p - h, left = g >= p ? e - g : g - h;
    return Math.max(0, Math.floor(height * left / span));
}

/** A seeded source of whole numbers in [0, 2^32): the same seed gives the same rolls (mulberry32).
 *  Its state is out in the open (`roll.state`, a whole number), so the game's dice can be saved
 *  and set back, and roll on as they would have */
function seededRng(seed) {
    const roll = () => {
        roll.state = (roll.state + 0x6D2B79F5) >>> 0;
        const a = roll.state;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return (t ^ (t >>> 14)) >>> 0;
    };
    roll.state = whole(seed, 'seed') >>> 0;
    return roll;
}
