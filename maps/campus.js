// Campus map — 70 tiles wide × 107 tiles tall (4480 × 6848 px at 64px/tile), layout revision 3.1
// (design/campus-layout.md §6) with the back strips (design/doors.md §3.1, and Level 2's,
// design/campus-layout.md §9.5) and the woods above Larch Hill (§9.4). Setting: late 1990s /
// early 2000s urban campus in Ashwater, Pacific Northwest. Our own fictional university; UWT is
// the reference for look and feel.
//
// ORIENTATION: south (bottom) = the Kittredge Waterway; north (top) = Larch Hill, up the bluff
//
// ─── ROW ZONES ─────────────────────────────────────────────────────────────
//  0       border
//  ── Larch Hill (housing) ──
//  1-2     woods, so the houses' back walls stand inside the map (layout 3.4)
//  3-11    Houses and their yards (set back 0-2 rows), stands of trees between some
//  12-13   Larch Street
//  14-15   the back strip of the condos and apartments
//  16-24   Condos (west), Student Apts (east), set back 0-2 rows
//  25-26   Spruce Street
//  27-28   the back strip of The Ballast and the dorm, the top flight and the trails through it
//  29-35   the woods, the Ballast lot (vacant), The Ballast, the top flight, the dorm
//  36-37   the Bluff: a solid line of trees, crossed by the top flight (rows 27-37) and two trails
//  ── Campus ──
//  38-39   Terminal Street
//  40-41   Academic Level 1's back strip, the Grand Staircase and the outer paths through it
//  42-49   Academic Level 1 — buildings (the east lot a ruin, Health Sciences)
//  50      Level 1 path
//  51-52   Green Walkway 1, the cherry walk on row 52
//  53-54   Academic Level 2's back strip (layout 3.5), the Grand Staircase and the outer paths through it
//  55-62   Academic Level 2 — buildings
//  63      Level 2 path
//  64      the Mill Line (railway)
//  65      Green Walkway 2
//  66-76   Academic Level 3 — buildings; firs on the east lot
//  77-78   Exchange Street (pavers)
//  ── Waterfront ──
//  79-80   the waterfront's back strip, Customs Plaza through it
//  81-87   Bookstore, the old hotel, Customs Plaza, Sandwich Shop, a ruin (Teaching Center)
//  88      Cascade Avenue's north sidewalk
//  89-94   Cascade Avenue
//  95-96   the Esplanade
//  97-106  the Kittredge Waterway, open to the map's edge, behind the seawall (row 97); the
//          Customs quay at rows 97-101 between the boat dock and the tug pier
//
// ─── COLUMN ZONES (campus) ─────────────────────────────────────────────────
//  0       border
//  1-3     West lot
//  4       West outer campus path (a trail up the bluff at rows 27-37)
//  5-30    West academic wing
//  31-38   Grand Staircase (flights cols 33-36, lawn flanks 31-32 & 37-38 with a tree each side, paved landings)
//  39-64   East academic wing
//  65      East outer campus path (trail at rows 27-37)
//  66-68   East lot
//  69      border

// A building's `hours` (design/day-night.md §2.1): when it's open, and its room lit at night, in
// clock hours (6, 6 AM, to 26, 2 AM): `daily`, or `weekdays` and `weekends` (a building without one
// is closed those days). A home's (`residents`) room is lit within them only while someone who
// lives there is home. A building without hours never opens (the Warehouse, the ruins). These are
// the one record of a building's hours: the Sandwich Shop sells within its own (SHOP_CATALOGS)
const HOME_HOURS = {
    'House':        { daily: [6, 23], residents: true },
    'Condo':        { daily: [6, 23], residents: true },
    'Student Apts': { daily: [6, 25], residents: true },   // grad students keep late hours
};

// Larch Hill's homes, each 7 rows deep, facing its street (`street` = the street's first row) and
// set back `setback` rows of yard; widths and setbacks vary so neighbours' fronts don't line up.
// The door is mid-front, with a path from it to the street. The six house kits stay one per house
const LARCH_HILL = [
    { name: 'House',        col:  1, width:  9, setback: 1, street: 12, kit: 'houseSage', finish: 'marriott' },
    { name: 'House',        col: 12, width: 11, setback: 0, street: 12, kit: 'houseRed', finish: 'webb' },
    { name: 'House',        col: 24, width:  9, setback: 2, street: 12, kit: 'houseCream', finish: 'ruth' },
    { name: 'House',        col: 37, width: 11, setback: 2, street: 12, kit: 'houseTeal', finish: 'chebib' },
    { name: 'House',        col: 49, width:  9, setback: 0, street: 12, kit: 'houseButter', finish: 'owen' },
    { name: 'House',        col: 60, width:  9, setback: 1, street: 12, kit: 'houseSlate', finish: 'empty', empty: true },  // ready for faculty housing (GDD §2.15)
    { name: 'Condo',        col:  2, width:  9, setback: 2, street: 25, kit: 'condo', finish: 'nair' },
    { name: 'Condo',        col: 12, width: 10, setback: 0, street: 25, kit: 'condo', finish: 'okafor' },
    { name: 'Condo',        col: 24, width:  9, setback: 1, street: 25, kit: 'condo', finish: 'reyes' },
    { name: 'Student Apts', col: 38, width: 10, setback: 0, street: 25, kit: 'apartments', finish: 'aptA' },
    { name: 'Student Apts', col: 50, width:  9, setback: 2, street: 25, kit: 'apartments', finish: 'aptB' },
    { name: 'Student Apts', col: 60, width:  9, setback: 1, street: 25, kit: 'apartments', finish: 'aptC', beds: 1 },
].map(lot => ({ ...lot, row: lot.street - 7 - lot.setback, height: 7, hours: HOME_HOURS[lot.name] }));

// What each home places (lists.md §2.2), by its finish: the drawing of each named type in it (a
// flat's beds west to east), so no two homes share a sofa, a bed or a kitchen; the mailboxes and
// mats outside them too. The other faculty's desk tops are in the Faculty Offices (FACULTY_DESKS)
const HOME_PIECES = {
    marriott: { sofa: 4,  bedDouble: 2, kitchenCounter: 3, kitchenTable: 1, shelf: 8, floorLamp: 2, rug: 5, mailbox: 2 },
    webb:     { sofa: 3,  bedDouble: 7, kitchenCounter: 2, kitchenTable: 1, shelf: 2, floorLamp: 1, crtTv: 2, rug: 6, armchair: 5 },
    ruth:     { sofa: 6,  bedDouble: 6, kitchenCounter: 1, kitchenTable: 3, shelf: 6, floorLamp: 1, crtTv: 1, rug: 7, mailbox: 3 },
    chebib:   { sofa: 2,  bedDouble: 4, kitchenCounter: 4, kitchenTable: 4, shelf: 9, floorLamp: 2, crtTv: 1, rug: 1, armchair: 2, mailbox: 4 },
    owen:     { sofa: 1,  bedDouble: 3, kitchenCounter: 1, kitchenTable: 2, shelf: 2, floorLamp: 1, crtTv: 3, rug: 8 },
    empty:    { roundRug: 1, mailbox: 5 },
    nair:     { sofa: 9,  bed: 4, kitchenCounter: 5, kitchenTable: 2, shelf: 2, rug: 1, officeDesk: 1, officeChair: 6, housePlant: 4, doormat: 2 },
    okafor:   { sofa: 10, bed: 5, kitchenCounter: 4, kitchenTable: 1, shelf: 7, rug: 4, officeDesk: 1, officeChair: 7, doormat: 3 },
    reyes:    { sofa: 11, bed: 2, kitchenCounter: 6, kitchenTable: 3, shelf: 2, rug: 3, officeDesk: 1, housePlant: 3, doormat: 4 },
    // the flats' beds, desks and chairs west to east: Sam's and Travis's, Maria's and Casey's
    aptA:     { sofa: 5,  bed: [6, 3], desk: [3, 4], officeChair: [3, 3], shelf: 3, doormat: 3 },
    aptB:     { sofa: 7,  bed: [7, 8], desk: [5, 6], officeChair: [10, 3], shelf: 3, doormat: 2 },
    aptC:     { sofa: 8,  bed: 1, desk: 7, officeChair: 11, shelf: 3, armchair: 1, roundRug: 3, doormat: 4 },
};
// The faculty desk tops (lists.md §1, row 3) by the back-row desk's col: Webb, Chebib, Nair, Okafor
// (Marriott's is the office-desk station's); the adjuncts' in the front row, the second and fourth
// (v7 buried in ungraded papers, v8 nearly empty), so no two side by side match
const FACULTY_DESKS = { 7: 3, 9: 4, 12: 5, 14: 6 };
const ADJUNCT_DESKS = { 9: 7, 14: 8 };
const FACULTY_CHAIRS = { 7: 4, 9: 8, 12: 6, 14: 7 };   // their chairs: Webb's swivel, Chebib's taped, Nair's plum, Okafor's olive
// A home's placements (after its mirroring) with its pieces named and moved. A list (in HOME_PIECES
// or HOME_MOVES) names each of a home's pieces of that type in turn, west to east
function homePieces(lot, props) {
    const pieces = HOME_PIECES[lot.finish], moves = HOME_MOVES[lot.finish] || {};
    const nth = (v, p) => Array.isArray(v) ? v[props.filter(q => q.type === p.type).sort((a, b) => a.x - b.x).indexOf(p)] : v;
    return props.filter(p => moves[p.type] !== null).map(p => {
        const v = nth(pieces[p.type], p), at = { ...p, ...nth(moves[p.type], p) };
        return v === undefined ? at : { ...at, variant: v };
    });
}
// Where a home puts a piece its kind lays out somewhere else (lists.md §2.4, the homes' middles),
// after the mirroring; null, it has none. Marriott's computer stands where the TV did, the rug
// under its chair; Webb's piano where the TV would, the shelf clear of window 20, the sofa across
// from the piano, the lamp at the armchair; Ruth's table and sofa at the stove; Chebib's table mid-
// house on the rug, the armchair pulled up; Owen's lamp at the sofa's arm; Okafor's rug under the
// desk, the sofa at the kitchen end; Nair's plant across the door from her whiteboard. The flats:
// the beds and desks at one end, the futon and fridge at the other (Travis's, the east ones, beside
// Sam's), the mess where it was dropped. Every rug has furniture standing on it (lists.md §2.4, the
// second pass): Webb's under the armchair and the telescope, Ruth's under the loom, Owen's under
// the sofa's front edge, Nair's under the dinette, Dani's under the desk chair. A move may name a
// type: the piece in that place is the resident's own (the posters, the dropped things)
const HOME_MOVES = {
    marriott: { crtTv: null, shelf: { x: 3 * 64 + 40 }, rug: { x: 5 * 64 + 10, y: 5 * 64 - 8 } },
    webb:     { crtTv: null, shelf: { x: 19 * 64 + 32 }, sofa: { x: 16 * 64 }, floorLamp: { x: 20 * 64 + 24, y: 9 * 64 - 8 },
                rug: { x: 19 * 64 + 32, y: 8 * 64 + 44 }, roundRug: null },
    ruth:     { kitchenTable: { x: 30 * 64 - 8, y: 6 * 64 - 8 }, sofa: { x: 31 * 64, y: 8 * 64 - 8 }, rug: { x: 27 * 64 + 32 } },
    chebib:   { kitchenTable: { x: 41 * 64 + 32 }, rug: { x: 41 * 64 + 32, y: 6 * 64 + 16 }, armchair: { x: 40 * 64 + 32 }, roundRug: null },
    owen:     { floorLamp: { x: 52 * 64 + 24, y: 11 * 64 - 8 }, rug: { x: 51 * 64, y: 9 * 64 } },
    nair:     { housePlant: { x: 5 * 64 + 32, y: 22 * 64 - 8 }, rug: { x: 8 * 64 + 32, y: 19 * 64 } },
    okafor:   { rug: { x: 20 * 64, y: 22 * 64 - 16 }, sofa: { x: 15 * 64 } },
    reyes:    { rug: { x: 26 * 64, y: 21 * 64 + 8 } },
    aptA:     { bed: [{}, { x: 43 * 64 + 32 }], desk: [{}, { x: 42 * 64 + 32 }], officeChair: [{}, { x: 42 * 64 + 32 }],
                shelf: { x: 45 * 64 + 32 }, miniFridge: { x: 46 * 64 + 32 }, wallPoster: { type: 'grainCalendar', x: 43 * 64 + 32 } },
    aptB:     { miniFridge: { x: 51 * 64 + 32 }, wallPoster: { type: 'watershedMap' },
                floorClutter: { type: 'fieldPack', x: 56 * 64 + 40, y: 22 * 64 - 8 } },
    aptC:     { sofa: { x: 62 * 64 }, miniFridge: { x: 63 * 64 + 32 }, floorClutter: { type: 'shoeRack', x: 67 * 64 + 32, y: 21 * 64 - 8 } },
};

// The Esplanade's lamp posts, by col: along the railing every six cols, clear of the gangways and
// the quay (47: clear of the cart); each casts its light on the water below
const ESPLANADE_LAMPS = [3, 9, 15, 21, 47, 51, 57, 63];

// Cascade Avenue's street plan (layout 3.2, design/campus-layout.md §7.3): crosswalks (col ranges),
// the seven parking bays (first col of 5), the four cars parked in them, a meter at each bay's
// east end on the north sidewalk, the bus shelter (cols 28-31) and stop sign on the Esplanade
const CASCADE = {
    crosswalks: [[9, 10], [33, 36], [46, 47]],
    bays: [11, 16, 21, 40, 54, 59, 64],
    cars: { 11: 'carWagonSide', 16: 'carPassengerVanSide', 21: 'carHatchbackSide', 40: 'carPickupSide', 54: 'carBoxVanSide', 59: 'carSedanSide' },
    shelter: 28, stopSign: 32,
};
const inCrosswalk = c => CASCADE.crosswalks.some(([a, b]) => c >= a && c <= b);
// A dock's float i: every third one has something on it, in turn a cleat and line, a bucket and crab pot, droppings
const floatLook = i => ({ variant: i % 3 === 1 ? 2 + (i - 1) / 3 % 3 : 1 });

// Vacant lots (gravel): the Ballast lot on Spruce Street, chain-link along its street side with
// a gate gap at `gate`; tyre ruts run in from the gate (maps/autotile.js)
const VACANT_LOTS = [{ c: 10, r: 29, w: 9, h: 7, gate: 14 }];
// The side lots beside the woods, either side of the campus (brambles, nurse logs; lists.md §3)
const SIDE_LOTS = [{ c: 1, r: 38, w: 3, h: 39 }, { c: 66, r: 38, w: 3, h: 39 }];

// The sidewalks: the rows of Larch, Spruce and Terminal Streets (path, two rows each) and Cascade
// Avenue's north sidewalk. Wear lies on them (streetDecals), and their path draws the sidewalk's
// variants (SURFACE_VARIANTS)
const SIDEWALK_ROWS = [12, 13, 25, 26, 38, 39, 88];

// A tutoring table whose image bottom is at (x, y): the table based a row behind (its foot at image
// row 13, so its footprint closes the row behind the front chairs) and the two front chairs, seats
const tutoringTable = (x, y, table = 1, chairs = 1) => [
    { type: 'tutoringTable',  x,          y: y - 56, variant: table },
    { type: 'tutoringChairL', x: x - 31,  y, variant: chairs },
    { type: 'tutoringChairR', x: x + 33,  y, variant: chairs },
];

// Desks or benches ({ type, x, y } placements) with a seat south of each, its back to the viewer,
// based CHAIR_DROP px below the piece so it tucks under it; `offsets` (px along the piece) seat
// more than one; `seat` is a type, or a type with its variant ({ type, variant }). Not for a
// station's furniture: its station cell is where the seat would go
const CHAIR_DROP = 32;
const withSeats = (seat, pieces, offsets = [0]) => [
    ...pieces,
    ...pieces.flatMap(({ x, y }) => offsets.map(dx => ({ ...(typeof seat === 'string' ? { type: seat } : seat), x: x + dx, y: y + CHAIR_DROP }))),
];
// The office chair, named (its variants are rooms': v2 the library's), so a seat names the base
const OFFICE_CHAIR = { type: 'officeChair', variant: 1 };
// The institution's seats, named too (their variants have something left on them: LEFT_ON), so a seat names the base
const LAB_STOOL = { type: 'labStool', variant: 1 }, CS_CHAIR = { type: 'csChair', variant: 1 }, CLASSROOM_CHAIR = { type: 'classroomChair', variant: 1 };

// The CS Lab's computer stations
const CS_COMPUTERS = ['computer-lab', 'computer-lab-2', 'computer-lab-3'];

// A cubicle partition run from col c0 to c1, based at y: each segment carries its post at its west
// end, so the run's east end takes the end post
const partitionRun = (c0, c1, y) => [
    ...Array.from({ length: c1 - c0 + 1 }, (_, i) => ({ type: 'cubiclePartition', x: (c0 + i) * 64 + 32, y })),
    { type: 'cubiclePartitionEnd', x: (c1 + 1) * 64 + 2, y },
];

// The back strips (design/doors.md §3.1), by their first row: two rows of verge between a street
// (or the cherry walk: design/campus-layout.md §9.5) and the backs of the buildings behind it,
// where their back walls stand (a back wall rises three cells, so it hides the strip and not what's
// beyond). A path crosses a strip from each back door to a street beyond it; a door that opens onto
// a green walk's lawn needs none. The stairs and the outer paths run on through it
const BACK_STRIPS = [14, 27, 40, 53, 79];

function buildTiles() {
    const COLS = 70, ROWS = 107;
    const { GRASS: G, PATH, WALL, FLOOR, DOOR, WATER, TREE, STAIR, PAVERS, RAIL, GRAVEL, SEAWALL, SEAWALL_SIDE, ASPHALT } = params.TILES;

    // Initialize with grass
    const t = Array.from({ length: ROWS }, () => Array(COLS).fill(G));

    // Fill rectangle with tile
    const fill = (c, r, w, h, tile) => {
        for (let row = r; row < r + h; row++)
            for (let col = c; col < c + w; col++)
                if (row >= 0 && row < ROWS && col >= 0 && col < COLS)
                    t[row][col] = tile;
    };

    // Building with south-wall doors
    const bldg = (c, r, w, h, doorCols = []) => {
        fill(c, r, w, h, WALL);
        fill(c + 1, r + 1, w - 2, h - 2, FLOOR);
        doorCols.forEach(dc => { t[r + h - 1][dc] = DOOR; });
    };

    // Building with north-wall doors (faces road to north)
    const bldgN = (c, r, w, h, doorCols = []) => {
        fill(c, r, w, h, WALL);
        fill(c + 1, r + 1, w - 2, h - 2, FLOOR);
        doorCols.forEach(dc => { t[r][dc] = DOOR; });
    };

    // Horizontal path row
    const hpath = (c, r, w) => fill(c, r, w, 1, PATH);

    // ── Borders ──────────────────────────────────────────────────────────────
    fill(0, 0, 1, 97, TREE);              // west border, down to the seawall row
    fill(COLS - 1, 0, 1, 97, TREE);       // east border
    fill(0, 0, COLS, 1, TREE);            // north border
    fill(1, 1, COLS - 2, 2, TREE);        // the woods above Larch Hill, rows 1-2 (layout 3.4)
    fill(0, 97, COLS, 10, WATER);         // the Kitt, rows 97-106, open past the south edge and both sides

    // ══ Larch Hill (rows 3-35) ═══════════════════════════════════════════════
    // Homes on their lots, each with a front path to its street
    for (const { col, row, width, height, setback } of LARCH_HILL) {
        const door = col + Math.floor((width - 1) / 2);
        bldg(col, row, width, height, [door]);
        fill(door, row + height, 1, setback, PATH);
    }
    fill(10, 3, 2, 9, TREE);              // trees between Houses 1 and 2
    fill(58, 3, 2, 9, TREE);              // and Houses 5 and 6
    fill(22, 16, 2, 9, TREE);             // between Condos 2 and 3; cols 1 and 11 stay open as lanes
    fill(48, 16, 2, 9, TREE);             // between Apts A and B
    hpath(1, 12, COLS - 2);               // Larch Street, rows 12-13
    hpath(1, 13, COLS - 2);
    hpath(1, 25, COLS - 2);               // Spruce Street, rows 25-26
    hpath(1, 26, COLS - 2);

    bldgN(19, 29, 12, 7, [25]);           // The Ballast, door on Spruce Street, beside the top flight
    bldgN(39, 29, 22, 7, [45]);           // Dorm, lobby door on Spruce Street
    fill(1, 29, 9, 7, TREE);              // Larch Hill woods, west
    for (const { c, r, w, h } of VACANT_LOTS) fill(c, r, w, h, GRAVEL);   // the Ballast lot, gone to weeds
    fill(61, 29, 8, 7, TREE);             // Larch Hill woods, east
    fill(33, 12, 4, 15, PAVERS);          // stair head, rows 12-26, through the condos' strip
    fill(33, 3, 4, 6, TREE);              // a stand of firs closes the view up the stairs; green rows 9-11

    // ══ The Bluff (rows 36-37) and the top flight ════════════════════════════
    fill(1, 36, COLS - 2, 2, TREE);
    fill(33, 27, 4, 11, STAIR);           // top flight, rows 27-37, from Spruce through its strip, between the pub and the dorm
    fill(4, 27, 1, 11, PATH);             // west trail
    fill(65, 27, 1, 11, PATH);            // east trail

    // ══ Campus ═══════════════════════════════════════════════════════════════
    hpath(1, 38, COLS - 2);               // Terminal Street, rows 38-39
    hpath(1, 39, COLS - 2);

    // ── Academic Level 1 (rows 42-49) ─────────────────────────────────────
    bldg(5, 42, 12, 8, [10]);             // Physics Lab
    bldg(18, 42, 12, 8, [23]);            // Writing Center
    bldg(39, 42, 13, 8, [45]);            // Bio Lab
    bldg(53, 42, 12, 8, []);              // ruin: Health Sciences, one lab wide, no doors
    hpath(4, 50, 62);                     // Level 1 path
    fill(6, 51, 3, 2, TREE);              // Green Walkway 1, rows 51-52, clumps off the door columns
    fill(26, 51, 2, 2, TREE);
    fill(47, 51, 2, 2, TREE);
    fill(55, 51, 3, 2, TREE);

    // ── Academic Level 2 (rows 55-62) ─────────────────────────────────────
    bldg(5, 55, 12, 8, [10]);             // Stats & Soc Sci
    bldg(18, 55, 13, 8, [24]);            // Library, its east wall on the stair flank
    bldg(39, 55, 13, 8, [45]);            // CS Lab
    bldg(53, 55, 12, 8, [58]);            // Registration
    hpath(4, 63, 62);                     // Level 2 path
    fill(1, 64, COLS - 2, 1, RAIL);       // the Mill Line; crossings at the outer paths and the landing
    fill(12, 65, 3, 1, TREE);             // Green Walkway 2, behind Level 3, off its back doors
    fill(26, 65, 2, 1, TREE);
    fill(47, 65, 2, 1, TREE);
    fill(60, 65, 3, 1, TREE);

    // ── Academic Level 3 (rows 66-76) ─────────────────────────────────────
    bldg(5, 66, 12, 11, [10]);            // Faculty Offices
    bldg(18, 66, 12, 11, [23]);           // Campus Café
    bldg(39, 66, 18, 11, [46, 49]);       // Lecture Hall, double doors on the centre aisle
    fill(57, 66, 8, 11, TREE);            // firs on the east lot, too narrow for a building

    fill(1, 77, COLS - 2, 2, PAVERS);     // Exchange Street, rows 77-78

    fill(4, 38, 1, 39, PATH);             // outer campus paths, rows 38-76, over the railway
    fill(65, 38, 1, 39, PATH);

    // ── Grand Staircase ───────────────────────────────────────────────────
    // Flights cols 33-36 between lawn flanks (31-32, 37-38), one tree each side at each flight's
    // foot on the outer column, so its crown rises over its own flank; paved landings where the
    // paths cross
    for (const r of [49, 62, 76]) {
        t[r][31] = TREE;
        t[r][38] = TREE;
    }
    fill(33, 38, 4, 39, PATH);            // rows 38-76
    fill(33, 40, 4, 10, STAIR);           // the first flight, rows 40-49, from Terminal through Level 1's strip
    fill(33, 53, 4, 10, STAIR);           // the second flight, rows 53-62, from the landing through Level 2's strip
    fill(33, 66, 4, 11, STAIR);
    fill(31, 50, 8, 3, PAVERS);           // landing, rows 50-52
    fill(31, 63, 8, 3, PAVERS);           // landing, rows 63-65 (the railway crossing)
    fill(33, 38, 4, 2, PAVERS);           // foot of the top flight, on Terminal Street

    // Back doors: every campus building but the Lecture Hall (its board wall) has one in its uphill
    // wall, clear of the back-wall stations
    for (const [c, r] of [[10, 42], [23, 42], [42, 42], [10, 55], [20, 55], [42, 55], [62, 55], [7, 66], [20, 66]]) {
        t[r][c] = DOOR;
    }

    // ══ Cascade Avenue and the waterfront ════════════════════════════════════
    bldg(4, 81, 12, 7, [9]);              // Bookstore
    bldg(17, 81, 12, 7, []);              // vacant warehouse (the old hotel), no doors
    fill(31, 79, 8, 9, PAVERS);           // Customs Plaza, at the foot of the stairs, rows 79-87 through the strip
    bldg(41, 81, 12, 7, [46]);            // Sandwich Shop
    bldg(54, 81, 14, 7, []);              // ruin: Teaching Center, a storefront warehouse, no doors
    // Cascade Avenue (layout 3.2, design/campus-layout.md §7): the north sidewalk (row 88) the shop
    // doors open onto; the street, rows 89-94 (a parking lane 89-90 on the north curb, westbound
    // 91-92, eastbound 93-94; walkable, as there's no traffic); the Esplanade its south sidewalk
    hpath(1, 88, COLS - 2);
    fill(1, 89, COLS - 2, 6, ASPHALT);
    fill(1, 95, COLS - 2, 2, PAVERS);     // the Esplanade, rows 95-96
    fill(27, 97, 16, 5, PAVERS);          // the Customs quay, cols 27-42, rows 97-101
    fill(0, 97, 27, 1, SEAWALL);          // the seawall under the Esplanade and the quay's face,
    fill(43, 97, 27, 1, SEAWALL);         // to the map's edges
    fill(27, 102, 16, 1, SEAWALL);
    fill(26, 98, 1, 5, SEAWALL_SIDE);     // the quay's west and east sides, to its outer corners
    fill(43, 98, 1, 5, SEAWALL_SIDE);

    // The back strips: verge (the grass they're laid in), and a path across from each back door
    // in the row behind them to the street beyond, where there's a street
    for (const r of BACK_STRIPS) for (let c = 0; c < COLS; c++)
        if (t[r + 2][c] === DOOR && [PATH, PAVERS, ASPHALT].includes(t[r - 1][c])) fill(c, r, 1, 2, PATH);

    return t;
}

const CAMPUS = {
    tileSize: 64,
    passableTiles: [params.TILES.GRASS, params.TILES.PATH, params.TILES.FLOOR, params.TILES.DOOR,
                    params.TILES.STAIR, params.TILES.PAVERS, params.TILES.RAIL, params.TILES.GRAVEL,
                    params.TILES.ASPHALT],
    tiles: buildTiles(),
    vacantLots: VACANT_LOTS,
    // Where the trees grow how (entities/props.js, TREE_GROWTH; lists.md §3): Larch Hill's rows
    // (its woods are the stands there), the yards' rows (the strips between the houses), the
    // Bluff's rows (its south face the drop), and the lots maples seed themselves into
    // (and the snags named by cell, past the hashed one: the eagle's at the Esplanade's east end,
    // whole on the map and in view; lists.md §5)
    treeGround: { larch: [0, 37], yards: [3, 24], bluff: [36, 37], lots: [...VACANT_LOTS, ...SIDE_LOTS], snags: [[69, 96]] },
    sidewalkRows: SIDEWALK_ROWS,

    // Tree cells inside a zone draw from its types instead of TREE_TYPES (entities/props.js);
    // the first zone holding a cell wins. A zone marked `stand` is drawn off-grid, with gaps; one
    // with `dx` draws its trees that many px east (west if negative) of their cells, the cells
    // still blocking
    treeZones: [
        // the Bluff's firs either side of the top flight's foot stand aside, so its banner lamps show
        { c: 32, r: 37, w: 1, h: 1, types: ['fir'], dx: -32 },
        { c: 37, r: 37, w: 1, h: 1, types: ['fir'], dx: 40 },
        { c: 0, r: 0, w: 70, h: 1, types: ['fir', 'fir', 'tallFir'] },   // the top edge: firs, whose crowns
                                                                         // start low (props.js sinks them)
        { c: 31, r: 62, w: 1, h: 1, types: ['fir'] },              // young firs among the flank trees
        { c: 38, r: 76, w: 1, h: 1, types: ['fir'] },
        { c: 31, r: 42, w: 8, h: 35, types: ['autumn'] },          // the Grand Staircase flanks
        { c: 33, r: 3, w: 4, h: 6, types: ['fir', 'tallFir'] },    // the stand at the stair head
        { c: 57, r: 66, w: 8, h: 11, types: ['fir', 'fir', 'tallFir'], stand: true },  // the Lecture Hall firs
        // the cherry walk: Green Walkway 1's south row (10 cells). A tree in its north row would
        // stand over the rooms north of it, so those cells keep their shrubs, as before
        { c: 6, r: 52, w: 52, h: 1, types: ['cherry'] },
    ],

    // `kit:` names the building kit each building is drawn from (maps/buildingkit.js; styles in
    // design/campus-layout.md §3). A ruin is a doorless shell of the building it becomes (§6.4)
    buildings: [
        // ── Larch Hill ───────────────────────────────────────────────────
        ...LARCH_HILL.map(({ name, col, row, width, height, kit, finish, hours }) => ({ name, col, row, width, height, kit, finish, hours })),
        { name: 'The Ballast',       col: 19, row: 29, width: 12, height: 7, kit: 'ballast',
          card: {},                     // at its hood: its only doors are under the roof (design/buildings-outside.md §2)
          frontWindow: 'dayFront',      // unlit by day under its CLOSED card (the AD 12-31); the same glass as `pane` at night
          hours: { weekdays: [17, 24], weekends: [14, 26] } },
        { name: 'Dorm',              col: 39, row: 29, width: 22, height: 7, kit: 'dorm',
          hours: { daily: [6, 26] } },                                  // the lobby desk; the player's room

        // ── West Academic Wing ───────────────────────────────────────────
        { name: 'Physics Lab',       col:  5, row: 42, width: 12, height:  8, kit: 'uwtBrick', finish: 'physics', windows: [7, 9],
          door: 'ochre', card: {}, mark: 'physics',   // (design/buildings-outside.md §1, §2: its door, card and mark)
          hours: { weekdays: [7, 19], weekends: [9, 17] } },
        { name: 'Writing Center',    col: 18, row: 42, width: 12, height:  8, kit: 'uwtBrick', finish: 'writing', windows: [21, 22],
          door: 'red', card: {},                      // (its mark, a blade sign, an overhead prop)
          hours: { weekdays: [9, 21] } },
        { name: 'Stats & Soc Sci',   col:  5, row: 55, width: 12, height:  8, kit: 'uwtBrick', finish: 'stats', windows: [7, 11], window: 'sash',
          door: 'blue', card: {},                     // (its mark, an awning, an overhead prop)
          hours: { weekdays: [7, 19] } },
        { name: 'Library',           col: 18, row: 55, width: 13, height:  8, kit: 'library', card: {},
          hours: { weekdays: [7, 24], weekends: [9, 22] } },
        { name: 'Faculty Offices',   col:  5, row: 66, width: 12, height: 11, kit: 'uwtBrick', finish: 'faculty', windows: [13, 15],
          door: 'black', card: {}, mark: 'faculty',
          hours: { weekdays: [7, 19] } },
        { name: 'Campus Cafe',       col: 18, row: 66, width: 12, height: 11, kit: 'uwtBrick', finish: 'cafe', window: 'sash',
          door: 'cafe', card: { shop: 'cafe-counter' },
          hours: { weekdays: [7, 20], weekends: [8, 18] } },

        // ── East Academic Wing ───────────────────────────────────────────
        { name: 'Bio Lab',           col: 39, row: 42, width: 13, height:  8, kit: 'uwtBrick', finish: 'bio',
          door: 'green', card: {}, mark: 'bio',
          hours: { weekdays: [7, 19], weekends: [9, 17] } },
        { name: 'Ruin',              col: 53, row: 42, width: 12, height:  8, kit: 'uwtBrickRuin',
          ruin: { becomes: 'Health Sciences' } },
        { name: 'CS Lab',            col: 39, row: 55, width: 13, height:  8, kit: 'uwtBrick', finish: 'csLab', windows: [43, 48],
          door: 'black', card: { post: 'cs-lab' }, frontWindow: 'glassFront',
          hours: { weekdays: [8, 23], weekends: [10, 18] } },
        { name: 'Registration',      col: 53, row: 55, width: 12, height:  8, kit: 'uwtBrick', finish: 'registrar',
          door: 'blue', card: {}, mark: 'registrar',
          hours: { weekdays: [8, 17] } },
        { name: 'Lecture Hall',      col: 39, row: 66, width: 18, height: 11, kit: 'lecture', card: {},
          hours: { weekdays: [8, 18] } },

        // ── Cascade Avenue ───────────────────────────────────────────────
        { name: 'Bookstore',         col:  4, row: 81, width: 12, height:  7, kit: 'uwtBrick', finish: 'bookstore', windows: [8, 10], window: 'sash',
          door: 'green', card: { shop: 'bookstore-register' }, frontWindow: { storefront: [7, 11] },   // its storefront bay
          hours: { weekdays: [9, 17] } },
        { name: 'Warehouse',         col: 17, row: 81, width: 12, height:  7, kit: 'uwtBrick', window: 'sash',
          mark: 'warehouse', frontWindow: { forLease: [19] } },        // the hotel's ghost sign; FOR LEASE in its first window
        { name: 'Sandwich Shop',     col: 41, row: 81, width: 12, height:  7, kit: 'shop', card: { shop: 'sandwich-counter' },
          hours: { daily: [10, 16] } },                                 // Owen's counter sells within them
        { name: 'Ruin',              col: 54, row: 81, width: 14, height:  7, kit: 'uwtBrickRuin', window: 'storefront',
          ruin: { becomes: 'Teaching Center' } },
    ],

    stations: [
        // ── CS Lab (Level 2, east wing): its computers share one pool, a seat each ──
        { id: 'computer-lab',   name: 'Computer',          type: 'computer-lab', pool: 'cs-lab',
          x: 41 * 64 + 32, y: 56 * 64 + 32, color: '#81c784' },
        { id: 'computer-lab-2', name: 'Computer',          type: 'computer-lab', pool: 'cs-lab',
          x: 44 * 64 + 32, y: 56 * 64 + 32, color: '#81c784' },
        { id: 'computer-lab-3', name: 'Computer',          type: 'computer-lab', pool: 'cs-lab',
          x: 47 * 64 + 32, y: 56 * 64 + 32, color: '#81c784' },
        // beside each (DEVPLAN 73d: params.ORDERS.SIDE), where whoever's on stands to help: the open
        // cell east of the first two, west of the third (east of it is blocked)
        ...[[42, 'computer-lab'], [45, 'computer-lab-2'], [46, 'computer-lab-3']].map(([c, id]) => ({ id: `${id}-side`, name: 'Computer',
          type: 'computer-side', x: c * 64 + 32, y: 56 * 64 + 32, color: '#81c784' })),
        // (73e) beside four of the crowd's desks, where whoever's on stands to help a hand up there:
        // the open cell beside its chair (params.ASKERS.WAIT), clear of row 61's waiting cells
        ...[[42, 59], [46, 59], [42, 61], [45, 61]].map(([c, r], i) => ({ id: `lab-desk-${i + 1}`, name: 'Desk',
          type: 'lab-desk', x: c * 64 + 32, y: r * 64 + 32, color: '#81c784' })),
        { id: 'lab-bench',      name: 'Lab Bench',         type: 'lab-bench',
          x: 49 * 64 + 32, y: 57 * 64 + 32, color: '#e88c5a' },

        // ── Bio Lab (Level 1, east wing) ─────────────────────────────────
        { id: 'bio-lab-bench',  name: 'Bio Bench',         type: 'lab-bench',
          x: 45 * 64 + 32, y: 43 * 64 + 32, color: '#e88c5a' },

        // ── Library (Level 2, west wing, on the staircase) ───────────────
        { id: 'library-terminal', name: 'Library Terminal', type: 'library-terminal',
          x: 24 * 64 + 32, y: 56 * 64 + 32, color: '#5c9ed6' },

        // ── Faculty Offices (Level 3, west wing) ─────────────────────────
        // the student's side of Marriott's desk: the floor cell in front of his chair (design/job-shape.md
        // §4.2; the cell east of it is the hand-in box's)
        { id: 'office-desk',    name: 'Office Desk',       type: 'office-desk',
          x: 10 * 64 + 32, y: 68 * 64 + 32, color: '#ba68c8' },
        // his side of it, at his chair (DEVPLAN item 88): where he sees whoever asks at it
        { id: 'faculty-desk',   name: "Dr. Marriott's Desk", type: 'faculty-desk',
          x: 10 * 64 + 32, y: 67 * 64 + 32, color: '#ba68c8' },

        // ── Registration Office (Level 2, east wing) ─────────────────────
        { id: 'registration-terminal', name: 'Registration Terminal',
          type: 'registration-desk',
          x: 58 * 64 + 32, y: 56 * 64 + 32, color: '#f5c842' },

        // ── Dorm — a room's bed, and the lobby desk beside the door ──────
        { id: 'bed',            name: 'Bed',               type: 'bed',
          x: 57 * 64 + 32, y: 32 * 64 + 32, color: '#a78bfa' },
        { id: 'dorm-desk',      name: 'Dorm Desk',         type: 'dorm-desk',
          x: 48 * 64 + 32, y: 30 * 64 + 32, color: '#a8d8a8' },

        // ── Lecture Hall (Level 3, east wing): the front row's six desks ─
        { id: 'classroom-board',  name: 'Whiteboard',      type: 'classroom-board',
          x: 47 * 64 + 32, y: 67 * 64 + 32, color: '#f5c842' },
        // the lectern beside the board (its prop below): the proctor's desk (DEVPLAN item 88)
        { id: 'lectern',          name: 'Lectern',         type: 'lectern',
          x: 49 * 64 + 32, y: 68 * 64 + 32, color: '#f5c842' },
        { id: 'classroom-desk-1', name: 'Desk',            type: 'classroom-desk',
          x: 41 * 64 + 32, y: 70 * 64 + 32, color: '#a0c4ff' },
        { id: 'classroom-desk-2', name: 'Desk',            type: 'classroom-desk',
          x: 43 * 64 + 32, y: 70 * 64 + 32, color: '#a0c4ff' },
        { id: 'classroom-desk-3', name: 'Desk',            type: 'classroom-desk',
          x: 45 * 64 + 32, y: 70 * 64 + 32, color: '#a0c4ff' },
        { id: 'classroom-desk-4', name: 'Desk',            type: 'classroom-desk',
          x: 50 * 64 + 32, y: 70 * 64 + 32, color: '#a0c4ff' },
        { id: 'classroom-desk-5', name: 'Desk',            type: 'classroom-desk',
          x: 52 * 64 + 32, y: 70 * 64 + 32, color: '#a0c4ff' },
        { id: 'classroom-desk-6', name: 'Desk',            type: 'classroom-desk',
          x: 54 * 64 + 32, y: 70 * 64 + 32, color: '#a0c4ff' },

        // ── Campus Café (Level 3, west wing) ─────────────────────────────
        // the customer side, two rows in front of Dani, the counter between (its footprint closes row 68)
        { id: 'cafe-counter',   name: 'Café Counter',      type: 'cafe-counter',
          x: 23 * 64 + 32, y: 69 * 64 + 32, color: '#f9a825' },
        { id: 'cafe-seating',   name: 'Café Table',        type: 'cafe-seating',
          x: 25 * 64 + 32, y: 74 * 64 + 32, color: '#f9a825' },
        // (71b) the two-tops, each a station in the cell south of its table (CAFE_TOPS): read at, and
        // where an order for here is brought
        ...Object.entries(CAFE_TOPS).map(([n, [c, r]]) => ({ id: `cafe-table-${n}`, name: 'Café Table', type: 'cafe-seating',
          x: c * 64 + 32, y: (r + 1) * 64 + 32, color: '#f9a825' })),
        // (71c) the communal table's near bench, a station to each of its three seats (CAFE_COMMUNAL,
        // cols 20-22), worked from the cell south of it, seated on the bench (its `stations`): where
        // the professors' coffee is had (params.CAFE.COFFEE), and a coffee for here brought
        ...CAFE_COMMUNAL.map((id, i) => ({ id, name: 'Communal Table', type: 'cafe-seating',
          x: (20 + i) * 64 + 32, y: 75 * 64 + 32, color: '#f9a825' })),
        // (91) the book club's seats (CLUB_SEATS): the far bench's two, worked from the cells north of
        // it (cols 20 and 22), and the near bench's three, in the café's seats' cells (cols 20-22);
        // each reached across the table
        ...CLUB_SEATS.map(id => { const far = id.startsWith('club-far'), n = +id.slice(-1);
            return { id, name: 'Book Club', type: 'club-seat', reach: params.TABLE_REACH,
                     x: (far ? 18 + 2 * n : 19 + n) * 64 + 32, y: (far ? 73 : 75) * 64 + 32, color: '#f9a825' }; }),
        // the keeper's side, where Dani stands: her post (DEVPLAN item 65; params.POSTS), worked
        // while the café serves. Each keeper's side is a pool of one, a seat for its keeper
        { id: 'cafe-post',      name: 'Café Counter (staff)', type: 'staff-post', pool: 'cafe-post',
          x: 23 * 64 + 32, y: 67 * 64 + 32, color: '#f9a825' },
        // the bar side, beside Dani: where a barista's shift is worked (DEVPLAN item 62a)
        { id: 'cafe-bar',       name: 'Café Bar',          type: 'cafe-bar',
          x: 24 * 64 + 32, y: 67 * 64 + 32, color: '#f9a825' },
        // the aide's desk (DEVPLAN item 88): the front row's desk at col 47, beside the door's lane,
        // worked from (47, 61); the lab's keeper waits here on shift, and its chair is his, not the crowd's
        { id: 'aide-desk',      name: "Aide's Desk",       type: 'aide-desk',
          x: 47 * 64 + 32, y: 61 * 64 + 32, color: '#81c784' },
        // in front of the bulletin board outside the CS Lab: the lab's hours (params.POSTS, `board`)
        { id: 'cs-board',       name: 'CS Lab Bulletin Board', type: 'notice-board',
          x: 47 * 64 + 32, y: 64 * 64 + 32, color: '#c8a165' },
        // in front of the bulletin board outside the entrance: read what's pinned up (the help-wanted notice)
        { id: 'cafe-board',     name: 'Café Bulletin Board', type: 'notice-board',
          x: 21 * 64 + 32, y: 78 * 64 + 32, color: '#c8a165' },

        // ── Jordan's study group (DEVPLAN item 72) ───────────────────────
        // in front of the dorm lobby's bulletin board, where his sign-up sheet goes up, and the
        // library's table between the two reading tables, where a session is attended
        { id: 'dorm-board',     name: 'Dorm Bulletin Board', type: 'notice-board',
          x: 42 * 64 + 32, y: 30 * 64 + 32, color: '#c8a165' },
        { id: 'study-group',    name: 'Study Group Table', type: 'study-group',
          x: 21 * 64 + 32, y: 60 * 64 + 32, color: '#81c784' },

        // ── The Ballast — the bar's customer side and the booth ──────────
        { id: 'bar-counter',    name: 'Bar',               type: 'bar-counter',   // in front of the stools
          x: 28 * 64 + 32, y: 32 * 64 + 32, color: '#c0392b' },
        { id: 'pub-table',      name: 'Booth',             type: 'pub-table',       // south of its booth, as a two-top's
          x: 21 * 64 + 32, y: 32 * 64 + 32, color: '#c0392b' },
        // (90b) where Sam and Dmitri stand on a Sunday night, the bar's west end either side of the
        // door's lane (their gigs: params.JOBS karaoke's CAST): say hello there, hear Sam out
        { id: 'ballast-sam',    name: 'Sam',               type: 'ballast-regular',
          x: 26 * 64 + 32, y: 32 * 64 + 32, color: '#c0392b' },
        { id: 'ballast-dmitri', name: 'Dmitri',            type: 'ballast-regular',
          x: 24 * 64 + 32, y: 32 * 64 + 32, color: '#c0392b' },
        // (90a) Finn's side of the bar, where he stands: he calls you up to sing from it (params.JOBS
        // karaoke's SMALL); a keeper's side, a pool of one. And the mic, on the stage at its stand
        // cell (game.stands), where you sing: you're drawn on the stage (STATION_POSES' perform)
        { id: 'ballast-post',   name: 'Bar (staff)',       type: 'staff-post', pool: 'ballast-post',
          x: 28 * 64 + 32, y: 30 * 64 + 32, color: '#c0392b' },
        { id: 'karaoke-mic',    name: 'Mic',               type: 'karaoke-mic',
          x: 27 * 64 + 32, y: 33 * 64 + 32, color: '#c0392b' },
        // (90c) before the stage, where you stand for Finn's last song on a Friday (params.JOBS
        // friday's SMALL, "up front"): in Finn's own row, a cell west of the stage, between Dmitri and
        // Sam a row in front of them, so his tag and bubble stack over you, never across you (the
        // designer, 1-1: north of the mic you stood behind him, your head under his tag)
        { id: 'ballast-front',  name: 'Stage',             type: 'stage-front',
          x: 25 * 64 + 32, y: 33 * 64 + 32, color: '#c0392b' },
        // (90c) the bus shelter on the Esplanade, in front of it: Seattle's bus (params.JOBS seattle)
        { id: 'seattle-bus',    name: 'Bus Shelter',       type: 'bus-stop',
          x: 30 * 64 + 32, y: 96 * 64 + 32, color: '#5dade2' },

        // ── Sandwich Shop — the counter's customer side ──────────────────
        { id: 'sandwich-counter', name: 'Sandwich Counter', type: 'sandwich-counter',
          x: 47 * 64 + 32, y: 84 * 64 + 32, color: '#82e0aa' },
        { id: 'sandwich-post',  name: 'Sandwich Counter (staff)', type: 'staff-post', pool: 'sandwich-post',   // Owen's side
          x: 47 * 64 + 32, y: 82 * 64 + 32, color: '#82e0aa' },

        // ── The CS 101 pilot (DEVPLAN item 66) ───────────────────────────
        // the print tray at the CS Lab's printer in its front corner, worked from beside it
        // (params.PRINTER.ROOM), the hand-in box beside Marriott's desk, and in the Library the card
        // catalogue, a shelf for each chapter's book (in the aisle in front of it: CS 101's KINDS'
        // order, the row-57 pair then the row-59 pair), a seat at each reading table and at a
        // carrel, and the book return by the front door
        { id: 'print-tray',      name: 'Print Tray',       type: 'print-tray',
          x: 49 * 64 + 32, y: 61 * 64 + 32, color: '#90a4ae' },
        // the printer's side panel (DEVPLAN item 73: params.PRINTER.PANEL), where a jam's cleared: at
        // the printer's north-west corner, in reach from the tray's cell and the one north of it
        { id: 'printer-panel',   name: 'Printer',          type: 'printer',
          x: 50 * 64,      y: 61 * 64,      color: '#90a4ae' },
        { id: 'hand-in-box',     name: 'Hand-in Box',      type: 'hand-in-box',
          x: 11 * 64 + 32, y: 67 * 64 + 32, color: '#a78bfa' },
        { id: 'card-catalogue',  name: 'Card Catalogue',   type: 'card-catalogue',   // north of it, by the front door
          x: 23 * 64 + 32, y: 60 * 64 + 32, color: '#5c9ed6' },
        ...[[25, 58], [28, 58], [25, 60], [28, 60]].map(([c, r], i) => ({ id: `library-stacks-${i + 1}`,
          name: shelfLabel(i), type: `library-stacks-${i + 1}`, x: c * 64 + 32, y: r * 64 + 32, color: '#5c9ed6' })),
        { id: 'reading-table',   name: 'Reading Table',    type: 'reading-table',
          x: 20 * 64 + 32, y: 60 * 64 + 32, color: '#5c9ed6' },
        { id: 'reading-table-2', name: 'Reading Table',    type: 'reading-table',
          x: 22 * 64 + 32, y: 60 * 64 + 32, color: '#5c9ed6' },
        { id: 'study-carrel',    name: 'Carrel',           type: 'reading-table',
          x: 25 * 64 + 32, y: 56 * 64 + 32, color: '#5c9ed6' },
        { id: 'book-return',     name: 'Book Return',      type: 'book-return',
          x: 25 * 64 + 32, y: 63 * 64 + 32, color: '#5c9ed6' },
        // the reserves shelf (design/other-courses.md §3, §5), where each other course's one book
        // sits: the front row's middle stack, between the chapters' 3 and 4, by the circulation desk
        // (a library keeps its reserves at the desk), worked from the aisle in front of it
        { id: 'library-reserves', name: 'Reserves',        type: 'library-reserves',
          x: 27 * 64 + 32, y: 60 * 64 + 32, color: '#5c9ed6' },

        // ── Stats 101 (design/other-courses.md §2, §5): Stats & Soc Sci ──
        // Nair's seminar table has two sides, as Marriott's desk has (job-shape §4.2): hers at her
        // chair, the table's west front chair (12, 59), where she sits for office hours; the
        // student's the table's other front chair (14, 59), beside her with the work between them
        // (the lead, 12-29), a station's chair so nobody else sits in it. Her tray is hung on the
        // back wall, worked from the cell under it, (12, 57)
        { id: 'stats-office-desk',  name: 'Seminar Table',  type: 'stats-office-desk',
          x: 14 * 64 + 32, y: 59 * 64 + 32, color: '#ba68c8' },
        { id: 'stats-faculty-desk', name: "Dr. Nair's Table", type: 'stats-faculty-desk',
          x: 12 * 64 + 32, y: 59 * 64 + 32, color: '#ba68c8' },
        { id: 'stats-hand-in-box',  name: 'Hand-in Box',    type: 'stats-hand-in-box',
          x: 12 * 64 + 32, y: 56 * 64 + 32, color: '#a78bfa' },

        // ── Bookstore (Cascade Avenue) ───────────────────────────────────
        { id: 'bookstore-register', name: 'Bookstore Register',
          type: 'bookstore-register',      // the customer side, Ruth behind the register at (9, 82)
          x:  9 * 64 + 32, y: 84 * 64 + 32, color: '#8d6e63' },
        { id: 'bookstore-post', name: 'Bookstore Register (staff)', type: 'staff-post', pool: 'bookstore-post',   // Ruth's side
          x:  9 * 64 + 32, y: 82 * 64 + 32, color: '#8d6e63' },
    ],

    // Props: { type, x, y } with x, y the base point in world px (types: entities/props.js).
    // Trees are not listed: one stands in every tree cell.
    props: [
        // The Customs House on its quay, footprint cols 28-41, rows 97-100
        { type: 'customsHouse', x: 35 * 64, y: 101 * 64 },

        // The waterfront (§6.5): west, the boat dock, eight floats and the boat moored on the
        // south; east, the tug pier, fourteen floats, the tug alongside. Pilings at both ends of
        // each; each dock's gangway is with the Esplanade's railing below. Both vessels face east
        ...Array.from({ length: 8 }, (_, i) => ({ type: 'dockFloat', x: (10 + i) * 64 + 32, y: 99 * 64, ...floatLook(i) })),
        { type: 'piling',    x: 10 * 64 + 6,  y: 99 * 64 - 2 },
        { type: 'piling',    x: 18 * 64 - 6,  y: 99 * 64 - 2 },
        { type: 'boat',      x: 14 * 64,      y: 101 * 64 - 48 },   // hull against the floats (audit #17)
        ...Array.from({ length: 14 }, (_, i) => ({ type: 'dockFloat', x: (47 + i) * 64 + 32, y: 99 * 64, ...floatLook(i) })),
        { type: 'piling',    x: 47 * 64 + 6,  y: 99 * 64 - 2 },
        { type: 'piling',    x: 61 * 64 - 6,  y: 99 * 64 - 2 },
        { type: 'tug',       x: 54 * 64,      y: 103 * 64 },
        // out on the Kitt: the sloop moored off the boat dock's end, a smaller tug underway between, a kayaker near
        { type: 'sailboat',  x: 24 * 64 + 16, y: 101 * 64 - 40 },
        { type: 'tugFar',    x: 27 * 64,      y: 104 * 64 + 16 },
        { type: 'kayakPaddle', x: 6 * 64,     y: 102 * 64 },

        // Station furniture, each behind its station (entities/props.js); a classroom desk's chair
        // is its seat, drawn over whoever sits in it, with the desk behind them
        // the CS Lab's three, each screen its own
        ...CS_COMPUTERS.map((station, i) => ({ type: 'csStation', station, variant: [2, 10, 4][i] })),
        { type: 'terminal',          station: 'library-terminal' },
        // A chair in each desk station: whoever works there sits in it (AnimationSystem)
        { type: 'officeChair',       station: 'library-terminal', variant: 2 },   // the library's green
        { type: 'officeChair',       station: 'faculty-desk', variant: 5 },  // Marriott's black mesh
        ...CS_COMPUTERS.map(station => ({ ...CS_CHAIR, station })),
        { type: 'csBench',           station: 'lab-bench' },
        { type: 'labBench',          station: 'bio-lab-bench', variant: 1 },
        // Marriott's top: squared stacks, a second CRT; behind his chair, the students' office desk's
        { type: 'officeDesk',        x: 10 * 64 + 32, y: 67 * 64, station: 'office-desk', variant: 2 },
        { type: 'registrationDesk',  station: 'registration-terminal' },
        { type: 'bed',               station: 'bed', variant: 1 },
        { type: 'dormDesk',          station: 'dorm-desk' },
        { type: 'lectureBoard',      station: 'classroom-board' },
        ...[1, 2, 3, 4, 5, 6].flatMap(n => [{ type: 'classroomDesk' }, CLASSROOM_CHAIR].map(p => ({ ...p, station: `classroom-desk-${n}` }))),
        { type: 'cafeCounter',       station: 'cafe-counter' },
        { type: 'cafeTable',         station: 'cafe-seating' },
        { type: 'bookstoreRegister', station: 'bookstore-register', variant: 2 },
        { type: 'sandwichCounter',   station: 'sandwich-counter' },

        // Lecture Hall: two banks of 3 × 3 desks either side of the centre aisle, the front row
        // the stations; the rest are seats like them
        ...[72, 74].flatMap(r => [41, 43, 45, 50, 52, 54].flatMap(c =>
            [{ type: 'classroomDesk', x: c * 64 + 32, y: r * 64 }, { ...CLASSROOM_CHAIR, x: c * 64 + 32, y: (r + 1) * 64 - 8 }])),

        // Café, shop and bookstore dressing
        // (their drawings mixed by hash; the two-top north of the communal table's bench is gone)
        ...Object.entries(CAFE_TOPS).map(([n, [c, r]]) =>
            ({ type: 'cafeTable', x: c * 64 + 32, y: (r + 1) * 64, station: `cafe-table-${n}` })),
        { type: 'menuBoard', x: 48 * 64 + 32, y: 89 * 64 },       // the Sandwich Shop's A-frame on Cascade Avenue, by its door

        // Grand Staircase: a banner lamp each side of every flight's foot, so the university's
        // banners climb the stairs (design/campus-layout.md §8.2); the street lamps stay plain
        ...[37, 49, 62, 76].flatMap(r => [
            { type: 'lampPostBanner', x: 33 * 64 + 12, y: (r + 1) * 64 - 4 },
            { type: 'lampPostBanner', x: 37 * 64 - 12, y: (r + 1) * 64 - 4 },
        ]),

        // The Mill Line: a crossbuck beside each crossing, north of the track
        { type: 'crossbuck', x:  4 * 64 - 14, y: 64 * 64 - 4 },   // west outer path
        { type: 'crossbuck', x: 32 * 64 + 32, y: 63 * 64 - 4 },   // the landing, on the flank lawn
        { type: 'crossbuck', x: 66 * 64 + 14, y: 64 * 64 - 4 },   // east outer path

        // Bulletin boards (CONTENT §9): on the path beside each door (a front wall is a sill,
        // so a board against it would rise over the room), the dorm's on its lobby's back wall
        // Each board's flyers say whose door it is (lists.md §1): 2 physics and bio, 3 CS, 4 café and
        // dorm, 5 the Ballast, 6 Registration, 7 the plaza
        { type: 'bulletinBoard', x: 60 * 64 + 32, y: 64 * 64, variant: 6 },  // outside Registration
        { type: 'bulletinBoard', x: 42 * 64 + 32, y: 30 * 64, variant: 4 },  // dorm lobby, on the back wall
        { type: 'bulletinBoard', x: 21 * 64 + 32, y: 78 * 64, variant: 4 },  // Campus Café entrance
        { type: 'bulletinBoard', x: 22 * 64 + 32, y: 26 * 64, variant: 5 },  // The Ballast, on Spruce Street
        { type: 'bulletinBoard', x: 12 * 64 + 32, y: 51 * 64, variant: 2 },  // outside the Physics Lab
        { type: 'bulletinBoard', x: 47 * 64 + 32, y: 51 * 64, variant: 2 },  // outside the Bio Lab
        { type: 'bulletinBoard', x: 47 * 64 + 32, y: 64 * 64, variant: 3 },  // outside the CS Lab
        { type: 'bulletinBoard', x: 31 * 64 + 32, y: 86 * 64, variant: 7 },  // Customs Plaza at the foot of the stairs, by the shops

        // The Ballast (interior cols 20-29, rows 30-34; door (25, 29)): the bar along the east side
        // with Finn behind it at (28, 30), the booths west of the booth station, the jukebox on the
        // east wall; the sign and the bell hang on the back wall, based just in front of it
        { type: 'barCounter', x: 28 * 64,      y: 31 * 64 + 16 },
        // (90a) the booths a cell apart, a bench each side of the table: the north one the booth
        // station's table (its seats the station's, left to whoever's on there: Jordan and you on a
        // Sunday night), the south one anybody's
        { type: 'pubBooth',   x: 21 * 64 + 32, y: 34 * 64 },
        { type: 'pubBooth',   station: 'pub-table', stations: ['pub-table', 'pub-table'] },
        { type: 'jukebox',    x: 29 * 64 + 32, y: 33 * 64 },
        { type: 'neonSign',   x: 21 * 64 + 48, y: 30 * 64 + 2 },
        { type: 'shipsBell',  x: 24 * 64 + 32, y: 30 * 64 + 2 },  // by the door
        { type: 'pinball',    x: 24 * 64 + 24, y: 31 * 64 - 8 },  // against the back wall, between window 23 and the door (lists.md §2.4)
        { type: 'karaokeCart', x: 29 * 64 + 30, y: 35 * 64 - 8 }, // at the stage's east end, a row up out of the wall

        // Library (interior cols 19-29, rows 56-61): reading tables under the crane gantry, the
        // card catalogue, the stacks to the east (its terminal is a station prop above). Col 24
        // stays clear from the door to the terminal, and col 20 from the back door
        // The gantry is based just north of the tables, so they draw over its legs. The catalogue
        // stands by the front door, against the south wall, its station north of it
        { type: 'libraryTable',  x: 20 * 64,      y: 59 * 64 + 56, station: 'reading-table' },
        { type: 'libraryTable',  x: 22 * 64,      y: 59 * 64 + 56, station: 'reading-table-2' },
        { type: 'craneGantry',   x: 21 * 64,      y: 59 * 64 + 54 },
        { type: 'cardCatalogue', x: 23 * 64 + 32, y: 62 * 64 - 8, station: 'card-catalogue' },
        // the stacks: the four at the ends are the chapters' shelves (their stations in front), the
        // front row's middle one the reserves; the six each a drawing of their own's books, so no two
        // side by side match
        ...[57, 59].flatMap((r, j) => [
            { type: 'stacksShelf', x: 26 * 64,      y: r * 64 + 40, station: `library-stacks-${2 * j + 1}`, variant: [1, 2][j] },
            { type: 'stacksShelf', x: 27 * 64 + 32, y: r * 64 + 40, variant: [2, 3][j], ...(j === 1 ? { station: 'library-reserves' } : {}) },
            { type: 'stacksShelf', x: 29 * 64,      y: r * 64 + 40, station: `library-stacks-${2 * j + 2}`, variant: [3, 1][j] },
        ]),

        // Dorm: a stub wall at col 50, rows 30-31, divides the room from the lobby, turning east
        // along row 31's south edge to col 53 (cells (51, 31) and (52, 31))
        { type: 'dormStubN',      x: 50 * 64 + 32, y: 30 * 64 + 40 },
        { type: 'dormStubS',      x: 50 * 64 + 32, y: 31 * 64 + 40 },
        { type: 'dormStubReturn', x: 3318,         y: 32 * 64 },

        // ── Room furniture (§6.6) ────────────────────────────────────────
        // Against a back wall a piece's base is the wall's base line (the first inside row's top
        // edge), so it stands on the wall; a wall piece hangs there. Nothing stands on a door's
        // column at a wall, and nothing on an NPC's cell

        // Dorm lobby (cols 40-49): pigeonholes, the board and the payphone on the back wall, the
        // vending machine by the west wall, a sofa by the window
        { type: 'mailPigeonholes', x: 40 * 64 + 48, y: 30 * 64 + 2 },
        { type: 'payphone',        x: 44 * 64 + 16, y: 30 * 64 + 2 },
        { type: 'vendingMachine',  x: 40 * 64 + 32, y: 32 * 64 },
        { type: 'sofa',            x: 43 * 64,      y: 34 * 64 + 56, variant: 5 },   // the futon
        // The lounge as one corner: the TV on its cart north of the rug, the papasans either side,
        // the futon south facing it, the rug centred on the three; bins beside the vending machine,
        // a ficus by the window east of it all. The cart stands in col 43 alone (20 px east of
        // the rug's middle), so col 42 is the way in between the papasans to the futon; the ficus
        // can't take the corner (40, 34), which is the way to the west papasan's seat
        { type: 'dormLoungeRug',   x: 43 * 64,      y: 32 * 64 + 30 },
        { type: 'avCartTv',        x: 43 * 64 + 20, y: 32 * 64 + 20 },
        { type: 'armchair',        x: 41 * 64 + 32, y: 34 * 64 - 8, variant: 7 },   // papasans, in the dorm's rust
        { type: 'armchair',        x: 44 * 64 + 32, y: 34 * 64 - 8, variant: 7 },
        { type: 'ficus',           x: 47 * 64 + 32, y: 35 * 64 - 8 },
        { type: 'wasteBin',        x: 41 * 64 + 16, y: 32 * 64 - 8 },
        { type: 'recyclingBin',    x: 41 * 64 + 44, y: 32 * 64 - 8 },
        // Dorm room (cols 51-59): wardrobes, desks with chairs and a fridge on the back wall, the
        // second bed beside the station's, a rug between
        { type: 'wardrobe',        x: 51 * 64 + 32, y: 30 * 64 },
        ...withSeats({ ...OFFICE_CHAIR, variant: 9 }, [[53, 1], [55, 8]].map(([c, variant]) => ({ type: 'desk', x: c * 64 + 32, y: 30 * 64, variant }))),   // the player's, the roommate's
        { type: 'miniFridge',      x: 56 * 64 + 32, y: 30 * 64 },
        { type: 'wardrobe',        x: 58 * 64 + 32, y: 30 * 64 },
        { type: 'dormLights',      x: 57 * 64 + 32, y: 30 * 64 + 2 },   // along the wall's top, the fridge to the wardrobe
        { type: 'dormPosterBand',  x: 53 * 64 + 32, y: 30 * 64 + 1 },   // over the desks
        { type: 'dormPosterScifi', x: 55 * 64 + 32, y: 30 * 64 + 1 },
        { type: 'dormPennant',     x: 56 * 64 + 48, y: 30 * 64 + 1, variant: 1 },   // over the fridge, under the lights, 16 px east to clear the film poster
        { type: 'loftBed',         x: 59 * 64 + 32, y: 32 * 64 },       // the roommate's; the station bed stays plain
        // and the roommates' reading corner, its back to the return (lists.md §2.4): the papasan and
        // the torchiere on a rug; laundry on the floor, the bin by the west desk
        { type: 'rug',             x: 53 * 64,      y: 32 * 64 + 16, variant: 1 },
        { type: 'armchair',        x: 52 * 64 + 32, y: 33 * 64 - 8, variant: 7 },
        { type: 'floorLamp',       x: 53 * 64 + 32, y: 33 * 64 - 8, variant: 2 },   // a torchiere
        { type: 'floorClutter',    x: 55 * 64 + 32, y: 34 * 64 - 8 },
        { type: 'wasteBin',        x: 52 * 64 + 32, y: 30 * 64 },

        // Physics Lab (cols 6-15, rows 43-48): physics bench tops in two rows (45, 47) either side of
        // the door's column, two stools at each, Webb and Volkov each at one (Volkov's stool moved
        // off his spot); glassware and a sink at the ends of the east rows; the chalkboard, the
        // apparatus case
        { type: 'apparatusCase',   x:  6 * 64 + 32, y: 43 * 64 },
        { type: 'chalkboard',      x: 13 * 64 + 20, y: 43 * 64 },   // east a little: the poster's slot by the door
        // the bench tops by row: the base, the cart on its ramp; the pendulum, the coils
        ...withSeats(LAB_STOOL, [{ type: 'labBenchPhysics', x: 8 * 64, y: 46 * 64, variant: 1 }], [-36, 72]),   // Webb's spot clear
        ...withSeats(LAB_STOOL, [{ type: 'labBenchPhysics', x: 8 * 64, y: 48 * 64, variant: 3 }], [-36, 36]),
        ...withSeats(LAB_STOOL, [{ type: 'labBenchPhysics', x: 13 * 64, y: 46 * 64, variant: 2 }], [-36, 72]),
        ...withSeats(LAB_STOOL, [{ type: 'labBenchPhysics', x: 13 * 64, y: 48 * 64, variant: 4 }], [-36, 36]),
        { type: 'equipmentCabinet', x: 15 * 64 + 32, y: 46 * 64 - 8 },
        { type: 'labSink',         x: 15 * 64 + 32, y: 48 * 64 - 8 },

        // Writing Center (cols 19-28, rows 43-48): the dictionary and a shelf at the ends of the back
        // wall, the Macs on desks with chairs inside them, the whiteboard east of the back door, a
        // sofa at the front; Casey's ASL poster over the west desk, the magazine rack over the east
        // one (clear of the whiteboard, whose east edge is at 1701)
        { type: 'dictionaryStand', x: 19 * 64 + 32, y: 43 * 64 },
        ...withSeats(OFFICE_CHAIR, [20, 27].map(c => ({ type: 'desk', x: c * 64 + 32, y: 43 * 64, variant: 2 }))),
        { type: 'whiteboard',      x: 25 * 64 + 32, y: 43 * 64 },
        { type: 'shelf',           x: 28 * 64 + 32, y: 43 * 64, variant: 11 },
        { type: 'posterAsl',       x: 1322,         y: 43 * 64 + 2 },
        { type: 'litmagRack',      x: 1750,         y: 43 * 64 + 2 },
        { type: 'sofa',            x: 20 * 64 + 32, y: 48 * 64 + 56, variant: 12 },

        // Bio Lab (cols 40-50, rows 43-48): behind the station's bench on the back wall, two more
        // rows (45, 47) either side of a lane at cols 44-45, two stools at each, Jamal at the
        // first; down the east wall the eyewash and Maria's fry tank; the specimen jars
        ...withSeats(LAB_STOOL, [
            { type: 'labBench',    x: 42 * 64,      y: 46 * 64, variant: 1 },
            { type: 'labBench',    x: 42 * 64,      y: 48 * 64, variant: 2 },   // a dissection
            { type: 'labBench',    x: 48 * 64,      y: 48 * 64, variant: 3 },   // petri dishes under the lamp
        ], [-36, 36]),
        ...withSeats(LAB_STOOL, [{ type: 'labBench', x: 48 * 64, y: 46 * 64, variant: 4 }], [-36, 72]),   // Maria's spot clear; slides at the microscope
        { type: 'specimenShelf',   x: 50 * 64 + 32, y: 43 * 64 },
        { type: 'eyewashStation',  x: 50 * 64 + 36, y: 46 * 64 - 8 },
        { type: 'fryTank',         x: 50 * 64 + 32, y: 48 * 64 - 8 },   // Maria's salmon fry

        // Stats & Soc Sci, the stats reading room (cols 6-15, rows 56-61; design/collision.md §4): on
        // the back wall a shelf, the texts and printed tables, a shelf of bound journals, the clock,
        // the department typewriter, the whiteboard, a cabinet. No computers (1996: they're in the
        // CS Lab)
        { type: 'shelf',           x:  6 * 64 + 32, y: 56 * 64, variant: 4 },   // an office shelf
        { type: 'statsBooks',      x:  7 * 64 + 32, y: 56 * 64, variant: 2 },   // mustard and sage binders
        { type: 'cardSorter',      x:  8 * 64 + 52, y: 56 * 64 },   // the old shelf's place, 20 px east, clear of the binders
        { type: 'wallClock',       x:  9 * 64 + 32, y: 56 * 64 + 2 },
        { type: 'typewriterTable', x: 11 * 64 + 32, y: 56 * 64 },
        { type: 'whiteboard',      x: 14 * 64,      y: 56 * 64 },   // over the seminar table's middle, clear of Nair's tray
        { type: 'filingCabinet',   x: 15 * 64 + 32, y: 56 * 64, variant: 3 },   // olive
        // Nair's tray (Stats 101), the Faculty Offices' hand-in box hung as Marriott's is, between the
        // typewriter and the whiteboard, over its station
        { type: 'statsHandInBox',  x: 12 * 64 + 32, y: 56 * 64 + 2, station: 'stats-hand-in-box' },

        // Library: a carrel and the microfiche reader on the back wall (no chairs: the stacks stand
        // right in front of them), the circulation desk by the front door, the newspaper sticks in
        // the front-west corner, clear of col 20's lane from the back door
        { type: 'studyCarrel',     x: 25 * 64 + 24, y: 56 * 64, station: 'study-carrel' },
        { type: 'microficheReader', x: 29 * 64 + 32, y: 56 * 64 },
        { type: 'circulationDesk', x: 28 * 64,      y: 61 * 64 + 56 },
        { type: 'newspaperRack',   x: 19 * 64 + 28, y: 62 * 64 - 8 },

        // CS Lab (cols 40-50, rows 56-61): the whiteboard between the station desks; two rows of
        // desks (58, 60) in pairs, each worked from the row south of it, row 57 the lane to the
        // stations and cols 45-46 the lane from the door
        // Each desk's screen its own (csStation v2-v11, 13 of the 15 past the base); the banner over
        // the whiteboard, based just in front of it; the cable runs on the floor from the server
        // rack, between the desk rows and along the front; the minicomputer in the back-west corner,
        // 7 px into the wall's inner face so it clears the first station's desk (moving the desk
        // east instead would put its footprint on the back door's column, 42); the beanbag against
        // the back wall east of the back door (cols 42 and 45-46 are the ways to the desks); the
        // pizza box in the col 49 gap a row in from the front (the print tray's spot is (49, 61));
        // the keyboards at the gap's head, beside the rack (in front of it, (50, 58), the rack hides them)
        { type: 'csWhiteboard',    x: 46 * 64,      y: 56 * 64 },
        { type: 'csBanner',        x: 46 * 64,      y: 56 * 64 + 8 },
        ...withSeats(CS_CHAIR, [59, 61].flatMap((y, j) => [40, 41, 43, 44, 47, 48].map((c, i) =>
            ({ type: 'csStation', x: c * 64 + 32, y: y * 64, variant: [[6, 1, 3, 11, 5, 7], [8, 4, 2, 9, 3, 6]][j][i] })))
            .filter(p => !(p.x === 47 * 64 + 32 && p.y >= 61 * 64))),     // the front row's at col 47 is the aide's desk
        { type: 'csStation', x: 47 * 64 + 32, y: 61 * 64, variant: 3, station: 'aide-desk' },
        { ...CS_CHAIR, x: 47 * 64 + 32, y: 61 * 64 + CHAIR_DROP, station: 'aide-desk' },
        { type: 'csCableRuns',     x: 2560 + 344,   y: 3778 },
        { type: 'minicomputer',    x: 40 * 64 + 27, y: 58 * 64 },
        { type: 'beanbag',         x: 43 * 64 + 32, y: 57 * 64 - 8 },
        { type: 'pizzaBox',        x: 49 * 64 + 32, y: 61 * 64 - 8 },
        { type: 'keyboardCrate',   x: 49 * 64 + 32, y: 59 * 64 - 8 },

        // Registration (cols 54-63, rows 56-61; lists.md §2.4): linked benches in two rows either
        // side of the lane from the front door (col 58), facing the counter; the rope at the head
        // of the line, the ticket stand inside the door, the cooler and the ficus as one corner,
        // the rack between window 60 and the back door; the schedule, a cabinet, the clock
        ...[55 * 64 + 32, 60 * 64 + 32].flatMap(x => [59, 61].map(r => ({ type: 'waitingChairs', x, y: r * 64, variant: 2 }))),
        { type: 'queueStanchions', x: 60 * 64,      y: 57 * 64 },
        { type: 'takeANumber',     x: 57 * 64 + 32, y: 62 * 64 - 8 },
        { type: 'waterCooler',     x: 62 * 64 + 32, y: 62 * 64 - 8 },
        { type: 'ficus',           x: 63 * 64 + 32, y: 62 * 64 - 8 },
        { type: 'registrationRack', x: 61 * 64 + 32, y: 56 * 64 },
        { type: 'registrationSchedule', x: 3616,    y: 56 * 64 + 2 },   // the quarter's, between the west windows
        { type: 'filingCabinet',   x: 63 * 64 + 32, y: 56 * 64 },
        { type: 'wallClock',       x: 3495,         y: 56 * 64 + 2 },   // the west end, the schedule in its place

        // Faculty Offices (cols 6-15, rows 67-75): office desks in pairs, two rows (70, 73) either
        // side of the door's column, each with its chair south of it; cubicle partitions between
        // the rows (row 72, behind the second row's desks), a bank of cabinets facing the
        // back-wall shelves
        // the back row's four are the other faculty's (FACULTY_DESKS), the rest the base
        ...[71, 74].flatMap(y => [7, 9, 12, 14].flatMap(c => withSeats({ ...OFFICE_CHAIR, variant: y === 71 ? FACULTY_CHAIRS[c] : 1 },
            [{ type: 'officeDesk', x: c * 64, y: y * 64, variant: y === 71 ? FACULTY_DESKS[c] : ADJUNCT_DESKS[c] || 1 }]))),
        ...partitionRun(6, 9, 73 * 64 - 8),
        ...partitionRun(11, 13, 73 * 64 - 8),
        { type: 'shelf',           x: 12 * 64 + 32, y: 67 * 64, variant: 11 },  // the office shelf in the room's mahogany
        { type: 'deptMailboxes',   x: 14 * 64 + 32, y: 67 * 64 },
        // the CS 101 pilot's hand-in box east of Marriott's desk, over the box's station, and his
        // office-hours card west of it, between the desk and the filing cabinet
        { type: 'handInBox',       x: 11 * 64 + 40, y: 67 * 64 + 2, station: 'hand-in-box' },
        { type: 'officeHoursCard', x:  9 * 64 + 32, y: 67 * 64 + 2 },
        { type: 'filingCabinet',   x:  8 * 64 + 40, y: 67 * 64 },
        ...[870, 914, 958, 1002].map(x => ({ type: 'filingCabinet', x, y: 69 * 64 })),   // one bank, shoulder to shoulder out from the east wall: the mail corner's divider

        // Campus Café (cols 19-28, rows 67-75): the menu board and pastry case either side of
        // the counter, the parol hung between the windows; the communal table in the south band
        // (row 74, cols 20-22), the book-swap shelf on the west wall (rows 71-72); the reading
        // corner in the east, half a cell in from the wall, so its pieces straddle cols 27-28: the
        // armchairs either side of the coffee table on its rug, the rug's east edge on the wall
        { type: 'menuBoard',       x: 21 * 64 + 32, y: 67 * 64 },
        { type: 'pastryCase',      x: 25 * 64 + 16, y: 67 * 64 },
        { type: 'cafeParol',       x: 23 * 64 + 32, y: 67 * 64 + 2 },
        { type: 'cafeCommunalTable', x: 21 * 64 + 32, y: 75 * 64 - 6, stations: [...CAFE_COMMUNAL, ...CLUB_FAR] },   // its benches' seats, west to east, near then far (71c, 91)
        { type: 'cafeBookSwap',    x: 19 * 64 + 22, y: 73 * 64 - 8 },
        { type: 'cafeRug',         x: 29 * 64 - 68, y: 74 * 64 - 74 },
        { type: 'armchair',        x: 28 * 64,      y: 73 * 64, variant: 4 },   // brown leather
        { type: 'cafeCoffeeTable', x: 28 * 64,      y: 74 * 64 - 12 },
        { type: 'armchair',        x: 28 * 64,      y: 75 * 64, variant: 4 },

        // Lecture Hall: the screen and clock on the board wall, the lectern beside the board, the
        // projector cart in the aisle; the lecturer's floor is rows 67-68, so the rolling board
        // and a bin stand at its east end
        { type: 'pulldownScreen',  x: 43 * 64,      y: 67 * 64 + 2 },
        { type: 'wallClock',       x: 52 * 64 + 32, y: 67 * 64 + 2 },
        { type: 'lectern',         x: 49 * 64 + 32, y: 69 * 64 },
        { type: 'projectorCart',   x: 48 * 64,      y: 72 * 64 },
        { type: 'rollingWhiteboard', x: 55 * 64 + 32, y: 69 * 64 - 8 },
        { type: 'wasteBin',        x: 55 * 64 + 40, y: 70 * 64 - 8 },

        // Bookstore (cols 5-14, rows 82-86; lists.md §2.4): two pairs of retail bays either side of
        // the register (v5 and v10 mixed, so none repeats the one beside it); in front of them a
        // shelving row (the island, Ruth's barrister case, the textbook bins) and the returns cart
        // at its west end, an aisle, and one display at the door: the spinners, the two tables,
        // the Wonderwood rack. Ruth reaches the floor through (7, 83)
        { type: 'shelf',           x:  6 * 64,      y: 82 * 64, variant: 5 },
        { type: 'shelf',           x:  7 * 64 + 32, y: 82 * 64, variant: 10 },
        { type: 'shelf',           x: 12 * 64,      y: 82 * 64, variant: 10 },
        { type: 'shelf',           x: 13 * 64 + 32, y: 82 * 64, variant: 5 },
        { type: 'islandBookshelf', x:  6 * 64,      y: 84 * 64 - 8 },
        { type: 'barristerCase',   x: 11 * 64 + 48, y: 83 * 64 + 40 },
        { type: 'textbookBins',    x: 13 * 64 + 12, y: 84 * 64 - 8 },
        { type: 'returnsCart',     x:  5 * 64 + 32, y: 85 * 64 - 8 },
        { type: 'cardSpinner',     x:  8 * 64 + 28, y: 86 * 64 - 8 },
        { type: 'spinnerRack',     x: 10 * 64 + 24, y: 86 * 64 - 8 },
        { type: 'bookTable',       x:  8 * 64,      y: 86 * 64 + 56 },
        { type: 'bookTable',       x: 11 * 64,      y: 86 * 64 + 56 },
        { type: 'wonderwoodRack',  x: 13 * 64 + 32, y: 87 * 64 - 8 },

        // Sandwich Shop (cols 42-51, rows 82-86): two tables either side of the door
        { type: 'cafeTable',       x: 43 * 64 + 32, y: 86 * 64, variant: 1 },   // the base: v2 and v3 are the café's
        { type: 'cafeTable',       x: 50 * 64 + 32, y: 86 * 64, variant: 1 },

        // The old hotel: its key pigeonholes still on the back wall
        { type: 'mailPigeonholes', x: 22 * 64 + 32, y: 82 * 64 + 2 },
        { type: 'luggageCart',     x: 27 * 64 + 32, y: 85 * 64 - 8 },   // under its sheet, against the east wall

        // ── P2 room props (§6.6) ─────────────────────────────────────────
        // Tall pieces stand on back or side walls, never against the front sill
        // The Ballast: the band's stage in the front corner by the jukebox, stools at the bar
        // west of its station, the dartboard on the back wall between the sign and the bell
        { type: 'pubStage',        x: 27 * 64 + 32, y: 35 * 64 - 4 },
        ...[26 * 64 + 20, 27 * 64, 27 * 64 + 44].map(x => ({ type: 'barStool', x, y: 32 * 64 - 12, variant: 2 })),
        { type: 'dartboard',       x: 23 * 64 - 8,  y: 30 * 64 + 2 },   // 8 px west, clear of window 23's frame

        // Physics Lab: the oscilloscope cart behind Webb, the Van de Graaff in the east corner,
        // the optics table under the whiteboard, a row in front of the benches
        { type: 'oscilloscopeCart', x: 8 * 64 + 32, y: 43 * 64 },
        { type: 'vanDeGraaff',     x: 15 * 64 + 32, y: 43 * 64 },
        { type: 'opticsTable',     x: 12 * 64 + 32, y: 44 * 64 - 8 },

        // Writing Center: a tutoring table in front of each tutor and a third at the front east,
        // the sign-in stand by the door; armchairs round the sofa make a lounge in the west corner
        // (walnut: Okafor's the marked-up draft, Casey's the notebook, the third bare)
        ...tutoringTable(21 * 64, 47 * 64 - 8, 2, 3),     // Okafor's, her chair the east front one
        ...tutoringTable(26 * 64, 46 * 64 - 8, 3, 3),     // Casey's, the same
        ...tutoringTable(27 * 64, 48 * 64 - 8, 4, 3),
        { type: 'signinStand',     x: 24 * 64 + 20, y: 49 * 64 - 12 },
        { type: 'writingRug',      x: 1216 + 120,   y: 3000 },   // under the sofa and both armchairs
        { type: 'armchair',        x: 22 * 64 + 32, y: 49 * 64 - 8, variant: 8 },   // wingbacks, oxblood
        { type: 'armchair',        x: 19 * 64 + 32, y: 48 * 64 - 8, variant: 8 },
        // the tea cart beside the sofa, north of the east armchair (between that armchair and the
        // sign-in stand is the front door's column, 23)
        { type: 'teaCart',         x: 22 * 64 + 32, y: 48 * 64 - 8 },
        { type: 'rollingWhiteboard', x: 28 * 64 + 28, y: 46 * 64 - 8 },   // beside Mei's table

        // Bio Lab (windows at cols 45, 47, 49): the skeleton and the fridge west of the back door,
        // the fume hood behind Jamal on the brick between two windows
        { type: 'skeleton',        x: 40 * 64 + 32, y: 43 * 64 },
        { type: 'labFridge',       x: 41 * 64 + 32, y: 43 * 64 },
        { type: 'fumeHood',        x: 48 * 64 + 32, y: 43 * 64 },

        // Stats & Soc Sci: Nair's seminar table in two halves on two tutoring tables' places, its
        // two front chairs hers at (12, 59) and one at (14, 59); west of the door's column a quiet
        // table for work by hand, its footprint in row 59 (cols 7-8), two seminar chairs either side
        // of it, on the room's rug centred on them; the Galton board at (11, 57); the map chest
        // against the west wall in the SW corner, the ficus in the SE corner
        // (Stats 101: the two front chairs are her table's two sides' props, so its pointer finds them)
        { type: 'seminarTableW',   x: 13 * 64,      y: 60 * 64 - 64 },
        { type: 'seminarTableE',   x: 15 * 64,      y: 60 * 64 - 64 },
        { type: 'tutoringChairL',  x: 13 * 64 - 31, y: 60 * 64 - 8, variant: 2, station: 'stats-faculty-desk' },   // Nair's
        { type: 'tutoringChairL',  x: 15 * 64 - 31, y: 60 * 64 - 8, variant: 2, station: 'stats-office-desk' },    // the student's
        { type: 'statsRug',        x: 8 * 64,       y: 57 * 64 + 48 },
        { type: 'readingTable',    x: 8 * 64,       y: 60 * 64 - 8 },
        ...[58, 60].flatMap(r => [7, 8].map(c => ({ type: 'seminarChair', x: c * 64 + 32, y: (r + 1) * 64 - 16, variant: 2 }))),
        { type: 'galtonBoard',     x: 11 * 64 + 32, y: 58 * 64 - 8 },
        { type: 'mapChest',        x: 6 * 64 + 46,  y: 62 * 64 - 8 },
        { type: 'ficus',           x: 15 * 64 + 32, y: 62 * 64 - 8 },

        // CS Lab: the print station in the front corner, its tray worked from the cell west of it
        // (params.PRINTER.ROOM; its footprint just col 50, so that cell stays open), the server rack
        // on the east wall
        { type: 'printStation',    x: 50 * 64 + 32, y: 62 * 64 - 8, station: 'print-tray' },
        { type: 'serverRack',      x: 50 * 64 + 32, y: 60 * 64 - 4 },

        // Faculty Offices: the coat rack by the back door; down the east wall the coffee counter
        // and the water cooler, the copier in the front corner with the bins beside it; a plant
        // in the other front corner, a ficus by the back door
        { type: 'coatRack',        x:  6 * 64 + 28, y: 67 * 64 },
        { type: 'coffeeCounter',   x: 15 * 64,      y: 73 * 64 - 8 },
        { type: 'waterCooler',     x: 15 * 64 + 32, y: 74 * 64 - 8 },
        { type: 'photocopier',     x: 15 * 64 + 30, y: 76 * 64 - 8 },
        { type: 'wasteBin',        x: 14 * 64 + 16, y: 76 * 64 - 8 },
        { type: 'recyclingBin',    x: 14 * 64 + 44, y: 76 * 64 - 8 },
        { type: 'housePlant',      x:  6 * 64 + 28, y: 76 * 64 - 8 },
        { type: 'ficus',           x:  6 * 64 + 28, y: 69 * 64 - 8 },

        // Campus Café: a plant in the front corner, high-tops along the east wall
        { type: 'housePlant',      x: 19 * 64 + 28, y: 76 * 64 - 8 },
        { type: 'hightopTable',    x: 28 * 64 + 32, y: 69 * 64 - 8, variant: 2 },   // the café's green
        { type: 'hightopTable',    x: 28 * 64 + 32, y: 71 * 64 - 8, variant: 2 },

        // Bookstore: the magazine rack on the east wall (the rest with the room, above)
        { type: 'magazineRack',    x: 14 * 64 + 32, y: 85 * 64 - 8 },

        // Sandwich Shop: the window counter and its stools on the back wall to the west, the
        // cooler on the east wall, the chip rack by the counter
        { type: 'windowCounter',   x: 43 * 64 + 32, y: 82 * 64 },
        ...[42 * 64 + 40, 43 * 64 + 32, 44 * 64 + 24].map(x => ({ type: 'barStool', x, y: 82 * 64 + 44, variant: 1 })),
        { type: 'drinksCooler',    x: 51 * 64 + 30, y: 85 * 64 - 8 },   // on the east wall, below the roofline (audit #19)
        { type: 'chipRack',        x: 45 * 64 + 32, y: 85 * 64 - 8 },

        // The old hotel: its front desk before the pigeonholes, chairs stacked in the west
        // corner, crates in the east, the furniture under dust sheets
        { type: 'hotelDesk',       x: 22 * 64 + 32, y: 84 * 64 - 8 },
        { type: 'stackedChairs',   x: 18 * 64 + 20, y: 82 * 64 },
        { type: 'stackedChairs',   x: 18 * 64 + 46, y: 82 * 64 },
        { type: 'crate',           x: 26 * 64 + 32, y: 82 * 64 },
        { type: 'crate',           x: 27 * 64 + 32, y: 82 * 64 },   // no stack here: it would rise over the back wall
        { type: 'dustSheetSofa',   x: 20 * 64,      y: 87 * 64 - 8 },
        { type: 'dustSheetSofa',   x: 26 * 64,      y: 86 * 64 - 8 },
        { type: 'dustSheetSofa',   x: 20 * 64,      y: 85 * 64 - 8 },     // the lobby's furniture, sheeted
        { type: 'stackedChairs',   x: 18 * 64 + 20, y: 84 * 64 - 8 },
        { type: 'stackedChairs',   x: 18 * 64 + 46, y: 84 * 64 - 8 },
        { type: 'crate',           x: 24 * 64 + 32, y: 86 * 64 - 8 },
        { type: 'crate',           x: 25 * 64 + 32, y: 87 * 64 - 8 },
        { type: 'crate',           x: 24 * 64 + 32, y: 84 * 64 - 8 },
        { type: 'crate',           x: 25 * 64 + 32, y: 84 * 64 - 8 },
        { type: 'crateOnTop',      x: 25 * 64,      y: 84 * 64 - 7 },

        // The ruins: rubble at the wall feet, a fallen beam, weeds through the floor
        { type: 'rubblePile',      x: 55 * 64 + 40, y: 43 * 64 + 28 },   // Health Sciences
        { type: 'rubblePile',      x: 61 * 64 + 20, y: 43 * 64 + 28 },
        { type: 'rubblePile',      x: 63 * 64 + 30, y: 46 * 64 + 40 },
        { type: 'fallenBeam',      x: 58 * 64 + 32, y: 46 * 64 + 50 },
        ...[[56, 45], [60, 47], [54, 48], [62, 44], [59, 43]].map(([c, r]) =>
            ({ type: 'weedClump', x: c * 64 + 20 + (cellHash(c, r) & 31), y: r * 64 + 48 })),
        { type: 'rubblePile',      x: 57 * 64 + 20, y: 82 * 64 + 28 },   // Teaching Center
        { type: 'rubblePile',      x: 64 * 64 + 40, y: 82 * 64 + 28 },
        { type: 'rubblePile',      x: 55 * 64 + 30, y: 85 * 64 + 40 },
        { type: 'fallenBeam',      x: 61 * 64,      y: 84 * 64 + 40 },
        ...[[58, 84], [63, 85], [66, 83], [56, 86], [61, 82]].map(([c, r]) =>
            ({ type: 'weedClump', x: c * 64 + 20 + (cellHash(c, r) & 31), y: r * 64 + 48 })),

        // ── P2 outdoors (§6.6) ───────────────────────────────────────────
        // Customs Plaza: benches and the bike rack either side, a planter each side of the walk's
        // mouth on Cascade, the fountain; cols 33-36, the line down the stairs, stay clear
        { type: 'bikeRack',        x: 32 * 64,      y: 82 * 64 - 8 },
        { type: 'parkBench',       x: 32 * 64,      y: 84 * 64 - 8, variant: 1 },
        { type: 'parkBench',       x: 38 * 64,      y: 84 * 64 - 8, variant: 1 },
        { type: 'drinkingFountain', x: 37 * 64 + 32, y: 86 * 64 - 8 },
        { type: 'planter',         x: 32 * 64 + 32, y: 88 * 64 - 8 },
        { type: 'planter',         x: 37 * 64 + 32, y: 88 * 64 - 8 },

        // The Esplanade: benches looking over the water, clear of the gangways and the quay
        // on the Esplanade's north row, each a col clear of the lamps, rings and bollards on its
        // south row, so the two-row walk stays open (tools/street_check.js)
        // silvered by the salt air, the two at the ends the oldest, with memorial plaques (lists.md §1)
        ...[[6, 3], [19, 2], [54, 2], [61, 3]].map(([c, variant]) => ({ type: 'parkBench', x: c * 64, y: 96 * 64 - 8, variant })),
    ],

    // Player start: Spruce Street outside the dorm, beside Jordan for the Day 0 greeting
    startPosition: { x: 43 * 64, y: 26 * 64 },
};

// Each Larch Hill house's front: a stoop at its door, and if it has a yard, a mailbox beside its
// path and a picket fence along the yard on Larch Street, on most houses. Which side the mailbox
// stands and whether the yard is fenced come from cellHash at the door, so neighbours vary
function houseFronts(level) {
    const ts = level.tileSize;
    const props = [];
    for (const lot of LARCH_HILL.filter(lot => lot.name === 'House')) {
        const r = lot.row + lot.height - 1, street = lot.street;
        const door = level.tiles[r].findIndex((t, c) => c >= lot.col && t === params.TILES.DOOR);
        const h = cellHash(door, r);
        const mail = door + ((h & 4) ? 1 : -1);
        props.push({ type: 'porch', x: door * ts + ts / 2, y: (r + 1) * ts + 36 });
        if (lot.setback === 0) continue;
        props.push({ type: 'mailbox', x: mail * ts + ts / 2, y: street * ts - 2, variant: HOME_PIECES[lot.finish].mailbox });
        if ((h & 3) === 0) {
            // An unfenced yard has a hedge along its front instead, a segment every two cols
            // clear of the path and the mailbox, clipped or laurel by the yard
            for (let c = lot.col; c + 1 < lot.col + lot.width; c += 2) {
                if ([c, c + 1].some(x => x === door || x === mail)) { c -= 1; continue; }
                props.push({ type: (h & 8) ? 'hedgeClipped' : 'hedgeLaurel', x: (c + 1) * ts, y: street * ts });
            }
            continue;
        }
        for (let c = lot.col; c < lot.col + lot.width; c++) {
            if (c !== door && c !== mail) props.push({ type: 'picketFence', x: c * ts + ts / 2, y: street * ts });
        }
    }
    return props;
}
CAMPUS.props.push(...houseFronts(CAMPUS));

// A vacant lot's chain-link along its street side (its top row), open at the gate: each segment
// carries its own post at its west end, so a run's east end takes an end post; the For Sale sign
// stands just inside, west of the gate. Weeds come up in about one gravel cell in six behind the
// fence, off the ruts, nudged within the cell by the same hash
function lotFence({ c, r, w, h, gate }) {
    const ts = 64, y = r * ts + 48;
    const props = [];
    // every other panel plain, the rest a sign and brambles in turn, and one of those torn (only one a run)
    const odd = Array.from({ length: w >> 1 }, (_, i) => c + 2 * i + 1), torn = odd[cellHash(c, r) % odd.length];
    for (let col = c; col < c + w; col++) {
        if (col === gate) continue;
        const variant = (col - c) % 2 === 0 ? 1 : col === torn ? 3 : [2, 4][(col - c - 1) / 2 % 2];
        props.push({ type: 'chainlinkFence', x: col * ts + ts / 2, y, variant });
        if (col + 1 === gate || col + 1 === c + w) props.push({ type: 'chainlinkPost', x: (col + 1) * ts - 5, y });
    }
    props.push({ type: 'forSaleSign', x: (gate - 1) * ts + ts / 2, y: (r + 1) * ts + 48 });
    for (let row = r + 1; row < r + h; row++) for (let col = c; col < c + w; col++) {
        const hash = cellHash(col, row);
        if (col === gate || col === gate - 1 && row === r + 1 || hash % 6) continue;
        props.push({ type: 'weedClump', x: col * ts + 16 + (hash >>> 8) % 33, y: row * ts + 24 + (hash >>> 16) % 33 });
    }
    return props;
}
CAMPUS.props.push(...VACANT_LOTS.flatMap(lotFence));

// A doormat outside every street door that has no porch (a house's porch is its step; audit #7):
// the campus mat (5) at the academic doors (CAMPUS_MAT), a home's its own (HOME_PIECES), else the base
const CAMPUS_MAT = ['Physics Lab', 'Writing Center', 'Stats & Soc Sci', 'Library', 'Faculty Offices', 'Bio Lab', 'CS Lab', 'Registration', 'Lecture Hall'];
CAMPUS.props.push(...CAMPUS.buildings.filter(b => b.name !== 'House').flatMap(b => {
    const d = streetDoors(CAMPUS, b);
    const variant = CAMPUS_MAT.includes(b.name) ? 5 : (HOME_PIECES[b.finish] || {}).doormat || 1;
    return d ? d.cols.map(c => ({ type: 'doormat', x: c * 64 + 32, y: d.front ? (d.row + 1) * 64 + 4 : d.row * 64 - 24, variant })) : [];
}));

// The Esplanade's railing along the top of the seawall, open at each gangway (the cell where a
// dock's gangway runs down onto its floats) and at the mooring bollard beside it, to the east.
// Each segment carries its post at its west end, so a run's east end takes an end post. The rail
// draws on the seawall's top edge; its base is 8 px below that (its foot, entities/props.js)
const GANGWAYS = [10, 47];
function esplanadeRailing(level) {
    const ts = level.tileSize, y = 97 * ts;
    const railY = y + 8;
    const seawall = c => level.tiles[97][c] === params.TILES.SEAWALL && level.tiles[96][c] === params.TILES.PAVERS;
    const railed  = c => seawall(c) && !GANGWAYS.includes(c) && !GANGWAYS.includes(c - 1);
    const props = [];
    for (let c = 0; c < level.tiles[93].length; c++) {
        if (GANGWAYS.includes(c)) props.push({ type: 'gangway', x: c * ts + ts / 2, y: 99 * ts + 2 });
        if (GANGWAYS.includes(c - 1)) props.push({ type: 'mooringBollard', x: c * ts + 20, y: y - 2 });
        if (!railed(c)) continue;
        props.push({ type: 'seawallRailing', x: c * ts + ts / 2, y: railY });
        if (!railed(c + 1)) props.push({ type: 'seawallRailPost', x: (c + 1) * ts + ts / 2, y: railY });
    }
    return props;
}
CAMPUS.props.push(...esplanadeRailing(CAMPUS));

// A reading corner: an armchair in cell (c, r) on a round rug, a globe or a ficus (`extra`) behind
// it to the east
const readingCorner = (c, r, extra) => [
    { type: 'roundRug', x: c * 64 + 32,       y: r * 64 + 8 },
    { type: 'armchair', x: c * 64 + 32,       y: (r + 1) * 64 - 8 },
    { type: extra,      x: (c + 1) * 64 + 28, y: r * 64 - 8 },
];

// Each Larch Hill home's furniture, by kind, laid out from its inside rectangle (x0, y0, w cells
// wide, 5 deep), clear of the door's column, which runs from the door to the NPC's spot two rows
// in. A house or condo sleeps in the west, cooks in the east, sits at the front; an empty house
// is mid-move
const HOME_FURNITURE = {
    // Bed and shelf at the west end of the back wall, the kitchen counter at the east end with the
    // table in front of it, the sofa in the front corner, the rug inside the door
    home: ({ x0, y0, w, door }, bed = 'bed') => [
        { type: bed,              x: x0 * 64 + 32,           y: (y0 + 1) * 64 },
        { type: 'shelf',          x: (x0 + 2) * 64,          y: y0 * 64 },
        { type: 'kitchenCounter', x: (x0 + w - 2) * 64 + 32, y: y0 * 64 },
        { type: 'kitchenTable',   x: (x0 + w - 2) * 64 + 32, y: (y0 + 3) * 64 - 8 },
        { type: 'sofa',           x: (x0 + 1) * 64,          y: (y0 + 5) * 64 - 8 },
        { type: 'rug',            x: door * 64 + 32,         y: (y0 + 1) * 64 + 16 },
    ],
    // The TV on the back wall over the rug, a lamp by the west wall behind the sofa; a wide house
    // has room for a reading corner by the shelf
    House: room => [
        ...HOME_FURNITURE.home(room, 'bedDouble'),
        { type: 'crtTv',     x: room.door * 64 + 32, y: room.y0 * 64 },
        { type: 'floorLamp', x: room.x0 * 64 + 24,   y: (room.y0 + 4) * 64 - 8 },
        ...(room.w > 7 ? readingCorner(room.x0 + 2, room.y0 + 2, 'globe') : []),
    ],
    // The desk and its chair out from the west wall, a plant in the front corner
    Condo: room => [
        ...HOME_FURNITURE.home(room),
        ...withSeats(OFFICE_CHAIR, [{ type: 'officeDesk', x: (room.x0 + 1) * 64, y: (room.y0 + 3) * 64 - 8 }]),
        { type: 'housePlant', x: (room.x0 + room.w - 1) * 64 + 32, y: (room.y0 + 5) * 64 - 8 },
    ],
    // Grads two to a flat (`beds` on the lot says otherwise), a bed and desk each at either end,
    // their spots in front; a poster over the first bed, the floor not quite clear. A flat for
    // one has a reading corner where the second bed would be
    'Student Apts': ({ x0, y0, w, door, beds }) => [
        { type: 'bed',  x: x0 * 64 + 32,       y: (y0 + 1) * 64 },
        ...withSeats(OFFICE_CHAIR, [{ type: 'desk', x: (x0 + 1) * 64 + 32, y: y0 * 64, variant: 1 }]),
        ...(beds > 1 ? [
            { type: 'bed',  x: (x0 + w - 1) * 64 + 32, y: (y0 + 1) * 64 },
            ...withSeats(OFFICE_CHAIR, [{ type: 'desk', x: (x0 + w - 2) * 64 + 32, y: y0 * 64, variant: 1 }]),
        ] : readingCorner(x0 + w - 2, y0 + 1, 'ficus')),
        { type: 'shelf',        x: door * 64 + 32,         y: y0 * 64 },
        { type: 'sofa',         x: (x0 + 2) * 64,          y: (y0 + 5) * 64 - 8 },
        { type: 'miniFridge',   x: (x0 + w - 1) * 64 + 32, y: (y0 + 5) * 64 - 8 },
        { type: 'wallPoster',   x: x0 * 64 + 32,           y: y0 * 64 + 2 },
        { type: 'floorClutter', x: (x0 + w - 3) * 64 + 32, y: (y0 + 5) * 64 - 8 },
    ],
    // House 6: boxes on the back wall and piled in the room, the sofa under a sheet, a round rug
    // laid out ready, the ladder and paint where the walls are being done
    empty: ({ x0, y0, w }) => [
        { type: 'movingBoxes',   x: x0 * 64 + 36,           y: y0 * 64 },
        { type: 'movingBoxes',   x: (x0 + 1) * 64 + 32,     y: (y0 + 3) * 64 - 8 },
        { type: 'movingBoxes',   x: (x0 + 5) * 64 + 32,     y: (y0 + 3) * 64 - 8 },
        { type: 'fileBoxes',     x: (x0 + 4) * 64 + 32,     y: (y0 + 4) * 64 - 8 },
        { type: 'fileBoxes',     x: (x0 + 6) * 64 + 32,     y: (y0 + 2) * 64 - 8 },
        { type: 'roundRug',      x: (x0 + 5) * 64 + 32,     y: (y0 + 3) * 64 + 8 },
        { type: 'dustSheetSofa', x: (x0 + 1) * 64,          y: (y0 + 5) * 64 - 8 },
        { type: 'stepladder',    x: (x0 + w - 2) * 64 + 32, y: y0 * 64 },
        { type: 'paintTins',     x: (x0 + w - 1) * 64 + 24, y: y0 * 64 + 28 },
    ],
};
// Every other lot along a street mirrors its kind's layout east to west, so no two neighbours
// show the same room (audit #5); the residents' own things come with the art
CAMPUS.props.push(...LARCH_HILL.flatMap(lot => {
    const room = { x0: lot.col + 1, y0: lot.row + 1, w: lot.width - 2,
                   door: lot.col + Math.floor((lot.width - 1) / 2), beds: lot.beds || 2 };
    const props = HOME_FURNITURE[lot.empty ? 'empty' : lot.name](room);
    const along = LARCH_HILL.filter(l => l.street === lot.street).indexOf(lot);
    const mid = (room.x0 + room.w / 2) * 64;
    return homePieces(lot, along % 2 === 0 ? props : props.map(p => ({ ...p, x: 2 * mid - p.x })));
}));

// Each resident's own things (audit #5), placed after the mirroring, in cells each home leaves
// free (the fill check and the routes cover them). Wall pieces hang on the back wall's line
const inCell = (c, r) => ({ x: c * 64 + 32, y: (r + 1) * 64 - 8 });   // a floor piece standing in cell (c, r)
CAMPUS.props.push(
    { type: 'crtManuals',      ...inCell(8, 9) },                                   // Marriott, House 1
    { type: 'homeComputerDesk', x: 5 * 64 + 10, y: 5 * 64 },                     //   where the TV stood, between the shelf and the counter
    { ...OFFICE_CHAIR,         x: 5 * 64 + 10,  y: 5 * 64 + 32 },                //   its chair, on the rug
    { type: 'telescope',       x: 19 * 64 + 32, y: 10 * 64 - 8 },                // Webb, House 2: in front of the armchair, on the rug
    { type: 'framedEquation',  x: 21 * 64 + 32, y: 6 * 64 + 2 },                 //   over the bed
    { type: 'uprightPiano',    x: 17 * 64 + 32, y: 6 * 64 },                     //   where the TV stood, between windows 16 and 18
    { type: 'loom',            ...inCell(26, 5), x: 27 * 64 },                     // Ruth, House 3: half a cell east, clear of the wider double bed
    { type: 'bookPiles',       x: 1795,         y: 372 },                          //   between the loom and the rug
    { type: 'woodStove',       x: 31 * 64 + 32, y: 6 * 64 - 8 },                 //   at the kitchen end, the table beside it
    { type: 'bandPosterA',     x: 42 * 64 + 32, y: 4 * 64 + 2 },                 // Chebib, House 4: over the TV,
    { type: 'bandPosterB',     x: 40 * 64 + 32, y: 4 * 64 + 2 },                 //   over the counter, between his windows
    { type: 'aquarium',        ...inCell(38, 8) },
    { type: 'lpStack',         x: 40 * 64 + 2,  y: 440 },                          //   leaning on the armchair's west side
    { type: 'bicycle',         x: 55 * 64 + 32, y: 11 * 64 - 8 },                 // Owen, House 5
    { type: 'picnicCooler',    ...inCell(51, 7) },                                  //   beside the bed's foot, under the rods
    { type: 'rodRack',         x: 50 * 64 + 56, y: 6 * 64 + 2 },                 //   over the bed's head, the west corner
    { type: 'whiteboardModel', x: 9 * 64 - 4,   y: 22 * 64 - 8 },                // Nair, Condo 1: in the front corner, clear of the dinette
    { type: 'typewriterTable', ...inCell(18, 21) },                                 // Okafor, Condo 2
    { type: 'newspaperStack',  x: 17 * 64 + 44, y: 22 * 64 - 8 },                //   west of the typewriter
    { type: 'indexCardBoard',  x: 20 * 64 + 20, y: 19 * 64 + 2 },                //   over the bed's head, the shelf to the east wall
    { type: 'ficus',           ...inCell(31, 20) },                                 // Reyes, Condo 3: plants
    { type: 'housePlant',      ...inCell(25, 21) },
    { type: 'monitorCans',     ...inCell(41, 19) },                                 // Sam, Apt A: in front of his PC
    { type: 'pcOnCrates',      x: 41 * 64 + 32, y: 19 * 64 },                    //   on the wall's base, between the desks
    { type: 'seedcapRack',     x: 45 * 64 + 32, y: 19 * 64 + 2 },                // Travis, Apt A
    { type: 'statsBooks',      ...inCell(44, 19), variant: 1 },
    { type: 'fieldBoots',      ...inCell(55, 21) },                                 // Maria, Apt B: inside the door
    { type: 'aquarium',        ...inCell(53, 17) },                                 //   her terrarium
    { type: 'easel',           ...inCell(55, 17) },                                 // Casey, Apt B
    { type: 'phoneTable',      ...inCell(57, 19) },                                 //   her TTY on a table of its own, by the east wall, (57, 20–21) left open
    { type: 'ttyPhone',        ...inCell(57, 19) },
    { type: 'chessTable',      ...inCell(63, 19) },                                 // Dmitri, Apt C: beside the armchair, his reading end
    // the second pass (lists.md §2.4)
    { type: 'hangingPothos',   x: 1810,         y: 18 * 64 + 2 },                 // Dani, Condo 3: in window 28, between the shelf and the counter
    { type: 'spoolTable',      x: 44 * 64 + 48, y: 23 * 64 - 8 },                 // Apt A: in front of the futon, Travis's spot (44, 21) open
    { type: 'doorbellLight',   x: 3560,         y: 17 * 64 + 2 },                 // Apt B: beside the shelf over the door's column, clear of window 56
    { type: 'caseyManuscript', x: 54 * 64 + 32, y: 20 * 64 - 4 },                 //   Casey's book in chapter piles, (53-55, 19)
    { type: 'shortwaveRadio',  x: 4230,         y: 18 * 64 },                     // Dmitri, Apt C: on his desk
    { type: 'mokaGrinder',     x: 63 * 64 + 32, y: 23 * 64 - 8 },                 //   on the mini-fridge
    { type: 'washingLine',     x: 42 * 64 + 32, y: 16 * 64 - 2 },                 // the flats' yard: behind Apt A, clear of its wall's top
);

// ── New assets A: the street (design/new-assets.md, rank A) ──────────────────────────────────────
// Flat things first, by rule over the ground (decals: entities/props.js), each cell's pick and
// nudge fixed by cellHash and no cell taking two. SeasonSystem lays them for the season, and lays
// them again when it changes: the petals, leaves and puddles lie on 1 in N of their cells by
// params.SEASON_DECALS:
//  - petals in spring on every cherry's cell (the cherry walk) and on path and paver cells beside one
//    or under its crown (up to two rows north);
//  - leaf litter on path and paver cells beside a tree (the map's border woods aside; one in four
//    in fall);
//  - puddles on the wet open ground: Exchange Street, Cascade Avenue, the Esplanade, the quay's
//    south row, the Ballast lot (one in twelve in fall, one in six on a rain day; half small, a third
//    medium, the rest large);
//  - sidewalk wear on about one in ten street cells (Larch, Spruce, Terminal, Cascade);
//  - a manhole every nine cols in Cascade's lanes (row 92) and on Terminal (row 39), clear of the
//    plaza and the stairs, with a storm drain four cols on: on Terminal at the row's south edge, on
//    Cascade at a curb, north and south by turns;
//  - moss at the foot of the ruins', the old hotel's and The Ballast's walls, and by the stair flanks.
function streetDecals(level, season, weather) {
    const ts = level.tileSize, T = params.TILES, tiles = level.tiles;
    const used = new Set(), props = [];
    const at = (type, c, r, dx = 0, dy = 0) => { used.add(c + ',' + r); props.push({ type, x: c * ts + ts / 2 + dx, y: (r + 1) * ts + dy }); };
    const free = (c, r) => !used.has(c + ',' + r);
    const nudge = (h, k) => (h >>> k) % 17 - 8;
    const rows = level.tiles.length, cols = tiles[0].length;
    const border = (c, r) => c === 0 || r === 0 || c === cols - 1;
    const besideTree = (c, r) => [-1, 0, 1].some(dr => [-1, 0, 1].some(dc =>
        tiles[r + dr] && tiles[r + dr][c + dc] === T.TREE && !border(c + dc, r + dr)));

    // Petals (spring): on every cherry's cell and on 1 in N path and paver cells beside one or
    // under its crown (up to two rows north of it)
    const PETALS = ['petalsScatter', 'petalsFew', 'petalsDrift'];
    const { leaves, puddles, petals } = params.SEASON_DECALS;
    const cherry = (c, r) => tiles[r] && tiles[r][c] === T.TREE && (treeZone(level, c, r) || { types: [] }).types.includes('cherry');
    const besideCherry = (c, r) => [-1, 0, 1, 2].some(dr => [-1, 0, 1].some(dc => cherry(c + dc, r + dr)));
    if (petals[season]) tiles.forEach((row, r) => row.forEach((t, c) => {
        const h = cellHash(c + 433, r);
        if (cherry(c, r) || ((t === T.PATH || t === T.PAVERS) && besideCherry(c, r) && h % petals[season] === 0))
            at(PETALS[(h >>> 4) % 3], c, r, nudge(h, 8), nudge(h, 12) - 8);
    }));

    // Leaf litter
    const LEAVES = ['leavesScatter', 'leavesDrift', 'leavesClump', 'leavesFew'];
    tiles.forEach((row, r) => row.forEach((t, c) => {
        const h = cellHash(c + 911, r);
        if ((t === T.PATH || t === T.PAVERS) && besideTree(c, r) && leaves[season] && h % leaves[season] === 0)
            at(LEAVES[(h >>> 4) % 4], c, r, nudge(h, 8), nudge(h, 12) - 8);
    }));

    // Puddles
    const wet = [[0, 77, cols, 2], [0, 88, cols, 2], [0, 95, cols, 2], [27, 101, 16, 1], [10, 30, 9, 6]];
    const PUDDLES = ['puddleSmall', 'puddleSmall', 'puddleSmall', 'puddleMedium', 'puddleMedium', 'puddleLarge'];
    for (const [c0, r0, w, hgt] of wet) for (let r = r0; r < r0 + hgt; r++) for (let c = c0; c < c0 + w; c++) {
        const h = cellHash(c, r + 577);
        const odds = puddles[weather === 'rain' ? 'rain' : season];   // a rain day leaves rain's, any season
        if (tiles[r][c] === T.WALL || !free(c, r) || !odds || h % odds) continue;
        at(PUDDLES[(h >>> 4) % 6], c, r, nudge(h, 8), -16 + nudge(h, 12));
    }

    // Sidewalk wear
    const WEAR = ['wearCrack', 'wearPatch', 'wearStain'];
    for (const r of level.sidewalkRows) for (let c = 0; c < cols; c++) {   // the asphalt's wear: its own art, to come
        const h = cellHash(c + 313, r);
        if (tiles[r][c] === T.PATH && free(c, r) && h % 10 === 0) at(WEAR[(h >>> 4) % 3], c, r);
    }

    // Manholes and drains
    for (const c of [7, 16, 25, 43, 52, 61]) {
        at('manhole', c, 39, 0, -20);
        at('stormDrain', c + 4, 39, 0, -2);
    }
    [6, 15, 24, 42, 51, 60].forEach((c, i) => {
        at('manhole', c, 92, 0, -20);
        let d = c + 4;
        while (inCrosswalk(d)) d++;                              // drains stay out of the crosswalks
        if (i % 2) at('stormDrain', d, 89, 0, -12);              // the north curb (drawn mid-row 89)
        else       at('stormDrain', d, 94, 0, 30);               // the south curb (drawn mid-row 95)
    });

    // Asphalt wear: a patch or a crack on about one in ten lane cells, an oil drip on about one in
    // four bay cells (where cars stand), clear of the crosswalks and the street's other decals
    for (let r = 89; r <= 94; r++) for (let c = 1; c < cols - 1; c++) {
        const h = cellHash(c + 709, r), bay = r <= 90 && CASCADE.bays.some(b => c >= b && c < b + 5);
        if (tiles[r][c] !== T.ASPHALT || inCrosswalk(c) || !free(c, r)) continue;
        if (bay && h % 4 === 0) at('asphaltOil', c, r, nudge(h, 8), 32 + nudge(h, 12) / 2);
        else if (!bay && r >= 91 && h % 10 === 0) at((h >>> 4) % 2 ? 'asphaltCrack' : 'asphaltPatch', c, r, nudge(h, 8), nudge(h, 12));
    }

    // Moss: strips along a wall's foot, a patch or a crevice line here and there
    const footOf = (y, cs) => cs.forEach((c, i) => props.push({ type: i % 3 === 2 ? 'mossCrevice' : 'mossWallfoot', x: c * ts + ts / 2, y: y * ts + 16 }));
    footOf(50, [54, 55, 58, 62, 63]);          // the ruin on Walkway 1 (53, 42)
    footOf(88, [55, 56, 60, 65, 66]);          // the ruin on Cascade (54, 81)
    footOf(88, [18, 19, 24, 27]);              // the old hotel (17, 81)
    footOf(36, [20, 21, 25, 28, 29]);          // The Ballast's stone foundation, its south wall
    for (const [c, r] of [[32, 44], [37, 47], [32, 57], [37, 59], [32, 69], [37, 73]])   // the stair flanks
        props.push({ type: 'mossPatch', x: c * ts + (c < 35 ? ts - 16 : 16), y: r * ts + 40 });
    return props;
}

// Cascade Avenue's markings and the things that stand on its street (CASCADE). The drawn street is
// its rows a half row south (maps/autotile.js), mid-row 89 to mid-row 95, so the crosswalks' six
// cells and the bays' two sit a half row down; the double centre line lies on the 92/93 seam,
// broken at the crosswalks. The cars face west in their bays; the meters stand on the north
// sidewalk at the curb, the shelter and sign on the Esplanade's north row
function cascadeStreet(level) {
    const ts = level.tileSize, half = ts / 2, props = [];
    const put = (type, c, y, dx = 0) => props.push({ type, x: c * ts + half + dx, y });
    for (const [a, b] of CASCADE.crosswalks) for (let c = a; c <= b; c++) for (let r = 89; r <= 94; r++)
        put(c === a ? 'crosswalkLeft' : c === b ? 'crosswalkRight' : 'crosswalkMid', c, (r + 1) * ts + half);
    for (let c = 1; c < level.tiles[0].length - 1; c++) if (!inCrosswalk(c)) put('lineDoubleYellow', c, 93 * ts + 8);
    for (const c of new Set(CASCADE.bays.flatMap(b => [b, b + 5]))) {
        put('bayTick', c, 90 * ts + half);
        put('bayTickEnd', c, 91 * ts + half);
    }
    for (const b of CASCADE.bays) put('parkingMeter', b + 4, 89 * ts - 4);
    for (const [b, type] of Object.entries(CASCADE.cars)) props.push({ type, x: (+b + 2.5) * ts, y: 91 * ts - 2 });
    props.push({ type: 'busShelter', x: (CASCADE.shelter + 2) * ts, y: 96 * ts - 4 });
    put('busStopSign', CASCADE.stopSign, 96 * ts - 4);
    return props;
}
CAMPUS.props.push(...cascadeStreet(CAMPUS));

// The street's things that stand (design/new-assets.md A2-A7), at the cells the design gives,
// moved where two fell in one cell: on the north row of a street they stand against its north
// edge, on the south row against its south edge, so the street's other row stays a lane
const onNorth = (type, c, r, dx = 0) => ({ type, x: c * 64 + 32 + dx, y: r * 64 + 24 });
const onSouth = (type, c, r, dx = 0) => ({ type, x: c * 64 + 32 + dx, y: (r + 1) * 64 - 4 });
CAMPUS.props.push(
    // A2 newspaper boxes: three by the plaza on Cascade, two at the foot of the top flight
    onNorth('newsboxDaily', 28, 88, -16), onNorth('newsboxWeekly', 28, 88, 22), onNorth('newsboxRealestate', 29, 88, 0),
    onNorth('newsboxDaily', 30, 38, -14), onNorth('newsboxWeekly', 30, 38, 20),
    // City trash cans (Exchange's at (30, 77) moved to 28: the street sign has 30)
    ...[16, 40, 53].map(c => onNorth('streetTrashCan', c, 88)),
    onSouth('streetTrashCan', 37, 39),
    onNorth('streetTrashCan', 28, 77), onNorth('streetTrashCan', 39, 77),
    ...[7, 42].map(c => onNorth('streetTrashCan', c, 95)),    // clear of the crosswalk landings and the south row's pieces
    // Fire hydrants, the postal box by the plaza, the payphone at its east corner, the kiosk in it
    ...[3, 27, 52].map(c => onNorth('hydrant', c, 88)), onNorth('hydrant', 5, 38), onNorth('hydrant', 64, 38),
    onNorth('postalBox', 31, 88, -12),
    onNorth('payphonePedestal', 39, 88, -12),
    { type: 'posterKiosk', x: 37 * 64 + 32, y: 83 * 64 - 8 },
    // Street-name signs at the stair corners; Terminal's a col further west, so its blade clears
    // the top flight's west banner lamp
    onNorth('streetSignLarch', 32, 12, 20), onNorth('streetSignSpruce', 32, 25, 20), onNorth('streetSignTerminal', 31, 38, 20),
    onNorth('streetSignExchange', 30, 77, 20), onNorth('streetSignCascade', 30, 88, 20),
    // A3 blade signs beside each shop's street door, on its façade line, and awnings over two doors
    { type: 'bladeBookstore', x: 10 * 64 + 40, y: 88 * 64 + 22 },     // over the sidewalk, south of the sill
    { type: 'bladeSandwich',  x: 47 * 64 + 40, y: 88 * 64 + 22 },
    { type: 'bladeCafe',      x: 24 * 64 + 40, y: 77 * 64 + 22 },
    { type: 'bladeWriting',   x: 24 * 64 + 40, y: 50 * 64 + 22 },        // the Writing Center's mark, on the café's bracket
    { type: 'bladeBallast',   x: 24 * 64 + 32, y: 27 * 64 - 2 },        // on its post at Spruce's south edge
    { type: 'awningBookstore', x: 9 * 64 + 32, y: 88 * 64 + 24 },
    { type: 'awningSandwich',  x: 46 * 64 + 32, y: 88 * 64 + 28 },
    { type: 'awningStats',     x: 10 * 64 + 32, y: 63 * 64 + 24 },      // Stats & Soc Sci's mark, over its door
    onNorth('planter', 44, 50),                                        // the Bio Lab's, by its door, under the ivy
    // A4 lamp posts: along the Esplanade's railing every six cols (clear of the gangways and the
    // quay), and at the gaps between buildings on Terminal Street and Exchange Street
    ...ESPLANADE_LAMPS.map(c => ({ type: 'lampPost', x: c * 64 + 32, y: 97 * 64 - 6 })),
    ...ESPLANADE_LAMPS.map(c => ({ type: 'lampReflection', x: c * 64 + 32, y: 98 * 64 + 96 })),   // on the water, from the seawall's foot
    onSouth('lampPost', 17, 39), onSouth('lampPost', 52, 39),
    onNorth('lampPost', 17, 77), onSouth('lampPost', 56, 78),   // 56: at 130 art px tall, from 53 its head stood over the Lecture Hall's floor
    // A6 the flag on its own pole at the Customs House, on the quay's south row
    { type: 'flagpole', x: 41 * 64 + 32, y: 102 * 64 - 12 },
    { type: 'flagUs',   x: 41 * 64 + 32, y: 102 * 64 - 12 + 2 },
    // A7 four cars nose-in in the Ballast lot, either side of the gate's lane (col 14): the van, the
    // yellow 4x4 (the map's one), the box van and a sedan
    ...[['carPassengerVan', 11], ['carSuv', 13], ['carBoxVan', 16], ['carSedan', 18]].map(([type, c]) =>
        ({ type, x: c * 64, y: 33 * 64 - 6 })),
);

// The critters' seed spots (design/ambient-life.md §4), where the perched crows and gulls were: the
// crows' lawn cells on the lawns, the stair flank, the Ballast lot and the yards, which they spawn
// on first; the gulls' perches (x, y their foot, world px) on the dock pilings' tops, two railing
// posts and the quay, which a gull takes when it can. A perch over the water (`safe`) is one a
// gull stays put on when someone passes (CritterSystem)
CAMPUS.critterSeeds = {
    crow: [[12, 51], [21, 52], [31, 46], [16, 31], [11, 34], [59, 17], [3, 11]],
    gull: [
        ...[10 * 64 + 6, 18 * 64 - 6, 47 * 64 + 6, 61 * 64 - 6].map(x => ({ x, y: 99 * 64 - 2 - 128, safe: true, piling: true })),   // pilings (the cormorants' too)
        ...[21, 55].map(c => ({ x: c * 64 + 2, y: 97 * 64 + 8 - 92, safe: true })),                                   // railing posts
        { x: 29 * 64 + 40, y: 101 * 64 + 40 },                                                                        // the quay
    ],
};

// ── New assets B: the waterfront and edges (design/new-assets.md, rank B) ──────────────────────────
// Curbside carts: at each house's and condo's front path, on the street's north row on the side
// away from the mailbox (a lot with no path has them beside its door)
function curbsideCarts(level) {
    const ts = level.tileSize, props = [];
    for (const lot of LARCH_HILL.filter(lot => lot.name === 'House' || lot.name === 'Condo')) {
        const r = lot.row + lot.height - 1;
        const door = level.tiles[r].findIndex((t, c) => c >= lot.col && t === params.TILES.DOOR);
        const mailSide = (cellHash(door, r) & 4) ? 1 : -1;
        const c = lot.name === 'House' && lot.setback ? door - mailSide : door + 1;
        props.push({ type: 'garbageCart',   x: c * ts + 18, y: lot.street * ts + 24 });
        props.push({ type: 'recyclingCart', x: c * ts + 46, y: lot.street * ts + 24 });
    }
    return props;
}
CAMPUS.props.push(...curbsideCarts(CAMPUS));

// Brambles in the west and east lots between the woods and the trails (cols 1-3, 66-68), on about
// one grass cell in six there, A or B by the cell
const brambles = [];
CAMPUS.tiles.forEach((row, r) => row.forEach((t, c) => {
    const h = cellHash(c + 59, r);
    if (SIDE_LOTS.some(l => c >= l.c && c < l.c + l.w && r >= l.r && r < l.r + l.h) && t === params.TILES.GRASS && h % 6 === 0)
        brambles.push({ type: (h >>> 4) & 1 ? 'brambleA' : 'brambleB', x: c * 64 + 32 + (h >>> 8) % 17 - 8, y: (r + 1) * 64 - 8 });
}));
CAMPUS.props.push(...brambles,
    // B8 the Esplanade and the quay: life rings by the gangways (clear of the bollards and lamps),
    // the binoculars and cleats on the quay's south edge, the plaque, the espresso cart
    ...[13, 49].map(c => ({ type: 'lifeRing', x: c * 64 + 32, y: 97 * 64 - 6 })),
    { type: 'coinBinoculars',     x: 28 * 64 + 32, y: 102 * 64 - 10 },
    ...[31, 35, 39].map(c => ({ type: 'mooringCleat', x: c * 64 + 32, y: 102 * 64 - 4 })),
    { type: 'interpretivePlaque', x: 38 * 64 + 32, y: 96 * 64 - 8 },
    { type: 'espressoCart',       x: 44 * 64 + 32, y: 95 * 64 + 40 },     // clear of the railing in front of it
    // B9 the water: the log boom in the east bay, two buoys, the skiff at the boat dock's free
    // end, the kayak on its float
    { type: 'logBoom', x: 64 * 64, y: 104 * 64 + 40 },              // east of the tug, which covers cols 49-59
    { type: 'navBuoy', x: 20 * 64 + 32, y: 104 * 64 },
    { type: 'navBuoy', x: 45 * 64 + 32, y: 104 * 64 },
    { type: 'skiff',   x: 18 * 64 + 40, y: 100 * 64 - 8 },
    { type: 'kayak',   x: 49 * 64 + 32, y: 99 * 64 + 2 },     // on the tug pier's float: the boat covers its own
    // B10 the edges: two nurse logs in each lot beside the woods (in the woods the trees hide
    // them), the shorter with its hemlock seedlings (lists.md §3), mushrooms by one, mossy boulders
    { type: 'nurseLog',  x: 2 * 64 + 16,  y: 48 * 64 - 8 },
    { type: 'nurseLog',  x: 67 * 64 + 32, y: 68 * 64 - 8 },
    { type: 'nurseLogSeedlings', x: 2 * 64 + 16,  y: 76 * 64 - 8 },    // in the brambles' gaps
    { type: 'nurseLogSeedlings', x: 67 * 64 + 24, y: 61 * 64 - 8 },   // by the border's firs, clear of its maples' crowns
    { type: 'mushrooms', x: 3 * 64 + 40,  y: 48 * 64 + 10 },
    { type: 'mushrooms', x: 66 * 64 + 20, y: 68 * 64 + 10 },
    { type: 'mossyBoulder', x: 2 * 64 + 32,  y: 44 * 64 - 8 },
    { type: 'mossyBoulder', x: 67 * 64 + 16, y: 57 * 64 - 8 },
    // B11 Larch Hill: utility poles along the north edges of Larch and Spruce, in the gaps between
    // lots, so a pole never rises through a home (ART.md §5; tools/tall_prop_check.js), the condos'
    // cluster mailbox, raised beds in Ruth's and Chebib's yards. Row 10's pole at col 36, not the
    // stair axis (35), where it would cross the W
    ...[[12, [10, 23, 36, 48, 58]], [25, [11, 23, 37, 49, 59]]].flatMap(([r, cols]) =>
        cols.map(c => ({ type: 'utilityPole', x: c * 64 + 32, y: r * 64 + 14 }))),
    { type: 'clusterMailbox', x: 1 * 64 + 32,  y: 25 * 64 - 6 },
    { type: 'raisedBed',      x: 25 * 64 + 32, y: 11 * 64 - 8 },
    { type: 'raisedBed',      x: 39 * 64 + 32, y: 11 * 64 - 8 },
    // Wonderwood University's W at the stair head, on the stairs' axis (between cols 34
    // and 35), its footprint cols 34-35 of row 9, rows 10-11 its open forecourt (§8.1)
    { type: 'wMonument',      x: 35 * 64,      y: 10 * 64 },
    // B12 the entrance sign east of the top flight's foot (the design's (31, 38) holds the
    // Terminal sign and the newspaper boxes), signposts on the landings, the rail signs by the
    // Mill Line crossings
    { type: 'entranceSign', x: 39 * 64,      y: 38 * 64 + 24 },
    { type: 'signpost',     x: 31 * 64 + 16, y: 51 * 64 - 4 },
    { type: 'signpost',     x: 38 * 64 + 48, y: 64 * 64 - 4 },
    { type: 'railSign',     x: 5 * 64 + 16,  y: 64 * 64 - 4 },
    { type: 'railSign',     x: 66 * 64 - 16, y: 64 * 64 - 4 },
    { type: 'railSign',     x: 30 * 64 + 40, y: 64 * 64 - 4 },
    // B13 the ruins and the old hotel: posters and tags at eye height on their fronts' piers
    // (design/buildings-outside.md §1: the warehouse's at 20 and 22, its east bay the ghost sign's),
    // cones and a sawhorse
    ...[[56, 50], [60, 50], [59, 88], [63, 88], [20, 88], [22, 88]].map(([c, r], i) =>
        ({ type: i % 2 ? 'wallTags' : 'wheatpastePosters', x: c * 64 + 32, y: r * 64 + 1 })),
    { type: 'trafficCone', x: 55 * 64 + 20, y: 88 * 64 + 24 },
    { type: 'trafficCone', x: 55 * 64 + 52, y: 88 * 64 + 24 },
    { type: 'sawhorse',    x: 53 * 64 + 32, y: 50 * 64 + 24 },

    // ── New assets C: the rooms (rank C) ─────────────────────────────────────────────────────
    { type: 'backBar',            x: 27 * 64 + 48, y: 30 * 64 },          // The Ballast, behind the bar
    { type: 'waders',             x: 2764,         y: 43 * 64 + 2 },      // Bio Lab back wall, by the back door (col 42)
    { type: 'posterSalmonCycle',  x: 43 * 64 + 98, y: 43 * 64 + 2 },      //   66 px east of the periodic table's old place, leaving the waders room
    { type: 'posterEmSpectrum',    x: 11 * 64 + 36, y: 43 * 64 + 2 },      // Physics Lab back wall, between the door and the board
    { type: 'posterNetworkMap',   x: 40 * 64 + 32, y: 56 * 64 + 2 },      // CS Lab back wall, west end
    { type: 'signY2kReady',       x: 49 * 64 + 32, y: 56 * 64 + 2 },      // CS Lab back wall
    { type: 'signNowServing',     x: 58 * 64 + 32, y: 56 * 64 + 2 },      //   over the counter
    { type: 'bookReturn',         x: 25 * 64 + 32, y: 63 * 64 + 1, station: 'book-return' },      // Library front, by the door
    { type: 'diplomaBlack',       x: 10 * 64 + 16, y: 67 * 64 + 2 },      // Faculty Offices back wall
    { type: 'diplomaWood',        x: 11 * 64,      y: 67 * 64 + 2 },
    { type: 'lavaLamp',           x: 55 * 64 + 56, y: 30 * 64 + 1 },      // the dorm room, on a desk
);

// Seats with something left on them (ASSETS, the indoor repeats), named on seats nobody sits in: the
// Lecture Hall's back rows (no station, and none sat in over a simulated week) and lab stools away
// from the stations' (the Bio Lab's alone takes the lab coat). The CS Lab's are the crowd's, so none
const LEFT_ON = {
    'classroomChair 2784 4792': 2, 'classroomChair 3360 4664': 3,
    'labStool 868 3104': 2, 'labStool 2724 3104': 3,
};
CAMPUS.props = CAMPUS.props.map(p => LEFT_ON[`${p.type} ${p.x} ${p.y}`] ? { ...p, variant: LEFT_ON[`${p.type} ${p.x} ${p.y}`] } : p);
