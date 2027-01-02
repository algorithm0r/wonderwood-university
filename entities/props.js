// Props: images that stand on the ground, drawn at ART_SCALE with their ground point on a base
// point and depth-sorted with the characters. The ground point (foot, art px) defaults to the
// bottom-centre of the image. A prop with a footprint (world px, w × h, centred on the base and
// extending up from it) is solid. Image files: ART.md §5.
//
// A prop of mixed heights lists its `parts`, column ranges of its image ({ x, w }, art px) and
// each one's height up from the image's bottom (h). Each is placed as a prop of its own on the
// same base point (the first carries the footprint), so the tall part fades alone while it
// hides the player (ART.md §5).
//
// A station's prop names its station instead of a base point: it stands behind the station, its
// base on the station cell's top edge, so its footprint falls in the cell behind (the wall row,
// for a station against the back wall) and the station stays clear. A seat stands in its
// station instead, based on the cell's bottom edge, so it draws over whoever sits at it.
//
// A table drawn with its chairs (`seats: [{ dx, up, row, lap?, cut?, drop? }]`, art px from its ground
// point: across, and up to the seat; or `{ <variant>: [...] }`, a drawing's own, for a piece whose
// drawings face different ways) seats the crowd there, facing `row` (dirIndex8's), drawn in
// front of the table: a chair seen side on (`lap`) seated from the wardrobe's sit sheet, else sunk the
// desk chair's SEAT_DROP + 3 below the seat (or `drop`) and cut at the seat, or `cut` px up where the table
// hides the lap (systems/crowd.js). A table whose top is drawn apart (`top: true`: its image's
// `_top` sibling, the variant's, cafe_table_v2_top.png, on the same canvas) has the top drawn over
// whoever sits at it, so it hides their knees (createTop).
//
// A desk with a keyboard (`keyboard: true`) has whoever of the crowd sits at its chair typing.
//
// A platform (`stand: { x, y }`, art px in its image) has a spot a performer's feet stand on: they
// are drawn there, over the platform, when working in the walkable cell nearest it (game.stands).
//
// A decal (`decal: true`) lies flat on the ground: it draws in the ground pass, after the tiles and
// under every character and prop, never blocks and never fades (game.decals, RenderSystem). An
// overhead prop (`overhead: true`) is its mirror: it draws after every character and prop, so
// people walk under it (game.overheads), and it never blocks either.
//
// A prop with `states` can be shown another way while something in the game holds: each state is
// an image on the base's canvas, or { image, frames } for a strip that loops at the base's fps. The
// system that owns what it means sets it each frame (setPropState; PilotSystem: the printer, the
// lecture board, the stacks' shelf), and no state is the base image. An `overlays` one is drawn
// over it, whatever its state, while it's set (setPropOverlay: the printer's fault light).
// A prop that animates has `loop: { frames, fps }`: its image is a strip of that many equal
// frames side by side, frame 0 the approved still (a still is a strip of one). Each one runs its
// loop offset in time by an amount picked by cellHash of its base cell (any fraction of the loop,
// not a whole frame), so neighbours neither show the same frame nor step on the same tick
// (AnimationSystem steps them). A strip at 0 fps holds frame 0 (its other frames are for a state
// to show). A prop with parts doesn't loop.
// A type with `variants: n` has n drawings of one kind of thing (design/visual-pass/PLAN.md, the
// naming contract): variant 1 is its image, variant v its image with `_v<v>` before .png
// (tree_fir.png → tree_fir_v2.png), with every season and mask the base has after that
// (tree_fir_v2_snow.png, desk_v2_glow.png) and a loop's frame count. A variant shares its type's
// footprint, foot and everything else, so nothing stands or blocks differently; a type whose
// drawings put their trunks in different places lists each one's foot instead (`feet`, base first). Each placement's
// variant is its own (`variant: v`), else picked from its cell (withVariants), so it's the same
// on every load and never saved. A type whose variants say whose it is (a bookstore's shelf, a
// lab's, a home's bed) is `named: true`: every placement names its variant, none is picked, and
// one that doesn't draws the base (tools/variant_check.js fails on it). A seat's variants drawn
// from behind, its sitters facing away (`behind: [v, ...]`), are read at from behind (setup.js)
// A piece hung on a back wall (design/doors.md §2): its foot is its image's height `h` plus its
// hang, `up` art px above the wall's base, set on the kits' 42 px faces as made and scaled with
// params.KIT_WALL_FACE, so it keeps its place on the wall. A hung piece fades with its wall while
// the player is behind it (backWall)
const hangOn = (h, up) => ({ foot: { y: h + Math.round(up * params.KIT_WALL_FACE / 42) }, hung: true });

const PROP_TYPES = {
    // The trees, solid via their tree cells (a tree's footprint is its trunk), so a variant's crown
    // may run up to a third wider than its base's (tools/variant_check.js). Which drawing a tree
    // cell gets comes from where it stands (TREE_GROWTH). Fir v3 leans east as drawn (`leans`), and
    // is mirrored where it leans west; a drawing in `mirrors` is mirrored by hash
    fir:      { image: 'sprites/props/tree_fir_young.png', seasons: ['snow'], variants: 4, leans: 3 },
    firSapling: { image: 'sprites/props/tree_fir_sapling.png', seasons: ['snow'] },           // a young fir's own type
    tallFir:  { image: 'sprites/props/tree_fir_tall.png', feet: [{ x: 46 }, { x: 59 }, { x: 59 }], seasons: ['snow'], variants: 3 },  // each trunk's middle
    maple:    { image: 'sprites/props/tree_maple.png',    feet: [{ x: 70 }, { x: 84 }, { x: 84 }], seasons: ['winter', 'spring', 'summer', 'snow'], variants: 3,
                mirrors: [2] },  // each trunk's middle; v2 drawn either way round, by hash
    autumn:   { image: 'sprites/props/tree_street_autumn.png', foot: { x: 52 }, seasons: ['winter', 'spring', 'summer', 'snow'] },   // street tree
    cherry:   { image: 'sprites/props/tree_cherry.png',   foot: { x: 66 }, seasons: ['winter', 'spring', 'summer', 'snow'] },   // the cherry walk (Green Walkway 1)
    // PNW understorey, under FADE_HEIGHT: stands in a tree cell where no tree fits (levelProps)
    // and in front of an edge fir (levelProps, params.TREES.UNDERSTOREY)
    swordFern:    { image: 'sprites/props/sword_fern.png', seasons: ['winter', 'snow'], variants: 2 },
    salal:        { image: 'sprites/props/salal.png', seasons: ['summer', 'snow'], variants: 2 },
    oregonGrape:  { image: 'sprites/props/oregon_grape.png', seasons: ['snow'] },
    rhododendron: { image: 'sprites/props/rhododendron.png', seasons: ['spring', 'snow'], variants: 2 },
    // TEST art, approved as is; 5 px of padding under its base. The stacks' shelf by the aisle
    // shows a gap while a copy of the course book is out (the CS 101 pilot, D3)
    shelf:    { image: 'sprites/props-test/shelf_mapobject.png', variants: 11, named: true, foot: { y: 59 }, footprint: { w: 80, h: 16 } },
    stacksShelf: { image: 'sprites/props/library_stacks.png', variants: 3, named: true, foot: { y: 59 }, footprint: { w: 80, h: 16 },
                   states: { gap: 'sprites/props/library_stacks_gap.png' } },   // the library's six, each named
    // The landmark on the Customs quay: footprint the art's width by its 4 cells of ground. Parts:
    // west wing, clock tower, east wing (the west wing mirrored)
    // At night its dial is backlit and a wash of light climbs the tower (design/day-night.md §2.5);
    // its windows stay dark
    customsHouse: { image: 'sprites/props/customs_house.png', footprint: { w: 876, h: 256 },
                    parts: [{ x: 0, w: 168, h: 166 }, { x: 168, w: 101, h: 385 }, { x: 269, w: 169, h: 166 }],
                    lit: { when: 'dark', light: 'DIAL', masks: ['wash', 'glow'], halos: [[217, 159]] } },

    // Station furniture (stands behind its station; see above). The whiteboard hangs on the wall,
    // the bed is seen from above, its ground point mid-length so it lies over its station cell
    // by whose it is: v3 Sam's, v4 Travis's, v5 Maria's, v6 Casey's, v7 Dmitri's, v8 the dorm roommate's
    desk:              { image: 'sprites/props/computer_desk_loop.png', variants: 8, named: true, loop: { frames: 4, fps: 3 }, footprint: { w: 64, h: 12 },   // v2 the compact Mac (the Writing Center)
                         lit: { when: 'room', masks: ['glow'] }, keyboard: true },   // its screen glows while its room is lit
    terminal:          { image: 'sprites/props/library_terminal.png',   footprint: { w: 48, h: 12 },
                         lit: { when: 'room', masks: ['glow'] }, keyboard: true },
    // the Bio Lab's bench, an experiment on each variant (v2 a dissection, v4 slides at the
    // microscope; v3, the petri dishes, is back with the artist and not placed)
    labBench:          { image: 'sprites/props/lab_bench.png', variants: 4, named: true, footprint: { w: 132, h: 12 } },
    officeDesk:        { image: 'sprites/props/office_desk.png', variants: 8, named: true,        footprint: { w: 96, h: 12 } },
    registrationDesk:  { image: 'sprites/props/registration_desk.png',  footprint: { w: 104, h: 12 } },
    dormDesk:          { image: 'sprites/props/dorm_desk.png',          footprint: { w: 80, h: 12 } },
    bed:               { image: 'sprites/props/bed.png', variants: 8, named: true, foot: { y: 28 }, footprint: { w: 44, h: 48 } },
    whiteboard:        { image: 'sprites/props/whiteboard.png' },
    // The Lecture Hall's: a worked example on it while one is up (the CS 101 pilot, D6)
    lectureBoard:      { image: 'sprites/props/whiteboard.png', states: { code: 'sprites/props/whiteboard_code.png' } },
    cafeCounter:       { image: 'sprites/props/cafe_counter_loop.png', loop: { frames: 6, fps: 6 },       footprint: { w: 128, h: 12 } },
    bookstoreRegister: { image: 'sprites/props/bookstore_register.png', variants: 2, named: true, footprint: { w: 96, h: 12 } },   // v2 the purple front
    // The bookstore's own (lists.md §2.1, room 5): the Wonderwood rack, Ruth's barrister case on the
    // east free-standing shelf's footprint, the returns cart with its step stool
    wonderwoodRack:    { image: 'sprites/props/wonderwood_rack.png', footprint: { w: 52, h: 12 } },
    barristerCase:     { image: 'sprites/props/barrister_case.png', footprint: { w: 80, h: 16 } },
    returnsCart:       { image: 'sprites/props/returns_cart.png', footprint: { w: 52, h: 12 } },
    // The Faculty Offices' bank of department mailboxes, on the back-wall shelf's footprint
    deptMailboxes:     { image: 'sprites/props/dept_mailboxes.png', footprint: { w: 80, h: 16 } },
    sandwichCounter:   { image: 'sprites/props/sandwich_counter.png',   footprint: { w: 168, h: 12 } },
    cafeTable:         { image: 'sprites/props/cafe_table.png', variants: 3, footprint: { w: 64, h: 20 }, top: true,   // v2, v3 the café's
                         // (its footprint no wider than its cell: the pathfinder's grid blocks every cell a solid box touches, and wider closed row 70)
                         seats: [{ dx: -24, up: 15, row: 2, lap: true }, { dx: 24, up: 15, row: 6, lap: true }] },
    // The café's own (lists.md §2.1, room 1): the trivia-night table with its benches, the book-swap
    // shelf on the west wall, the reading corner's coffee table and rug, the parol hung on the back wall.
    // (71c) Its near bench seats three facing it, a seat to a column, each its station's (`stations`);
    // (91) its far bench two more, facing us (`front`), between the near's, the book club's
    cafeCommunalTable: { image: 'sprites/props/cafe_communal_table.png', footprint: { w: 176, h: 28 },
                         // (71c) the near bench's three, and each one's mug once its coffee's brought
                         // (mugOf): [left x, top y, which] in the image's art px, in the gaps between
                         // the backs, as much of it as shows (the artist, 12-31). (91) The far bench's,
                         // their sitters cut at the top's far edge (`cut`, art px above the foot). The
                         // near bench's sitters, seen from behind, sink to the plank (`drop`) and are cut
                         // at its top edge, the image's row 21, so their hips rest on it and it hides their
                         // legs (the lead, 1-1: they stood between the bench and the table)
                         seats: [{ dx: -30, up: 15, cut: 18, drop: 15, row: 4, mug: [24, 2, 0] }, { dx: 0, up: 15, cut: 18, drop: 15, row: 4, mug: [30, 2, 1] },
                                 { dx: 30, up: 15, cut: 18, drop: 15, row: 4, mug: [56, 2, 0] },
                                 { dx: -16, up: 36, cut: 33, row: 0, front: true }, { dx: 16, up: 36, cut: 33, row: 0, front: true }] },
    cafeBookSwap:      { image: 'sprites/props/cafe_book_swap.png', foot: { y: 54 }, footprint: { w: 40, h: 12 } },
    cafeCoffeeTable:   { image: 'sprites/props/cafe_coffee_table.png', footprint: { w: 56, h: 12 } },
    cafeRug:           { image: 'sprites/props/cafe_rug.png', foot: { y: 0 } },
    cafeParol:         { image: 'sprites/props/cafe_parol.png', ...hangOn(53, 8), lit: { when: 'room', masks: ['glow'] } },
    // A classroom desk is two props, seen from behind: the chair in front (the seat, at the
    // station's seat base) and the desk beyond it, based on its cell's top edge so it sorts behind
    // whoever sits in the chair; together they draw as the one approved pair. The pair is 51 rows,
    // the chair (31) its bottom rows from row 20, the desk (41) its top: the chair's base is 28 art
    // px below the cell's top edge, so the desk's ground point is 51 - 28 = 23 rows down it. A sitter
    // faces north, to the board
    classroomDesk:     { image: 'sprites/props/classroom_desk.png', variants: 4, foot: { y: 51 - 28 } },   // a notebook, a textbook and cup, a Walkman
    // a seat's variants with something left on it (a bag, a jacket) are named, on seats nobody sits in (LEFT_ON)
    classroomChair:    { image: 'sprites/props/classroom_chair.png', variants: 3, named: true, seat: true, sit: 'Chair' },
    bookTable:         { image: 'sprites/props/book_table.png', variants: 2, footprint: { w: 100, h: 20 } },
    menuBoard:         { image: 'sprites/props/menu_board.png',         footprint: { w: 48, h: 12 } },

    // Larch Hill house fronts (houseFronts in maps/campus.js). The porch is steps you walk up
    porch:         { image: 'sprites/props/porch.png' },
    picketFence:   { image: 'sprites/props/picket_fence.png', variants: 4, footprint: { w: 64, h: 12 } },
    mailbox:       { image: 'sprites/props/mailbox.png', variants: 5, named: true,      footprint: { w: 16, h: 12 } },

    // The waterfront: on the water, so the water itself blocks
    dockFloat:     { image: 'sprites/props/dock_float.png', variants: 4, foot: { y: 31 } },   // v2 a cleat and line, v3 a bucket and crab pot, v4 droppings and wear
    piling:        { image: 'sprites/props/piling_loop.png', loop: { frames: 4, fps: 3 }, foot: { x: 17, y: 64 } },   // two ripple rings at its waterline
    boat:          { image: 'sprites/props/boat_loop.png', loop: { frames: 4, fps: 2 } },
    tug:           { image: 'sprites/props/tug_loop.png', loop: { frames: 4, fps: 2 } },
    // the boats out on the Kitt (ASSETS, the outdoor repeats): a smaller tug underway between, hazed;
    // a sloop moored near, its mast over the Esplanade; a paddler in a sea kayak
    tugFar:        { image: 'sprites/props/tug_far_loop.png', loop: { frames: 4, fps: 2 } },
    sailboat:      { image: 'sprites/props/sailboat_loop.png', loop: { frames: 4, fps: 2 } },
    kayakPaddle:   { image: 'sprites/props/kayak_loop.png', loop: { frames: 8, fps: 6 } },

    // Street dressing. A board's footprint sits in the wall row it stands against. A street lamp's
    // globes glow while the lamps are on, with a halo each, and it throws a pool at its foot
    // (design/day-night.md §2.2)
    lampPost:      { image: 'sprites/props/lamp_post.png',      footprint: { w: 16, h: 12 },
                     lit: { when: 'dark', light: 'LAMP', masks: ['glow'], halos: [[4, 3], [16, 3]] } },
    // the Grand Staircase's lamps carry the university's banners, one each side of the post
    // (v2 the salmon run, v3 homecoming, v4 the anniversary), stirring in the wind
    lampPostBanner:{ image: 'sprites/props/lamp_post_banner_loop.png', loop: { frames: 4, fps: 4 }, variants: 4, footprint: { w: 16, h: 12 },
                     lit: { when: 'dark', light: 'LAMP', masks: ['glow'], halos: [[4, 3], [16, 3]] } },
    crossbuck:    { image: 'sprites/props/crossbuck.png',      footprint: { w: 16, h: 12 } },
    bulletinBoard: { image: 'sprites/props/bulletin_board.png', variants: 7, named: true, footprint: { w: 64, h: 12 } },

    // The Ballast. Bell and sign hang on walls, so they don't block
    // Based 8 art px below its image (placed 16 px lower, so it draws where it did): its footprint
    // then lies in the customers' row, and the row behind it stays open for Finn, out at the west end
    barCounter:    { image: 'sprites/props/bar_counter.png',    foot: { y: 37 + 8 }, footprint: { w: 224, h: 16 } },
    // (90a) the booth, widened: two seen side on across its table, the table's top drawn over them, as
    // at the café's two-tops; its footprint the table's cell alone, so its benches are its seats' cells
    pubBooth:      { image: 'sprites/props/pub_booth.png',      footprint: { w: 64, h: 24 }, top: true,
                     seats: [{ dx: -20, up: 15, row: 2, lap: true }, { dx: 20, up: 15, row: 6, lap: true }] },
    jukebox:       { image: 'sprites/props/jukebox_loop.png', loop: { frames: 4, fps: 4 },        footprint: { w: 56, h: 16 },
                     lit: { when: 'room', light: 'JUKEBOX', masks: ['glow'] } },
    shipsBell:     { image: 'sprites/props/ships_bell.png', ...hangOn(45, 12) },   // raised on the brick, clear of the pinball (lists.md §2.4)
    neonSign:      { image: 'sprites/props/neon_sign_loop.png', loop: { frames: 6, fps: 4 }, ...hangOn(25, 32), inWindow: true,   // on the brick, a row above the wainscot; made for its window
                     lit: { when: 'room', light: 'NEON', masks: ['glow'], halos: [[10, 12]] } },
    karaokeCart:   { image: 'sprites/props/karaoke_cart_loop.png', loop: { frames: 4, fps: 4 }, footprint: { w: 60, h: 16 },   // the lyrics' wipe along its screen
                     lit: { when: 'room', masks: ['glow'] } },
    pinball:       { image: 'sprites/props/pinball_loop.png', loop: { frames: 4, fps: 4 },       footprint: { w: 56, h: 16 },   // its lights chase
                     lit: { when: 'room', masks: ['glow'] } },

    // Library. The gantry stands over the reading tables; people pass under it
    readingTable:  { image: 'sprites/props/reading_table.png',  footprint: { w: 112, h: 20 },
                     seats: [{ dx: -18, up: 28, row: 0, cut: 30 }, { dx: 18, up: 28, row: 0, cut: 30 }] },
    // the library's own (lists.md §2.1, room 2): its table with banker's lamps, 1.2 times the
    // reading table's width, so the two side by side overlap and read as one long table; the
    // newspaper sticks; the microfiche reader on the second carrel's footprint
    libraryTable:  { image: 'sprites/props/library_table.png',  footprint: { w: 112, h: 20 },
                     seats: [{ dx: -22, up: 28, row: 0, cut: 30 }, { dx: 22, up: 28, row: 0, cut: 30 }] },
    newspaperRack: { image: 'sprites/props/newspaper_rack.png', footprint: { w: 40, h: 12 } },
    microficheReader: { image: 'sprites/props/microfiche_reader.png', footprint: { w: 64, h: 16 } },
    cardCatalogue: { image: 'sprites/props/card_catalogue.png', footprint: { w: 56, h: 16 } },
    craneGantry:   { image: 'sprites/props/crane_gantry.png' },

    // Revision 3.1 rooms (design/campus-layout.md §6.6). A wall piece hangs on a back wall: its
    // ground point sits below the image by how high it hangs. The rug is a floor decal, its ground
    // point on its top edge, so anyone standing on it draws over it
    sofa:            { image: 'sprites/props/sofa.png', variants: 12, named: true,             footprint: { w: 112, h: 20 }, sit: 'Sofa' },
    armchair:        { image: 'sprites/props/armchair.png', variants: 8, named: true,         footprint: { w: 64, h: 20 }, sit: 'Armchair' },
    miniFridge:      { image: 'sprites/props/mini_fridge.png',      footprint: { w: 36, h: 12 } },
    wardrobe:        { image: 'sprites/props/wardrobe.png',         footprint: { w: 72, h: 16 } },
    // The dorm's own (lists.md §2.0, §2.1 room 3): the stub wall, two pieces on the old shelves' base
    // points with its return east along row 31 (drawn in plan, no tall face), so the room turns a
    // corner; the roommate's loft (its foot puts its bottom on the bed's); the TV on its AV cart; the
    // string of lights; the lounge rug
    dormStubN:       { image: 'sprites/props/dorm_stub_n.png', footprint: { w: 32, h: 16 } },
    dormStubS:       { image: 'sprites/props/dorm_stub_s.png', footprint: { w: 32, h: 16 } },
    dormStubReturn:  { image: 'sprites/props/dorm_stub_return.png', footprint: { w: 140, h: 24 } },
    loftBed:         { image: 'sprites/props/loft_bed.png', foot: { x: 30, y: 40 }, footprint: { w: 44, h: 48 } },
    avCartTv:        { image: 'sprites/props/av_cart_tv.png', footprint: { w: 36, h: 12 } },
    dormLights:      { image: 'sprites/props/dorm_string_lights.png', ...hangOn(12, 35), lit: { when: 'room', masks: ['glow'] } },
    // the dorm room's walls (lists.md §2.1, room 3): the band and film posters over the desks, the
    // pennant (purple and gold, the school's W) over the fridge; pennant v2 (green, COLLEGE) and the
    // kung fu poster (dorm_poster_kungfu.png) are spare
    dormPosterBand:  { image: 'sprites/props/dorm_poster_band.png',  ...hangOn(40, 21) },
    dormPosterScifi: { image: 'sprites/props/dorm_poster_scifi.png', ...hangOn(40, 21) },
    dormPennant:     { image: 'sprites/props/dorm_pennant.png', variants: 2, named: true, ...hangOn(27, 18) },
    dormLoungeRug:   { image: 'sprites/props/dorm_lounge_rug.png', foot: { y: 0 } },
    vendingMachine:  { image: 'sprites/props/vending_machine_loop.png', loop: { frames: 8, fps: 6 },  footprint: { w: 52, h: 16 } },
    waitingChairs:   { image: 'sprites/props/waiting_chairs.png',   footprint: { w: 188, h: 20 }, sit: 'Chairs', variants: 2, behind: [2],   // v2 from behind:
                       seats: { 2: [-35, -12, 12, 35].map(dx => ({ dx, up: 0, row: 4, cut: 28 })) } },                                         // its four sitters face north, cut at the backs' tops
    queueStanchions: { image: 'sprites/props/queue_stanchions.png', footprint: { w: 110, h: 12 } },
    registrationRack: { image: 'sprites/props/registration_rack.png', footprint: { w: 40, h: 12 } },   // the schedules and add/drop slips
    registrationSchedule: { image: 'sprites/props/registration_schedule.png', ...hangOn(34, 26) },
    filingCabinet:   { image: 'sprites/props/filing_cabinet.png', variants: 4,   footprint: { w: 40, h: 12 } },
    lectern:         { image: 'sprites/props/lectern.png',          footprint: { w: 40, h: 12 } },
    projectorCart:   { image: 'sprites/props/projector_cart.png',   footprint: { w: 48, h: 12 } },
    circulationDesk: { image: 'sprites/props/circulation_desk.png', footprint: { w: 164, h: 16 } },
    studyCarrel:     { image: 'sprites/props/study_carrel.png',     footprint: { w: 64, h: 16 } },
    pastryCase:      { image: 'sprites/props/pastry_case.png',      footprint: { w: 88, h: 16 } },
    // one per home: v5 Marriott's navy, v6 Webb's stars, v7 Ruth's handweaving, v8 Owen's braided oval
    rug:             { image: 'sprites/props/rug.png', variants: 8, named: true, foot: { y: 0 } },
    mailPigeonholes: { image: 'sprites/props/mail_pigeonholes.png', ...hangOn(46, 8) },
    payphone:        { image: 'sprites/props/payphone.png',         ...hangOn(40, 10) },
    pulldownScreen:  { image: 'sprites/props/pulldown_screen.png' },
    // its face, the hands drawn from the game's hour (RenderSystem, clockHandPixels): from the pivot
    // (image px from its top-left), each hand's length in px, their colour
    wallClock:       { image: 'sprites/props/wall_clock_face.png',  ...hangOn(16, 30),
                       hands: { pivot: [7.5, 7.5], minute: 5, hour: 3, colour: [0x28, 0x25, 0x28] } },

    // The vacant lot (lotFence in maps/campus.js). The fence blocks but for its gate
    chainlinkFence:  { image: 'sprites/props/chainlink_fence.png', variants: 4, footprint: { w: 64, h: 12 } },   // v2 a sign, v3 torn (one a run, lotFence), v4 brambles
    chainlinkPost:   { image: 'sprites/props/chainlink_post.png' },
    forSaleSign:     { image: 'sprites/props/for_sale_sign.png',    footprint: { w: 48, h: 12 } },

    // Revision 3.1 P2 (§6.6). Homes and House 6
    kitchenCounter:  { image: 'sprites/props/kitchen_counter.png', variants: 6, named: true,  footprint: { w: 184, h: 16 } },   // v5 Nair's tiffin and papers, v6 Dani's rice cooker and pots
    kitchenTable:    { image: 'sprites/props/kitchen_table.png', variants: 4, named: true,    footprint: { w: 64, h: 16 } },   // v4 Chebib's tawla
    floorLamp:       { image: 'sprites/props/floor_lamp.png', variants: 2, named: true,       footprint: { w: 24, h: 12 },
                       lit: { when: 'room', light: 'SMALL' } },
    crtTv:           { image: 'sprites/props/crt_tv_loop.png', variants: 3, named: true, loop: { frames: 4, fps: 3 },           footprint: { w: 60, h: 12 } },
    housePlant:      { image: 'sprites/props/house_plant.png', variants: 4, footprint: { w: 40, h: 12 } },   // v2 pothos, v3 snake plant, v4 jade
    floorClutter:    { image: 'sprites/props/floor_clutter.png',    footprint: { w: 56, h: 12 } },
    wallPoster:      { image: 'sprites/props/wall_poster.png',      ...hangOn(36, 20) },
    movingBoxes:     { image: 'sprites/props/moving_boxes.png',     footprint: { w: 76, h: 16 } },
    dustSheetSofa:   { image: 'sprites/props/dust_sheet_sofa.png',  footprint: { w: 112, h: 20 } },
    stepladder:      { image: 'sprites/props/stepladder.png',       footprint: { w: 44, h: 12 } },
    paintTins:       { image: 'sprites/props/paint_tins.png' },
    // The Ballast
    pubStage:        { image: 'sprites/props/pub_stage.png',        footprint: { w: 176, h: 20 }, stand: { x: 60, y: 36 } },   // right of the mic
    barStool:        { image: 'sprites/props/bar_stool.png', variants: 2, named: true, footprint: { w: 24, h: 12 }, sit: 'Stool' },   // v2 oxblood, the Ballast's
    dartboard:       { image: 'sprites/props/dartboard.png',        ...hangOn(24, 26) },
    // Labs, the Writing Center, offices
    opticsTable:     { image: 'sprites/props/optics_table.png',     footprint: { w: 120, h: 16 } },
    vanDeGraaff:     { image: 'sprites/props/van_de_graaff.png',    footprint: { w: 48, h: 12 } },
    oscilloscopeCart:{ image: 'sprites/props/oscilloscope_cart_loop.png', loop: { frames: 6, fps: 8 }, footprint: { w: 56, h: 12 } },
    fumeHood:        { image: 'sprites/props/fume_hood.png',        footprint: { w: 76, h: 16 } },
    labFridge:       { image: 'sprites/props/lab_fridge.png',       footprint: { w: 44, h: 12 } },
    skeleton:        { image: 'sprites/props/skeleton.png',         footprint: { w: 36, h: 12 } },
    // A tutoring table is three props (cut losslessly from the approved image): the table with its
    // far chairs, based a row behind its front chairs (foot y 11) so its footprint closes the row
    // behind them and whoever sits in a front chair sorts between it and the chair; and the two
    // front chairs, seats (tutoringTable() in maps/campus.js places all three)
    tutoringTable:   { image: 'sprites/props/tutoring_table.png', variants: 4, named: true, foot: { y: 11 }, footprint: { w: 120, h: 12 } },   // v2-v4 walnut, the Writing Center's
    tutoringChairL:  { image: 'sprites/props/tutoring_chair_l.png', variants: 3, named: true, seat: true, sit: 'Chair' },   // v2 walnut, Stats's; v3 lighter walnut, the Writing Center's
    tutoringChairR:  { image: 'sprites/props/tutoring_chair_r.png', variants: 3, named: true, seat: true, sit: 'Chair' },
    // Stats's own (lists.md §2.1, room 4): Nair's seminar table, a long oval cut in two on the
    // tutoring table's canvas, rows and footprint; the Galton board, its bead falling; the map
    // chest; the card sorter on the old shelf's footprint; the rug under the reading table
    seminarTableW:   { image: 'sprites/props/seminar_table_w.png', foot: { y: 11 }, footprint: { w: 120, h: 12 } },
    seminarTableE:   { image: 'sprites/props/seminar_table_e.png', foot: { y: 11 }, footprint: { w: 120, h: 12 } },
    galtonBoard:     { image: 'sprites/props/galton_board_loop.png', loop: { frames: 4, fps: 4 }, footprint: { w: 64, h: 12 } },
    mapChest:        { image: 'sprites/props/map_chest.png',      footprint: { w: 88, h: 16 } },
    cardSorter:      { image: 'sprites/props/card_sorter.png',    footprint: { w: 80, h: 16 } },
    statsRug:        { image: 'sprites/props/stats_rug.png', foot: { y: 0 } },
    writingRug:      { image: 'sprites/props/writing_rug.png', foot: { y: 0 } },   // under the sofa corner
    signinStand:     { image: 'sprites/props/signin_stand.png',     footprint: { w: 32, h: 12 } },
    laserPrinter:    { image: 'sprites/props/laser_printer.png',    footprint: { w: 48, h: 12 } },
    // The CS 101 pilot (D1, D2, D7): the CS Lab's print station, printing while a job is in
    // its queue and showing a sheet in a bin while a printout waits in the tray; the hand-in box
    // and the office-hours card, hung by Marriott's desk
    printStation:    { image: 'sprites/props/print_station_v2.png', loop: { frames: 1, fps: 2 }, footprint: { w: 64, h: 12 },   // v2: green-bar fanfold out of the slot (the CS Lab's alone)
                       states: { printing: { image: 'sprites/props/print_station_loop.png', frames: 2 },
                                 waiting: 'sprites/props/print_station_waiting.png' },
                       // its fault light, over whichever state, while it's jammed or out of paper (PilotSystem.dress)
                       overlays: { jammed: { image: 'sprites/props/print_station_fault.png', frames: 2, fps: 2,
                                             glow: 'sprites/props/print_station_fault_glow.png' } } },
    handInBox:       { image: 'sprites/props/hand_in_box.png',      ...hangOn(32, 12) },
    statsHandInBox:  { image: 'sprites/props/hand_in_box_stats.png', ...hangOn(32, 12) },   // Nair's (Stats 101): the same box, its card STAT 101
    officeHoursCard: { image: 'sprites/props/office_hours_card.png', ...hangOn(16, 22) },
    serverRack:      { image: 'sprites/props/server_rack_loop.png', loop: { frames: 8, fps: 8 },      footprint: { w: 52, h: 16 } },
    photocopier:     { image: 'sprites/props/photocopier.png',      footprint: { w: 60, h: 16 } },
    coffeeCounter:   { image: 'sprites/props/coffee_counter.png',   footprint: { w: 96, h: 16 } },
    coatRack:        { image: 'sprites/props/coat_rack.png',        footprint: { w: 32, h: 12 } },
    // Shops
    magazineRack:    { image: 'sprites/props/magazine_rack.png',    footprint: { w: 64, h: 12 } },
    spinnerRack:     { image: 'sprites/props/spinner_rack.png',     footprint: { w: 36, h: 12 } },
    textbookBins:    { image: 'sprites/props/textbook_bins.png',    footprint: { w: 104, h: 16 } },
    drinksCooler:    { image: 'sprites/props/drinks_cooler.png',    footprint: { w: 56, h: 16 } },
    windowCounter:   { image: 'sprites/props/window_counter.png',   footprint: { w: 152, h: 12 }, inWindow: true },   // made for its window
    chipRack:        { image: 'sprites/props/chip_rack.png',        footprint: { w: 36, h: 12 } },
    // The old hotel. A crate on top of another is lifted by the lower one's front face (the image's
    // bottom 32 rows, under its 13-row lid), so it stands flush on the lower one's lid
    hotelDesk:       { image: 'sprites/props/hotel_desk.png',       footprint: { w: 176, h: 16 } },
    stackedChairs:   { image: 'sprites/props/stacked_chairs.png',   footprint: { w: 32, h: 12 } },
    crate:           { image: 'sprites/props/crate.png', variants: 4,            footprint: { w: 60, h: 16 } },
    crateOnTop:      { image: 'sprites/props/crate.png',            foot: { y: 45 + 32 } },
    // Ruins and the vacant lot: seen through the cutaway or walked over, so they don't block
    rubblePile:      { image: 'sprites/props/rubble_pile.png', variants: 3 },
    fallenBeam:      { image: 'sprites/props/fallen_beam.png' },
    weedClump:       { image: 'sprites/props/weed_clump.png' },
    // Outdoors. The railing tiles like the picket fence, its post at its west end, so a run's
    // east end takes a post cut from the same image; it doesn't block, as the water does. Its
    // ground point is 4 art px under the image, in the seawall row, so anyone on the Esplanade
    // (however close) draws behind it. The gangway runs from the seawall's coping onto the
    // floats, its ground point under its toe plate so it draws over the float it rests on
    parkBench:       { image: 'sprites/props/park_bench.png', variants: 3, named: true,       footprint: { w: 112, h: 16 }, sit: 'Bench' },
    bikeRack:        { image: 'sprites/props/bike_rack.png',        footprint: { w: 120, h: 16 } },
    planter:         { image: 'sprites/props/concrete_planter.png', footprint: { w: 52, h: 16 } },
    drinkingFountain:{ image: 'sprites/props/drinking_fountain_loop.png', loop: { frames: 4, fps: 4 }, footprint: { w: 36, h: 12 } },
    seawallRailing:  { image: 'sprites/props/seawall_railing.png', foot: { y: 42 + 4 } },
    seawallRailPost: { image: 'sprites/props/seawall_railing.png', foot: { y: 42 + 4 }, parts: [{ x: 0, w: 4 }] },
    mooringBollard:  { image: 'sprites/props/mooring_bollard.png',  footprint: { w: 24, h: 12 } },
    gangway:         { image: 'sprites/props/gangway.png',          foot: { y: 44 + 21 } },

    // P3 room fill (ART.md §2). Seats have no footprint, like the classroom chair: a chair or stool
    // stands south of its desk or bench, its back to the viewer (seatsAt in maps/campus.js). The
    // cubicle partition tiles like the railing, its post at its west end; a run's east end takes
    // the end post
    // by owner: v2 the library's green, v3 a pine kitchen chair, v4 Webb's banker's swivel, v5 Marriott's
    // black mesh, v6 Nair's plum, v7 Okafor's olive, v8 Chebib's taped tan, v9 the dorm's rust, v10 and
    // v11 kitchen chairs painted green and black
    officeChair:       { image: 'sprites/props/office_chair.png', variants: 11, named: true, seat: true, sit: 'Chair' },
    labStool:          { image: 'sprites/props/lab_stool.png', variants: 3, named: true, sit: 'Stool' },   // v2 a bag on it, v3 a lab coat (the Bio Lab's)
    seminarChair:      { image: 'sprites/props/seminar_chair.png', variants: 3, named: true, sit: 'Chair' },   // v2 sage, v3 walnut: Stats's
    hightopTable:      { image: 'sprites/props/hightop_table.png', variants: 2, named: true, footprint: { w: 44, h: 12 } },   // v2 the café's
    cubiclePartition:  { image: 'sprites/props/cubicle_partition.png', variants: 6,  footprint: { w: 64, h: 8 } },
    cubiclePartitionEnd: { image: 'sprites/props/cubicle_partition_end.png' },
    waterCooler:       { image: 'sprites/props/water_cooler.png',       footprint: { w: 40, h: 12 } },
    ficus:             { image: 'sprites/props/ficus.png',              footprint: { w: 44, h: 12 } },
    wasteBin:          { image: 'sprites/props/waste_bin.png',          footprint: { w: 24, h: 10 } },
    recyclingBin:      { image: 'sprites/props/recycling_bin.png',      footprint: { w: 28, h: 10 } },
    globe:             { image: 'sprites/props/globe.png',              footprint: { w: 40, h: 12 } },
    fileBoxes:         { image: 'sprites/props/file_boxes.png',         footprint: { w: 56, h: 12 } },
    equipmentCabinet:  { image: 'sprites/props/equipment_cabinet.png',  footprint: { w: 64, h: 16 } },
    labSink:           { image: 'sprites/props/lab_sink.png',           footprint: { w: 64, h: 16 } },
    // ── New assets A: the street (design/new-assets.md) ─────────────────────────────────────
    // Decals: leaf litter, puddles (a 2-frame ripple), sidewalk wear, the manhole and drain, moss
    leavesScatter:   { image: 'sprites/props/leaves_scatter.png', decal: true, seasons: ['winter', 'summer'] },
    leavesDrift:     { image: 'sprites/props/leaves_drift.png', decal: true, seasons: ['winter', 'summer'] },
    leavesClump:     { image: 'sprites/props/leaves_clump.png', decal: true, seasons: ['winter', 'summer'] },
    leavesFew:       { image: 'sprites/props/leaves_few.png', decal: true, seasons: ['winter', 'summer'] },
    petalsScatter:   { image: 'sprites/props/petals_scatter.png', decal: true },   // spring, under and beside the cherries
    petalsFew:       { image: 'sprites/props/petals_few.png', decal: true },
    petalsDrift:     { image: 'sprites/props/petals_drift.png', decal: true },
    // Lamplight on the water under an Esplanade lamp (design/day-night.md §5): a lit decal is light,
    // not ground, so it's drawn only while it's lit, added over the shaded ground
    lampReflection:  { image: 'sprites/props/lamp_reflection_loop.png', loop: { frames: 4, fps: 3, withTile: true }, decal: true,
                       lit: { when: 'dark' } },   // in step with the water under it (WATER_LOOP: 4 frames at 3 fps)
    // A puddle glints in a pool of light at night (`glints`: Lighting)
    puddleSmall:     { image: 'sprites/props/puddle_small_loop.png', loop: { frames: 2, fps: 1 }, decal: true, glints: true },
    puddleMedium:    { image: 'sprites/props/puddle_medium_loop.png', loop: { frames: 2, fps: 1 }, decal: true, glints: true },
    puddleLarge:     { image: 'sprites/props/puddle_large_loop.png', loop: { frames: 2, fps: 1 }, decal: true, glints: true },
    wearCrack:       { image: 'sprites/props/wear_crack.png', decal: true },
    wearPatch:       { image: 'sprites/props/wear_patch.png', decal: true },
    wearStain:       { image: 'sprites/props/wear_stain.png', decal: true },
    manhole:         { image: 'sprites/props/manhole.png', decal: true },
    stormDrain:      { image: 'sprites/props/storm_drain.png', decal: true },
    // Cascade Avenue's street (layout 3.2): asphalt wear, the markings, and what stands on it
    asphaltPatch:    { image: 'sprites/props/asphalt_patch.png', variants: 4, decal: true },
    asphaltCrack:    { image: 'sprites/props/asphalt_crack.png', decal: true },
    asphaltOil:      { image: 'sprites/props/asphalt_oil.png', variants: 4, decal: true },
    lineDoubleYellow:{ image: 'sprites/props/line_double_yellow.png', decal: true },
    bayTick:         { image: 'sprites/props/bay_tick.png', decal: true },
    bayTickEnd:      { image: 'sprites/props/bay_tick_end.png', decal: true },
    crosswalkLeft:   { image: 'sprites/props/crosswalk_left.png', decal: true },
    crosswalkMid:    { image: 'sprites/props/crosswalk_mid.png', decal: true },
    crosswalkRight:  { image: 'sprites/props/crosswalk_right.png', decal: true },
    parkingMeter:    { image: 'sprites/props/parking_meter.png',  footprint: { w: 12, h: 8 } },
    busStopSign:     { image: 'sprites/props/bus_stop_sign.png',  footprint: { w: 12, h: 8 } },
    busShelter:      { image: 'sprites/props/bus_shelter.png',    footprint: { w: 230, h: 16 },   // cols 28-31 of its row
                       lit: { when: 'dark', light: 'SHELTER', masks: ['glow'], at: [53, 90] } },   // the ad panel, the roof strip
    // Parked side-on, facing west, in a 5 x 2 bay: based on the bay's back line so the footprint
    // covers the parking lane's two rows, drawn 12 art px lower so the wheels sit on the drawn
    // lane (the street draws a half row south of its cells, maps/autotile.js)
    carWagonSide:    { image: 'sprites/props/car_wagon_side.png', variants: 3,     foot: { y: 51 - 12 }, footprint: { w: 300, h: 116 } },
    carHatchbackSide:{ image: 'sprites/props/car_hatchback_side.png', variants: 3, foot: { y: 58 - 12 }, footprint: { w: 300, h: 116 } },
    carPickupSide:   { image: 'sprites/props/car_pickup_side.png', variants: 3,    foot: { y: 56 - 12 }, footprint: { w: 300, h: 116 } },
    carSedanSide:    { image: 'sprites/props/car_sedan_side.png', variants: 3,     foot: { y: 52 - 12 }, footprint: { w: 300, h: 116 } },
    // the three newer shapes, one drawing each: a passenger van, a box van, the yellow 4x4 (one on the map)
    carPassengerVanSide: { image: 'sprites/props/car_passenger_van_side.png', foot: { y: 58 - 12 }, footprint: { w: 300, h: 116 } },
    carBoxVanSide:   { image: 'sprites/props/car_box_van_side.png',   foot: { y: 62 - 12 }, footprint: { w: 300, h: 116 } },
    carSuvSide:      { image: 'sprites/props/car_suv_side.png',       foot: { y: 61 - 12 }, footprint: { w: 300, h: 116 } },
    mossWallfoot:    { image: 'sprites/props/moss_wallfoot.png', decal: true },
    mossPatch:       { image: 'sprites/props/moss_patch.png', decal: true },
    mossCrevice:     { image: 'sprites/props/moss_crevice.png', decal: true },
    // Street furniture
    newsboxDaily:    { image: 'sprites/props/newsbox_daily.png',      footprint: { w: 36, h: 12 } },
    newsboxWeekly:   { image: 'sprites/props/newsbox_weekly.png',     footprint: { w: 32, h: 12 } },
    newsboxRealestate:{ image: 'sprites/props/newsbox_realestate.png', footprint: { w: 36, h: 12 } },
    streetTrashCan:  { image: 'sprites/props/street_trash_can.png', variants: 4,   footprint: { w: 40, h: 12 } },
    hydrant:         { image: 'sprites/props/hydrant.png',            footprint: { w: 24, h: 10 } },
    postalBox:       { image: 'sprites/props/postal_box.png',         footprint: { w: 44, h: 12 } },
    payphonePedestal:{ image: 'sprites/props/payphone_pedestal.png',  footprint: { w: 24, h: 10 } },
    posterKiosk:     { image: 'sprites/props/poster_kiosk.png',       footprint: { w: 56, h: 16 } },
    // Street-name signs: a blade on a pole, the pole at each image's centre (its default foot)
    streetSignLarch:    { image: 'sprites/props/street_sign_larch.png',    footprint: { w: 12, h: 8 } },
    streetSignSpruce:   { image: 'sprites/props/street_sign_spruce.png',   footprint: { w: 12, h: 8 } },
    streetSignTerminal: { image: 'sprites/props/street_sign_terminal.png', footprint: { w: 12, h: 8 } },
    streetSignExchange: { image: 'sprites/props/street_sign_exchange.png', footprint: { w: 12, h: 8 } },
    streetSignCascade:  { image: 'sprites/props/street_sign_cascade.png',  footprint: { w: 12, h: 8 } },
    // Shop fronts: blade signs on brackets and awnings. On a south front (the bookstore, the café,
    // the sandwich shop) they hang outside, over the sidewalk just south of the sill, in the overhead
    // pass, so people walk under them; on the new front, at its door's head (design/buildings-outside.md
    // §1): each foot (art px) is its depth south of the wall's base (its y in the map), plus the
    // face's 96, less its top's y on the face (a blade's top at the door head, an awning's 5 px
    // over it: uwtBrick's head at face y 13, the shop's at 16). The Ballast's stands on its own post
    // at Spruce's south edge, across its back strip (design/doors.md §3), its foot the post's (x
    // 0..2) base. The Writing Center's blade and Stats' awning are their marks
    bladeBookstore:  { image: 'sprites/props/blade_bookstore.png', overhead: true, foot: { y: 11 + 96 - 14 } },
    bladeCafe:       { image: 'sprites/props/blade_cafe.png',      overhead: true, foot: { y: 11 + 96 - 14 } },
    bladeWriting:    { image: 'sprites/props/blade_writing.png',   overhead: true, foot: { y: 11 + 96 - 14 } },
    bladeBallast:    { image: 'sprites/props/blade_ballast.png',   foot: { x: 1 }, footprint: { w: 8, h: 8 },
                       lit: { when: 'The Ballast', masks: ['glow'] } },   // the one lit sign on the street, while the pub's open
    bladeSandwich:   { image: 'sprites/props/blade_sandwich.png',  overhead: true, foot: { y: 11 + 96 - 16 } },
    awningBookstore: { image: 'sprites/props/awning_bookstore.png', overhead: true, foot: { y: 12 + 96 - 8 } },
    awningSandwich:  { image: 'sprites/props/awning_sandwich.png',  overhead: true, foot: { y: 14 + 96 - 11 } },
    awningStats:     { image: 'sprites/props/awning_stats.png',     overhead: true, foot: { y: 12 + 96 - 8 } },
    // The Customs House flag on its pole. The flag is its own prop, its hoist at the pole's (x 4, y
    // 6), based just behind the pole. (The birds are critters: params.CRITTERS)
    flagpole:        { image: 'sprites/props/flagpole.png', footprint: { w: 16, h: 8 } },
    flagUs:          { image: 'sprites/props/flag_us_loop.png', loop: { frames: 6, fps: 6 }, foot: { x: 0, y: 154 + 1 } },
    // ── New assets B: the waterfront and edges ───────────────────────────────────────────────
    lifeRing:        { image: 'sprites/props/life_ring.png',        footprint: { w: 24, h: 10 } },
    coinBinoculars:  { image: 'sprites/props/coin_binoculars.png',  footprint: { w: 24, h: 10 } },
    interpretivePlaque:{ image: 'sprites/props/interpretive_plaque.png', footprint: { w: 48, h: 10 } },
    espressoCart:    { image: 'sprites/props/espresso_cart_loop.png', loop: { frames: 6, fps: 6 }, footprint: { w: 76, h: 16 } },   // steam off the group head
    mooringCleat:    { image: 'sprites/props/mooring_cleat.png' },
    logBoom:         { image: 'sprites/props/log_boom_loop.png', loop: { frames: 4, fps: 2 }, foot: { y: 27 } },   // bobbing 0/1/2/1 px below the still's line
    navBuoy:         { image: 'sprites/props/nav_buoy_loop.png', loop: { frames: 4, fps: 2 } },
    skiff:           { image: 'sprites/props/skiff_loop.png',    loop: { frames: 4, fps: 2 } },
    kayak:           { image: 'sprites/props/kayak.png', foot: { y: 15 + 7 } },   // based just past its float, lying on it
    brambleA:        { image: 'sprites/props/bramble_a.png', seasons: ['winter', 'summer', 'snow'] },
    brambleB:        { image: 'sprites/props/bramble_b.png', seasons: ['winter', 'summer', 'snow'] },
    nurseLog:        { image: 'sprites/props/nurse_log.png' },
    nurseLogSeedlings: { image: 'sprites/props/nurse_log_v2.png' },   // shorter, three hemlocks on it: its own type
    mushrooms:       { image: 'sprites/props/mushrooms.png' },
    mossyBoulder:    { image: 'sprites/props/mossy_boulder.png',    footprint: { w: 56, h: 16 } },
    garbageCart:     { image: 'sprites/props/garbage_cart.png', variants: 4,     footprint: { w: 28, h: 10 } },
    recyclingCart:   { image: 'sprites/props/recycling_cart.png', variants: 4,   footprint: { w: 28, h: 10 } },
    hedgeClipped:    { image: 'sprites/props/hedge_clipped.png',    footprint: { w: 108, h: 12 } },
    hedgeLaurel:     { image: 'sprites/props/hedge_laurel.png',     footprint: { w: 116, h: 12 } },
    utilityPole:     { image: 'sprites/props/utility_pole.png', variants: 5,     footprint: { w: 16, h: 8 } },
    clusterMailbox:  { image: 'sprites/props/cluster_mailbox.png',  footprint: { w: 48, h: 12 } },
    raisedBed:       { image: 'sprites/props/raised_bed.png',       footprint: { w: 100, h: 24 }, seasons: ['winter', 'spring'] },
    entranceSign:    { image: 'sprites/props/entrance_sign.png',    footprint: { w: 256, h: 16 } },   // "Wonderwood University"
    wMonument:       { image: 'sprites/props/uw_monument.png',      footprint: { w: 128, h: 16 },   // the big W: 2 cells wide, 1 deep
                       lit: { when: 'dark', light: 'UPLIGHT' } },   // two uplights in the lawn wash its face
    signpost:        { image: 'sprites/props/signpost.png',         footprint: { w: 12, h: 8 } },
    railSign:        { image: 'sprites/props/rail_crossbuck.png',   footprint: { w: 12, h: 8 } },   // "look both ways"
    trafficCone:     { image: 'sprites/props/traffic_cone.png',     footprint: { w: 20, h: 8 } },
    sawhorse:        { image: 'sprites/props/sawhorse.png',         footprint: { w: 76, h: 10 } },
    // Wall decals on a front's piers, at eye height (design/buildings-outside.md §1): their middles
    // about 45 art px over the wall's base, on the building's front line
    wheatpastePosters: { image: 'sprites/props/wheatpaste_posters.png', foot: { y: 27 + 31 } },
    wallTags:          { image: 'sprites/props/tags.png',               foot: { y: 32 + 29 } },

    // ── New assets C: the rooms ─────────────────────────────────────────────────────────────
    backBar:         { image: 'sprites/props/back_bar.png' },   // on the back wall behind the bar
    posterPeriodicTable: { image: 'sprites/props/poster_periodic_table.png', ...hangOn(32, 20) },   // spare until CHEM
    // The Writing Center's own (lists.md §2.1, room 7): the dictionary on its stand in the west
    // shelf's place (narrower, so the corner opens), the tea cart, Casey's ASL poster, the
    // literary magazine's rack
    dictionaryStand: { image: 'sprites/props/dictionary_stand.png', footprint: { w: 40, h: 12 } },
    teaCart:         { image: 'sprites/props/tea_cart.png',         footprint: { w: 44, h: 12 } },
    posterAsl:       { image: 'sprites/props/poster_asl.png',       ...hangOn(38, 22) },
    litmagRack:      { image: 'sprites/props/litmag_rack.png',      ...hangOn(33, 22) },
    // The Physics Lab's (room 8): the chalkboard in the whiteboard's place, the apparatus case in the
    // back-wall shelf's
    chalkboard:      { image: 'sprites/props/chalkboard.png' },
    apparatusCase:   { image: 'sprites/props/apparatus_case.png',   footprint: { w: 80, h: 16 } },
    // The Bio Lab's (room 9): Maria's salmon-fry tank in the aquarium's place, the life-cycle poster
    // in the periodic table's, the specimen jars in the back-wall shelf's, the waders by the back door
    fryTank:         { image: 'sprites/props/fry_tank_loop.png', loop: { frames: 8, fps: 6 }, footprint: { w: 64, h: 16 } },
    posterSalmonCycle: { image: 'sprites/props/poster_salmon_cycle.png', ...hangOn(34, 20) },
    specimenShelf:   { image: 'sprites/props/specimen_shelf.png',   footprint: { w: 80, h: 16 } },
    waders:          { image: 'sprites/props/waders.png',           ...hangOn(43, 16) },
    posterEmSpectrum:    { image: 'sprites/props/poster_em_spectrum.png',    ...hangOn(32, 20) },
    // The CS Lab's own furniture: a laminate table under each CRT, low chairs that leave the screens
    // in view, and the hardware bench at its lab-bench station
    // (`off`, its screen dark: while the lab is closed, `powered`, Lighting)
    csStation:       { image: 'sprites/props/cs_station.png', variants: 11, named: true, footprint: { w: 64, h: 12 },
                       states: { off: 'sprites/props/cs_station_off.png' },
                       // taped over its screen while it's broken (a computer fault: Lighting dresses it)
                       overlays: { outOfOrder: { image: 'sprites/props/cs_station_out_of_order.png', frames: 1, fps: 1 } },
                       lit: { when: 'room', masks: ['glow'], powered: true }, keyboard: true },   // each desk's screen and clutter its own
    csWhiteboard:    { image: 'sprites/props/whiteboard_code.png' },
    // The CS Lab's own (the lead's 12-26 notes): the minicomputer kept as a curio, the HELLO, WORLD
    // banner hung above the whiteboard, the cable runs on the floor, the beanbag, the pizza box and
    // the crate of old keyboards
    minicomputer:    { image: 'sprites/props/minicomputer.png', footprint: { w: 60, h: 16 } },
    csBanner:        { image: 'sprites/props/cs_banner.png', ...hangOn(13, 34) },
    csCableRuns:     { image: 'sprites/props/cs_cable_runs.png', decal: true, foot: { y: 0 } },
    beanbag:         { image: 'sprites/props/beanbag.png', footprint: { w: 48, h: 12 } },
    pizzaBox:        { image: 'sprites/props/pizza_boxes.png', footprint: { w: 44, h: 12 } },
    keyboardCrate:   { image: 'sprites/props/keyboard_crate.png', footprint: { w: 44, h: 12 } },
    csChair:         { image: 'sprites/props/cs_task_chair.png', variants: 3, named: true, seat: true, sit: 'Chair' },
    csBench:         { image: 'sprites/props/cs_hardware_bench.png', footprint: { w: 132, h: 12 } },
    posterNetworkMap:{ image: 'sprites/props/poster_network_map.png', ...hangOn(21, 20) },
    signY2kReady:    { image: 'sprites/props/sign_y2k_ready.png', ...hangOn(24, 20) },
    takeANumber:     { image: 'sprites/props/take_a_number.png', footprint: { w: 16, h: 8 } },
    signNowServing:  { image: 'sprites/props/sign_now_serving.png', ...hangOn(16, 34) },   // high, over the counter
    bookReturn:      { image: 'sprites/props/book_return.png',   foot: { y: 26 + 4 } },       // on the front band
    diplomaBlack:    { image: 'sprites/props/diploma_black.png', ...hangOn(16, 30) },
    diplomaWood:     { image: 'sprites/props/diploma_wood.png',  ...hangOn(16, 30) },
    lavaLamp:        { image: 'sprites/props/lava_lamp_loop.png', loop: { frames: 4, fps: 2 }, foot: { y: 20 + 22 },   // on a desk top
                       lit: { when: 'room', light: 'SMALL', masks: ['glow'] } },

    // Parked cars, rear view, nose-in
    carWagon:        { image: 'sprites/props/car_wagon.png', variants: 3,     footprint: { w: 100, h: 40 } },
    carHatchback:    { image: 'sprites/props/car_hatchback.png', variants: 3, footprint: { w: 100, h: 40 } },
    carPickup:       { image: 'sprites/props/car_pickup.png', variants: 3,    footprint: { w: 104, h: 40 } },
    carSedan:        { image: 'sprites/props/car_sedan.png', variants: 3,     footprint: { w: 108, h: 40 } },
    carPassengerVan: { image: 'sprites/props/car_passenger_van.png', footprint: { w: 104, h: 40 } },
    carBoxVan:       { image: 'sprites/props/car_box_van.png',   footprint: { w: 90, h: 40 } },
    carSuv:          { image: 'sprites/props/car_suv.png',       footprint: { w: 86, h: 40 } },

    aquarium:          { image: 'sprites/props/aquarium_loop.png', loop: { frames: 8, fps: 6 },           footprint: { w: 64, h: 16 } },
    eyewashStation:    { image: 'sprites/props/eyewash_station.png',    footprint: { w: 32, h: 12 } },
    rollingWhiteboard: { image: 'sprites/props/rolling_whiteboard.png', footprint: { w: 64, h: 12 } },
    islandBookshelf:   { image: 'sprites/props/island_bookshelf.png',   footprint: { w: 100, h: 16 } },
    cardSpinner:       { image: 'sprites/props/card_spinner.png',       footprint: { w: 24, h: 12 } },
    roundRug:          { image: 'sprites/props/round_rug.png', variants: 5, named: true, foot: { y: 0 } },

    // Audit art (design/quality-audit.md). The faculty houses' wooden double bed is seen from
    // above, its ground point mid-length like the dorm bed's; then each resident's own things
    // (#5), wall pieces hung like the poster
    bedDouble:         { image: 'sprites/props/bed_double.png', variants: 7, named: true, foot: { y: 26 }, footprint: { w: 60, h: 48 } },
    // an experiment on each variant: v2 a cart on a ramp, v3 a pendulum, v4 coils and a meter
    labBenchPhysics:   { image: 'sprites/props/lab_bench_physics.png', variants: 4, named: true, footprint: { w: 132, h: 12 } },
    doormat:           { image: 'sprites/props/doormat.png', variants: 5, named: true, foot: { y: 0 } },
    crtManuals:        { image: 'sprites/props/crt_manuals.png',      footprint: { w: 44, h: 12 } },
    telescope:         { image: 'sprites/props/telescope.png',        footprint: { w: 40, h: 12 } },
    framedEquation:    { image: 'sprites/props/framed_equation.png',  ...hangOn(24, 28) },
    loom:              { image: 'sprites/props/loom.png',             footprint: { w: 64, h: 16 } },
    bandPosterA:       { image: 'sprites/props/band_poster_a.png',    ...hangOn(34, 20) },
    bandPosterB:       { image: 'sprites/props/band_poster_b.png',    ...hangOn(34, 20) },
    bicycle:           { image: 'sprites/props/bicycle.png',          footprint: { w: 120, h: 12 } },
    picnicCooler:      { image: 'sprites/props/cooler.png',           footprint: { w: 52, h: 12 } },
    whiteboardModel:   { image: 'sprites/props/whiteboard_model.png', footprint: { w: 120, h: 12 } },
    typewriterTable:   { image: 'sprites/props/typewriter_table.png', footprint: { w: 60, h: 12 } },
    phoneTable:        { image: 'sprites/props/phone_table.png',      footprint: { w: 60, h: 12 } },   // the typewriter table, bare
    ttyPhone:          { image: 'sprites/props/tty_phone.png',        foot: { y: 42 } },               // on the phone table's top, placed at its x and y
    uprightPiano:      { image: 'sprites/props/upright_piano.png',    footprint: { w: 88, h: 12 } },   // on the wall's base, as a TV
    rodRack:           { image: 'sprites/props/rod_rack.png',         ...hangOn(31, 28) },
    indexCardBoard:    { image: 'sprites/props/index_card_board.png', ...hangOn(36, 12) },
    luggageCart:       { image: 'sprites/props/luggage_cart.png',     footprint: { w: 48, h: 12 } },
    monitorCans:       { image: 'sprites/props/monitor_cans.png',     footprint: { w: 60, h: 12 } },
    seedcapRack:       { image: 'sprites/props/seedcap_rack.png',     ...hangOn(28, 30) },
    statsBooks:        { image: 'sprites/props/stats_books.png', variants: 2, named: true, footprint: { w: 44, h: 12 } },   // v2 Stats's binders
    fieldBoots:        { image: 'sprites/props/field_boots.png',      footprint: { w: 52, h: 10 } },
    easel:             { image: 'sprites/props/easel.png',            footprint: { w: 44, h: 12 } },
    chessTable:        { image: 'sprites/props/chess_table.png',      footprint: { w: 60, h: 16 } },
    homeComputerDesk:  { image: 'sprites/props/home_computer_desk.png', footprint: { w: 112, h: 12 } },   // Marriott's, on the wall's base
    woodStove:         { image: 'sprites/props/wood_stove_loop.png',  loop: { frames: 4, fps: 6 }, footprint: { w: 48, h: 12 }, lit: { when: 'room', masks: ['glow'] } },   // Ruth's: its fire while she's home
    pcOnCrates:        { image: 'sprites/props/pc_on_crates.png',     footprint: { w: 40, h: 12 } },   // Sam's
    bookPiles:         { image: 'sprites/props/book_piles.png' },                                       // Ruth's, on the floor
    lpStack:           { image: 'sprites/props/lp_stack.png' },                                         // Chebib's, leaning on the armchair
    newspaperStack:    { image: 'sprites/props/newspaper_stack.png' },                                  // Okafor's
    // The flats' and Dani's (lists.md §2.4, the second pass)
    grainCalendar:     { image: 'sprites/props/grain_calendar.png',   ...hangOn(36, 20) },   // Travis's, on the wall poster's canvas
    watershedMap:      { image: 'sprites/props/watershed_map.png',    ...hangOn(36, 20) },   // Maria's
    // Casey's: frame 0 dark, frame 1 lit for the doorbell to flash (nothing rings it yet)
    doorbellLight:     { image: 'sprites/props/doorbell_light.png', loop: { frames: 2, fps: 0 }, ...hangOn(29, 20), lit: { when: 'room', masks: ['glow'] } },
    shortwaveRadio:    { image: 'sprites/props/shortwave_radio.png',  foot: { y: 42 }, lit: { when: 'room', masks: ['glow'] } },   // Dmitri's, on his desk: the dial
    mokaGrinder:       { image: 'sprites/props/moka_grinder.png',     foot: { y: 40 } },     // Dmitri's, on the mini-fridge, placed at its x and y
    hangingPothos:     { image: 'sprites/props/hanging_pothos.png',   ...hangOn(55, 13), inWindow: true },   // Dani's, hung in her window
    spoolTable:        { image: 'sprites/props/cable_spool_table.png', footprint: { w: 48, h: 12 } },   // Apt A's coffee table
    caseyManuscript:   { image: 'sprites/props/casey_manuscript.png', decal: true },         // her book in chapter piles on the floor
    fieldPack:         { image: 'sprites/props/field_pack.png',       footprint: { w: 40, h: 12 } },   // Maria's, inside the door
    shoeRack:          { image: 'sprites/props/shoe_rack.png',        footprint: { w: 40, h: 12 } },   // Dmitri's, at the bed's foot
    washingLine:       { image: 'sprites/props/washing_line_loop.png', loop: { frames: 8, fps: 6 } },   // the flats' yard: the clothes swing
};

// The tree standing in a tree cell, picked by cellHash (bits apart from the grass mirror's)
// from the first of level.treeZones that holds the cell, else from TREE_TYPES, and drawn as its
// place in the stand allows (TREE_GROWTH). Where no tree fits, a shrub from SHRUB_TYPES (listed by
// weight: a rhododendron half as often as the others)
const TREE_TYPES = ['fir', 'fir', 'tallFir', 'maple'];
const SHRUB_TYPES = ['swordFern', 'swordFern', 'salal', 'salal', 'rhododendron'];

// How a tree grows where it stands (lists.md §3). A tree cell's classes, most particular first
// (treeStands): `zone` in a tree zone (exempt: its trees hashed among the zone's drawings); deep
// (params.TREES.DEEP steps or more to the nearest cell that isn't tree, or on or against the
// map's border, where the woods go on) is `old`, and in Larch Hill also `woods`, with a stand's
// rare `snag` and `bigleaf` cells (and a cell level.treeGround names a snag, wherever it is); one in is `mature`; an edge is `young` facing a path, a lawn, a
// street or a lot, `lean` facing the water, the Bluff's drop or a neighbour's yard (and in the
// strips between the houses), either by hash facing only buildings, and `seeded` in a yard or by
// a lot, where maples seed themselves in. Per type, each class's drawings ('type' or 'type v'):
// the first class the type lists, else its base
const TREE_GROWTH = {
    fir:     { zone: ['fir 1', 'fir 2', 'fir 3', 'fir 4'], snag: ['tallFir 3'], young: ['firSapling', 'fir 2'], lean: ['fir 3'],
               mature: ['fir 1', 'fir 4'], old: ['fir 1', 'fir 4'] },
    tallFir: { zone: ['tallFir 1', 'tallFir 2'], snag: ['tallFir 3'], old: ['tallFir 1', 'tallFir 2'] },
    maple:   { zone: ['maple 1', 'maple 2', 'maple 3'], bigleaf: ['maple 3'], seeded: ['maple 2'], young: ['maple 1', 'maple 2'] },
};

// The tree zone a cell is in: the first of level.treeZones that holds it, else undefined
const treeZone = (level, c, r) => level.treeZones.find(z => c >= z.c && c < z.c + z.w && r >= z.r && r < z.r + z.h);

// A level's stands: per tree cell (`c,r`), { depth, classes, lean } — lean the side an edge is open
// to (1 east, -1 west, 0 neither or both) — and the stands' rare cells. A stand is a run of tree
// cells joined side to side, the map's border apart (it joins everything)
function treeStands(level) {
    const T = params.TILES, P = params.TREES, tiles = level.tiles, H = tiles.length, W = tiles[0].length;
    const ground = level.treeGround || { larch: [-1, -1], yards: [-1, -1], bluff: [-1, -1], lots: [] };
    const named = new Set((ground.snags || []).map(([c, r]) => `${c},${r}`));
    const tree = (c, r) => tiles[r] && tiles[r][c] === T.TREE;
    const border = (c, r) => c <= 1 || r <= 1 || c >= W - 2 || r >= H - 2;
    const rows = ([a, b], r) => r >= a && r <= b;
    const inLot = (c, r) => ground.lots.some(l => c >= l.c && c < l.c + l.w && r >= l.r && r < l.r + l.h);
    const WAYS = [T.PATH, T.PAVERS, T.STAIR, T.GRAVEL, T.ASPHALT, T.RAIL];
    // depth: steps to the nearest cell that isn't tree
    const depth = tiles.map(row => row.map(t => t === T.TREE ? Infinity : 0)), queue = [];
    tiles.forEach((row, r) => row.forEach((t, c) => { if (t !== T.TREE) queue.push([c, r]); }));
    for (let i = 0; i < queue.length; i++) {
        const [c, r] = queue[i];
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const cc = c + dc, rr = r + dr;
            if (tree(cc, rr) && depth[rr][cc] > depth[r][c] + 1) { depth[rr][cc] = depth[r][c] + 1; queue.push([cc, rr]); }
        }
    }
    // the stands, the border's cells apart
    const stand = tiles.map(row => row.map(() => -1));
    let stands = 0;
    tiles.forEach((row, r) => row.forEach((t, c) => {
        if (!tree(c, r) || stand[r][c] >= 0 || c === 0 || r === 0 || c === W - 1 || r === H - 1) return;
        const todo = [[c, r]]; stand[r][c] = stands;
        while (todo.length) {
            const [x, y] = todo.pop();
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const xx = x + dx, yy = y + dy;
                if (tree(xx, yy) && stand[yy][xx] < 0 && xx > 0 && yy > 0 && xx < W - 1 && yy < H - 1) { stand[yy][xx] = stands; todo.push([xx, yy]); }
            }
        }
        stands++;
    }));
    const deep = (c, r) => depth[r][c] >= P.DEEP || border(c, r);
    const larch = (c, r) => rows(ground.larch, r);
    const nearWay = (c, r, d) => { for (let y = r - d; y <= r + d; y++) for (let x = c - d; x <= c + d; x++) if (tiles[y] && WAYS.includes(tiles[y][x])) return true; return false; };
    // a stand's rare cells (or, `across`, all Larch Hill's together): of its deep Larch Hill cells
    // whose hashed type is `type` (and clear of the ways), one in `every` (at least one, at most
    // `most`), the lowest hashes
    const rare = (type, { every, most, clear = 0, across = false }) => {
        const by = new Map();
        tiles.forEach((row, r) => row.forEach((t, c) => {
            if (stand[r][c] < 0 || !deep(c, r) || !larch(c, r) || treeZone(level, c, r)) return;
            if (TREE_TYPES[(cellHash(c, r) >>> 8) % TREE_TYPES.length] !== type || (clear && nearWay(c, r, clear))) return;
            const key = across ? 0 : stand[r][c];
            if (!by.has(key)) by.set(key, []);
            by.get(key).push([c, r]);
        }));
        const picked = new Set();
        for (const cells of by.values()) {
            cells.sort((a, b) => cellHash(...a) - cellHash(...b));
            cells.slice(0, Math.min(most, Math.ceil(cells.length / every))).forEach(([c, r]) => picked.add(`${c},${r}`));
        }
        return picked;
    };
    const snags = rare('tallFir', P.SNAG), bigleaves = rare('maple', P.BIGLEAF);
    // what an edge faces, most telling first
    const faces = (c, r) => {
        const open = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dc, dr]) => [c + dc, r + dr, dr]).filter(([x, y]) => tiles[y] && tiles[y][x] !== undefined && !tree(x, y));
        const tile = ([x, y]) => tiles[y][x];
        if (open.some(n => [T.WATER, T.SEAWALL, T.SEAWALL_SIDE].includes(tile(n)))) return 'water';
        if (rows(ground.bluff, r) && open.some(([, , dr]) => dr === 1)) return 'drop';
        if (rows(ground.yards, r) || open.some(([x, y]) => rows(ground.yards, y) && tile([x, y]) === T.GRASS)) return 'yard';
        if (open.some(([x, y]) => inLot(x, y))) return 'lot';
        if (open.some(n => tile(n) === T.GRASS || WAYS.includes(tile(n)))) return 'open';
        return 'wall';
    };
    const cells = new Map();
    tiles.forEach((row, r) => row.forEach((t, c) => {
        if (t !== T.TREE) return;
        const key = `${c},${r}`, open = d => !tree(c + d, r) && tiles[r][c + d] !== undefined;
        const lean = open(1) === open(-1) ? 0 : open(1) ? 1 : -1;
        let classes;
        if (treeZone(level, c, r)) classes = ['zone'];
        else if (deep(c, r)) classes = [...(snags.has(key) ? ['snag'] : []), ...(bigleaves.has(key) ? ['bigleaf'] : []), ...(larch(c, r) ? ['woods'] : []), 'old'];
        else if (depth[r][c] > 1) classes = ['mature'];
        else {
            const face = faces(c, r);
            const side = { water: 'lean', drop: 'lean', yard: 'lean', lot: 'young', open: 'young' }[face] || ((cellHash(c, r) >>> 24) & 1 ? 'young' : 'lean');
            classes = [...(face === 'yard' || face === 'lot' ? ['seeded'] : []), side];
        }
        if (named.has(key) && !classes.includes('snag')) classes = ['snag', ...classes];
        cells.set(key, { depth: depth[r][c], classes, lean, stand: stand[r][c] });
    }));
    return cells;
}

// The drawing a tree of `type` gets in a cell with `classes`: { type, among } — the type it draws
// as and the variants it's hashed among — from the first class its TREE_GROWTH lists, else its base.
// A class of drawings of more than one type takes one type, by hash
function treeDrawing(type, classes, c, r) {
    const growth = TREE_GROWTH[type] || {}, cls = classes.find(k => growth[k]);
    if (!cls) return { type, among: [1] };
    const drawings = growth[cls].map(d => { const [t, v] = d.split(' '); return { type: t, variant: +(v || 1) }; });
    const types = [...new Set(drawings.map(d => d.type))], pick = types[(cellHash(c, r) >>> 16) % types.length];
    return { type: pick, among: drawings.filter(d => d.type === pick).map(d => d.variant) };
}

// Every prop on a level as { type, part, box, solid }: a tree standing in each tree cell (the
// cell itself blocks, as before), the understorey in front of the edge firs, plus the placements
// in level.props ({ type, x, y } = base point, or { type, station } for a station's prop), one per
// part for a prop with parts.
// No tree covers a room (ART.md §5): a tree cell takes the first of its types, from the hashed
// one on, whose drawn sprite stays clear of every building's floor in each drawing its place
// allows (a stand's trees stand off-grid and leave gaps; see below). Failing that it takes a shrub,
// nudged up to 4 px off the grid so a run doesn't read as a hedge, but one such cell in five is
// left bare, its ground showing among the shrubs
function levelProps(level) {
    const ts = level.tileSize;
    const floors = level.buildings.map(b =>
        ({ x: (b.col + 1) * ts, y: (b.row + 1) * ts, w: (b.width - 2) * ts, h: (b.height - 2) * ts }));
    // clear of every floor in each variant it may get (`among`; a variant may be larger), whichever it gets
    const clear = (type, box, clipY, among = propArts(type).map((_, i) => i + 1)) => among.every(v => {
        const drawn = spriteBox({ position: box, drawWidth: box.w, drawHeight: box.h, sprite: propSprite(type, undefined, [], v), clipY });
        return !floors.some(f => boxesOverlap(drawn, f));
    });
    const stands = treeStands(level), props = [];
    const twos = new Set();   // the cells a maple v2 stands in
    level.tiles.forEach((row, r) => row.forEach((tile, c) => {
        if (tile !== params.TILES.TREE) return;
        const zone  = treeZone(level, c, r);
        const types = zone ? zone.types : TREE_TYPES;
        const first = (cellHash(c, r) >>> 8) % types.length;
        // The top edge's trees stand a row lower, cut off at the foot of the map's top row, so
        // the edge shows their crowns rather than their trunks (audit #10)
        const sink  = r === 0 ? ts : 0, clipY = sink ? ts : undefined;
        const box   = { x: c * ts, y: r * ts + sink, w: ts, h: ts };
        const h = cellHash(c, r);
        // A zone that's a stand of trees (`stand`) reads as one, not a grid: each tree stands off
        // its cell's centre, and some cells are gaps showing ground, more at its edges than inside
        if (zone && zone.stand) {
            const edge = c === zone.c || r === zone.r || c === zone.c + zone.w - 1 || r === zone.r + zone.h - 1;
            if ((h >>> 20) % (edge ? 3 : 8) === 0) return;
            box.x += cellHash(c, r + 101) % 29 - 14;
            box.y += cellHash(c + 101, r) % 21 - 10;
        }
        if (zone && zone.dx) box.x += zone.dx;   // a zone's trees can stand off their cells' centres
        const { classes, lean } = stands.get(`${c},${r}`);
        let tree = types.map((_, i) => treeDrawing(types[(first + i) % types.length], classes, c, r))
                        .find(d => clear(d.type, box, clipY, d.among));
        // maple v2 is one drawing, mirrored at most, so never two within a crown's width
        // (params.TREES.SEEDED). A young maple (v1 or v2) takes its variant here, by hash, v1 near
        // another v2 (left to withVariants, neighbours alternate 1, 2, 1 and the v2s stand two
        // apart); a seeded one (v2 alone) near another is fir v2, a sapling or a gap, by hash
        if (tree && tree.type === 'maple' && tree.among.includes(2)) {
            const near = cellNear(twos, c, r, params.TREES.SEEDED.cols, params.TREES.SEEDED.rows);
            if (tree.among.length > 1) tree = { ...tree, among: [near ? 1 : tree.among[(h >>> 10) % tree.among.length]] };
            else if (near) {
                const other = [{ type: 'fir', among: [2] }, { type: 'firSapling', among: [1] }, null][(h >>> 6) % 3];
                return other && clear(other.type, box, clipY, other.among) ? props.push({ ...other, box, solid: false, clipY, lean, cell: [c, r] }) : undefined;
            }
            if (tree.among[0] === 2) twos.add(`${c},${r}`);
        }
        if (tree) return props.push({ ...tree, box, solid: false, clipY, lean, cell: [c, r] });
        if ((h >>> 4) % 5 === 0) return;
        const nudged = { ...box, x: box.x + (h >>> 12) % 9 - 4, y: box.y + (h >>> 16) % 9 - 4 };
        const shrub  = hashPick(SHRUB_TYPES, c, r);
        if (clear(shrub, nudged)) props.push({ type: shrub, box: nudged, solid: false });
    }));
    const placed = placedProps(level, level.props);
    const all = withVariants(level, [...props, ...understorey(level, props, placed, stands), ...placed]);
    // a leaning drawing leans toward its edge's open side, else by hash; a mirroring one, by hash
    return all.map(p => {
        if (p.cell && (PROP_TYPES[p.type].mirrors || []).includes(p.variant)) return (cellHash(...p.cell) >>> 27) & 1 ? { ...p, flip: true } : p;
        if (p.variant !== PROP_TYPES[p.type].leans) return p;
        const west = p.lean ? p.lean < 0 : (cellHash(...p.cell) >>> 28) & 1;
        return west ? { ...p, flip: true } : p;
    });
}

// The understorey at the edge firs' feet (lists.md §3; params.TREES.UNDERSTOREY): on one in
// `every` of the grass cells just south, east or west of a fir at an edge of its stand, by hash, a
// plant at the fir's foot: in front of it, below its foot; beside it, just above. Never north of
// one, where its crown would hide it, never on a lane (a grass cell shut in on two opposite sides,
// a way through) or within a cell of a placed prop; plants may clump. By light: `shade` beside the
// fir (it takes the sun half the day) or where a solid tile (a tree, a wall) stands within `shadow`
// cells south of the cell, else `sun`: the ferns flank the trunks, the salal stands out front. Not
// solid, so no route changes
function understorey(level, trees, placed, stands) {
    const ts = level.tileSize, T = params.TILES, U = params.TREES.UNDERSTOREY, tiles = level.tiles;
    const shut = (c, r) => !tiles[r] || tiles[r][c] === undefined || !level.passableTiles.includes(tiles[r][c]) || tiles[r][c] === T.FLOOR || tiles[r][c] === T.DOOR;
    const lane = (c, r) => (shut(c, r - 1) && shut(c, r + 1)) || (shut(c - 1, r) && shut(c + 1, r));
    const solid = (c, r) => tiles[r] && tiles[r][c] !== undefined && (tiles[r][c] === T.TREE || !level.passableTiles.includes(tiles[r][c]));
    const shaded = (c, r) => Array.from({ length: U.shadow }, (_, k) => solid(c, r + 1 + k)).some(Boolean);
    const bases = placed.map(p => ({ x: p.box.x + p.box.w / 2, y: p.box.y + p.box.h }));
    const firs = ['fir', 'firSapling', 'tallFir'], plants = [];
    const edge = trees.filter(p => firs.includes(p.type) && stands.get(`${p.cell[0]},${p.cell[1]}`).depth === 1);
    const edgeAt = new Set(edge.map(p => `${p.cell}`)), flanked = (c, r) => edgeAt.has(`${c - 1},${r}`) || edgeAt.has(`${c + 1},${r}`);
    for (const p of edge) {
        const [c, r] = p.cell, foot = c * ts + ts / 2, beside = (r + 1) * ts - 4;
        // its base in the grass cell: in front, below the fir's foot (dy 1, down); beside it, just above (-1)
        for (const [cc, rr, x0, y0, dy] of [[c, r + 1, foot, (r + 1) * ts + 10, 1], [c - 1, r, c * ts - 16, beside, -1], [c + 1, r, (c + 1) * ts + 16, beside, -1]]) {
            const h = cellHash(cc, rr + 1);
            if (!tiles[rr] || tiles[rr][cc] !== T.GRASS || h % U.every || lane(cc, rr)) continue;
            const x = x0 + (h >>> 8) % (2 * U.jitter + 1) - U.jitter, y = y0 + dy * ((h >>> 16) % U.jitter);
            if (bases.some(b => Math.abs(b.x - x) < ts && Math.abs(b.y - y) < ts) || plants.some(b => b.cell === `${cc},${rr}`)) continue;
            const list = flanked(cc, rr) || shaded(cc, rr) ? U.shade : U.sun;
            plants.push({ type: list[(h >>> 24) % list.length], x, y, cell: `${cc},${rr}` });
        }
    }
    return placedProps(level, plants.map(({ cell, ...p }) => p));
}

// A type's entry as variant v draws it (variant 1: the type's own): the same entry with the
// variant's image, so its looks (seasonalImage), masks (maskImage), loop and states follow the
// variant (a state drawn on the base's name, library_stacks_gap.png, is the variant's on its name,
// library_stacks_v2_gap.png), and its own foot where the type lists them (`feet`). Its `top`
// (a type's with `top`): the same, its image the variant's `_top` sibling (topArt)
function propArt(type, variant = 1, top = false) {
    const def = PROP_TYPES[type];
    if (top) return topArt(propArt(type, variant));
    if (variant === 1) return def.feet ? { ...def, foot: def.feet[0] } : def;
    const stem = path => path.replace(/\.png$/, ''), from = stem(def.image), to = `${from}_v${variant}`;
    const states = def.states && Object.fromEntries(Object.entries(def.states).map(([k, s]) =>
        [k, typeof s === 'string' ? s.replace(from, to) : { ...s, image: s.image.replace(from, to) }]));
    const art = { ...def, image: `${to}.png`, ...(states ? { states } : {}) };
    return def.feet ? { ...art, foot: def.feet[variant - 1] } : art;
}

// An entry's top, drawn apart over whoever sits at it (`top`): the entry with its image's `_top`
// sibling (cafe_table_v2.png → cafe_table_v2_top.png), its looks after that, and no states
const topArt = art => ({ ...art, image: maskImage(art, 'top'), states: undefined, overlays: undefined });

// Every variant's entry of a type, variant 1 first
const propArts = type => Array.from({ length: PROP_TYPES[type].variants || 1 }, (_, i) => propArt(type, i + 1));

// Props ({ type, box, … }) with their variants: a placement's own (`variant`, 1 to the type's
// `variants`), else one picked by cellHash of its base cell from those its place allows (`among`,
// a tree's; else all of them), stepping on past any variant a
// neighbour of its type already has (base points within PROP_VARIANT_NEAR, earlier in the list)
// while another is free; a `named` type's is never picked, so an unnamed one is the base. The
// parts of one placement share its box, and so its variant
function withVariants(level, props) {
    const ts = level.tileSize, near = params.PROP_VARIANT_NEAR, picked = [], byBox = new Map();
    return props.map(p => {
        const n = PROP_TYPES[p.type].variants || 1;
        if (p.variant !== undefined && !(Number.isInteger(p.variant) && p.variant >= 1 && p.variant <= n))
            throw new Error(`${p.type}: variant ${p.variant}, but it has ${n}`);
        const among = p.among || Array.from({ length: n }, (_, i) => i + 1);
        if (byBox.has(p.box)) return { ...p, variant: byBox.get(p.box) };
        const x = p.box.x + p.box.w / 2, y = p.box.y + p.box.h;
        let variant = p.variant || (PROP_TYPES[p.type].named ? 1 : among[0]);
        if (p.variant === undefined && among.length > 1 && !PROP_TYPES[p.type].named) {
            const taken = picked.filter(q => q.type === p.type && Math.abs(q.x - x) <= near && Math.abs(q.y - y) <= near).map(q => q.variant);
            const first = cellHash(Math.floor(x / ts), Math.floor((y - 1) / ts) + 977) % among.length;
            const free = among.map((_, i) => among[(first + i) % among.length]).find(v => !taken.includes(v));
            variant = free || among[first];
        }
        byBox.set(p.box, variant);
        picked.push({ type: p.type, x, y, variant });
        return { ...p, variant };
    });
}

// Placements ({ type, x, y } = base point, or { type, station } for a station's prop, standing
// behind it) as props, one per part for a prop with parts: the level's own, and the street's
// decals for the season (SeasonSystem). A prop placed by its base point may still name the
// station it serves ({ type, x, y, station }: a book's shelf, a reading table), so the station's
// pointer finds it; a table may name a station for each of its seats instead ({ stations }, in its
// type's `seats` order: the communal table's bench, 71c), each that station's seat (tableSeats)
function placedProps(level, placements) {
    return placements.flatMap(p => {
        const { type, station, stations } = p;
        const { x, y } = p.x === undefined ? stationBase(level, station, PROP_TYPES[type].seat) : p;
        const { w, h } = PROP_TYPES[type].footprint || { w: 0, h: 0 };
        const box = { x: x - w / 2, y: y - h, w, h };
        const parts = PROP_TYPES[type].parts || [undefined];
        return parts.map((part, i) => ({ type, part, box, solid: i === 0 && w > 0 && h > 0, station, stations, variant: p.variant }));
    });
}

// A prop's sprite: its image for the look ([weather, season]; seasonalImage), frame 0 of a loop's
// strip, or one part's columns of it (the bottom h rows). A part keeps the whole image's ground
// point, so the parts stand together on one base point. A season's image keeps its base image's
// canvas, so the sprite's frame and foot hold in every look. Drawn as `variant` (propArt)
function propSprite(type, part, look = [], variant = 1, top = false) {
    const def   = propArt(type, variant, top);
    const image = ASSET_MANAGER.getAsset(seasonalImage(def, look));
    const foot  = def.foot || {};
    const frameW = image.width / (def.loop ? def.loop.frames : 1);
    const { x, w, h } = { x: 0, w: frameW, h: image.height, ...part };
    const y = image.height - h;
    return new Sprite(image, x, y, w, h, (foot.y ?? image.height) - y, (foot.x ?? frameW / 2) - x);
}

// A placed prop's drawn pixels, world px: { type, x0, x1, top, bottom, gx, ground }, its box cut
// to what's opaque in its first frame (mirrored with it), and its ground point (kitWindows); its
// top's with `top` (a type's with one: tableSeats)
const PROP_INK = new Map();
function propInk(spec) {
    const sprite = propSprite(spec.type, spec.part, [], spec.variant, spec.top), s = params.ART_SCALE;
    const b = spriteBox({ position: spec.box, drawWidth: spec.box.w, drawHeight: spec.box.h, sprite, clipY: spec.clipY, flip: spec.flip });
    const key = `${sprite.image.src}|${sprite.frameX},${sprite.frameY},${sprite.frameWidth},${sprite.frameHeight}`;
    if (!PROP_INK.has(key)) {
        const c = document.createElement('canvas'); c.width = sprite.frameWidth; c.height = sprite.frameHeight;
        const x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(sprite.image, sprite.frameX, sprite.frameY, c.width, c.height, 0, 0, c.width, c.height);
        const p = x.getImageData(0, 0, c.width, c.height).data;
        let l = c.width, r = -1, t = c.height, bt = -1;
        for (let y = 0; y < c.height; y++) for (let q = 0; q < c.width; q++) if (p[(y * c.width + q) * 4 + 3]) { l = Math.min(l, q); r = Math.max(r, q); t = Math.min(t, y); bt = Math.max(bt, y); }
        PROP_INK.set(key, { l, r, t, bt, w: c.width });
    }
    const k = PROP_INK.get(key);
    const gx = spec.box.x + spec.box.w / 2, ground = spec.box.y + spec.box.h;
    if (k.r < 0) return { type: spec.type, x0: b.x, x1: b.x, top: b.y, bottom: b.y, gx, ground };
    const [l, r] = spec.flip ? [k.w - 1 - k.r, k.w - 1 - k.l] : [k.l, k.r];
    return { type: spec.type, x0: b.x + l * s, x1: b.x + (r + 1) * s, top: b.y + k.t * s, bottom: Math.min(b.y + b.h, b.y + (k.bt + 1) * s), gx, ground };
}

// Base point of a station's prop: the top edge of the station's cell (behind it), or for a seat
// just inside its bottom edge
function stationBase(level, id, seat) {
    const ts = level.tileSize;
    const s = level.stations.find(s => s.id === id);
    const c = Math.floor(s.x / ts), r = Math.floor(s.y / ts);
    return { x: c * ts + ts / 2, y: seat ? (r + 1) * ts - 8 : r * ts };
}

// Shows a prop in one of its type's `states` (null: its base image, in the game's look): the
// state's image, and for a strip its frames, looped at the prop's own fps and phase
function setPropState(game, prop, state) {
    const art = propArt(prop.propType, prop.variant), s = state && art.states[state];
    const image = !s ? seasonalImage(art, lookOf(game)) : typeof s === 'string' ? s : s.image;
    prop.sprite.image = ASSET_MANAGER.getAsset(image);
    if (prop.loop) prop.loop.frames = s && s.frames || 1;
    if (!prop.loop || prop.loop.frames === 1) prop.sprite.frameX = 0;
}

// Shows an overlay of a prop's type (`overlays`) over it, whatever its state (null: none): a strip
// of `frames` the size of its image, looped at `fps`, drawn untinted as a light is, with its `glow`
// added over its first frame where it's dark (RenderSystem.drawOverlay)
function setPropOverlay(prop, name) {
    const o = name && (PROP_TYPES[prop.propType].overlays || {})[name];
    prop.overlay = o ? { ...o, image: ASSET_MANAGER.getAsset(o.image), glow: o.glow ? ASSET_MANAGER.getAsset(o.glow) : null } : null;
}

// Every image a prop type may draw: its looks' (seasonalImages), its states', its overlays' and its top's
const propImages = def => [...seasonalImages(def), ...Object.values(def.states || {}).map(s => typeof s === 'string' ? s : s.image),
                           ...Object.values(def.overlays || {}).flatMap(o => [o.image, ...(o.glow ? [o.glow] : [])]),
                           ...(def.top ? seasonalImages(topArt(def)) : [])];

// A prop entity: its box is the anchor (base = bottom-centre) and, if solid, its collider. It's
// drawn in the game's look (SeasonSystem redresses it, by its propType, when the look changes)
function createProp(game, { type, part, box, solid, clipY, station, stations, variant = 1, flip }) {
    const entity = {
        removeFromWorld: false,
        drawWidth:  box.w,
        drawHeight: box.h,
        position:   new Position(box.x, box.y),
        sprite:     propSprite(type, part, lookOf(game), variant),
        propType:   type,
        variant,                                                // which of its type's drawings (propArt)
    };
    if (station) entity.station = station;                      // the station it serves (its id)
    if (stations) entity.stations = stations;                   // a station for each of its seats (tableSeats)
    if (flip) entity.flip = true;                               // mirrored: a leaning tree leaning west
    if (clipY !== undefined) entity.clipY = clipY;
    if (solid) entity.collider = new Collider(box.w, box.h);
    const loop = PROP_TYPES[type].loop;
    if (loop) {
        const ts = game.currentLevel.tileSize;
        const c = Math.floor((box.x + box.w / 2) / ts), r = Math.floor((box.y + box.h - 1) / ts);
        // in frames: its cell's own, or (`withTile`) the looping tile's it lies on, in step with it
        const tile = loop.withTile && game.tileLayout[r][c];
        entity.loop = { ...loop, phase: tile && tile.loop ? tile.phase : loop.fps ? (cellHash(c, r) % 1024) / 1024 * loop.frames : 0 };
    }
    if (PROP_TYPES[type].seat) entity.seat = true;              // someone may sit in it (game.seats)
    if (PROP_TYPES[type].sit) entity.sit = PROP_TYPES[type].sit; // a place to sit and read, by name (game.readSeats)
    if (PROP_TYPES[type].hands) entity.hands = PROP_TYPES[type].hands;   // a clock's, drawn from the hour
    if (PROP_TYPES[type].stand) entity.stand = PROP_TYPES[type].stand;   // someone may stand on it (game.stands)
    if (PROP_TYPES[type].decal) entity.decal = true;            // drawn in the ground pass, not sorted
    else if (PROP_TYPES[type].overhead) entity.overhead = true; // drawn over everything sorted
    else game.addEntity(entity);
    return entity;
}

// A prop's top (its type's `top`: topArt), drawn over whoever sits at it so it hides their knees:
// an entity of its own, not solid and not one of game.props (game.tops), on the prop's box and
// mirrored with it, in the game's look (SeasonSystem), lit, tinted, faded and shut in as the prop
// is (RenderSystem). Its ground line is params.TOP_SORT px in front of the prop's and its foot as
// much lower in its image, so it sorts just after the sitters (tableSeats) and lines up on the prop
function createTop(game, prop) {
    const sprite = propSprite(prop.propType, undefined, lookOf(game), prop.variant, true);
    sprite.footY += params.TOP_SORT / params.ART_SCALE;
    const top = {
        removeFromWorld: false,
        drawWidth:  prop.drawWidth,
        drawHeight: prop.drawHeight,
        position:   new Position(prop.position.x, prop.position.y + params.TOP_SORT),
        sprite,
        topOf:      prop,                                       // the prop it's the top of
    };
    if (prop.flip) top.flip = true;
    game.addEntity(top);
    return top;
}
