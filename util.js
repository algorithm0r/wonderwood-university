/** Global Parameters — single namespace for shared constants */
// The cats' sheets: one grid for every cat (ART.md; ASSETS.md, cats), its colourway the image
function catArt(image) {
    return { image, w: 32, h: 32, anims: {
        walk: { rows: { E: 0, S: 1, N: 2 }, frames: 4, fps: 6 }, run: { rows: { E: 3, S: 4, N: 5 }, frames: 8, fps: 12 },
        groom: { row: 6, frames: 12, fps: 6 }, sleep: { row: 7, frames: 10, fps: 2 }, sit: { row: 8, frames: 8, fps: 3 },
        yawn: { row: 9, frames: 11, fps: 5, once: true } } };
}

// Every job's terms (params.JOBS), the café's (DEVPLAN item 62a), which a job's entry has and may
// say otherwise: its weekly draw, each Sunday 17:00, of the coming period's shifts (SHIFTS a worker,
// drawn uniformly in that range; SLOT_STAFF workers a slot; in the WEEKS types shifts run in); the
// slots you may block a period (BLOCK_MAX); the minutes before a shift its
// line is up (LINE_EARLY, as a lecture's ATTEND_EARLY); and favor, the designer's doubled numbers,
// settled by Chris (favor's scale as a whole is item 64): a shift scores the core's JUDGE ×
// SHIFT_WEIGHT, worked +4, late +2, missed -4; a block, a drop and a quit cost what they say; the
// job holds while the manager's favor is at or above FLOOR. The rest are defaults
// The café's two-tops by number, each its cell [col, row]: drawn on its cell's bottom edge, its
// station (cafe-table-<n>) the cell south of it. Three cells apart in a row, so sitters back to back
// clear each other (the designer, 12-31, lists.md §2.1 piece 6): 1, at (23, 73) two cells from the
// reading table, is gone, and the rest keep their numbers (a saved order names its table)
const CAFE_TOPS = { 2: [20, 70], 3: [23, 70], 4: [26, 70], 5: [26, 68], 6: [20, 68] };
// The café's tables (71b): the reading table by the window and the two-tops, each a station an
// asker for here waits at, seated (ASKERS.WAIT `table`), its coffee brought there; the café's post
// serves them (POSTS.cafe)
const CAFE_TABLES = ['cafe-seating', ...Object.keys(CAFE_TOPS).map(n => `cafe-table-${n}`)];
// (71c) the communal table's near bench, west to east: a station for each of its seats, worked from
// the cell south of the bench (maps/campus.js), where the professors' coffee is had (CAFE.COFFEE);
// the café's post serves them too
const CAFE_COMMUNAL = ['cafe-communal-1', 'cafe-communal-2', 'cafe-communal-3'];
// (91) the book club's (params.JOBS.bookclub): the communal table's far bench, west to east, a
// station for each of its two seats, worked from the cell north of it, its sitters facing us, each
// between two of the near bench's so they're seen; and the club's seats on the near bench, west to
// east, in its seats' cells (their stations the café's the rest of the week: a seat is where you sit, a
// station whose work it is). Five with you, in the middle, club-near-2, the night's (design/friendship.md
// §7; the lead, 1-1: you sit there as in the booth). Each reached across the table (params.TABLE_REACH)
const CLUB_FAR = ['club-far-1', 'club-far-2'];
const CLUB_SEATS = [...CLUB_FAR, 'club-near-1', 'club-near-2', 'club-near-3'];

const JOB_TERMS = {
    DRAW_AT: { day: 1, minute: 660 }, SHIFTS: [1, 3], SLOT_STAFF: 1, BLOCK_MAX: 2, WEEKS: ['active'],
    LINE_EARLY: 60, SHIFT_WEIGHT: 2,
    BLOCK_FAVOR: -2, DROP_FAVOR: -3, QUIT_FAVOR: -4, START_FAVOR: 0, FLOOR: -6,
};

// Friendship's unit, a show (DEVPLAN 90a; design/friendship.md §1): showing up to a standing thing
// that matters to someone, the core's JUDGE.ON_TIME × weight 2 (the study group's session, a night
// with Jordan). Every friendship number is written in it (params.FRIEND_SHOW)
const FRIEND_SHOW = 4;

const params = {
    UI_HEIGHT:          88,  // px reserved at top for HUD (64 main + the timeline strip)
    TIMELINE_HEIGHT:    24,  // px, the day timeline under the HUD, tall enough for a line of text
    MINUTES_PER_SECOND:  2,  // game minutes per real second
    // A picture that fails to load is asked for again (AssetManager): RETRIES more times, WAIT ms
    // times the try apart, before it counts as failed (a server asked for ~1,460 files may refuse a few)
    ASSETS: { RETRIES: 4, WAIT: 300 },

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
        lap:  { frames: 4, fps: 4, rows: 8, fallback: 'sit' },    // seated side on in a table's chair (a `lap` seat): the wardrobe's sit sheet, its east row or west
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
            // its busy times, before Friday's homework (Sam's word: "Thursday nights are bad. Friday
            // before five is worse."): Thursday evening and Friday afternoon, Friday the busier (the
            // lead, 12-29: 4 to 6 of its prints and questions an hour). It's open only while someone's
            // on (Sam's hours, the aide's shifts); 11 at most, its dressing desks' chairs
            'CS Lab':        { hours: [['thu', 17, 21, 7, 8], ['fri', 13, 17, 9, 10], ['all', 8, 23, 2, 4]] },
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
    // talker, or ['wait', s]. NEAR px: the cast still and that close to the place to begin; LEFT
    // game minutes of its window it needs still to come to begin, as its cast goes at the window's
    // end (the longest, Something different, plays 15: a scene that can't finish isn't begun); MAX s
    // a scene may run; CLEAR px: the crowd keeps that far off a scene's place while its window is
    // open, and a room holding one fills at most half its seats
    SCENES: {
        NEAR: 160, LEFT: 16, MAX: 30, CLEAR: 128,
        LIST: [
            // 1: Dani has it poured and points; he takes the mug. Thursdays: his 9:00 lecture has him
            // on the stairs by 7:20 the other weekdays, and on Tuesdays he sits down to the
            // professors' coffee instead (71c: CAFE.COFFEE)
            { name: 'The first regular', at: 'cafe-counter', days: ['thu'], from: 90, to: 110, comes: ['Dr. Marriott'],
              steps: [{ 'Dani Reyes': 'point' }, { 'Dr. Marriott': ['wait', 2] }, { 'Dr. Marriott': 'coffee' }] },
            // 2: he reads the board twice; she waits with the towel and doesn't point; then they talk.
            // Weekdays but Tuesday, when he sits down to the professors' coffee (71c: CAFE.COFFEE)
            { name: 'Something different', at: 'cafe-counter', days: ['mon', 'wed', 'thu', 'fri'], from: 120, to: 140, comes: ['Dr. Chebib'],
              steps: [{ 'Dr. Chebib': 'menu', 'Dani Reyes': 'towel' }, { 'Dr. Chebib': 'menu' }, { 'Dr. Chebib': ['talk', 5], 'Dani Reyes': ['talk', 5] }] },
        ],
    },
    CHAR_HEAD_Y:  2,   // top of the head inside a cell
    // A character seated at work draws this far (art px) below its seat's anchor, and is cut off
    // at the seat's base line: sit and type frames come out at standing height, so this puts the
    // head at seated height and keeps the legs from showing under the chair (draw only)
    SEAT_DROP:    8,
    // A prop's top drawn apart (`top`: the café's two-tops, createTop) sorts this many px in front of
    // its base: after whoever sits side on in its chairs (drawn at tableSeats' `sort` less 2, 1 in
    // front of the base: groundPoint), and before a mug on it (mugOf, 1 in front of the top)
    TOP_SORT:     2,
    SEAT_HIPS:   20,   // art px from a character's feet up to its hips (the sheets' row 49 over CHAR_FOOT_Y)
    // Seated side on at a table (the wardrobe's sit sheet, its east row; the west row its mirror):
    // the thigh's underside on art row `thigh`, resting on the chair's seat, and the seat under it
    // from x `seat[0]` to `seat[1]`, left of the cell's middle facing east. Over anyone seated, what
    // stacks over the head (headTop) starts `head` art px above their hair as drawn, the gap a
    // standing head gets (CHAR_HEAD_Y, row 2, over the wardrobe's hair at row 3): a sit sheet's
    // head is lower in its frame, by 7 rows the wardrobe's and 1 to 4 a named one's (the lead, 12-31)
    SIT: { thigh: 54, seat: [24, 36], head: 1, front: 26 },   // (91) front: rows a standing frame sinks at a seat facing us (a `front` seat: AnimationSystem)
    // The arrival day's tutorial (systems/scene.js): a yes to Jordan's "want to come?" and no
    // Registration by WAIT_UNTIL minutes into that day (noon), and he stops waiting: the tutorial's
    // one ending, no line and no favor lost (the lead, 12-31). Casey on the dorm desk for your key
    // stands in the cell CASEY_AT (col, row), beside the desk, east of where you stand at it
    TUTORIAL: { WAIT_UNTIL: 360, CASEY_AT: [49, 30] },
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
    CULL_MARGIN: 384,  // px beyond the view still drawn: what draws past a sprite's box (a halo, an umbrella)
    PROP_VARIANT_NEAR: 96,   // px: two props of a type whose base points are this close differ in variant where they can (withVariants)
    // E's one reach: px from the player's centre to a station, shop, bed or person it acts on
    // (interactTarget); an open talk or shop closes once the player is LEAVE_RADIUS away
    INTERACT_RADIUS: 52,
    LEAVE_RADIUS:    78,  // 1.5 x INTERACT_RADIUS
    // (91) a station whose `reach` is this, and whoever sits at it, are reached across a table (the
    // book club's: reachOf), its talk open till LEAVE_RADIUS as much farther
    TABLE_REACH:    150,
    SEAT_FRONT:      24,  // px in front of a solid seat (a bench) its reading point stands (game.readSeats)
    GIG_EARLY:        5,  // game minutes early an NPC means to reach a gig (a lecture's board), over its walk there
    WALK_ROUND:      30,  // the gap two places' windows need, the walk plus GIG_EARLY, is rounded up to this (design/job-shape.md §1.1)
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
    // one axis that's blocked looks up to NUDGE px sideways for a way round (a third of a tile);
    // a seated person stops the player BELOW_SEAT px further back coming up from below them (half
    // a tile), so the player isn't drawn over them (seatBox; the lead, 12-28)
    MOVE: { FEET: { w: 28, h: 14, x: 10, y: 32 }, NUDGE: 22, BELOW_SEAT: 32 },
    // A save (systems/save.js): its shape's VERSION, bumped whenever a saved component or the
    // world's shape changes (a save from another is refused), and the local-storage KEY the named
    // saves are kept under
    SAVE: { VERSION: 5, KEY: 'professor-life-sim:save' },     // 5: the job shape (item 88): the posts' runs retired, the two CS 101 students and their events, founded:; 4: skills in hundredths of a point (item 80); 3: NPCState has the brain's chosen task and the minute it chose (item 65)
    // Dev tools (systems/devpanel.js): ON in the repo, off in a published build (tools/publish.sh
    // turns it off, and with it the panel); KEY opens the panel. A skip steps the game SKIP_DT s a
    // frame (setup.js, skipTo); run by the game's own loop, it takes SKIP_MS ms of those steps a
    // frame, then draws (skipFrame)
    DEV: { ON: false, KEY: '`', SKIP_DT: 1 / 10, SKIP_MS: 30 },
    ALARM_DEFAULT:    8,  // the bed's alarm, as it opens (SleepSystem: one of ALARM_HOURS)
    NAME_RADIUS:    192,  // px from the player within which a building's name shows, by its door
    // What someone says over them: within RADIUS px of the player (an NPC's ambient line, a one-off
    // line), and a one-off line (sayOver) for SAID world minutes
    SPEECH: { RADIUS: 220, SAID: 5, HOLD: 10, ASK: 10,
              // (91) who writes their words and holds them up, never says them (GDD §2.25: Casey, who's
              // Deaf; the lead, 1-1): a line over them is a note (RenderSystem), their notebook up
              // (writing: GestureSystem), as at the dorm desk
              WRITTEN: ['Casey Drummond'] },     // HOLD: the most a one-off line waits, unseen under a toast, for its SAID (sayOver); ASK: how long a night's ask, heard, stays ahead of the friend's own word (NIGHT_FIRST_SAYS)

    // A prop drawn taller than FADE_HEIGHT (world px; a cell and a half, so walk-on steps and low
    // furniture stay solid) fades to FADE_ALPHA while it hides the player, easing over FADE_TIME s
    FADE_HEIGHT: 96,
    FADE_ALPHA:  0.4,
    FADE_TIME:   0.15,
    // A building's outside (maps/buildingkit.js, kitOutside) eases open as the player goes in, and
    // shut as they leave, over OUTSIDE_EASE s (the lead, 12-30)
    OUTSIDE_EASE: 0.2,
    // ...and what stands within ROOM_BACK_EDGE px north of a back wall's base is in its room (a rug at
    // its back edge), hidden while it's shut (insideOf)
    ROOM_BACK_EDGE: 16,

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
    // TINT_BUDGET new copies are made a frame (Lighting), except the first after a skip (a sleep, a bus)
    // or one the clock jumped more than TINT_JUMP game minutes to (a game loaded): then all of them (the lead, 1-1)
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
        TINT_STEP: 8, TINT_KEEP: 6, TINT_BUDGET: 24, TINT_JUMP: 5,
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
            'classroom-desk':     { step: 2,  mode: 'passive', seat: true },     // the lecture's short step (the spec's NOTE_STEP_MIN)
            'cafe-seating':       { step: 10, mode: 'passive', seat: true },
            'pub-table':          { step: 10, mode: 'passive', seat: true },
            'bar-counter':        { step: 10, mode: 'passive' },
            'karaoke-mic':        { step: 5,  mode: 'active' },     // (90a) the Ballast's stage: sing when you're called up (design/friendship.md §3)
            'ballast-regular':    { step: 10, mode: 'passive' },    // (90b) where a regular stands at the Ballast on a Sunday: say hello, hear Sam out
            'stage-front':        { step: 5,  mode: 'passive' },    // (90c) before the Ballast's stage, for Finn's last song on a Friday
            'club-seat':          { step: 10, mode: 'passive' },    // (91) a book club member's seat at the café's table: hear them out, across it
            'bus-stop':           { step: 0,  mode: 'passive' },    // (90c) the bus shelter on the Esplanade: Seattle's bus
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
            'by-hand':            { step: 10, mode: 'active', carried: true },  // work by hand (Stats 101's Calculate, Correct): at any seat, as fast as the lab's software for now
            'book-return':        { step: 0,  mode: 'submit' },
            // The café job's (DEVPLAN item 62a): a shift, worked by being behind the bar
            'cafe-bar':           { step: 10, mode: 'active' },          // (71a: a coffee made with E held, as the lab's desk)
            'notice-board':       { step: 0,  mode: 'submit' },     // read what's pinned up (NPCDialogueSystem)
            // The study group's (DEVPLAN item 72): a session, attended by sitting at the library's table
            'study-group':        { step: 10, mode: 'passive', seat: true },
            // A keeper's side of a shop's counter (DEVPLAN item 65 (d)): where its keeper waits on shift
            'staff-post':         { step: 10, mode: 'passive' },
            // The CS Lab's aide's desk (DEVPLAN item 88): where the lab's keeper waits on shift
            'aide-desk':          { step: 10, mode: 'active' },
            // The CS Lab printer's own side (DEVPLAN item 73): its faults are fixed there (a jam
            // cleared: params.FAULTS), beside its tray
            'printer':            { step: 10, mode: 'active' },
            // Beside a lab computer (DEVPLAN 73d): where the server stands to help whoever's on it
            // (params.ORDERS.SIDE), the asker's place and the server's separate, as at Marriott's desk
            'computer-side':      { step: 10, mode: 'active' },
            // Beside a lab desk's chair (73e): where the server stands to help whoever raised a hand there
            'lab-desk':           { step: 10, mode: 'active' },
            // Marriott's side of his office desk, at his chair (DEVPLAN item 88): where he sees
            // whoever asks at the office desk (params.ORDERS). `staff`: his, never the player's,
            // so it shows no name
            'faculty-desk':       { step: 10, mode: 'active', staff: true },
            // The Lecture Hall's lectern (DEVPLAN item 88): the proctor's desk, where he preps
            // while an exam's clock runs
            'lectern':            { step: 10, mode: 'active', staff: true },
            // Stats 101's (design/other-courses.md §2, §5), types of their own so CS 101's tasks never
            // land at them (provisional names): Nair's seminar table, the student's side and hers, as
            // office-desk and faculty-desk are Marriott's; her tray, as his hand-in box; and the
            // library's reserves shelf, each other course's one book, as a chapter's shelf
            'stats-office-desk':  { step: 0,  mode: 'submit' },
            'stats-faculty-desk': { step: 10, mode: 'active', staff: true },
            'stats-hand-in-box':  { step: 0,  mode: 'submit' },
            'library-reserves':   { step: 0,  mode: 'submit' },
        },
        JUDGE: { ON_TIME: 2, LATE: 1, MISSED: -2, TARGET: 1, MIN: 0, BELOW: -1 },
        // (90c; design/friendship.md §1, the ceiling) favor stays within ±FAVOR_BOUND for every pair,
        // 5 shows: one clamp, in WorldState.shiftFavor. So a run of no's fades a friend at the top,
        // and no bank outlasts a run of misses
        FAVOR_BOUND: 5 * FRIEND_SHOW,
    },

    // The one printer, in the CS Lab, whichever course's work it prints (entities/pilot.js queuePrint,
    // systems/pilot.js print): one queue, first in first out, while its building is open; the jobs
    // ahead of yours are the lab's own use (params.LAB_USE), while it's open
    PRINTER: {
        ROOM:    'print-tray',          // its pickup tray's station (the CS Lab's, in its front corner)
        JOB_MIN: 5,                     // minutes it takes over a job
        JAM:     10,                    // 1 in JAM jobs printed jams it (others' included: a seeded draw; 0 never)
        PANEL:   'printer-panel',       // the printer's own station, where it's fixed (its side panel)
        PAGES:   5,                     // sheets each job printed takes from its tray (the printer's `paper` item)
        TRAY:    80,                    // sheets a full tray holds: what loading paper sets it to (and a new game's)
    },

    // Faults (DEVPLAN item 73; design/lab-aide.md §2; entities/faults.js): a fault stops a station
    // until someone fixes it. It's the post's work, its fix listed for whoever's on a shift of the
    // post (serverNow), and someone it stops asks (an order: params.ORDERS), waiting at the station
    // it `waits` at (a light asker's body: params.ASKERS.WAIT). By kind: the fix's
    // label and its station (its step, `step` minutes, one success), and the words (CONTENT §3):
    // the toast on your shift ({asker}, a first name), with nobody waiting, the order's row while
    // its asker waits unseen ({left}, minutes of patience), the asker's line, and the chips the
    // stations it stops (`shows`, besides its own) show off the fix: someone else on ({who}), you,
    // someone due not in yet, nobody on ({when}, {who}: the next), the next being you. A kind's
    // `queue`: whoever's job heads the printer's queue is who it stops; else whoever's run it ended.
    // Its fix needs `skill` at `difficulty` where it names one (steps until one succeeds), else it's
    // one step. A computer's {n} is its place in LAB_USE.COMPUTERS, from 1
    FAULTS: {
        jam: { label: 'Clear the jam', station: 'printer-panel', step: 10, shows: ['print-tray'], waits: 'print-tray', queue: true,
               toast: "The printer's jammed. {asker}'s printout is stuck.", alone: "The printer's jammed.",
               row: 'Clear the jam · {left} min', line: 'The printer ate my printout.',
               chips: { on: 'Jammed. {who} will get to it.', yours: "Jammed. It's yours to clear.", due: "Jammed till {who}'s in.",
                        off: "Jammed till {when}, when {who}'s on.", offYours: 'Jammed till {when}, your shift.' } },
        // (DEVPLAN 73c) the tray out: a job printed with fewer than PRINTER.PAGES left after it
        paper: { label: 'Load paper', station: 'printer-panel', step: 5, shows: ['print-tray'], waits: 'print-tray', queue: true,
               toast: "The printer's out of paper. {asker}'s printout is waiting.", alone: "The printer's out of paper.",
               row: 'Load paper · {left} min', line: 'Is there more paper somewhere?',
               chips: { on: 'Out of paper. {who} will get to it.', yours: "Out of paper. It's yours to load.", due: "Out of paper till {who}'s in.",
                        off: "Out of paper till {when}, when {who}'s on.", offYours: 'Out of paper till {when}, your shift.' } },
        // (DEVPLAN 73c) a lab computer breaking: 1 in `wear` an hour it's on (the lab open), by the clock
        computer: { label: 'Fix computer {n}', station: 'computer-lab', step: 10, skill: 'coding', difficulty: 25, wear: 24,   // (73e: 17 → 24)
               toast: "Computer {n}'s down. {asker} was on it.", alone: "Computer {n}'s down.",
               row: 'Fix computer {n} · {left} min', line: 'It just froze on me. Can you look?',
               chips: { on: 'Out of order. {who} will get to it.', yours: "Out of order. It's yours to fix.", due: "Out of order till {who}'s in.",
                        off: "Out of order till {when}, when {who}'s on.", offYours: 'Out of order till {when}, your shift.' } },
    },

    // The lab's own use (DEVPLAN 73b; design/lab-aide.md §2.1; entities/labuse.js): while the CS Lab's
    // post (POST) has a server, other students (light askers: params.ASKERS) print, PRINTS an hour,
    // and bring a machine question to its DESK, ASKS an hour, at its room's USUAL crowd, scaled by
    // the crowd now (params.CROWD.ROOMS). Their jobs are `job:<PRINT>`; a question is answered on
    // SKILL at LEVEL points a level of its difficulty, STEP-minute steps until one succeeds. KEYS:
    // what's drawn (clockDraw), one number each
    LAB_USE: {
        POST: 'cs-lab', ROOM: 'CS Lab', DESK: 'aide-desk', USUAL: 3, PRINTS: 1.5, ASKS: 0.1, FULL: 2,   // (73e: ASKS 0.25 → 0.1; FULL: the crowd's scale stops at FULL × USUAL)
        PRINT: 'lab-print', SKILL: 'coding', LEVEL: 25, STEP: 10,
        KEYS: { print: 7301, ask: 7303, which: 7305, wear: 7307 },      // (wear: one each computer from it)
        COMPUTERS: ['computer-lab', 'computer-lab-2', 'computer-lab-3'],  // the lab's computers, numbered from 1 (FAULTS.computer)
        // the machine questions (CONTENT §3): the asker's line, its difficulty in levels. (Sam
        // resetting passwords, and the password's waiting for him, is CONTENT's proposal, not built)
        QUESTIONS: [
            { line: 'I forgot my password.', level: 0 },
            { line: 'It says the disk is full.', level: 0 },
            { line: "My floppy won't read.", level: 1 },
            { line: 'Where did my file go?', level: 1 },
            { line: 'My printout never came out.', level: 1 },
            { line: "It won't compile and I don't know what it means.", level: 2 },
        ],
        // its words (stand-ins: CONTENT has a line for each question, none for the order): the
        // order's label and row ({left}: patience), and its toast on your shift ({line}: its question)
        WORDS: { label: 'Answer {asker}', row: 'Answer {asker} · {left} min', toast: '{asker} is at your desk: "{line}"' },
        // (DEVPLAN 73d) help (design/lab-aide.md §2): a student stuck at one of the lab's computers
        // (`at`, their task out of reach: zoneOf) asks whoever's on, and you can ask too. Its words
        // (CONTENT §3): the order's label and row ({n} the computer's number), its toast on your
        // shift, the asker's line while they wait, the server's (`says`) as a help starts, your
        // ask ({server}: whoever's on); `entry`, the work list's for your asks, is a stand-in
        HELP: { at: 'computer-lab', label: 'Help {asker} (computer {n})', row: 'Help {asker} (computer {n}) · {left} min',
                toast: "{asker}'s hand is up, computer {n}.", line: 'Can you help me with my assignment?',
                says: "I won't write it for you. But I can tell you what it means.", ask: 'Ask {server} for help', entry: 'Lab help' },
        // (73d, Chris 12-29) a hand up for a found bug: an NPC raises it where its Debug reads one of
        // `zones` (where asking pays); its words as help's ({problem}: the problem's name; CONTENT
        // §3). The server's `fixed` on the step that fixes it (a hand up's at a desk too), and
        // `stuck` as SERVE runs out on a help or a bug not known (serverSays)
        BUG: { zones: ['stretch', 'reach'], label: "Fix {asker}'s bug (computer {n})", row: "Fix {asker}'s bug (computer {n}) · {left} min",
               toast: "{asker}'s hand is up, computer {n}: a bug.", line: "I found the bug. I just can't fix it.",
               says: 'Show me the error.', ask: 'Ask {server} about a bug ({problem})',
               fixed: 'Oh, I know this one. Look, there.', stuck: "This one's got me. Try office hours." },
        // (73e, design/lab-aide.md §2.2) the lab's other students raise hands too: its day cut into
        // BLOCK-minute blocks from FROM o'clock, two drawn a block (KEYS: at, two apart, its asker the
        // next; kind, level, desk), each at a minute in its first BLOCK − LAST, the second only in a
        // full lab; at one of DESKS (stations of type AT beside a crowd chair: its asker sits there,
        // ASKERS.WAIT), a light asker stuck on help or a bug (KINDS, `o.hand`) at the week's level
        // plus one of SPREAD (`o.d`). Its words (CONTENT §3, "Orders on shift"); `unknown`, the
        // toast as the server gives up on one, SERVE run out
        DESKS: ['lab-desk-1', 'lab-desk-2', 'lab-desk-3', 'lab-desk-4'],
        HANDS: { FROM: 9, BLOCK: 240, LAST: 30, SPREAD: [-15, 0, 15, 40, 65], AT: 'lab-desk', KINDS: ['help', 'bug'],
                 KEYS: { at: 7309, kind: 7314, level: 7316, desk: 7318 },
                 help: { label: 'Help {asker} (desk {n})', row: 'Help {asker} (desk {n}) · {left} min', toast: "{asker}'s hand is up, desk {n}.",
                         line: 'Can you help me with my assignment?', says: "I won't write it for you. But I can tell you what it means." },
                 bug: { label: "Fix {asker}'s bug (desk {n})", row: "Fix {asker}'s bug (desk {n}) · {left} min", toast: "{asker}'s hand is up, desk {n}: a bug.",
                        line: "I've got a bug and I can't see it.", says: 'Show me the error.' },
                 unknown: '{asker} packs up: "Thanks for looking, anyway."' },
    },

    // Light askers (DEVPLAN 73b; entities/askers.js): someone by seed who asks and waits, `light:<n>`,
    // n a crowd roster seed. NAMES: their first names, by n (stand-ins, for the content writer). WAIT:
    // where one waits at a station (by id) for an order there, a point and the way they face (a
    // sheet row: 0 south, 2 east, 4 north, 6 west): in the aisle beside the desk's chair, and at
    // the tray's west edge, facing the printer; at the café's counter, `line`: the places in the
    // crowd's line there (crowdLine), LINE of them (71a); at a lab desk, its `chair` (73e)
    ASKERS: {
        NAMES: ['Amy', 'Brian', 'Carlos', 'Erin', 'Greg', 'Holly', 'Jason', 'Kim', 'Luis', 'Megan',
                'Nate', 'Lisa', 'Ryan', 'Sara', 'Tony', 'Wendy', 'Derek', 'Mai', 'Josh', 'Rachel'],
        WAIT: { 'aide-desk': { x: 46 * 64 + 32, y: 61 * 64 + 40, row: 2 }, 'print-tray': { x: 49 * 64 + 8, y: 61 * 64 + 40, row: 2 },
                'cafe-counter': { line: true },
                // (73e) at a lab desk, seated in its `chair` (a cell), typing as the crowd sits (askerChair)
                'lab-desk-1': { chair: [41, 59] }, 'lab-desk-2': { chair: [47, 59] }, 'lab-desk-3': { chair: [43, 61] }, 'lab-desk-4': { chair: [44, 61] },
                // (71b) at a café table, seated in one of its drawn chairs (askerTableSeats)
                ...Object.fromEntries(CAFE_TABLES.map(id => [id, { table: true }])) },
        LINE: 8,
    },

    // The café's orders (DEVPLAN 71a; design/lab-aide.md §6; entities/cafe.js): while its post has a
    // server, its crowd's light askers order at the counter (AT): PER_PERSON an hour for each
    // person in it, PER_LINE for each in its morning line (crowdRoomCount), by the day's running
    // tally (71b, cafeHalf: KEYS.order the minutes and askers, KEYS.day the day's fraction), and on
    // your shift (POST) a passer-by an hour the tally left empty (cafeFloor: KEYS.floor). Each is a coffee (its `drink`, an index into DRINKS: an item's extras are whole), made in one STEP-minute step at its server's place, no
    // skill; missed, its kind's cost (ORDERS.KINDS.coffee: not the lab's, the lead 12-30); its words (CONTENT §3):
    // the order's label and row ({left}: patience),
    // its toast on your shift, and its spoken lines (sayOver)
    CAFE: {
        ROOM: 'Campus Cafe', AT: 'cafe-counter', DRINKS: ['coffee'], STEP: 5, PER_PERSON: 1, PER_LINE: 2,
        POST: 'cafe', KEYS: { order: 7401, day: 7410, floor: 7412, table: 7414, say: 7460 },
        TABLES: CAFE_TABLES,             // (71b) where an order for here is asked and brought (cafeTableFor)
        ASKER_WEIGHT: 2,                // (71c) a named asker judges a missed one at this weight (lightStakes): a professor's, −2 (ORDERS.KINDS.coffee)
        // (71c; design/lab-aide.md §6.5) the professors' coffee: on its `days`, each of `who` comes to
        // their seat at the communal table (`at`, one of CAFE_COMMUNAL) from their `from` till `to`
        // (game minutes since 6:00), a gig of theirs in `pose` (coffeeGigs), and once there orders a
        // coffee for here at it, saying their `asks` (askForCoffee: stand-ins, the writer's)
        COFFEE: { days: ['tue'], to: 150, pose: 'sit',
                  who: { 'Dr. Marriott': { from: 90, at: 'cafe-communal-1', asks: "The usual, Dani. We're at the long table." },
                         'Dr. Nair':     { from: 90, at: 'cafe-communal-3', asks: 'Coffee, black, please. No hurry.' },
                         'Dr. Chebib':   { from: 120, at: 'cafe-communal-2', asks: "Surprise me. Something I haven't had." } } },   // (the artist's sketch: Marriott, Chebib, Nair, west to east)
        WORDS: { label: "Make {asker}'s coffee", row: "Make {asker}'s coffee · {left} min", toast: "{asker}'s at the counter.",
                 // (71b) for here: its toast, its second step's name (no clock: SERVE runs), and a made
                 // coffee of yours whose asker left (judgeOrder's SERVE end)
                 toastHere: "{asker}'s at a table.", bring: "Bring {asker}'s coffee", poured: "{asker} left. Their coffee's poured out.",
                 // spoken, over whoever says them, each one by the order's seed (KEYS.say and on): the
                 // asker's as their body comes (askerLineOf); the server's as the coffee goes across,
                 // at Make's success to go, at Bring for here, with one of its own each way; for here
                 // the asker's thanks after it (coffeeOrderOf)
                 asks: ['Just a coffee, please.', "Coffee. The biggest you've got.", "Drip's fine. Whatever's fresh.", 'Coffee, black. Thanks.',
                        'One coffee. Room for cream.', "Coffee, please. I've been up since five.",
                        "I don't know what half that board means. Coffee?", "Is that pot fresh? Never mind, I'll take it."],
                 handOver: ['Here you go.', "One coffee. Careful, it's hot.", 'Have a good one.', "That's you. Enjoy.",
                            'One coffee. Good luck out there.', "Fresh pot, too. You're welcome."],
                 toGo: 'Hot one. Lids are by the door.', forHere: "Mug's hot. Wave if you want a refill.",
                 thanks: ['Thanks. I needed that.', 'Oh, perfect.', 'Lifesaver.', 'Ah. Now I can think.', 'Smells right. Thank you.'] },
        // (the lead, 12-31) a coffee for here is a mug on the two-top in front of its asker once it's
        // brought (mugOf): one of the two in its image (each at `at`, w by h art px), centred on the
        // table's top, its bottom row `down` art rows below the top's first (tableSeats' `table`),
        // `side` art px toward its sitter (two served at one table, two mugs), drawn over the top;
        // at the communal table, a professor's at their seat's `mug` (71c), behind them
        MUG: { image: 'sprites/props/cafe_mug.png', at: [[0, 0], [6, 0]], w: 6, h: 8, down: 4, side: 5 },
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
        // sat down after them, at a lecture (PilotSystem.lecture): the toast, with `examples` while one
        // is still to come; and a homework's line while you've not got its handout (codeRows),
        // `needs`: its instructor's `at` (CONTENT §1)
        LATE: { toast: 'too late to count, no handout', examples: ' \u00b7 the examples still go in your notes', needs: 'Needs the handout', at: 'office hours' },
        EXAM_MINUTES:    50,
        HW_LEVEL:   [25, 25, 50, 50, 75],  // homework difficulty in points by week (week 1 first; the last holds after)
        EXAM_LEVEL: [25, 25, 50, 50],      // exam difficulty in points by week (item 61's courses, until 76–78)
    },


    // Jobs, by id (DEVPLAN items 62a and 73; design/systems-core.md, "The first job";
    // design/lab-aide.md; entities/job.js, systems/job.js): the café barista and the CS Lab aide. A
    // job is a container whose windows are the shifts its manager assigns, each shift a child judged
    // at its end by the manager. Times are game minutes, a day's counted from 6:00. Each has every
    // job's terms (JOB_TERMS, the café's) and says what's its own: its MANAGER; where a shift is
    // worked, its STATION (the café's bar: a passive task there), or the post whose presence its
    // shifts are, its POST (the aide's, the CS Lab's: design/lab-aide.md §1; its STATION then where
    // the shift's line points); its COUNTER, where you ask, block, drop and quit (the café's, its
    // shop panel; the aide's, Sam's desk, ASKED of him there: an order he sees); its BOARD and
    // NOTICE, the posting; when it's hiring, from its HOOK (a time) or to whoever passes its SKILL
    // (a state test); the manager's HOOK_LINE (by the course you take, where it says); its SLOTS,
    // the times a shift can be ({ day: Sun = 1, from, to }); its PAY, a full shift's in dollars,
    // prorated by the time worked; and its WORDS (CONTENT §3, "CS Lab — Lab Aide": the café's, with
    // the lab's swapped in)
    JOBS: {
        // (71a, design/lab-aide.md §6) a shift is presence of the café's post, worked beside Dani,
        // its work the café's orders (params.CAFE)
        cafe: { ...JOB_TERMS, ID: 'cafe', LABEL: 'Café barista', MANAGER: 'Dani Reyes',
            POST: 'cafe', STATION: 'cafe-bar', COUNTER: 'cafe-counter', BOARD: 'cafe-board',
            // Tue and Thu 16:00-20:00, Sat and Sun 8:00-12:00
            SLOTS: [{ day: 3, from: 600, to: 840 }, { day: 5, from: 600, to: 840 },
                    { day: 7, from: 120, to: 360 }, { day: 1, from: 120, to: 360 }],
            HOOK: { week: 1, day: 4, minute: 0 },           // from Wednesday 6:00 of week 1, the café is hiring
            HOOK_LINE: "We're short-staffed. Ask at the counter if you want shifts.",
            NOTICE: ['HELP WANTED — Campus Café', 'Barista shifts, afternoons and weekend mornings. $30 a shift.',
                     'Ask Dani at the counter.'],
            PAY: 30,
            WORDS: { kind: 'Barista', shift: 'Café shift', place: 'the café bar', work: 'Work the café bar', ask: 'Ask about shifts',
                     notHiring: "The café isn't hiring that you know of", schedule: "Café schedule's up", hired: 'Hired at the café.',
                     letGo: '{boss} has let you go from the café', quit: 'You quit the café',
                     // arriving for a shift ({to} its end; CONTENT §3, "The shift as item 71 builds it")
                     takeOver: "Dani hands you an apron. The bar's yours till {to}.", switchOn: "You get the pot on. The café's yours till {to}." } },
        // design/lab-aide.md §1: the lab's closed hours that homework needs, each starting where
        // Sam's shift ends (Mon-Thu 17:00-21:00, Fri 13:00-17:00); open to CS at week 2's level
        // (AIDE_CS: weekLevel(2)); Sam's line once you pass it and don't hold the job
        'cs-aide': { ...JOB_TERMS, ID: 'cs-aide', LABEL: 'CS Lab aide', MANAGER: 'Sam Park',
            POST: 'cs-lab', STATION: 'aide-desk', COUNTER: 'aide-desk', ASKED: true, BOARD: 'cs-board',
            SKILL: { skill: 'cs', min: 50 },
            SLOTS: [{ day: 2, from: 660, to: 900 }, { day: 3, from: 660, to: 900 }, { day: 4, from: 660, to: 900 },
                    { day: 5, from: 660, to: 900 }, { day: 6, from: 420, to: 660 }],
            HOOK_LINE: { 'cs-101': "You're in 101, right? I need an aide for after hours. Ask me.",
                         else: "You can code, right? I need an aide for after hours. Ask me." },
            NOTICE: ['CS LAB AIDE', 'Keep the lab open after hours. $35 a shift.', 'Some programming required.', 'Ask Sam Park in the lab.'],
            PAY: 35,
            WORDS: { kind: 'Lab aide', shift: 'Lab shift', place: 'the CS Lab', work: 'Keep the lab open', ask: 'Ask about the aide job',
                     notHiring: "The lab isn't hiring that you know of", tooEarly: 'Not till you know more CS',
                     schedule: "Lab schedule's up", hired: 'Hired at the CS Lab.', letGo: '{boss} has let you go from the lab',
                     quit: 'You quit the lab',
                     // (a stand-in: CONTENT has no line for asking outside his hours)
                     notOn: "{boss}'s not on. Ask him in the lab's hours.",
                     // while your ask waits and he's with nobody (CONTENT §3, "Asking")
                     wait: "{boss}'s finishing something. Hang on.",
                     // arriving for a shift (CONTENT §3, "Opening"): {to} its end
                     takeOver: 'You take over the CS Lab till {to}.',
                     switchOn: "You switch on the lab's machines. The CS Lab is open till {to}.",
                     // the manager's word at the handover on your first shifts, in turn: said if
                     // he's there, else a note on the desk
                     handover: ["They'll want you to fix their code. Explain the error. Don't type it.",
                                'Thursday nights are bad. Friday before five is worse.',
                                "Somebody always leaves a floppy in a drive. Keep it somewhere safe; they'll be back for it.",
                                'Printer jams, open the side panel. Don\'t pull. Never pull.'],
                     said: '"{word}" — {boss}', note: 'Note from {boss}: {word}' } },
        // (90a; design/friendship.md §2-§3) karaoke with Jordan at the Ballast, Sundays 19:00-22:00,
        // a night of friends on the job's machinery (entities/nights.js): a shift is presence of the
        // night's POST (staffed by nobody: its room and the stations it serves), judged at its close
        // by the inviter, its MANAGER, at SHIFT_WEIGHT: there +4, part of it +2, a yes and not there
        // −4 (a show, FRIEND_SHOW). Nobody's hired and nothing's drawn (no HOOK_LINE, no DRAW_AT): a
        // yes to his ASK assigns the night, and so does turning up; "Can't make it" is its drop. No
        // pay, and no floor: nobody is let go from a friendship. Every Sunday of the quarter (WEEKS):
        // he goes whatever you answer
        karaoke: { ...JOB_TERMS, ID: 'karaoke', LABEL: 'Karaoke with Jordan', MANAGER: 'Jordan Burman',
            POST: 'ballast-nights', STATION: 'pub-table',
            SLOTS: [{ day: 1, from: 780, to: 960 }], WEEKS: ['active', 'finals', 'break'],
            DRAW_AT: null, PAY: 0, FLOOR: -Infinity,
            DROP_FAVOR: -FRIEND_SHOW / 2,                   // "Can't make it after all", before he heads out
            DECLINE_FAVOR: -FRIEND_SHOW / 4,                // a no, or his ask lapsed unanswered; 0 when a window you hold is why
            MEET_FAVOR: FRIEND_SHOW / 2,                    // (90b, §4) an introduction answered: the newcomer's, to start
            // the ask (§2): up from its weekday and minute the week before (Thursday 6:00), the first
            // night's from your registration, until he heads out, `until` minutes into the night's
            // day (18:45); asked the first time he's in reach (his line, or talking to him)
            ASK: { day: 5, minute: 0, until: 765 },
            // who's there (§3): a gig each, at a station for the night, in `pose`: Jordan in the
            // booth, a side of its table (the chairs of the station's table: workSeat); Sam and
            // Dmitri standing at the bar's west end, either side of the door's lane (90b); Finn's at
            // the bar is his own work spot
            CAST: { 'Jordan Burman': { at: 'pub-table', pose: 'sit' }, 'Sam Park': { at: 'ballast-sam', pose: 'idle' },
                    'Dmitri Volkov': { at: 'ballast-dmitri', pose: 'idle' } },
            // (90b, §3) the regulars: each there who has met you by the close judges the night at
            // REGULAR_WEIGHT (+2 there, +1 part of it), only if you came; Jordan introduces them in
            // this order
            REGULARS: ['Finn Larsen', 'Sam Park', 'Dmitri Volkov'], REGULAR_WEIGHT: 1,
            // its small things (§3), orders addressed to whoever's on: each of a kind of ORDERS.KINDS,
            // asked by `asker` at the station `asks`, its `steps` `step`-minute steps (one if not
            // said) done at `at` (an intro's, at the newcomer's: by name), once a night at a minute
            // the clock draws (KEY) from `from` to `to` minutes into the night, if it's for then
            // (smallFor: an intro while someone's to meet, the duet from your second night, Sam's
            // talk once you've met him). Its words (CONTENT §4, "Finn calls you up", "The regulars
            // at the Ballast"): its toast, label and row ({name}: an intro's newcomer); its asker's
            // lines while it waits (`waiting`, one by seed; an intro's, the newcomer's own); its
            // asker's let-go, a toast, nothing judged (`gaveUp`); at its end (the hand-over's hook)
            // the asker's (`sung`; `first`, the first time, instead) and then `then`'s; an intro's,
            // the newcomer's `says`, with the half show meeting gives (meetAt); the duet's, Jordan's
            // at the mic while you sing (`atMic`) before his `sung`; `nights`, `met`: smallFor's. Sam's, his `talks`
            // in turn, one a night, round again from the second: his line each step (`steps`), then
            // its `close`, the round again's `again` in their place
            SMALL: [{ kind: 'sing', asker: 'Finn Larsen', asks: 'ballast-post', at: 'karaoke-mic', step: 5, from: 15, to: 135, key: 9001,
                      words: { toast: "Finn's calling your name.", label: 'Go up and sing', row: 'Go up and sing · {left} min',
                               waiting: ["You're up. Pick anything. I've heard worse.",
                                         "Your name's on the list. Don't ask me how it got there.",
                                         "You're up. First time's the hardest. Second time too."],
                               gaveUp: 'Finn moves on: "Next name. Nobody has to sing."',
                               sung: ["There. Now you've done it once.", 'That\'s karaoke. Sit down before somebody claps.'],
                               first: "There. You're a regular now. That's how it works.",
                               then: { who: 'Jordan Burman', line: "Okay, that was great. I'm serious." } } },
                    { kind: 'intro', asker: 'Jordan Burman', asks: 'pub-table', step: 5, from: 10, to: 11, key: 9002,
                      at: { 'Finn Larsen': 'bar-counter', 'Sam Park': 'ballast-sam', 'Dmitri Volkov': 'ballast-dmitri' },
                      words: { toast: 'Jordan wants you to meet {name}.', label: 'Say hello to {name}', row: 'Say hello to {name} · {left} min',
                               waiting: { 'Finn Larsen': "Come meet Finn. He runs the place. He's gruff. It's not personal.",
                                          'Sam Park': "Come meet Sam. He runs the CS lab. He's got an idea. He'll tell you about it.",
                                          'Dmitri Volkov': "Come meet Dmitri. Physics. He's more fun than he looks. Don't tell him I said that." },
                               gaveUp: 'Jordan waves it off: "Later. They\'re not going anywhere."',
                               says: { 'Finn Larsen': "Finn. Any friend of Jordan's. Sit anywhere but the stool with the tape on it.",
                                       'Sam Park': "Sam Park. You'll see me in the lab all week. This is where I do my thinking.",
                                       'Dmitri Volkov': 'Dmitri Volkov. Physics. Jordan speaks well of you. He speaks well of everyone, so I will decide for myself.' } } },
                    { kind: 'duet', asker: 'Jordan Burman', asks: 'pub-table', at: 'karaoke-mic', step: 5, from: 40, to: 150, key: 9003, nights: 1,
                      words: { toast: 'Jordan wants a duet.', label: 'Sing with Jordan', row: 'Sing with Jordan · {left} min',
                               waiting: ['Duet. Come on. I already put us down.', "I picked one we both half know. That's the best kind."],
                               gaveUp: 'Jordan shrugs: "Next week, then. I\'ll pick a better one."',
                               atMic: ["You take the verses. I've got the chorus.", "Don't read the TV. Everybody reads the TV. Look at the room."],
                               sung: ["See? That's the whole thing. That's why we come.", "We're doing that again next week. I'm writing it down."] } },
                    { kind: 'talk', asker: 'Sam Park', asks: 'ballast-sam', at: 'ballast-sam', steps: 2, step: 10, from: 20, to: 140, key: 9004, met: true,
                      words: { toast: 'Sam wants to talk something through.', label: 'Hear Sam out', row: 'Hear Sam out · {left} min',
                               waiting: ['Got twenty minutes? I want to say something out loud.', "You busy? It's the idea again. Twenty minutes."],
                               gaveUp: 'Sam goes back to his beer: "Another time. It\'ll keep."',
                               talks: [{ steps: ['Every lab on this campus keeps its notes in six places. Paper notebooks. Floppies. Somebody\'s home directory. A whiteboard that gets erased.',
                                                 "So: one notebook for the whole lab, on the Web. You open Netscape, it's there. You search it. Nothing gets erased."],
                                         close: 'Okay. That sounded less stupid than it does at three in the morning. Thanks.' },
                                       { steps: ["I've got it running. Java, in the browser. It's slow over a modem, but everything's slow over a modem.",
                                                 "The question is who pays. A lab won't. A department might. A drug company would, and then it's a different thing."],
                                         close: "Don't mention it in the lab, okay? Marriott knows about it. He hasn't seen it. I want to be the one who shows him.",
                                         again: { first: "It's still running. Faster this week. Still slow over a modem.", close: "Still haven't shown Marriott. Soon. I keep saying soon." } },
                                       { steps: ['Somebody in Seattle is selling books on the Web. Books. And people are buying them.',
                                                 'Everybody I know who went up to Redmond says the same thing: you find out if it works by shipping it.'],
                                         close: 'Anyway. Thesis tomorrow. Chapter three. Still.' }] } }],
            // (90b) the regulars' lines at their places while the night runs, one by seed per
            // stretch from its `from` minutes in, as Jordan's at the booth; `{ met, line }` only once
            // you've met `met`; `sung`, his instead once you've sung that night and met him, till
            // the last stretch (CONTENT §4, "Sam and Dmitri at their seats")
            SEATS: { 'Sam Park': [{ from: 0, lines: ["I do my thinking here. The lab's for typing.", "Finn's the one person who hears the whole idea and doesn't try to fix it."] },
                                  { from: 60, lines: [{ met: 'Dmitri Volkov', line: "Dmitri thinks I'm in a hurry. I think he's waiting for permission. We're both a little right." }] },
                                  { from: 150, lines: ["Lab opens at nine. I'll be there at nine. Mostly."] }],
                     'Dmitri Volkov': [{ from: 0, lines: ['I have been coming here for six months. I have not sung. This is a principle.',
                                                          'The first night, Finn asked what I was drinking. I told him what was wrong with it. He laughed. I came back.'] },
                                       { from: 60, lines: ['In Moscow, people sang in kitchens. Here they sing in bars. The songs are worse here. The room is better.',
                                                           'Sam wants to build a company. I want to know what my work is for. We argue about it every Sunday. Neither of us wins.'] },
                                       { from: 150, lines: ['I will be in the lab at eight. I know this, and still I am here.'] }] },
            SUNG: { 'Dmitri Volkov': 'That was brave. I mean that precisely.' },
            KEYS: { no: 9101, wait: 9102, sung: 9103, booth: 9104, seat: 9105, mic: 9106 },  // the clock's draws of a line "by seed"
            // Its words (CONTENT §4, "Karaoke at the Ballast"; every line of Jordan's a stand-in, Chris's
            // to keep or change). The night's row (`shift` — its slot) and line (`shift` at its start —
            // `place`); its work, `work` (a placeholder: CONTENT has none); his line as you come in
            // (`came`: after a yes, or not); its close (`how`: the row's "there"). His ask (§2): the
            // night you arrived, `tonight`; every week after, `weekly` by the week (from week 1, and
            // round again), an entry `{ been }` only once you've been to a night, else the one before
            // it. His talk panel's answers (`yes`, greyed `refused` when a window you hold overlaps,
            // `no`, `takeBack`), and his replies, toasts with his favor change: `yes` with `booked`,
            // the row's toast below it; `no` one by seed, `held` (free), `takeBack`; a lapse says
            // nothing. At the booth while the night runs (`booth`), one by seed per stretch from its
            // `from` minutes in, from when you're there (`{ second }` from your second night only).
            // After a yes broken, `missed` from the next day's start until his next ask
            WORDS: { shift: 'Karaoke', place: 'the Ballast', work: 'Hang out with Jordan',
                     came: { yes: "There you are. Booth's ours.", no: "Hey! Sit down, there's room." },
                     how: { worked: 'there', cutShort: 'cut short', missed: 'missed' },
                     regulars: 'Regulars — {who}',        // (90b) the close's second toast (judgeRegulars)
                     ask: { tonight: "Karaoke at the Ballast tonight, seven. Come meet people. You don't have to sing.",
                            weekly: ['Karaoke Sunday? Seven, the Ballast.',
                                     "You coming Sunday? I'll save you a seat in the booth.",
                                     'Sunday night. Karaoke. You in?',
                                     { been: 'Ballast, Sunday at seven. Finn says hi.' }] },
                     yes: { name: 'Yes', desc: '{when}, the Ballast' }, refused: 'Not free: {what}',
                     no: { name: 'Not this week' }, takeBack: { name: "Can't make it after all" },
                     said: { yes: "Yes! Okay. Seven. I'll be in the booth.",
                             no: ["No worries. It's every Sunday.", 'Fair enough. Next week, maybe.', 'No problem. Another time.'],
                             held: "You've got a thing? That's fine. Next week.",
                             takeBack: 'Ah, okay. Thanks for telling me. Next one.' },
                     booked: '{row}, the Ballast. On your list.',
                     booth: [{ from: 0,   lines: ['This place is great. Look at it.', 'Finn picks the first song. It says so on the board.'] },
                             { from: 60,  lines: ["Tacoma's got a whole scene nobody knows about. This is part of it.",
                                                  { second: "Finn was in a band. Ask him about the photos. Actually, don't. It takes an hour." },
                                                  "Nobody here's going to play techno, are they."] },
                             { from: 150, lines: ["Monday's going to hurt. Worth it.", 'Same time next week. I\'m just saying.'] }],
                     missed: 'Missed you Sunday. You okay?' } },
    },

    // The player's friend, who takes whatever they take first (enrolWith) and founds the study group
    // on it (design/job-shape.md §4.5, §4.6)
    FRIEND: 'Jordan Burman',
    FRIEND_SHOW,                    // friendship's unit (90a): +4, a show (its const, above)
    // his word once his week-2 exam in the pilot course is marked, until his week-3 group session,
    // whatever the grade; only if that's the course he took with you (§4.5; CONTENT's, accepted for
    // now, Chris 12-27)
    FRIEND_EXAM: { week: 2, until: 3, lines: [
        "Got my exam back. I studied all week for that, and I'm starting to think CS was a mistake. An interesting one.",
        "I keep trying to make it about buses. The exam wouldn't let me."] },

    // Jordan's study group on the course he took with you (DEVPLAN item 72; entities/studygroup.js;
    // the words are CONTENT §4's). Its founder is whoever holds `founded:<group>` (groupOf), never
    // named here. Favor is 62a's stopgap scale (WEIGHT on the core's JUDGE: +4, +2, -4) and has no
    // floor (Chris 12-09: a stopgap); item 64 sets the real one
    GROUP: {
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
    // the CS Lab before his dorm desk; by name, else by their stage), then to the nearest. Defaults, the designer's, for review
    NPC: {
        LOST: 3,        // cells from its route's next waypoint past which a walker to a station finds its way again (knocked off it)
        SETTLE: 12,     // px from the middle of the cell a walk ends in that counts as there (NPCSystem.followPath): at least half the longest step, an errand's in a skip frame (216 px/s × 0.1 s), so none steps past it and back forever
        SPEED: 80,      // px a second an NPC walks, unless it says (components/npc.js): 40 px a game minute
        DAY: { from: 0, to: 17 * 60 },
        WEIGHT: { job: 1, course: 1, group: 1 },
        PREFER: { 'Jordan Burman': ['computer-lab', 'dorm-desk'], undergraduate: ['computer-lab', 'dorm-desk'] },   // by name, else by stage (a default for students)
        // an NPC student tests and debugs before handing in (its print, where there is one) while that
        // can start at least this long before it's due (minutes: the work's hour, the print, the walks; readyToHandIn)
        TEST_SPARE: 120,
    },

    // Standing jobs (DEVPLAN items 65 (c) and 88; entities/posts.js, design/job-shape.md §1.1): a
    // post is a job with fixed weekly hours and no draw, held by whoever holds `staffs:<post>` from
    // the start. Its shifts are presence: the holder is in the room for its hours, the building its
    // `desk` stands in, and waits at the desk (a map station's id, else the nearest of that type)
    // when there's nothing to do. Its `hours` are blocks by weekday ({ days: Sun = 1, from, to:
    // minutes since 6:00 }), its holder's work hours every day (npc.workHours) unless it says, and
    // `within` moves a part of given weekdays to another desk, its `gap` (minutes) cut from the
    // blocks either side for the walk (blocks in different rooms leave the walk in their hours:
    // design/job-shape.md §1.1, an hour by default). A shop's post (`shop`, its customer
    // station) opens it, and a post that `opens` station types opens those in its room: they work
    // only while it's open, its holder in the room on shift (postOpen). Its notice `board` shows its
    // hours. Its `work` is its holder's own work with no deadline, a task at each station type,
    // listed only on shift (npcOptions). Its shifts are judged by its `employer` (an institution,
    // with no body) into favor, unseen for now; `place` names it in a line. A post held `besides`
    // its holder's work hours leaves them as they are (office hours: Marriott's desk the rest of
    // the day); any other has its holder at work only on its shifts (holdsPost)
    POSTS: {
        // (71a) its orders are asked at the counter (`serves`) and worked at each server's own place
        // (`at: 'desk'`: the bar yours, her side Dani's; serverPlace); a post's `gaveUp` is its own
        // for ORDERS.GAVE_UP
        cafe:      { label: 'Work the café counter', place: 'the café counter', employer: 'Campus Café',
                     desk: 'cafe-post', shop: 'cafe-counter', serves: ['cafe-counter', ...CAFE_TABLES, ...CAFE_COMMUNAL], at: 'desk',
                     gaveUp: '{asker} gave up and left.',        // (a missed order of yours: CONTENT §3, for ORDERS.GAVE_UP)
                     // (71b) an order of yours unseen at your shift's end with nobody left on: its asker
                     // goes (CONTENT §3; passOrder)
                     leaving: '{asker} heads out: "Closing time? I\'ll get one tomorrow."' },
        bookstore: { label: 'Work the register', place: 'the bookstore register', employer: 'Campus Bookstore',
                     desk: 'bookstore-post', shop: 'bookstore-register' },
        sandwich:  { label: 'Work the sandwich counter', place: 'the sandwich counter', employer: "Owen's Sandwich Shop",
                     desk: 'sandwich-post', shop: 'sandwich-counter' },
        // Sam's lab shift (§4.1): Mon-Thu 9-17, Fri 9-13, closed at weekends; the lab open only then
        // Its server is whoever's on a shift of it in the room (serverNow: Sam, or the aide on theirs,
        // design/lab-aide.md §3), and it takes orders at its desk and the stations it `serves`
        'cs-lab':  { label: 'Keep the CS Lab open', place: 'the CS Lab', employer: 'CS department', desk: 'aide-desk',
                     opens: ['computer-lab'], board: 'cs-board', serves: ['aide-desk', 'printer-panel', 'computer-lab', 'computer-lab-2', 'computer-lab-3',
                                                                    'lab-desk-1', 'lab-desk-2', 'lab-desk-3', 'lab-desk-4'],
                     hours: [{ days: [2, 3, 4, 5], from: 3 * 60, to: 11 * 60 }, { days: [6], from: 3 * 60, to: 7 * 60 }],
                     // what the player reads of its hours (CONTENT §3; fillIn): {when} its next opening
                     // ("Mon 9 AM"), {who} whoever's on then, {hours} its week; `due` while they're due
                     // but not yet in (a stand-in: CONTENT has no line for it); `yours` when it's you
                     words: { chip: "Closed till {when}, when {who}'s on.", row: 'Lab closed till {when}',
                              chipYours: 'Closed till {when}, your shift.', rowYours: 'Lab closed till {when}, your shift',
                              due: "Closed till {who}'s in.", dueRow: "Lab closed till {who}'s in", busy: "He's with {who}. You're in line.",
                              unseen: "{server} hasn't got to you yet. Stay, and you keep your place.",
                              notice: "LAB HOURS: {hours}. After hours, when I've got an aide on. If nobody's on, the computers are off. — {who}" },
                     // (71b) an unseen order at a shift's end (passOrder): passed to you, {from} whoever's
                     // shift ended; or nobody on, its asker gone (CONTENT §3)
                     passed: "{from}'s gone for the day. {asker}'s yours now.",
                     leaving: '{asker} heads out: "Closing time? I\'ll come back."' },
        // his RA hours, Fri 14-17 at the library's reading tables after an hour's walk from the lab,
        // the lab closed (CONTENT: "RA in Dr. Marriott's lab"); no pay
        'cs-ra':   { label: 'RA hours', place: 'the library', employer: 'CS department', desk: 'reading-table',
                     hours: [{ days: [6], from: 8 * 60, to: 11 * 60 }] },
        // Travis's thesis, a post with no pay (§4.3): the library on weekdays, the CS Lab Tue and Thu
        // 13:00-15:00 with an hour's walk either side (the library 9-12 and 16-17 then) (CONTENT:
        // "the stats lab"); his own work there, writing and analyses
        thesis:    { label: 'Work on the thesis', place: 'the library', employer: 'Statistics department', desk: 'library-terminal',
                     hours: [{ days: [2, 3, 4, 5, 6], from: 3 * 60, to: 11 * 60 }],
                     within: [{ days: [3, 5], from: 7 * 60, to: 9 * 60, gap: 60, desk: 'computer-lab', place: 'the CS Lab' }],
                     work: [{ label: 'Write the thesis', station: 'library-terminal' }, { label: 'Run analyses', station: 'computer-lab' }] },
        // (90a; design/friendship.md §3) the Ballast's nights of friends, staffed by nobody: there
        // for its room (its desk's building), and the stations it `serves`, so a night's small
        // things find it (orderPost) and whoever's on a night in the room is their server
        // (serverNow); its hours are each night's (params.JOBS: karaoke's SLOTS)
        'ballast-nights': { label: 'Nights at the Ballast', place: 'the Ballast', employer: 'The Ballast', desk: 'karaoke-mic',
                     serves: ['ballast-post', 'pub-table', 'ballast-sam', 'ballast-dmitri'] },   // (each small thing's let-go is its own: JOBS karaoke's SMALL)
        // (91) the book club's mornings at the café, the same: its room the café (Alex's seat's
        // building), its members' seats the stations it serves (CLUB_SEATS; params.JOBS.bookclub)
        'cafe-club': { label: 'The book club', place: 'the café', employer: 'Campus Cafe', desk: 'club-near-1',
                       serves: CLUB_SEATS.filter(id => id !== 'club-near-1') },
        // (a course's own posts are in its file: courses/<id>.js, added by addCourse)
    },
    // Prep (DEVPLAN item 88; design/job-shape.md §2; entities/prep.js): every assignment and exam
    // of a pilot course is prepped by its instructor, by time at his desk. Each piece (a homework
    // problem, a question) is a project of its own, `size` steps of his desk's (PROBLEM, QUESTION),
    // open from LEAD minutes before it goes out (a week: from when the last of its kind went out);
    // one that would open before its instructor's teaching began is made with the world
    PREP: {
        PROBLEM: 3, QUESTION: 1, LEAD: 7 * 24 * 60,
        ORDER: ['core', 'easier', 'harder'],        // the problems, in the order he preps them (they tie on deadline)
    },
    // Marking (DEVPLAN item 88; design/job-shape.md §3; entities/marking.js): a course's work is
    // marked by whoever holds `grades:<course>` (Sam, CS 101's), each piece handed in a project of
    // its own, `size` steps (HOMEWORK, EXAM, FINAL) at one of the grader's desks (the course's DESKS), by its latest date: AT on the
    // DAYS-th weekday after it was due (or handed in, if later). Its grade shows once it's marked,
    // or at the latest date anyway, the marking then judged missed by the course's instructor (at
    // WEIGHT). WORDS: the work list's dim rows while it waits (CONTENT §3)
    MARK: {
        HOMEWORK: 2, EXAM: 3, FINAL: 5, WEIGHT: 1,
        DAYS: 2, AT: 11 * 60,                       // a Friday's by Tuesday 17:00, a Monday's by Wednesday
        WORDS: { homework: "Handed in \u00b7 {grader}'s marking it (by {day})", exam: "Sat \u00b7 {grader}'s marking it" },
    },
    // Orders (DEVPLAN item 88; design/job-shape.md §1.3; entities/orders.js): something asked of
    // someone at a station, with someone waiting and a limited patience. The asker makes it (an item
    // `order:<station>`, held by the server: the keeper of the post whose desk is the station's
    // SIDE, else the station's own), and the server sees them at that side, pulled off whatever
    // they're at by its deadline, PATIENCE minutes on. Unseen by then it's missed: the asker's favor
    // toward the server falls by its kind's cost (KINDS) × WEIGHT. Seen, it stays on SERVE minutes at most.
    // A night's small things come one at a time, the next BETWEEN minutes after you're done with one
    // (the line said at its end had its time, and your walk back: the tester, 1-1)
    ORDERS: {
        PATIENCE: 20, WEIGHT: 1, SERVE: 60, BETWEEN: 10,
        // (90a; the lead 12-31) each kind of order's own terms, by its task's name (orderOf's builders:
        // office hours' See, a fault's fix, a question's answer, a help, a coffee, a night's song):
        // `missed`, the cost its stakeholders' weights multiply when it's missed (missOrder: the
        // lab's and office hours' the core's JUDGE.MISSED, a coffee's less, the lead 12-30; a night
        // of friends' small things nothing, its asker lets it go: design/friendship.md §3); and
        // `answered`, what answering one gives its asker, times their weight (a night's, a quarter show)
        KINDS: { see: { missed: -2 }, fix: { missed: -2 }, answer: { missed: -2 }, help: { missed: -2 }, coffee: { missed: -1 },
                 sing: { missed: 0, answered: FRIEND_SHOW / 4 }, intro: { missed: 0, answered: FRIEND_SHOW / 4 },
                 letter: { missed: 0, answered: FRIEND_SHOW / 4 }, front: { missed: 0, answered: FRIEND_SHOW / 4 },   // (90c) Friday's   // (90b) the regulars' night's
                 duet: { missed: 0, answered: FRIEND_SHOW / 4 }, talk: { missed: 0, answered: FRIEND_SHOW / 4 },
                 question: { missed: 0, answered: FRIEND_SHOW / 4 } },   // (91) Alex's, at the book club
        GAVE_UP: '{asker} gave up waiting.',       // missed on your shift (CONTENT §3)
        SIDE: { 'office-desk': 'faculty-desk', 'stats-office-desk': 'stats-faculty-desk',
                'computer-lab': 'computer-lab-side', 'computer-lab-2': 'computer-lab-2-side', 'computer-lab-3': 'computer-lab-3-side' },
    },
    // Presence (DEVPLAN item 88; design/job-shape.md §1, §7): a shift counts as worked with all but
    // GRACE minutes of it in the room; a post's own work (`work`) is never done, its piece of work
    // OWN_MAX steps long. LAST_CALL, the toast for anyone at a station a post opens, CALL minutes
    // before its shift ends (CONTENT §3)
    PRESENCE: {
        GRACE: 10, OWN_MAX: 100000, CALL: 15,
        LAST_CALL: 'Lab closes in fifteen minutes. Save your work. Seriously, save it.',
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
    // VOLUME_STEPS (- and = step it; VOLUME_SHOW s the HUD shows it, PIP px a step's pip), MIX each voice's level, DUTY the pulse
    // waves' duty cycles, ATTACK and RELEASE every note's ramps (s) so nothing clicks; the kick is
    // a triangle dropping KICK.from to KICK.to Hz over KICK.time s, the snare and hat filtered noise
    MUSIC: {
        VOLUME: 5, VOLUME_STEPS: 10, VOLUME_SHOW: 1.5, PIP: 8, LOOKAHEAD: 0.2, GLIDE: 0.05,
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

// The ladder (DEVPLAN 90c; design/friendship.md §4; CONTENT §4, "The ladder"): Jordan's bigger
// nights, each a night of friends as karaoke is (entities/nights.js), asked only while his favor
// is at least its rung (ASK.favor), one ask at a time, the soonest night's (askWindow).
// - Finn's Friday set at the Ballast, 20:00-23:00, at 2 shows: karaoke's cast and room, Finn on
//   stage (his own gig), so the small things are the regulars' (Sam's talk, in the same sequence
//   as Sunday's; Dmitri's letter, two in turn, and no more once both are heard: `once`; Jordan's
//   "up front" for the last song) and only Sam and Dmitri judge beside him. Its lines at the
//   Ballast (SEATS: Finn's from the stage, a stretch at a time, Sam's and Dmitri's); after a yes
//   broken, "missed you" from the next morning till noon (MISSED), ahead of any ask
// - a show in Seattle, the Saturday of weeks 2 and 4 (ON_WEEKS), 17:00-01:00, at 4 shows: off
//   the map. You meet Jordan at the bus shelter on the Esplanade (his gigs there: before the bus,
//   and back at 1:00); the bus leaves at 17:00 and waits PRESENCE.GRACE, and boarding costs FARE
//   ($15, the fare and the door), which a yes needs in hand; then the evening skips to 01:00 as
//   sleep does, its card the week's line (`card`). Boarding is the night worked whole; not
//   boarding after a yes, missed. No small things
params.JOBS.friday = { ...params.JOBS.karaoke, ID: 'friday', LABEL: "Finn's set with Jordan",
    SLOTS: [{ day: 6, from: 840, to: 1020 }],
    ASK: { day: 2, minute: 0, until: 825, favor: 2 * FRIEND_SHOW },
    REGULARS: ['Sam Park', 'Dmitri Volkov'],
    MISSED: { from: 1440, until: 1800 },                // "missed you" from 6:00 the next day until noon
    SMALL: [params.JOBS.karaoke.SMALL.find(k => k.kind === 'talk'),
            { kind: 'letter', asker: 'Dmitri Volkov', asks: 'ballast-dmitri', at: 'ballast-dmitri', steps: 2, step: 10, from: 30, to: 120, key: 9005, met: true, once: true,
              words: { toast: 'Dmitri wants your opinion.', label: 'Hear Dmitri out', row: 'Hear Dmitri out · {left} min',
                       waiting: ['You have a few minutes? I would like an opinion. Not advice. An opinion.'],
                       gaveUp: 'Dmitri nods: "Another time, perhaps."',
                       talks: [{ steps: ['A company in Virginia has written to me. They want the work. They pay well. They are very polite.',
                                         'In Moscow, the institute\'s work went where it was told. I came here so that mine would not. And now here is a letter.'],
                                 close: 'You did not tell me what to do. Thank you. Everyone else does.' },
                               { steps: ['I have not answered the letter. Dr. Webb will not tell me what to do. She means it as respect. I hate it.',
                                         'Sam says take the money and decide later. Finn says decide first. Finn is usually right.'],
                                 close: 'I will answer it. Not tonight. Thank you for listening.' }] } },
            { kind: 'front', asker: 'Jordan Burman', asks: 'pub-table', at: 'ballast-front', step: 5, from: 150, to: 165, key: 9006,
              words: { toast: 'Jordan wants you up front.', label: 'Go up front', row: 'Go up front · {left} min',
                       waiting: ['Last song. Come on, up front. He plays better when people stand.'],
                       gaveUp: 'Jordan goes up on his own: "I\'ll stand for both of us."',
                       sung: ["See? That's the one. Every time."] } }],
    SEATS: { 'Finn Larsen': [{ from: 0, lines: ["Evening. Somebody's covering the bar, so be nice to them."] },
                             { from: 60, lines: ['This one\'s ours. 1966. We almost had a record out. Almost is a long word.'] },
                             { from: 150, lines: ['Last one. I always say that.'] }],
             'Sam Park': [{ from: 0, lines: ["He played this one the night I decided on grad school. I'm still not sure he did me a favor.",
                                             "Finn doesn't let me talk over the songs. I talk between them."] }],
             'Dmitri Volkov': [{ from: 0, lines: ['On Fridays I do not argue with Sam. Finn asked.',
                                                  'I did not know I liked this music. Six months ago I did not know many things.'] }] },
    SUNG: {},
    WORDS: { ...params.JOBS.karaoke.WORDS, shift: "Finn's set",
             came: { yes: { before: "You made it. He's tuning. That takes a while.", on: "You made it. Sit, he's on." },
                     no: { before: "Sit down. He's about to start.", on: "Sit down. He's on." } },
             ask: { seeded: ['Finn from the Ballast is playing Friday. Eight. You have to hear this.',
                             'Friday night, Finn\'s set. He was in a band in the sixties. He still is, a bit.',
                             "You free Friday? Finn's playing at the Ballast. I'll save you a seat."] },
             said: { yes: "Yes. Okay. You'll see. He's really good.",
                     no: ["That's okay. He plays most Fridays.", 'Fair enough. Next time.'],
                     held: "You've got a thing? That's fine. Next time.",
                     takeBack: "Ah. Okay. He'll play again." },
             booth: [{ from: 0,   lines: ['This is the best thing in Tacoma and nobody knows about it.'] },
                     { from: 60,  lines: ["Watch his hands. That's twenty years of doing one thing."] },
                     { from: 150, lines: ['He always does one more. Wait.'] }],
             missed: 'Missed you Friday. He played for ages.' },
    KEYS: { ...params.JOBS.karaoke.KEYS, ask: 9107 } };
params.JOBS.seattle = { ...JOB_TERMS, ID: 'seattle', LABEL: 'A show in Seattle with Jordan', MANAGER: 'Jordan Burman',
    POST: null, STATION: 'seattle-bus',
    SLOTS: [{ day: 7, from: 660, to: 1140 }], WEEKS: ['active'], ON_WEEKS: [2, 4],
    DRAW_AT: null, PAY: 0, FLOOR: -Infinity, FARE: 15,
    DROP_FAVOR: -FRIEND_SHOW / 2, DECLINE_FAVOR: -FRIEND_SHOW / 4,
    ASK: { day: 2, minute: 0, until: 630, favor: 4 * FRIEND_SHOW },
    MISSED: { from: 1440, until: 1800 },
    // Jordan at the shelter (his gigs, minutes from the night's start): from 4:45 till the bus has
    // gone, and back at 1:00
    CAST: { 'Jordan Burman': [{ at: 'seattle-bus', pose: 'idle', from: -15, to: 10 }, { at: 'seattle-bus', pose: 'idle', from: 475, to: 495 }] },
    SMALL: [],
    WORDS: { shift: 'Seattle', line: 'Bus to Seattle', place: 'the Esplanade shelter', work: 'Go to Seattle with Jordan',
             how: { worked: 'there', cutShort: 'cut short', missed: 'missed' },
             ask: { weeks: { 2: 'Saturday, Seattle. There\'s a DJ from Detroit. Bus from the Esplanade at five. Fifteen bucks, fare and door.',
                             4: "There's a party in Seattle Saturday. I don't know where yet. That's how you know it's good. Bus at five." } },
             yes: { name: 'Yes', desc: '{when}, Seattle · ${fare}' }, refused: 'Not free: {what}', short: 'Need ${fare}',
             no: { name: 'Not this time' }, takeBack: { name: "Can't make it after all" },
             said: { yes: 'Yes! Okay. Bus shelter on the Esplanade, five. Bring the fifteen.',
                     no: ["Okay. I'll tell you how it was."],
                     held: "You've got a thing? Okay. I'll tell you how it was.",
                     takeBack: "Okay. I'll try to remember all of it for you." },
             booked: '{row}, from the Esplanade shelter. On your list.',
             meet: { from: -15, line: 'Got your fifteen? Bus should be here at five. Should.' },
             short: "You're short? I'd spot you, but I'm short too. Next time.",
             card: { 2: 'The bus to Seattle. A warehouse south of downtown, a DJ from Detroit, a floor full of strangers. Jordan knows half of them.',
                     4: 'The bus to Seattle. A phone call for the address, a hall up north, and music until the last bus.' },
             back: ['We left at the best part. We always leave at the best part. Last bus.',
                    "Okay. That was the best thing I've done all year. Go to sleep."],
             missed: 'Missed you at the bus. Everything okay?' },
    KEYS: { no: 9111, back: 9112 } };

// (91; design/friendship.md §7; CONTENT §4, "The book club at the café") the clone: Alex Okafor's
// book club, Saturdays 9:00-10:30 at the café's communal table, a night of friends as karaoke is
// (entities/nights.js) on its own data: one rung (no favor to its ask), the same costs and judging.
// - Alex asks and hosts: asked once you've met them (ASK.met), from Monday 6:00 till 8:45 Saturday,
//   a line by seed; Alex's seat is its post's desk
// - it shares its room with a job: the café's Saturday shift, 8:00-12:00, drawn on Sunday before
//   the ask goes up. A yes is refused over it and a no is free (heldFrom), and a barista behind the
//   counter is never given the club by being in the room, nor greeted to it (turnUp, greet)
// - its regulars, Casey, Maria and Dr. Chebib, judge as karaoke's do, once they've met you; you meet
//   them by their talk (meetByOrders). They sit round the table: Casey and Maria on the far bench
//   facing us (Maria has no seated sheet: a far seat draws anyone standing, sunk), Alex and Chebib
//   at the near bench's ends, your seat between them, the night's STATION (CLUB_SEATS)
// - its small things: Alex's question, a talk with answers (`answers`: said in Alex's talk panel,
//   nightActions, then heard out at their seat), and one regular's talk a Saturday, in turn (`turn`:
//   by the Saturdays you've been to)
// - after a yes broken, "missed you" from its close till noon on Monday, ahead of that week's ask
// No book, no reading, and no club of your own (§7). Casey's lines are written (SPEECH.WRITTEN)
params.JOBS.bookclub = { ...JOB_TERMS, ID: 'bookclub', LABEL: 'Book club with Alex', MANAGER: 'Alex Okafor',
    POST: 'cafe-club', STATION: 'club-near-2',
    SLOTS: [{ day: 7, from: 180, to: 270 }], WEEKS: ['active', 'finals', 'break'],
    DRAW_AT: null, PAY: 0, FLOOR: -Infinity,
    DROP_FAVOR: -FRIEND_SHOW / 2, DECLINE_FAVOR: -FRIEND_SHOW / 4,
    ASK: { day: 2, minute: 0, until: 165, met: true },
    MISSED: { from: 270, until: 2 * 1440 + 360 },       // from its close till noon on Monday
    CAST: { 'Alex Okafor': { at: 'club-near-1', pose: 'sit' }, 'Casey Drummond': { at: 'club-far-1', pose: 'sit' },
            'Maria Vásquez': { at: 'club-far-2', pose: 'sit' }, 'Dr. Chebib': { at: 'club-near-3', pose: 'sit' } },
    REGULARS: ['Casey Drummond', 'Maria Vásquez', 'Dr. Chebib'], REGULAR_WEIGHT: 1,
    SMALL: [{ kind: 'question', asker: 'Alex Okafor', asks: 'club-near-1', at: 'club-near-1', step: 10, from: 10, to: 30, key: 9131,
              words: { toast: 'Alex wants to know what you thought.', label: 'Talk about the book', row: 'Talk about the book · {left} min',
                       waiting: ['So. This week\'s chapters. What did you make of them?',
                                 "It's all told as her journal. Would you write things down, if it were you?",
                                 'Things get bad where she lives. Would you go, or stay?'],
                       // your answers, the same three for any question, each as good as another:
                       // the one you pick, and Alex's reply (a toast); then you hear them out
                       answers: [{ name: 'I read the chapters. Still thinking.', reply: "Good. That's the right place to be with this one." },
                                 { name: 'I got partway.', reply: "Then you know how it starts. That's most of what we argue about." },
                                 { name: "I haven't read it.", reply: "That's fine. Listen for ten minutes, then see if you want to read it." }],
                       running: ["What I admire is how plain it is. Nothing's decorated, and everything costs something.",
                                 "One of us reads the drought, one reads the people. I read the sentences. We're all right."],
                       close: 'Thanks. Same time next week.',
                       gaveUp: 'Alex lets it go: "Another week. It\'s a long book."' } },
            { kind: 'talk', asker: 'Casey Drummond', asks: 'club-far-1', at: 'club-far-1', steps: 2, step: 10, from: 40, to: 55, key: 9132, turn: 0,
              words: { toast: 'Casey has a note about the book.', label: "Read Casey's notes", row: "Read Casey's notes · {left} min",
                       waiting: ['Got ten minutes? Twenty. I have a theory about her journal.'],
                       gaveUp: 'Casey goes back to her notebook: "Later."',
                       talks: [{ steps: ['She writes it down because that\'s where she can be exact. Same reason I do.',
                                         "The sentences are short. Nobody gets to skim. I'm stealing that for mine."],
                                 close: 'Thanks. That helped. Back to my own book.' }] } },
            { kind: 'talk', asker: 'Maria Vásquez', asks: 'club-far-2', at: 'club-far-2', steps: 2, step: 10, from: 40, to: 55, key: 9133, turn: 1,
              words: { toast: 'Maria wants to talk about the book.', label: 'Hear Maria out', row: 'Hear Maria out · {left} min',
                       waiting: ["Can I tell you what I keep thinking about? It's the water."],
                       gaveUp: 'Maria smiles: "Another Saturday."',
                       talks: [{ steps: ['In the book, people pay for every drop. I study salmon. Here there\'s water everywhere, and the fish still can\'t get home.',
                                         "Her neighbors keep waiting for things to go back. She doesn't. Nobody is coming. I find her very practical."],
                                 close: 'Sorry. Fieldwork brain. Thank you for listening.' }] } },
            { kind: 'talk', asker: 'Dr. Chebib', asks: 'club-near-3', at: 'club-near-3', steps: 2, step: 10, from: 40, to: 55, key: 9134, turn: 2,
              words: { toast: 'Dr. Chebib wants to talk about the book.', label: 'Hear Dr. Chebib out', row: 'Hear Dr. Chebib out · {left} min',
                       waiting: ['Come here, come here. I have a theory about the seeds.'],
                       gaveUp: 'Chebib waves: "Next week. I\'ll have a new theory."',
                       talks: [{ steps: ["She plants things. Actual seeds. Thirty years of biology, and that's my favorite part.",
                                         'My mother kept a garden in Beirut through the whole war. You plant even when it makes no sense. That\'s the book, for me.'],
                                 close: "Okay. I've talked too long. Someone else go." }] } }],
    KEYS: { no: 9121, wait: 9122, booth: 9123, ask: 9124, run: 9125 },
    // Its words (CONTENT §4, "The book club at the café"), in karaoke's form; `booth` is Alex's
    // line at the table while the club runs
    WORDS: { shift: 'Book club', place: 'the café', work: 'Go to the book club',
             came: { yes: { before: "Sit anywhere. Coffee's on its way.", on: "Come in, sit. You've missed nothing but the coffee order." },
                     no: 'Pull up a chair. Nobody here checks a list.' },
             how: { worked: 'there', cutShort: 'cut short', missed: 'missed' },
             regulars: 'Regulars — {who}',
             ask: { seeded: ["Book club, Saturday at nine, at the big table at the café. You don't have to have read it.",
                             "We're reading Butler on Saturday mornings. Come even if you haven't started.",
                             "Saturday, nine. It's early for me too. Dani's coffee makes up for it."] },
             yes: { name: 'Yes', desc: '{when}, the café' }, refused: 'Not free: {what}',
             no: { name: 'Not this week' }, takeBack: { name: "Can't make it after all" },
             said: { yes: "Good. Nine. Bring whatever you thought, even if it's 'not much yet.'",
                     no: ["That's fine. It's every Saturday.", 'No problem. The table will be there.'],
                     held: "You're on the counter Saturday? Then I'll see you behind it.",
                     takeBack: 'Thanks for telling me. Next week.' },
             booked: '{row}, the café. On your list.',
             booth: [{ from: 0, lines: ["Nine in the morning. I'm doing this for Dani's register.",
                                        "Everybody reads this one differently. That's what the table's for."] }],
             missed: "Missed you Saturday. Everything all right? My door's open." } };

// The courses as data (design/other-courses.md §3; DEVPLAN item 89): each course's file,
// courses/<id>.js (loaded straight after this one), adds itself here by its id (addCourse): its
// catalogue entry, its `rules` (its own settings and words), its `posts` and its `cast`'s
// commitments. What two courses share stays in params
const COURSE_FILES = {};

/** The course a check runs on (tools/*_check.js): window.CHECK_COURSE's id, else CS 101 */
const checkedCourse = () => COURSE_FILES[window.CHECK_COURSE || 'cs-101'];

/** Adds a course file's course: by its id, and its posts to params.POSTS. A post marked
 *  `officeHours` is its instructor's office hours: its `course` is this one, and its hours the
 *  course's OFFICE_HOURS (none on the day of the course's own final: postBlocks) */
function addCourse(course) {
    COURSE_FILES[course.id] = course;
    for (const [key, post] of Object.entries(course.posts || {})) {
        if (post.officeHours) Object.defineProperties(post, { course: { value: course.id, enumerable: true },
            hours: { get: () => course.rules.OFFICE_HOURS.map(o => ({ days: [o.day], from: o.from, to: o.to })), enumerable: true } });
        params.POSTS[key] = post;
    }
}

/** The commitments the course files give `name` as the world starts (each course's `cast`), in their order */
const castCommitments = name => Object.values(COURSE_FILES).flatMap(c => (c.cast || {})[name] || []);

/** The library shelf `library-stacks-<i + 1>`'s name on the map: its book's ("Shelf: loops"), of whichever course's BOOKS */
function shelfLabel(i) {
    const book = Object.values(COURSE_FILES).flatMap(c => c.rules.BOOKS).find(b => b.shelf === `library-stacks-${i + 1}`);
    return book ? `Shelf: ${book.name}` : 'Shelf';
}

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
const inReach = (entity, station) => getDistance(entityCentre(entity), station) < reachOf(station);

/** (91) How near a station is reached: its `reach` (across a table: the book club's), else E's one */
const reachOf = station => (station && station.reach) || params.INTERACT_RADIUS;

/** An entity as the core's doer: its name, and its skills' XP (read and added to by TaskRun) */
const doerOf = e => ({ id: e.agent.name, xp: e.skills.xp });

/** A piece of desk work (DEVPLAN item 88: a piece prepped, a piece marked), `size` steps: a task at
 *  each of `desks` (station types), making `item` (resumed) and, once whole, its doer's `done`
 *  event. `pinned`: each at the station of its type's own id (one of a kind: his desk, the
 *  lectern), preferred in `desks`' order (the brain's `rank`) */
function deskWork(id, label, size, desks, item, done, pinned = false) {
    return desks.map((desk, rank) => {
        const t = new NetTask({ id: `${id}-${desk}`, label, station: desk, difficulty: 0, quality: { min: 0, target: size, max: size },
            produces: [{ item, resume: true }, { effect: (w, run) => { if (run.quality >= size) w.happen(run.agent.id, done); return []; } }] });
        if (pinned) { t.at = desk; t.rank = rank; }
        return t;
    });
}

/** The open containers someone holds: their courses, and each course's homework; their jobs,
 *  and each job's shifts; their study group, and its sessions; a post and its shifts, and what
 *  they teach (entities/posts.js); the orders they're to see (entities/orders.js) and the faults
 *  they're on for (entities/faults.js); the pieces they're to prep (entities/prep.js) and to mark
 *  (entities/marking.js). A closed one, graded, is left out */
const containersOf = (game, who) =>
    [...game.courses, ...(game.jobs || []), ...(game.groups || []), ...(game.posts || []), ...(game.teaching || []), ...(game.orders || []),
     ...(game.faults || []), ...(game.prep || []), ...(game.marking || [])]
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
 *  more to gain: its work at max; a task that takes something, once you hold it; a task with no
 *  work of its own, its events all happened; or one whose yield is on its way, `pending`: your
 *  job in the printer's queue, so it's sent once, not again each frame; the lead, 12-28),
 *  'locked' (a required need unmet), 'in-progress' (unfinished work of its own), else 'available' */
function workStatus(world, doer, task) {
    const work = task.resumes(world, doer), quality = work ? work.quality : 0;
    const events = task.produces.filter(p => p.event);
    const took = task.produces.find(p => p.take);
    const done = task.produces.some(p => p.resume) ? quality >= task.quality.max
               : took ? world.held(doer.id, took.take).some(i => !took.mine || i.maker === doer.id)   // you have it
               : events.length > 0 && events.every(p => world.happened(doer.id, p.event) !== undefined);
    const queued = task.produces.some(p => p.pending && world.items.some(i => i.kind === p.pending && i.maker === doer.id) ||
                                           p.done && p.done(world, doer.id));   // (or done as things stand: a print of the code as it is)
    if (done || queued) return { status: 'complete', quality };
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

/** Whether a task is worth starting or carrying on for its doer, in `window` (its window, where
 *  known): it can start and isn't done, and its own work, if it has begun, isn't yet at its
 *  target where the target is a stop (targetStops) */
function readyFor(world, doer, t, window) {
    const { status, quality } = workStatus(world, doer, t);
    return status === 'available' || (status === 'in-progress' && !(targetStops(window) && t.quality.target > 0 && quality >= t.quality.target));
}

/** Whether a task's target is where its doer may stop, in `window`: "good enough" belongs to a goal
 *  (design/job-shape.md §1.4; the lead, 12-28). It is where the window has a goal that judges the
 *  work, or no end (a post's own work: nothing else would stop it); in a goal-less window that
 *  ends (a lecture's example, office hours) the work goes on to its max or the window's end. Not
 *  known (no window), it stops */
function targetStops(window) { return !window || window.goals.length > 0 || window.to >= Number.MAX_SAFE_INTEGER; }

/** The tasks to do next in `container`, toward its goals (nextStations' steps, as tasks: the
 *  pointer, and an NPC's brain, systems/npc.js) */
function nextTasks(world, doer, container) {
    const offers = container.offered(world.now), tasks = offers.map(o => o.task), who = doer.id;
    const windowOf = new Map(offers.map(o => [o.task, o.window])), ready = t => readyFor(world, doer, t, windowOf.get(t));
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
    return s && game.currentLevel.buildings.find(b => inBuilding(b, Math.floor(s.x / 64), Math.floor(s.y / 64))) || null;
}

/** A one-off line (DEVPLAN 71b; the lead 12-30): `who` (a name: an NPC's, the player's, a light
 *  asker's) says `text` over them for SPEECH.SAID world minutes, from `after` minutes on; a newer
 *  line of theirs replaces it. Kept on the game, not saved: a reload drops a line mid-show (it's
 *  this world's, so a loaded one doesn't show it). While its bubble is drawn under a toast its
 *  time stands (saidCovered), up to SPEECH.HOLD minutes, so it's seen for its SAID once the toast goes.
 *  `to`, whom it's said to (a name), if anyone: said to you, it's never a line in passing (toYou) */
function sayOver(game, who, text, after = 0, to = null) {
    const from = game.world.now + after;
    (game.said || (game.said = new Map())).set(who, { text, from, until: from + params.SPEECH.SAID, world: game.world, to });
}

/** (The lead, 1-1) Whether the line `says` over `e` is to you: your own, a one-off line said to you
 *  (sayOver's `to`: an order's asker to you on shift, a night's host's greeting), or any line the
 *  world or a scene has someone say now (speechOf's, not their everyday speechText). The rest are
 *  in passing, and give way: placed after these, and not drawn where they'd go under the top bar
 *  (RenderSystem.drawLabels: the café's customers over Casey's note) */
function toYou(game, e, says) {
    if (e === game.player) return true;
    const s = game.said && game.said.get(e.agent ? e.agent.name : e.passerby.who);
    if (s && s.text === says) return !!s.to && playersOwn(game, s.to);
    return !!e.npc && says !== e.npc.speechText;
}

/** (The tester, 1-1) `who`'s one-off line, due to be drawn, covered this frame (`covered`) or not:
 *  covered, its end moves on by the minutes since the last covered frame, to SAID + HOLD after it
 *  began; shown, the count stops (drawLabels) */
function saidCovered(game, who, covered) {
    const s = game.said && game.said.get(who), now = game.world.now;
    if (!s) return;
    if (!covered) { s.covered = undefined; return; }
    if (s.covered !== undefined && now > s.covered) s.until = Math.min(s.from + params.SPEECH.SAID + params.SPEECH.HOLD, s.until + (now - s.covered));
    s.covered = now;
}

/** `who`'s one-off line while it shows (or, `coming`, while it's yet to as well), else null */
function saidBy(game, who, coming = false) {
    const s = game.said && game.said.get(who), now = game.world.now;
    if (!s || s.world !== game.world || now >= s.until) { if (s) game.said.delete(who); return null; }
    return coming || now >= s.from ? s.text : null;
}
const SAID_SAYS = [{ when: (game, e) => !!saidBy(game, e.agent.name), line: (game, e) => saidBy(game, e.agent.name) }];

/** What an NPC says over its head: a scene's line for now (NPCState.says), else what the world
 *  has it say by its state (saysOf: the first, of several), else its own ambient line (none while
 *  it's a night's cast at it: castAtNight) */
const speechOf = (game, e) => e.npcState.says || [].concat(saysOf(game, e) || [])[0] || (castAtNight(e) ? null : e.npc.speechText);
/** (91) Whether someone's at a night of friends as its cast (a CAST gig there: the book club's regulars
 *  at the table): the night's lines are theirs there, and none of their everyday (speechText) */
const castAtNight = e => !!e.npc.gig && !!e.agent && NIGHT_JOBS.some(J => [].concat((J.CAST || {})[e.agent.name] || []).some(c => c.at === e.npc.gig.station));

/** What the world has someone say now (DEVPLAN item 72 (f)): the first row for them whose `when`
 *  holds, of the lines by state each thing that has them keeps ({ who, when(game, e), line: text,
 *  several in turn, or line(game, e) }; a row with no `who` is anyone's: a fault's asker's,
 *  FAULT_SAYS, while they wait; help's, the asker's and the server's (HELP_SAYS); the café's, JOB_SAYS; a
 *  night's while it's on with you there (AT_NIGHT_SAYS, 90b: its small things' askers', the booth's, the
 *  regulars'), before anyone's week, so a word on an exam doesn't talk over the night; the
 *  friend's, FRIEND_SAYS, before the study group's, so his word on his exam is his line whether or
 *  not you're in his group, though a night's fresh ask and a morning's "missed you" come before it
 *  (NIGHT_FIRST_SAYS, 90c); the group's session's while it runs (SESSION_SAYS), then a night's
 *  (NIGHT_SAYS, 90a: Jordan's ask, heard, his "missed you"),
 *  then the group's others (GROUP_SAYS: CONTENT §4's order); a lecturer's at the board, TEACH_SAYS); else null */
function saysOf(game, e) {
    const who = e && e.agent && e.agent.name;
    const row = who && game.world && game.player && [...SAID_SAYS, ...FAULT_SAYS, ...HELP_SAYS, ...JOB_SAYS, ...AT_NIGHT_SAYS, ...NIGHT_FIRST_SAYS, ...FRIEND_SAYS, ...SESSION_SAYS, ...NIGHT_SAYS, ...GROUP_SAYS, ...TEACH_SAYS]
        .find(r => (r.who === undefined || r.who === who) && r.when(game, e));
    return row ? (typeof row.line === 'function' ? row.line(game, e) : row.line) : null;
}

/** A homework's handout need while its holder hasn't the handout (all its rows locked till then), or null */
function handoutNeeded(W, c) {
    const n = c.course && c.windows.flatMap(w => w.tasks).flatMap(t => t.needs).find(n => n.item && n.item.startsWith('handout:'));
    return n && !W.held(c.holder, n.item).length ? n : null;
}

/** A CS Lab computer's number (by station id), from 1 (params.LAB_USE.COMPUTERS): a fault's {n}, a help's */
const computerNumber = id => params.LAB_USE.COMPUTERS.indexOf(id) + 1;
// (73e) A lab desk's number (params.LAB_USE.DESKS), from 1; 0 for any other station
const deskNumber = id => params.LAB_USE.DESKS.indexOf(id) + 1;

/** A toast, newest on top, at most five */
function notify(game, message, timer = 4) {
    game.notifications.unshift({ message, timer });
    if (game.notifications.length > 5) game.notifications.pop();
}

/** The chips over the top of the view, centred, one under another: the music's readout while it
 *  shows (`label`: UISystem.drawVolume), then the newest four toasts (`n`: ProjectUISystem.drawNotifications).
 *  In the view's coordinates, from just under the HUD: [{ label | n, x, y, w, h }]. Both draw them
 *  here, and the labels over people keep out from under them (RenderSystem.drawLabels) */
function topChips(game, viewW) {
    const chips = [], m = game.music;
    let y = 16;
    if (m && m.shown > 0) {
        const M = params.MUSIC, label = `Music ${m.volume}/${M.VOLUME_STEPS}${m.muted ? ' (muted: M)' : ''}`;
        const w = textWidth(label, 'textBold') + 16 + M.VOLUME_STEPS * (M.PIP + 2) + 8;
        chips.push({ label, x: Math.round(viewW / 2 - w / 2), y: 12, w, h: ICON_SIZE });
        y += ICON_SIZE + 12;   // (the toasts below it: the tester, 12-31, it hid the newest message)
    }
    for (const n of (game.notifications || []).slice(0, 4)) {
        const w = textWidth(n.message, 'large') + 20;
        chips.push({ n, x: (viewW - w) / 2, y, w, h: TEXT_LINE + 4 });
        y += TEXT_LINE + 16;
    }
    return chips;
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

/** Words with their {names} filled in from `values` ("Closed till {when}" → "Closed till Mon 9 AM") */
function fillIn(text, values) {
    return text.replace(/\{(\w+)\}/g, (all, k) => k in values ? values[k] : all);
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
    const owned = new Set(Object.values(COURSE_FILES).map(c => c.rules.OWNED_BOOK));
    return [...things, ...world.items.filter(i => i.holder === who && (owned.has(i.kind) || i.kind.startsWith('book:'))).map(i =>
        owned.has(i.kind) ? { id: i.used ? 'textbook-used' : 'textbook-new', name: `Textbook (${i.used ? 'used' : 'new'})`, type: 'book', note: 'yours' }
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
        // (a task at one station, `at`, names that one: "Say hello to Dmitri · Dmitri", not the first of its type)
        // (a night's task names its station by id, the book club's seat: the tester, 1-1, "club-near-1")
        const where = [...new Set(same.map(r => r.task.at && game.stationMap[r.task.at] ? game.stationMap[r.task.at].name
            : game.stationMap[r.task.station] ? game.stationMap[r.task.station].name
            : (params.CORE.STATIONS[r.task.station] || {}).carried ? 'any seat'
            : (Object.values(game.stationMap).find(s => s.type === r.task.station) || { name: r.task.station }).name))];
        const row = same.find(r => r.status !== 'locked') || same[0], note = row.task.note && row.task.note(W, doer.id);
        // a row you could work but for a post keeping its stations closed now (Test Code, the lab
        // dark): dim, and until when. A locked row (no code yet) stays locked
        const shut = row.status !== 'complete' && row.status !== 'locked' && !(params.CORE.STATIONS[row.task.station] || {}).carried &&
            !Object.values(game.stationMap).some(s => same.some(r => r.task.station === s.type && stationOpen(game, s, r.task)));
        const post = shut && openerOf(row.task.station);
        if (post) return { ...row, status: 'closed', where: closedUntil(game, post) };
        return { ...row, where: (note ? `${note} \u00b7 ` : '') + where.join(' or ') };
    });
    const ahead = c => c.ahead && !(W.now < c.aheadFrom) ? c.windows.filter(w => w.from !== undefined && w.from > W.now && w.tasks.length)
        .map(w => ({ task: w.tasks[0], window: w, status: 'ahead', quality: 0 })) : [];
    // work waiting on its mark (entities/marking.js: waitingOn) stays, dim lines (`pending`); a
    // handed-in homework then has no rows, so no pointer
    return shiftFirst(W, byDeadline(W, containersOf(game, doer.id).map(c => ({ c, pending: waitingOn(game, c), rows: c.met(W) ? [] :
        byLabel([...c.offered(W.now).map(o => ({ task: o.task, window: o.window, ...workStatus(W, doer, o.task) })), ...ahead(c)])
            .filter(r => !(r.task.quality.max === 0 && r.status === 'locked')) }))
        .filter(l => l.rows.length || l.pending.length)));
}

/** The work list's order under the shift (the lead, 12-30): work with a deadline still ahead (a
 *  window of it ending after now), soonest first; then overdue homework not handed in, which can
 *  still be till it's marked (closedIn takes it off the list), each `late`: drawn as one line, its
 *  name and "late", till it's the tracked entry (above the textbook, so it's on screen); then
 *  entries open all quarter (the textbook) and what's only on offer (`aside`: your asks for help in
 *  the CS Lab); then work with nothing ahead of it but its mark. containersOf's order among equals */
function byDeadline(W, lists) {
    for (const l of lists) l.late = !!l.c.handedIn && l.rows.length > 0 && W.happened(l.c.holder, l.c.handedIn) === undefined && l.c.windows.every(w => w.to <= W.now);
    const next = l => Math.min(...l.c.windows.map(w => w.to).filter(t => t > W.now));
    const rank = l => l.late ? 1 : l.c.aside ? 2 : next(l) < Number.MAX_SAFE_INTEGER ? 0 : next(l) < Infinity ? 2 : 3;
    return lists.map((l, i) => ({ l, i, r: rank(l), t: next(l) }))
        .sort((a, b) => a.r - b.r || (a.r === 0 ? a.t - b.t : 0) || a.i - b.i).map(x => x.l);
}

/** While you're on a shift (its `shift` window open now), the shift and its work go on top of the
 *  work list, above even the entry picked with T (design/lab-aide.md §4): the shift's entry, then
 *  its orders by deadline, soonest first, then the faults nobody's asked about (no clock), each
 *  marked `top`; they drop away when the shift ends. Off shift, containersOf's order */
function shiftFirst(W, lists) {
    const on = lists.find(l => l.c.shift && W.now >= l.c.shift.from && W.now < l.c.shift.to);
    if (!on) return lists;
    const due = l => l.c.order ? l.c.windows[0].to : Infinity;
    const work = lists.filter(l => l.c.order || l.c.fault).sort((a, b) => due(a) - due(b));
    const top = [on, ...work];
    for (const l of top) l.top = true;
    return [...top, ...lists.filter(l => !top.includes(l))];
}

/** The entries T steps through, and a pick holds among: while an order waits, the shift's own
 *  (shiftFirst's `top`), as the pointer stays on them; else every entry with work */
function trackable(lists) {
    const work = lists.filter(l => l.rows.length), top = work.filter(l => l.top);
    return top.some(l => l.c.order) ? top : work;
}

/** The work list as drawn: the entry picked with T (`picked`, its id) first while it's the tracked
 *  one, so a later homework can be brought up from below the panel's foot; the rest in their order
 *  (workLists'; T steps through that). Only a pick moves: what's tracked without one is the course
 *  (first already) or the top entry with work, and moving it would shuffle the list as the pointer
 *  moves on its own (the lead, 12-29) */
function shownOrder(lists, tracked, picked) {
    const shift = lists.filter(l => l.top), top = lists.filter(l => !l.top && l.c === tracked && l.c.id === picked);
    return [...shift, ...top, ...lists.filter(l => !l.top && !top.includes(l))];
}

/** The work list's foot: what the star means, only while something is lit on the map (`lit`, how
 *  many: between a lecture's examples nothing is), and the key that moves it, with `entries` more
 *  than one; '' with neither */
function workListHint(lit, entries) {
    return [lit > 0 ? '\u2605 lit on the map' : null, entries > 1 ? 'T: track another' : null].filter(Boolean).join(' \u00b7 ');
}

/** Whether `entity` is at one of `course`'s desks (in reach of a station of its location): at a
 *  lecture, the `seated:` event (PilotSystem.lecture), and what holds the pointer (trackedOf) */
const atLectureDesk = (game, entity, course) => Object.values(game.stationMap).some(s => s.type === course.course.location && inReach(entity, s));

/** Whether an example of the lecture `key` in `course` (a course container) is still to come or up at `now` */
const examplesLeft = (course, key, now) => course.windows.some(x => x.kind === 'example' && x.lecture === key && x.to > now);

/** The player's lecture under way with an example still to come (its line up, not over), or null:
 *  between its examples it has no rows, so it's off the work list, but it holds the pointer (trackedOf) */
function lectureOn(game) {
    const W = game.world;
    if (!W || !game.courses || !game.player.agent) return null;
    return game.courses.find(c => playersOwn(game, c.holder) && c.windows.some(w => w.kind === 'attend' && W.now >= w.from && examplesLeft(c, w.key, W.now))) || null;
}

/** The container the player is tracking (its stations lit: ProjectUISystem.drawNext): the one
 *  picked with T (their Settings' `tracked`, its id) while it's on the work list; else a lecture
 *  under way with an example still to come (lectureOn), while they're at its desks or it's the one
 *  picked, even between examples, when it's off the list and lights nothing (the lead, 12-29);
 *  else, once that's done or with none picked, a lecture you can still attend (its line is up from
 *  ATTEND_EARLY before), else the list's top entry with work in it (not one only waiting on its
 *  mark); null with nothing on it. While an order waits on your shift, the pointer is on the
 *  soonest (design/lab-aide.md §4) unless you picked another of the shift's (trackable) */
function trackedOf(game, lists = workLists(game)) {
    const picked = game.player.settings.tracked, on = lectureOn(game), can = trackable(lists);
    const held = on && (on.id === picked || atLectureDesk(game, game.player, on)) ? { c: on } : null;
    const soonest = lists.find(l => l.top && l.c.order && l.rows.length);
    const now = l => l.rows.some(r => r.status === 'available' || r.status === 'in-progress');   // (work you can do now)
    return (can.find(l => l.c.id === picked) || soonest || held || lists.find(l => l.rows.some(r => r.window.kind === 'attend'))
        || lists.find(now) || lists.find(l => l.rows.length) || { c: null }).c;
}

/** Where an entity is drawn standing: the bottom-centre of its box, or for a character seated at
 *  work, just behind its seat (animator.seat, the seat's base point, set by AnimationSystem), so
 *  the seat draws over it; in a table's chair, just behind the line it's drawn at (`sort`: in
 *  front of its table, tableSeats). Drawing only: position and collision stay with the box */
const groundPoint = e => {
    const seat = e.animator && e.animator.seat, stand = e.animator && e.animator.stand;
    if (stand) return { x: stand.x, y: stand.sort };
    return seat ? { x: seat.x, y: (seat.sort ?? seat.y) - 2 } : { x: e.position.x + e.drawWidth / 2, y: e.position.y + e.drawHeight };
};

/** World-space box { x, y, w, h } an entity draws in: its sprite's (spriteBox), else its own box (a
 *  colour box). What's culled is culled by it, not by the ground line: a wide or tall thing whose
 *  ground point is far off the view can still reach into it (a building's outside) */
const drawnBox = e => e.sprite ? spriteBox(e) : { x: e.position.x, y: e.position.y, w: e.drawWidth, h: e.drawHeight };

/** Whether an entity comes and goes (a person, a passer-by, a critter), so it's hidden inside a shut
 *  building (seenAt); what stands still there is behind the building's outside */
const mover = e => !!(e.agent || e.passerby || e.critter);

/** The foot point { x, y } (art px in its cell) of someone seated side on in a table's chair (a
 *  `lap` seat, tableSeats), drawn from the wardrobe's sit sheet: the seat's middle on the chair's
 *  (params.SIT; its mirror facing west, row 6), the thigh on the seat, moved down by how far in
 *  front of the seat it's drawn (`sort`), as its ground point is. The crowd's sitters and the named
 *  alike (CrowdSystem, AnimationSystem) */
function lapFoot(seat) {
    const S = params.SIT, mid = (S.seat[0] + S.seat[1]) / 2;
    return { x: seat.row === 6 ? params.CHAR_CELL - 1 - mid : mid, y: S.thigh + sortLift(seat) };
}

/** Art px a seat's sitter is drawn in front of it (its `sort` past its y: a table's seat, drawn over
 *  the table), by which their foot point moves down, so they sit at the seat wherever they sort */
const sortLift = seat => ((seat.sort ?? seat.y) - seat.y) / params.ART_SCALE;

/** Ground line of anything drawn standing. Draw order is by this. */
const footY = e => groundPoint(e).y;

/** World-space box { x, y, w, h } an entity's sprite frame is drawn into: its ground point on the
 *  entity's ground point (a mirrored one's mirrored with it, so an off-centre trunk keeps its foot). A box stops at a cut line, so h may be less than the frame's (the draw
 *  takes the frame's top h / ART_SCALE rows): a seated character's sinks SEAT_DROP (or its seat's
 *  `drop`) and is cut at its seat's cut line, its base line unless it says (a far bench's: the
 *  table's top; a near bench's, the plank's top edge, 91) (but one
 *  side on in a table's chair, whole, its foot at lapFoot); a prop
 *  with clipY is cut there (the map's top edge trees) */
const spriteBox = e => {
    const s = e.sprite, scale = params.ART_SCALE, g = groundPoint(e);
    const seat = e.animator && e.animator.seat, sunk = seat && !seat.lap;
    const x = Math.round(g.x - (e.flip ? s.frameWidth - s.footX : s.footX) * scale);
    const stand = e.animator && e.animator.stand;       // on a platform: feet on its stand point
    const y = Math.round((stand ? stand.y : g.y + (sunk ? (seat.drop ?? params.SEAT_DROP) * scale : 0)) - s.footY * scale);
    const full = s.frameHeight * scale, cut = sunk ? seat.cut ?? seat.y : seat ? undefined : e.clipY;
    const h = cut === undefined ? full : Math.max(0, Math.min(full, Math.floor((cut - y) / scale) * scale));
    return { x, y, w: s.frameWidth * scale, h };
};

/** World y of the top of what an entity draws: the head for a sprite (CHAR_HEAD_Y art px below
 *  its frame's top, so it sinks with a seated figure; seated, SIT.head above the hair of the frame
 *  drawn: frameTop), the box otherwise. A name tag, the asker's mark, a speech bubble and a task
 *  prompt stack up from here, over the figure, never across it */
const headTop = e => !(e.sprite && e.sprite.image) ? e.position.y
    : spriteBox(e).y + (seatedDrawn(e) ? frameTop(e.sprite) - params.SIT.head : params.CHAR_HEAD_Y) * params.ART_SCALE;

/** Whether someone is drawn seated: a named person in a seat (their animator's), or the crowd's
 *  body come to a chair (its spot one to sit at, no way left to walk: CrowdSystem) */
const seatedDrawn = e => !!(e.animator && e.animator.seat) || !!(e.passerby && !e.passerby.way && e.passerby.spot && e.passerby.spot.sit);

/** The first art row of a sprite's frame now with anything drawn in it (its hair, for a person),
 *  read from the sheet once per frame and kept; CHAR_HEAD_Y while the sheet isn't loaded */
const FRAME_TOPS = new WeakMap();
function frameTop(s) {
    const img = s.image;
    if (!(img.width > 0)) return params.CHAR_HEAD_Y;
    if (!FRAME_TOPS.has(img)) FRAME_TOPS.set(img, new Map());
    const tops = FRAME_TOPS.get(img), key = `${s.frameX},${s.frameY}`;
    if (!tops.has(key)) {
        const c = frameTop.canvas = frameTop.canvas || document.createElement('canvas'), w = s.frameWidth, h = s.frameHeight;
        c.width = w; c.height = h;
        const cx = c.getContext('2d', { willReadFrequently: true });
        cx.clearRect(0, 0, w, h);
        cx.drawImage(img, s.frameX, s.frameY, w, h, 0, 0, w, h);
        const a = cx.getImageData(0, 0, w, h).data;
        let top = 0;
        while (top < h - 1 && !a.slice(top * w * 4, (top + 1) * w * 4).some((v, i) => i % 4 === 3 && v > 0)) top++;
        tops.set(key, top);
    }
    return tops.get(key);
}

/** A person's collider: their feet (params.MOVE.FEET) */
const feetCollider = () => { const F = params.MOVE.FEET; return new Collider(F.w, F.h, F.x, F.y); };

/** World-space collision box { x, y, w, h } of an entity's collider, at (x, y) or where it stands */
const colliderBox = (e, x = e.position.x, y = e.position.y) =>
    ({ x: x + e.collider.offsetX, y: y + e.collider.offsetY, w: e.collider.width, h: e.collider.height });

/** Who else sits at a seat now, or null: one person to a seat, whoever got there first (the lead,
 *  12-28). A map station's seat is the one in its cell (game.seats, where its worker is drawn), a
 *  seat of game.readSeats its own; someone sits in it who is seated there (seatOf), the crowd
 *  included. A table station with side-on chairs (game.tableChairs: a café two-top) is taken only
 *  when someone else sits in every chair (the one in its first), and only to someone who sits side
 *  on (sitsSideOn); to anyone else it holds any, as a station with no seat in its cell does (a
 *  table the study group works round) */
function sitterAt(game, place, self) {
    const station = game.stationMap && game.stationMap[place.id] === place;
    const chairs = station && game.tableChairs.get(place.id);
    const sitter = seat => game.entities.find(e => e !== self && e.position && sameSeat(seatOf(game, e), seat)) || null;
    if (chairs) return self && !sitsSideOn(self) ? null : chairs.every(sitter) ? sitter(chairs[0]) : null;
    const seat = station ? game.seats.get(`${Math.floor(place.x / 64)},${Math.floor(place.y / 64)}`) : place;
    return !seat ? null : sitter(seat);
}

/** Whether two seats ({ x, y }, or null) are the same one */
const sameSeat = (a, b) => !!a && !!b && a.x === b.x && a.y === b.y;

/** The middle of a person's body where it's drawn: in their seat if they're seated (seatOf), their
 *  feet on it, though their feet box stopped off it; else their draw box's middle. What E reaches
 *  them at (interactTarget), so they're talked to where they're seen */
function drawnCentre(game, e) {
    const seat = seatOf(game, e), F = params.MOVE.FEET;
    return seat ? { x: seat.x, y: seat.y - 2 - (F.y + F.h) + e.drawHeight / 2 } : { x: e.position.x + e.drawWidth / 2, y: e.position.y + e.drawHeight / 2 };
}

/** The box a seated person stops the player with (settledBox): their feet (MOVE.FEET's size) on
 *  the seat, 2 px above its base, where they're drawn, and MOVE.BELOW_SEAT px more below them */
function seatBox(seat) {
    const F = params.MOVE.FEET;
    return { x: seat.x - F.w / 2, y: seat.y - 2 - F.h, w: F.w, h: F.h + params.MOVE.BELOW_SEAT };
}

/** What E acts on this frame: of everything in the player's reach (the work station
 *  TaskInteractionSystem found, shops and the registration desk, a notice board, the bed, people), the
 *  shift's work first, then someone asking you what's answered by talking (smallAsked, ASKING), then the one the player faces (within
 *  about 45 degrees of its facing), then a station, shop or bed over someone to talk to, then the
 *  nearest. A station or shop with something to do there now takes the place of talking to whoever
 *  serves it from the other side (serverOf: Marriott across the office desk, Dani behind the café
 *  counter); with nothing to do there, E talks to them as before (the lead, 12-28).
 *  { kind: 'station' | 'shop' | 'desk' | 'notice' | 'bed' | 'npc', station | entity, dist } or null */
function interactTarget(game, workNear) {
    const player = game.player;
    if (!player) return null;
    const c = { x: player.position.x + player.drawWidth / 2, y: player.position.y + player.drawHeight / 2 };
    const reach = (kind, at, ref, r = params.INTERACT_RADIUS) => { const dist = getDistance(c, at); return dist < r ? { kind, ...ref, at, dist } : null; };
    const stations = Object.values(game.stationMap || {});
    const bed = game.stationMap && game.stationMap.bed;
    // (a seat that's someone else's offers them, to talk to, not its work: `taken`, seatFor's;
    // where none is free, its work, so E joins the line)
    let found = [
        workNear && !workNear.taken && reach('station', workNear.station, { station: workNear.station, work: workNear.work }, reachOf(workNear.station)),
        ...stations.filter(s => SHOP_CATALOGS[s.type] && shopShown(game, s.type)).map(s => reach('shop', s, { station: s })),
        ...stations.filter(s => s.type === 'registration-desk').map(s => reach('desk', s, { station: s })),
        ...stations.filter(s => s.type === 'notice-board').map(s => reach('notice', s, { station: s })),
        bed && reach('bed', bed, { station: bed }),
        ...game.people.filter(e => e.npc && e.agent && e.position).map(e => reach('npc', drawnCentre(game, e), { entity: e }, reachOf(seatStation(game, e)))),   // (91) across a table from their seat
    ].filter(Boolean);
    // (the work station in reach is here only with something offered now, done there if it's open)
    const now = t => t.kind === 'shop' ? shopOpen(game, t.station.type) : t.kind === 'station' && stationOpen(game, t.station);
    const serving = new Set(found.filter(t => t.kind !== 'npc' && now(t)).map(t => serverOf(game, t.station)).filter(Boolean));
    if (serving.size) found = found.filter(t => !(t.kind === 'npc' && serving.has(t.entity)));
    const f = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[player.facing && player.facing.direction] || [0, 1];
    const faced = t => t.dist > 0 && ((t.at.x - c.x) * f[0] + (t.at.y - c.y) * f[1]) / t.dist > 0.7;   // underfoot isn't faced
    // (91) someone asking you a thing answered only by talking (a night's question, smallAsked; a
    // standing ask, ASKING) comes next, whichever way you face: Alex's question from your seat between
    // them, not Dr. Chebib's talk beside you (the tester, 1-1: facing any way, E went to Chebib, and the question lapsed)
    const asking = t => t.kind === 'npc' && (!!smallAsked(game, t.entity) || ASKING.some(asks => asks(game, t.entity)));
    const rank = t => t.work ? -1 : asking(t) ? -0.5 : (faced(t) ? 0 : 2) + (t.kind === 'npc' ? 1 : 0);   // (the shift's work outranks facing: stationsInReach's `work`)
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
/** A gig at a station (by id, of the level's `stations`) on each of `days`, from `from` to `to`, in
 *  `pose`: at its cell */
const stationGigs = (stations, id, days, from, to, pose) => dayNumbers(days).map(day => ({ day, from, to, ...stationGig(stations, id, pose) }));
/** A gig's place at a station: its cell, the pose it's had in, and the station, whose table's chairs
 *  it's seated in if it has them (workSeat) */
function stationGig(stations, id, pose) {
    const at = stations.find(st => st.id === id);
    return { at: { x: Math.floor(at.x / 64) * 64, y: Math.floor(at.y / 64) * 64 }, pose, station: id };
}
/** The gigs the small scenes bring someone to (each scene that `comes` for them): on each of its
 *  days, over its window, standing at its station's cell. `stations`: the level's */
const sceneGigs = (name, stations) => params.SCENES.LIST.filter(s => (s.comes || []).includes(name))
    .flatMap(s => stationGigs(stations, s.at, s.days, s.from, s.to, 'idle'));
/** (71c) Someone's gigs at the professors' coffee (params.CAFE.COFFEE): at their seat on its days,
 *  from their time to its end; none if they're not of it */
const coffeeGigs = (name, stations) => {
    const C = params.CAFE.COFFEE, me = C.who[name];
    return me ? stationGigs(stations, me.at, C.days, me.from, C.to, C.pose) : [];
};
/** (90a) Someone's gigs at the nights of friends (a job's CAST: karaoke's, params.JOBS): at their
 *  station on each night's day of the week, over its window, or (90c) each of theirs `from` and
 *  `to` minutes from its start, in its ON_WEEKS only (Seattle's); none if they're of none */
const nightGigs = (name, stations) => Object.values(params.JOBS).filter(J => J.CAST && J.CAST[name]).flatMap(J => J.SLOTS.flatMap(s =>
    [].concat(J.CAST[name]).map(c => ({ day: s.day, from: s.from + (c.from ?? 0), to: c.to === undefined ? s.to : s.from + c.to,
                                        ...(J.ON_WEEKS ? { weeks: J.ON_WEEKS } : {}), ...stationGig(stations, c.at, c.pose) }))));
/** Everyone's gigs that come from the params: the small scenes', the professors' coffee and the nights of friends */
const castGigs = (name, stations) => [...sceneGigs(name, stations), ...coffeeGigs(name, stations), ...nightGigs(name, stations)];

/** The clock as one absolute game minute (week 1, day 1, 6:00 is 0): the core's time, the world's
 *  `now` and every container window. A day is params.COURSES.DAY_MINUTES of them */
const clockMinute = clock => ((clock.week - 1) * 7 + clock.day - 1) * params.COURSES.DAY_MINUTES + clock.gameMinute;

/** An absolute game minute (clockMinute) back as { week, day, minute }, minute from 6:00 */
const minuteParts = m => {
    const D = params.COURSES.DAY_MINUTES, days = Math.floor(m / D);
    return { week: Math.floor(days / 7) + 1, day: days % 7 + 1, minute: m - days * D };
};

/** The clock at an absolute game minute: a clock's fields and day name, for what reads the clock
 *  at a minute not now (a skip's minutes: crowdRoomCount) */
const clockAt = m => { const p = minuteParts(m); return Object.assign(Object.create(ClockSystem.prototype), { week: p.week, day: p.day, gameMinute: p.minute }); };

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

    // What's down at the frame's end, looked at or not (seeKeys)
    see(gameKeys) {
        for (const k of new Set([...Object.keys(this._prev), ...Object.keys(gameKeys || {})])) this._prev[k] = this.held(k, gameKeys);
    }
}

// Every key edge of a game's systems told what's down at each frame's end and as a game is loaded,
// whether its system looked that frame or not: a press is a press only on the frame it's made, so the
// key that closes one panel can't also open, answer or skip the next (the tester, 12-31: the Esc that
// closed Registration skipped Jordan's room key), and a key held through a load isn't one
function seeKeys(game) {
    for (const s of game.systems) for (const v of Object.values(s)) if (v instanceof KeyEdge) v.see(game.keys);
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
/** (91) A speech bubble's box for `text` (its lines, wrapped; w, h with its tail), or a written
 *  line's, a note on the notebook's page (UI_FRAMES.notebook): its text past the margin, a line
 *  to every other rule, as the pilot's notes panel lays its rows (ProjectUISystem), no tail */
function bubbleBox(text, written = false) {
    const lines = wrapText(text, BUBBLE_WIDTH, 'note'), wide = Math.max(...lines.map(l => textWidth(l, 'note'))), k = params.ART_SCALE;
    if (!written) return { lines, w: wide + 2 * BUBBLE_PAD, h: lines.length * TEXT_LINE + BUBBLE_TAIL, body: lines.length * TEXT_LINE };
    const F = UI_FRAMES.notebook, row = 12 * k;
    return { lines, w: wide + (F.l + 2 + F.r + 2) * k, h: (F.t + F.b) * k + lines.length * row, body: (F.t + F.b) * k + lines.length * row, row, left: (F.l + 2) * k, top: F.t * k };
}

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
        // The CS 101 pilot's: a glyph for each of CS 101's KINDS, the bug readout's states, its items,
        // a difficulty's pips, and the notebook bars' min and target ticks
        kind_variables: 54, kind_conditionals: 55, kind_loops: 56, kind_functions: 57,
        kind_summaries: 71, kind_probability: 72, kind_sampling: 73, kind_inference: 74,   // Stats 101's
        bug_unknown: 58, bug_range: 59, bug_found: 60, bug_fixed: 61,
        it_printout: 62, it_floppy: 63, it_library_book: 64, it_practice_exam: 65, it_extension_slip: 66,
        pip_on: 67, pip_off: 68, mark_min: 69, mark_target: 70,
        asker: 75,                  // over the head of someone waiting on an order (CONTENT §3)
    },
};

// The one dialogue box, for NPC talk and scene lines alike (audit #22): bottom centre of the
// screen, the speaker's portrait (frame 0 of their strip, 64 art px) at its left, their name on a
// plate tinted by their colour over its top edge, the line word-wrapped beside the portrait, and
// a footer: the choices on the left (one `off`, greyed; too long to fit beside the hint, each on a
// line of its own above it), the hint on the right with the continue arrow when there's more. `d`
// is { name, color, text, choices: [{ key, label, off }], hint, more }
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
    const arrow = d.more ? ICON_SIZE : 0;
    if (d.choices) {
        const texts = d.choices.map(c => `[${c.key.toUpperCase()}] ${c.label}`), gap = textWidth('    ', 'text');
        const room = x + DIALOGUE.w - pad - arrow - textWidth(d.hint || '', 'note') - gap - tx;
        const inline = texts.reduce((w, t) => w + textWidth(t, 'text') + gap, -gap) <= room;
        let cx = tx;
        d.choices.forEach((c, i) => {
            ctx.fillStyle = c.off ? ink.faint : ink.dim;
            if (inline) { drawText(ctx, texts[i], cx, fy, 'text'); cx += textWidth(texts[i], 'text') + gap; }
            else drawText(ctx, texts[i], tx, fy - (texts.length - i) * TEXT_LINE, 'text');
        });
    }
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

/** Where a building shows its name: { name, x, y, door } with x, y the text's point and door the
 *  door cell's centre, where it's near: below its street doors (their middle, for double doors);
 *  for a north-facing one, whose doors are under its roof, above its hood, near the hood's top
 *  (hoodTop); none for a building without doors */
function buildingSign(level, b, name = b.name) {
    const ts = level.tileSize, d = streetDoors(level, b);
    if (!d) return null;
    const x = (d.cols[0] + d.cols[d.cols.length - 1] + 1) / 2 * ts;
    return { name, x, y: d.front ? (d.row + 1) * ts + 14 : hoodTop(level, b) - 6,
             door: { x, y: d.front ? (d.row + 0.5) * ts : hoodTop(level, b) } };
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

/** A work list row's zone tag (zoneTag), or null on a row that can't be worked now: locked, ahead,
 *  or closed (whose note, till when, takes the tag's room) */
function rowTag(world, agent, r) {
    return ['locked', 'ahead', 'closed'].includes(r.status) ? null : zoneTag(world, agent, r.task);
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
