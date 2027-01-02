// Building kits: every building is drawn from a PixelLab building kit, named by `kit:` in
// level.buildings (styles: design/campus-layout.md §3; piece maps: tools/tileset-meta).
//
// Kit walls are 12 art px thick, stand on a cell edge and rise 42 art px, so they are
// depth-sorted pieces, not tiles; only the floor is a tile. Our buildings have a one-cell wall
// ring. The kit's walls go on the ring's inner edges (north, east, west), so the whole interior
// is walkable, and on its outer edge at the south (the street front). Back and side walls stand
// full height; the front wall is cut down to a sill (its cap on its bottom course) so the room
// and anyone in it stay in view, except at the corners, where the side walls' ends show full
// height. The ring cells beside the side walls keep the outdoor ground.
//
// Collision follows the walls, not the ring: a kit building's ring cells are opened (floor), and
// thin solid boxes stand where the walls are (kitWallBoxes), blocking like solid props. The
// whole back ring row blocks, so nobody vanishes behind the back wall. walkableGrid closes every
// cell a box touches, so the path grid is the same as with a solid ring.
//
// Every kit shares create_building_kit's sheet layout (KIT_SHEET): 52 art px wide cells, as tall as
// the wall's face allows (52 + params.KIT_WALL_FACE: 136), piece i
// at column i % 10, its floor cell at (10, 52); windows sheets use the same cells, one window per
// column. A building picks its window with `window:` (else the kit's first) and its back-wall
// window columns with `windows:` (else every other column from the second, clear of doors, each
// moved out from behind what hides it: kitWindows). A kit's `frame` is where its window's frame
// lies across a column, world px (params.WINDOWS.FRAME where it isn't measured).
// Each kit's one-cell door is cell 0 of its own `doors` sheet (its image's `_door` file;
// tileset-meta `door_single`), at the kit's cell height and laid out like the S piece: a front door
// draws as a sill cell from it, a back-wall door as its full face. A ruin has no doors.
const BUILDING_KITS = {
    uwtBrick: { image: 'sprites/kit_uwt_brick.png',                       // A: warehouse brick
                windows: { image: 'sprites/kit_uwt_brick_windows.png', pieces: { arch: 0, sash: 2, glassFront: 4, storefront: 6, forLease: 8 } } },
    library:  { image: 'sprites/kit_library.png',                         // B: Snoqualmie neoclassical
                windows: { image: 'sprites/kit_library_windows.png', pieces: { arch: 0 } } },
    ballast:  { image: 'sprites/kit_ballast.png',                         // D: The Ballast
                windows: { image: 'sprites/kit_ballast_windows.png', pieces: { pane: 0, dayFront: 2 } } },   // dayFront: its front's unlit glass from outside (the AD 12-31; tileset-meta window_faces.day_front)
    dorm:     { image: 'sprites/kit_dorm.png', frame: [20, 44],           // E: brick residence hall
                windows: { image: 'sprites/kit_dorm_windows.png', pieces: { sash: 0 } } },
    lecture:  { image: 'sprites/kit_lecture.png',                         // C: new brick, built to match
                windows: { image: 'sprites/kit_lecture_windows.png', pieces: { band: 0 } } },
    condo:    { image: 'sprites/kit_condo.png', frame: [6, 58],           // H: hillside condos (a pedestrian door, audit #7)
                windows: { image: 'sprites/kit_condo_windows.png', pieces: { factory: 0 } } },
    shop:     { image: 'sprites/kit_shop.png',                            // J: small storefront
                windows: { image: 'sprites/kit_shop_windows.png', pieces: { shop: 0 } } },
    apartments: { image: 'sprites/kit_apartments.png', floors: 'floorsApartments', frame: [4, 60],  // F: '80s walk-up apartments
                  windows: { image: 'sprites/kit_apartments_windows.png', pieces: { slider: 0 } } },
};
// A ruin (design/campus-layout.md §6.4): style A run down (tileset-meta/kit_uwt_brick_ruin.json).
// Its back wall breaks differently along its length (chipped, broken twice as often, collapsed),
// every window with a broken top; the storefront's FOR LEASE card is on its first window only.
// A ruin has no doors, so no door sheet
BUILDING_KITS.uwtBrickRuin = {
    image: 'sprites/kit_uwt_brick_ruin.png', northFaces: [80, 81, 81, 82], doors: null,
    windows: { image: 'sprites/kit_uwt_brick_ruin_windows.png', pieces: { sash: [0, 4], storefront: [8, 10] },
               first: { storefront: [2, 6] } },
};
// G: Larch Hill houses, one kit per colourway (houseSage, houseTeal, ...)
for (const colour of ['sage', 'teal', 'butter', 'red', 'slate', 'cream']) {
    BUILDING_KITS['house' + colour[0].toUpperCase() + colour.slice(1)] = {
        image: `sprites/kit_house_${colour}.png`, floors: 'floorsHouse',
        windows: { image: `sprites/kit_house_${colour}_windows.png`, pieces: { sash: 0 } },
    };
}
// Every kit with doors (all but one that says `doors: null`) draws them from its image's `_door`
// sheet, cell 0
for (const kit of Object.values(BUILDING_KITS))
    if (!('doors' in kit)) kit.doors = { image: kit.image.replace(/\.png$/, '_door.png') };
// A kit's door sheet holds one door to a cell, each a leaf in the same frame; a building takes one
// by name (`door:` in level.buildings, from its kit's `doorCells`), else cell 0 (doorCell)
BUILDING_KITS.uwtBrick.doorCells = ['green', 'red', 'blue', 'black', 'ochre', 'cafe'];   // (tileset-meta door_single.cells)
// Every kit with doors draws its front doorways from its `_doorway` sheet (the artist's, 12-30;
// tileset-meta `doorway`): seen from inside, a way out (cell 0: jambs and a threshold, cut as the
// sill: kitBuildingPieces) and a mat on the floor in it (cell 1's floor square: kitMats)
for (const kit of Object.values(BUILDING_KITS)) if (kit.doors) kit.doorway = { image: kit.image.replace(/\.png$/, '_doorway.png') };
// Every kit's roof (its outside's: kitRoof) is its image's `_roof` sheet, with fallen leaves in the
// fall and snow on a snow day (the artist's, 12-30, tileset-meta roof.seasons); every kit's windows but
// the ruin's (nobody lights it) have a `_lit_glow` sheet, the lit glass alone (the artist's, 12-30:
// the glass the night's sheet moved, made warm), shown untinted on a lit building's front at night
for (const kit of Object.values(BUILDING_KITS)) {
    kit.roof = { image: kit.image.replace(/\.png$/, '_roof.png'), seasons: ['fall', 'snow'] };
    if (kit !== BUILDING_KITS.uwtBrickRuin) kit.windows.litGlow = kit.windows.image.replace(/\.png$/, '_lit_glow.png');
}
// The hood over each back door of a shut building (design/buildings-outside.md §3.4; the artist's,
// 12-30, tileset-meta `hood`): centred on the door's column, its row HOOD_EDGE on the roof's top
// edge, the rows above standing out over the street behind; its `_glow`, its lamp, lit at night.
// (Every kit with a back door has one: the scene's check)
const HOOD_EDGE = 20;
for (const k of ['uwtBrick', 'library', 'ballast', 'dorm'])
    BUILDING_KITS[k].hood = { image: BUILDING_KITS[k].image.replace(/\.png$/, '_hood.png'), seasons: ['snow'], glow: BUILDING_KITS[k].image.replace(/\.png$/, '_hood_glow.png') };
// A public kit's door card (design/buildings-outside.md §2): its spot in the door cell, art px
// (tileset-meta door_single.card), where an OPEN or CLOSED card (DOOR_CARD) hangs on a public
// building's front doors (doorCardOpen); a building whose only doors are at the back, under the
// roof (the Ballast), hangs it at the foot of each hood instead (RenderSystem.drawOutside)
for (const [k, spot] of Object.entries({ uwtBrick: [12, 62], library: [12, 64], lecture: [12, 66], shop: [12, 66] })) BUILDING_KITS[k].card = spot;
const DOOR_CARD = { open: 'sprites/props/door_card_open.png', closed: 'sprites/props/door_card_closed.png' };
// A building's mark (`mark:` in level.buildings; design/buildings-outside.md §1, the artist's, 12-30,
// tileset-meta kit_uwt_brick.json `marks`): pieces hung flat on its outside's front, each its image
// at [column, x in it, y from the face's top] (art px), the column counted from its front door, or
// from its west column if it has none; `flip`, mirrored; `glow`, its lamp, lit with the street
// lamps (with the hoods': outsideImages). The marks that stand out from the wall over the street
// (the blade signs, the awnings) are overhead props
const FRONT_MARKS = {
    physics:   [{ image: 'sprites/props/sundial_physics.png', at: [1, 3, 6] }],                  // on the plain column beside the door
    bio:       [{ image: 'sprites/props/ivy_bio_a.png', at: [-1, 0, 0] }, { image: 'sprites/props/ivy_bio_b.png', at: [1, 0, 0] }],
    registrar: [{ image: 'sprites/props/banner_registration.png', at: [1, 8, 6] }],               // on its rod, the pier east of the door
    faculty:   [{ image: 'sprites/props/lantern_faculty.png', glow: 'sprites/props/lantern_faculty_glow.png', at: [1, 2, 24] },
                { image: 'sprites/props/lantern_faculty.png', glow: 'sprites/props/lantern_faculty_glow.png', at: [-1, 19, 24], flip: true }],
    warehouse: [{ image: 'sprites/props/ghost_sign_warehouse.png', at: [9, 2, 2] }],              // the blank east bay, 26-28, clear of glass
};
// A house roof's features (tileset-meta kit_house.json roof.feature_spots, the AD's suggestion, so
// the six differ): each feature's cell, [cells from the building's west edge, front-slope row down
// from the ridge], its cell in the sheet's features row by FEATURE_CELLS (kitRoof; the chimney's
// smoke: chimneyOf)
const ROOF_FEATURES = {
    cells:  { vent: 0, chimney: 1, skylight: 2 },
    sage:   { chimney: [6, 0], vent: [2, 1] },                 red:    { chimney: [2, 1], vent: [8, 0], skylight: [5, 1] },
    cream:  { chimney: [4, 0], vent: [7, 1] },                 teal:   { chimney: [8, 1], vent: [3, 0], skylight: [6, 1] },
    butter: { chimney: [2, 0], vent: [6, 1] },                 slate:  { chimney: [7, 0], vent: [4, 1] },
};
for (const colour of ['sage', 'teal', 'butter', 'red', 'slate', 'cream'])
    BUILDING_KITS['house' + colour[0].toUpperCase() + colour.slice(1)].roofFeatures = ROOF_FEATURES[colour];
// A roof sheet's layout by the kit's roof's shape: a house's, the Ballast's, the condos' and the
// apartments' are pitched, every other's flat
for (const name of ['ballast', 'condo', 'apartments']) BUILDING_KITS[name].pitched = true;
for (const [name, kit] of Object.entries(BUILDING_KITS)) if (/^house/.test(name)) kit.pitched = true;
// Every kit's back-wall glass has a night variant (design/day-night.md §5): seen from inside, the
// windows go dark at night. SeasonSystem dresses the window pieces by the look, like the props
for (const kit of Object.values(BUILDING_KITS)) kit.windows.seasons = ['night'];
// Floor variants (audit #15): a kit with `floors:` lays its floor from that sheet, four 32 px
// tiles with its live floor in cell 0 (the houses' planks with their end-joints moved, the
// apartments' vinyl with speckle, wear and a seam), so the floor stops reading as a grid. Each
// cell picks one by cellHash in sixths: the live floor half the cells, each other a sixth
const FLOOR_VARIANTS = {
    sheets: { floorsHouse: 'sprites/floor_variants_house.png', floorsApartments: 'sprites/floor_variants_apartments.png' },
    sixths: [0, 0, 0, 1, 2, 3],
    worn: 4,   // a finish's floor's fifth cell, scuffed (tools/build_finishes.py): never hashed, laid by wearGround
};
// A building's finish (`finish:` in level.buildings): its own inside, over the kit it shares
// outside. The back wall's pieces, its windows and its doors draw from the finish's sheets, cut on
// the kit's own cells (the bricks painted, a wainscot and a skirting), and the floor from its four
// variants; the cut wall tops and the street front stay the kit's. Baked by tools/build_finishes.py
const FINISHES = Object.fromEntries(['csLab', 'physics', 'bio', 'writing', 'stats', 'faculty', 'cafe', 'registrar', 'bookstore',
    'marriott', 'webb', 'ruth', 'chebib', 'owen', 'empty', 'nair', 'okafor', 'reyes', 'aptA', 'aptB', 'aptC'].map(id => {
    const file = part => `sprites/finishes/${id}_${part}.png`;
    return [id, { floors: `finish_${id}`, floorImage: file('floor'), image: { image: file('wall') },
                  windows: { image: file('windows'), seasons: ['night'] }, doors: { image: file('door') } }];
}));
for (const f of Object.values(FINISHES)) FLOOR_VARIANTS.sheets[f.floors] = f.floorImage;
const KIT_SHEET = { w: 52, h: 52 + params.KIT_WALL_FACE, columns: 10, floorAt: { x: 10, y: 10 + params.KIT_WALL_FACE },
                    pieces: { floor: 0, N: 1, E: 2, S: 3, W: 4 } };

// Wall geometry inside a piece cell, art px (design/doors.md §1): a face (a 12 px top cap over a
// KIT_WALL_FACE face) whose bottom row is the wall's base, the back's (N) from y 10 and the
// front's (S) from y 30, and the top strip of a side wall, drawn a face's height above its ground
const KIT_WALL  = 12;
const KIT_FACE  = { N: { x: 10, y: 10, w: 32, h: KIT_WALL + params.KIT_WALL_FACE },
                    S: { x: 10, y: 30, w: 32, h: KIT_WALL + params.KIT_WALL_FACE } };
const KIT_STRIP = { W: { x: 10, y: 10, w: 12, h: 32 }, E: { x: 30, y: 10, w: 12, h: 32 } };

// Whether cell (c, r) is in building b's footprint, its ring included
function inBuilding(b, c, r) {
    return c >= b.col && c < b.col + b.width && r >= b.row && r < b.row + b.height;
}

// Building b's room floor, in cells { c, r, w, h }: inside its side walls, south of its back ring
// row, down to the front ring row (which shows above the front sill)
function roomRect(b) {
    return { c: b.col + 1, r: b.row + 1, w: b.width - 2, h: b.height - 1 };
}

// Whether cell (c, r) is on building b's room floor
function inRoom(b, c, r) {
    const f = roomRect(b);
    return c >= f.c && c < f.c + f.w && r >= f.r && r < f.r + f.h;
}

// Whether someone's home (an NPC's) is in building b
function livesIn(e, b) {
    return !!e.npc && !!e.npc.home && inBuilding(b, Math.floor(e.npc.home.x / 64), Math.floor(e.npc.home.y / 64));
}

// Every room floor cell's building, as a grid by [row][col] (null outdoors): what stands on a
// room's floor takes its light (Lighting)
function roomGrid(level) {
    const grid = level.tiles.map(row => row.map(() => null));
    for (const b of level.buildings)
        for (let r = b.row; r < b.row + b.height; r++)
            for (let c = b.col; c < b.col + b.width; c++) if (inRoom(b, c, r)) grid[r][c] = b;
    return grid;
}

// The building whose room floor world point (x, y) is on, in a room grid, else null
function roomAt(grid, x, y) {
    const row = grid && grid[Math.floor(y / 64)];
    return (row && row[Math.floor(x / 64)]) || null;
}

// Source rect origin { sx, sy } of a kit piece
function kitPieceOrigin(index) {
    return { sx: (index % KIT_SHEET.columns) * KIT_SHEET.w, sy: Math.floor(index / KIT_SHEET.columns) * KIT_SHEET.h };
}

// The floor tile ref (a tile layer entry) for building b's cell (c, r): its variant, if the kit has
// them, mirrored on half the cells like the grass
function kitFloorTile(b, c, r) {
    const kitName = b.kit;
    const h = cellHash(c, r), flip = (h & 1) === 1;
    const floors = b.finish ? FINISHES[b.finish].floors : BUILDING_KITS[kitName].floors;
    if (floors) return { set: floors, sx: FLOOR_VARIANTS.sixths[(h >>> 1) % 6] * params.ART_TILE, sy: 0, flip };
    const { sx, sy } = kitPieceOrigin(KIT_SHEET.pieces.floor);
    return { set: kitName, sx: sx + KIT_SHEET.floorAt.x, sy: sy + KIT_SHEET.floorAt.y, flip };
}

// Building b's door cell in a door sheet laid out as its kit's (`sheet`: the kit's, or its finish's,
// which keeps the kit's cells): the one it names (`door:`), else 0; 0 too in a sheet that holds
// fewer cells
function doorCell(b, sheet = BUILDING_KITS[b.kit].doors) {
    const cells = BUILDING_KITS[b.kit].doorCells || [];
    if (b.door === undefined) return 0;
    if (!cells.includes(b.door)) throw new Error(`${b.name}: no door '${b.door}' in kit ${b.kit}`);
    const cell = cells.indexOf(b.door), image = ASSET_MANAGER.getAsset(sheet.image);
    return image && image.width >= (cell + 1) * KIT_SHEET.w ? cell : 0;
}

// The doorway columns in a building's ring row r
function kitDoors(level, b, r) {
    const doors = [];
    for (let c = b.col; c < b.col + b.width; c++) if (level.tiles[r][c] === params.TILES.DOOR) doors.push(c);
    return doors;
}

// The doormats in building b's front doorways, from its kit's doorway sheet (cell 1's floor square),
// as { image, sx, sy, x, y } (art px of the sheet, world px of the cell's top-left); none for a kit
// without doors
function kitMats(level, b) {
    const kit = BUILDING_KITS[b.kit];
    if (!kit.doorway) return [];
    const ts = level.tileSize, r = b.row + b.height - 1;
    return kitDoors(level, b, r).map(c => ({ image: kit.doorway.image, sx: KIT_SHEET.w + KIT_SHEET.floorAt.x, sy: KIT_SHEET.floorAt.y, x: c * ts, y: r * ts }));
}

// The back-wall window columns of building b (lists.md §2.4): its own list (`windows`) as written;
// else every other column from the second to the third from the east, clear of doors, each
// moved out from behind what hides it. A window is hidden by a hung piece whose drawn pixels cross
// its frame (the kit's `frame` across the column) and the window, or by a standing one in the room
// crossing the frame whose drawn top is more than params.WINDOWS.HIDE above the wall's base (a shelf, a
// wardrobe; not a desk, a TV or a counter, which people live with in front of a window); a piece
// made for its window (`inWindow`) hides none. Taken west to east, a hidden window moves to the
// nearest column in that range nothing hides, clear of doors and not beside another window (a
// tie goes west), and is dropped only when there is none. `inks`: every prop's drawn pixels
// (propInk), with its type. With `front`, its front wall's (the designer, 12-30): the columns
// frontWindows gives, on the full cells between the corner slivers, hidden by the same test with
// the standing pieces south of the wall's base, in front of it
function kitWindows(level, b, inks, front = false) {
    const ts = level.tileSize, W = params.WINDOWS, row = front ? b.row + b.height - 1 : b.row, backDoors = kitDoors(level, b, row);
    const frame = BUILDING_KITS[b.kit].frame || W.FRAME, base = (row + 1) * ts, top = base - (KIT_FACE.N.h) * params.ART_SCALE;
    const clear = c => !backDoors.includes(c - 1) && !backDoors.includes(c) && !backDoors.includes(c + 1);
    const inRange = front ? c => c > b.col && c < b.col + b.width - 1 : c => c > b.col && c < b.col + b.width - 2;
    const defaults = front ? frontWindows(b, backDoors) : defaultWindows(b, backDoors);
    if (b.windows && !front) return b.windows;
    const inside = front ? k => k.ground > base
        : k => k.gx > (b.col + 1) * ts && k.gx < (b.col + b.width - 1) * ts && k.ground >= base && k.ground <= (b.row + b.height - 1) * ts;
    const hidden = c => {
        const x0 = c * ts + frame[0], x1 = c * ts + frame[1];
        return inks.some(k => {
            const def = PROP_TYPES[k.type];
            if (def.inWindow || def.decal || def.overhead || k.x1 <= x0 || k.x0 >= x1) return false;
            return def.hung ? k.top < base && k.bottom > top : k.top < base - W.HIDE && inside(k);
        });
    };
    const out = [];
    for (const c of defaults) {
        if (!hidden(c)) { out.push(c); continue; }
        const others = [...out, ...defaults.filter(o => o > c && !hidden(o))];
        const free = d => inRange(d) && clear(d) && !hidden(d) && !others.some(o => Math.abs(o - d) <= 1);
        for (let k = 1; k < b.width; k++) {
            const d = [c - k, c + k].find(free);
            if (d !== undefined) { out.push(d); break; }
        }
    }
    return out.sort((a, c) => a - c);
}

// The window columns a wall of building b gets by the rule: every other column from the second to
// the third from the east, clear of its doorways (`doors`) and the columns beside them
function defaultWindows(b, doors) {
    const out = [];
    for (let c = b.col + 2; c < b.col + b.width - 2; c += 2) if (![c - 1, c, c + 1].some(d => doors.includes(d))) out.push(c);
    return out;
}

// The window columns of building b's front, with its front doorways `doors` (the designer, 12-30):
// every other column outward from each door (its column ±2, ±4, ...), the nearer first, on the full
// cells between the corner slivers, never within a column of a door nor beside another window; a
// front with no door takes the back's rule (defaultWindows)
function frontWindows(b, doors) {
    if (!doors.length) return defaultWindows(b, doors);
    const fits = c => c > b.col && c < b.col + b.width - 1 && !doors.some(d => Math.abs(d - c) <= 1);
    const out = [];
    for (let k = 2; k < b.width; k += 2) for (const d of doors) for (const c of [d - k, d + k])
        if (fits(c) && !out.some(o => Math.abs(o - c) <= 1)) out.push(c);
    return out.sort((a, c) => a - c);
}

// The window piece of building b's column c, on a wall whose window columns are `windows`: one of
// its window style's pieces by cellHash, the first window's own if the style gives one (`first`).
// On the `front`, the building's front style (`frontWindow:`: a style for every front window, as
// the CS Lab's glass front, or { style: [columns] } for some, as the Bookstore's storefront bay and
// the warehouse's FOR LEASE window; the artist's, 12-30), else its style
function kitWindowPiece(b, windows, c, front = false) {
    const kit = BUILDING_KITS[b.kit], pieces = kit.windows.pieces, named = front && b.frontWindow;
    const own = typeof named === 'string' ? named : named && Object.keys(named).find(k => named[k].includes(c));
    const style = own && pieces[own] !== undefined ? own : b.window || Object.keys(pieces)[0];
    const first = kit.windows.first && kit.windows.first[style];
    return hashPick(c === windows[0] && first || pieces[style], c, b.row);
}

// Building b's walls across, art px: `left` and `right`, the side walls' outer faces (they stand on
// the ring's inner edges), and `columns`, each cell across them as { c, x0, w, dx }: the part of
// column c the walls span
function kitSpan(b) {
    const art = params.ART_TILE, left = (b.col + 1) * art - KIT_WALL, right = (b.col + b.width - 1) * art + KIT_WALL;
    const columns = [];
    for (let c = b.col; c < b.col + b.width; c++) {
        const x0 = Math.max(c * art, left), x1 = Math.min((c + 1) * art, right);
        if (x1 > x0) columns.push({ c, x0, w: x1 - x0, dx: x0 - c * art });
    }
    return { left, right, columns };
}

// Every depth-sorted wall piece of a kit building, as { sheet, sx, sy, sw, sh, x, y, base, wall }:
// sheet 'image', 'windows' or 'doors', a source rect in art px, its top-left and base line in
// world px, and the wall it's part of ('N' the back, 'S' the front, 'W' and 'E' the sides).
// `windows`: its back wall's window columns (kitWindows)
function kitBuildingPieces(level, b, windows) {
    const kit = BUILDING_KITS[b.kit];
    const art = params.ART_TILE, s = params.ART_SCALE;
    const pieces = [];
    const piece = (wall, sheet, index, rect, dx, artX, artTop, artBase) => {
        const o = sheet === 'image' ? kitPieceOrigin(index) : { sx: index * KIT_SHEET.w, sy: 0 };
        pieces.push({ sheet, sx: o.sx + rect.x + dx, sy: o.sy + rect.y, sw: rect.w, sh: rect.h,
                      x: artX * s, y: artTop * s, base: artBase * s, wall });
    };

    const { left, right, columns: span } = kitSpan(b);
    const southRow = b.row + b.height - 1;
    const backDoors = kitDoors(level, b, b.row), frontDoors = kitDoors(level, b, southRow);

    // Back wall: full face, its base on the ring's inner edge; a door's full face in a doorway.
    // A kit with `northFaces` draws one of them per column, by cellHash, so the top line varies;
    // a window style may list several pieces too, and `first` gives the first window its own
    const nBase = (b.row + 1) * art;
    const northFace = c => kit.northFaces ? hashPick(kit.northFaces, c, b.row) : KIT_SHEET.pieces.N;
    for (const { c, x0, w, dx } of span) {
        if (backDoors.includes(c)) {   // (from its finish's door sheet, if it has one: createKitPiece)
            piece('N', 'doors', doorCell(b, b.finish ? FINISHES[b.finish].doors : kit.doors), KIT_FACE.S, 0, x0, nBase - KIT_FACE.S.h, nBase);
            continue;
        }
        const rect = { ...KIT_FACE.N, w };
        if (windows.includes(c) && w === art) piece('N', 'windows', kitWindowPiece(b, windows, c), rect, dx, x0, nBase - rect.h, nBase);
        else                                  piece('N', 'image',   northFace(c), rect, dx, x0, nBase - rect.h, nBase);
    }

    // Front wall, its base on the building's outer edge: full face at the corner slivers (the side
    // walls' ends), a sill elsewhere (the cap on the bottom course); in a doorway, from the kit's
    // doorway sheet, a way out. It's only seen from inside: from outside, the building's outside
    // covers it (kitOutside)
    const sBase = (southRow + 1) * art;
    const cap    = { ...KIT_FACE.S, h: KIT_WALL };
    const course = { ...KIT_FACE.S, y: KIT_FACE.S.y + KIT_FACE.S.h - KIT_WALL, h: KIT_WALL };
    for (const { c, x0, w, dx } of span) {
        if (w < art) { const full = { ...KIT_FACE.S, w }; piece('S', 'image', KIT_SHEET.pieces.S, full, dx, x0, sBase - full.h, sBase); continue; }
        const [sheet, index] = frontDoors.includes(c) ? ['doorway', 0] : ['image', KIT_SHEET.pieces.S];
        piece('S', sheet, index, cap,    0, x0, sBase - 2 * KIT_WALL, sBase);
        piece('S', sheet, index, course, 0, x0, sBase - KIT_WALL,     sBase);
    }

    // Side walls: their top strip, one cell-high segment at a time, from the back wall's top cap
    // down to the front corners' (full height), each depth-sorted on the ground line it stands over
    const top = nBase - KIT_FACE.N.h, bottom = sBase - KIT_FACE.S.h;
    for (let y = top; y < bottom; y += art) {
        const base = y + KIT_FACE.N.h - KIT_WALL + art;
        piece('W', 'image', KIT_SHEET.pieces.W, KIT_STRIP.W, 0, left, y, base);
        piece('E', 'image', KIT_SHEET.pieces.E, KIT_STRIP.E, 0, right - KIT_WALL, y, base);
    }
    return pieces;
}

// A wall piece entity of building b: drawn with its top-left at (x, y), sorted by its base line,
// in its building's light. `sheet` is the entry its image is drawn from (the kit, its windows, the
// doors), so SeasonSystem can dress it for the look; `wall` the wall it's part of
function createKitPiece(game, b, p) {
    const kit   = BUILDING_KITS[b.kit];
    const inside = b.finish && p.wall === 'N' ? FINISHES[b.finish] : { image: kit, windows: kit.windows, doors: kit.doors, doorway: kit.doorway };
    const sheet = inside[p.sheet];
    const s     = params.ART_SCALE;
    const entity = {
        removeFromWorld: false,
        drawWidth:  0,
        drawHeight: 0,
        position:   new Position(p.x, p.base),
        sprite:     new Sprite(ASSET_MANAGER.getAsset(sheet.image), p.sx, p.sy, p.sw, p.sh, (p.base - p.y) / s, 0),
        building:   b,
        sheet,
        wall:       p.wall,
        glass:      p.sheet === 'windows',   // it lets the day in (Contact)
    };
    game.addEntity(entity);
    return entity;
}

// Building b's back wall as one group that fades while the player is behind it (design/doors.md
// §3.2), as { shadow, members }: the shadow is the ground the wall hides, world px (its columns,
// from its top down to its base); the members are its back-wall pieces (faces, windows, door), its
// side walls' strips, and the props hung on it (`hung`, based on its line within its span)
function backWall(game, b) {
    const ts = 64, s = params.ART_SCALE, base = (b.row + 1) * ts, top = base - KIT_FACE.N.h * s;
    const x0 = b.col * ts, x1 = (b.col + b.width) * ts;
    const hung = p => PROP_TYPES[p.propType].hung && Math.abs(footY(p) - base) <= 8 &&
                      groundPoint(p).x >= x0 && groundPoint(p).x < x1;
    return {
        building: b,
        shadow: { x: x0, y: top, w: x1 - x0, h: base - top },
        members: [...game.pieces.filter(p => p.building === b && p.wall !== 'S'), ...game.props.filter(hung)],
    };
}

// A kit building's ring cells become floor: its wall boxes block instead (doors stay doors)
function openKitRing(level, b) {
    const { WALL, FLOOR } = params.TILES;
    for (let r = b.row; r < b.row + b.height; r++) {
        for (let c = b.col; c < b.col + b.width; c++) {
            if (level.tiles[r][c] === WALL) level.tiles[r][c] = FLOOR;
        }
    }
}

// The solid boxes of a kit building's walls, world px: the whole back ring row, the side walls
// on the ring's inner edges, the front sill along the building's outer edge; open in doorways
// (the door pieces are drawn shut, but a doorway is walked through)
function kitWallBoxes(level, b) {
    const ts = level.tileSize, wall = KIT_WALL * params.ART_SCALE;
    const x0 = b.col * ts, x1 = (b.col + b.width) * ts, y0 = b.row * ts, y1 = (b.row + b.height) * ts;
    const left = x0 + ts - wall, right = x1 - ts + wall;
    const boxes = [];
    // A band from xa to xb, split around the doorways of ring row r
    const band = (xa, xb, y, h, r) => {
        let start = xa;
        for (const c of kitDoors(level, b, r)) {
            if (c * ts > start) boxes.push({ x: start, y, w: c * ts - start, h });
            start = Math.max(start, (c + 1) * ts);
        }
        if (xb > start) boxes.push({ x: start, y, w: xb - start, h });
    };
    band(x0, x1, y0, ts, b.row);
    boxes.push({ x: left,         y: y0 + ts, w: wall, h: y1 - y0 - ts });
    boxes.push({ x: right - wall, y: y0 + ts, w: wall, h: y1 - y0 - ts });
    band(left, right, y1 - wall, wall, b.row + b.height - 1);
    return boxes;
}

// A wall box entity: solid, drawn by the wall pieces, not itself
function createKitWall(game, box) {
    const entity = {
        removeFromWorld: false,
        drawWidth:  box.w,
        drawHeight: box.h,
        position:   new Position(box.x, box.y),
        collider:   new Collider(box.w, box.h),
    };
    game.addEntity(entity);
    return entity;
}

// ── Outsides (Chris, 12-30: from outside, buildings look like buildings and you can't see in;
// inside one, its outside is taken away and you see the rooms; design/buildings-outside.md) ──
// A building's outside covers exactly the outline its walls draw, from its side walls' outer faces
// and from its back wall's top down to its front wall's base, so nothing else moves: its front wall
// at full height (kitFrontPieces) under its kit's roof (kitRoof), with
// a hood over each back door (its kit's `hood`), standing out over the street behind. It sorts on the front wall's base, so whatever is inside is behind
// it. It's a view only, never in game.entities: nothing in it is saved, blocks or is walked.
// RenderSystem eases it away while the player is inside (insideOf; shutOutsides) and draws it
// (drawOutside), with its door card; a ruin's never opens

// Building b's outside (game.outsides), sorted and drawn like an entity: its ground point the middle
// of its front wall's base, its sprite the size of its outline and its hoods' (its image made on its
// first draw: outsideImages; `top`, art px, its top, HOOD_EDGE over the roof's if it has hoods), `cut` the back wall's base (world px: above it, it fades with game.backWalls),
// `inside` what its glass is lit as (a piece of the building: Lighting.lightOf), its front's pieces
// (`windows`: its front's window columns, kitWindows), its mark's pieces (`marks`: kitMarks), its
// hoods (`hoodBoxes`, world px, drawn on their own: they stay whole while the roof behind them fades,
// and fade by themselves, `hoodFade`, only over the player: RenderSystem.fadeTallProps), and `shut`,
// 1 shut to 0 open (every building shuts: RenderSystem.shutOutsides)
function kitOutside(game, b, windows) {
    const art = params.ART_TILE, s = params.ART_SCALE, { left, right } = kitSpan(b), hooded = !!kitDoors(game.currentLevel, b, b.row).length;
    const back = (b.row + 1) * art, top = back - KIT_FACE.N.h - (hooded ? HOOD_EDGE : 0), base = (b.row + b.height) * art;
    const w = right - left, h = base - top, position = { x: (left + w / 2) * s, y: base * s };
    return {
        outsideOf: b, wall: game.backWalls.find(wall => wall.building === b),
        position, drawWidth: 0, drawHeight: 0, sprite: new Sprite(null, 0, 0, w, h, h, w / 2),
        cut: back * s, inside: { building: b, position, drawWidth: 0, drawHeight: 0 }, left, top,
        front: kitFrontPieces(game.currentLevel, b, windows, left, top), marks: kitMarks(game.currentLevel, b, left, top),
        hoodBoxes: hoodBoxes(game.currentLevel, b), hoodFade: { alpha: 1 }, hoodImages: null, hoodGlow: null,
        glass: null, lamps: null, bodies: null, shut: 1,
    };
}

// The building whose inside world point (x, y) is in (insideOf), else null: by the room grid, and on a
// back ring row by the test itself
function buildingAt(game, x, y) {
    const level = game.currentLevel;
    return roomAt(game.rooms, x, y) || level.buildings.find(b => insideOf(level, b, x, y)) || null;
}

// The front wall of building b's outside, as pieces { sheet, sx, sy, sw, sh, x, y, c } (sheet
// 'image', 'windows' or 'doors', a source rect and its top-left, art px from the outside's at
// (left, top), and its column): the kit's S face at full height along it, the building's door
// (doorCell) in each doorway, and a window at each of its window columns (`windows`)
function kitFrontPieces(level, b, windows, left, top) {
    const art = params.ART_TILE, kit = BUILDING_KITS[b.kit], doors = kit.doors ? kitDoors(level, b, b.row + b.height - 1) : [];
    const y = (b.row + b.height) * art - KIT_FACE.S.h - top, S = kitPieceOrigin(KIT_SHEET.pieces.S), F = KIT_FACE;
    return kitSpan(b).columns.map(({ c, x0, w, dx }) => {
        const x = x0 - left;
        if (doors.includes(c)) return { sheet: 'doors', sx: doorCell(b) * KIT_SHEET.w + F.S.x, sy: F.S.y, sw: w, sh: F.S.h, x, y, c };
        if (windows.includes(c) && w === art)
            return { sheet: 'windows', sx: kitWindowPiece(b, windows, c, true) * KIT_SHEET.w + F.N.x, sy: F.N.y, sw: w, sh: F.N.h, x, y, c };
        return { sheet: 'image', sx: S.sx + F.S.x + dx, sy: S.sy + F.S.y, sw: w, sh: F.S.h, x, y, c };
    });
}

// Building b's mark (FRONT_MARKS) on its outside, as { image, glow, flip, x, y } (art px from the
// outside's top-left at (left, top)); none if it has none
function kitMarks(level, b, left, top) {
    const art = params.ART_TILE, doors = kitDoors(level, b, b.row + b.height - 1), from = doors.length ? doors[0] : b.col;
    const face = (b.row + b.height) * art - KIT_FACE.S.h - top;
    return (FRONT_MARKS[b.mark] || []).map(({ image, glow, flip, at: [dc, x, y] }) => ({ image, glow, flip: !!flip, x: (from + dc) * art + x - left, y: face + y }));
}

// A mark's piece (kitMarks) drawn on a 2D context the size of its outside, by its image or its glow
function drawMark(x, m, path) {
    const img = ASSET_MANAGER.getAsset(path);
    x.save(); x.translate(m.x + (m.flip ? img.width : 0), m.y); x.scale(m.flip ? -1 : 1, 1);
    x.drawImage(img, 0, 0);
    x.restore();
}

// Building b's outside made into images, once its art is loaded: its sprite's image for the game's
// look (lookOf: its roof's look, made once each, outsideBody); `hoodImage`, its hoods alone for the
// look (on a strip as wide as it and as tall as a hood, made once a look: outsideHoods), with
// `hoodGlow`, their lamps; `glass`, by each look's
// window sheet (seasonalImages), its front windows' glass alone on a canvas the same size (glassOf),
// so the glass takes the room's light, as the back wall's does, in its look's sheet, and by `lit`
// its lit glass (the kit's litGlow); and `lamps`, its mark's lamps (their glow)
function outsideImages(game, o) {
    const b = o.outsideOf, kit = BUILDING_KITS[b.kit], hoods = kitDoors(game.currentLevel, b, b.row), glows = o.marks.filter(m => m.glow);
    o.sprite.image = outsideBody(game, o, lookOf(game));
    if (hoods.length) {
        const sheet = seasonalImage(kit.hood, lookOf(game));
        o.hoodImages = o.hoodImages || new Map();
        if (!o.hoodImages.has(sheet)) o.hoodImages.set(sheet, outsideHoods(o, hoods, sheet));
        o.hoodImage = o.hoodImages.get(sheet);
        o.hoodGlow = o.hoodGlow || outsideHoods(o, hoods, kit.hood.glow);
    }
    if (o.glass !== null) return;
    o.lamps = glows.length ? outsideCanvas(o) : null;
    for (const m of glows) drawMark(o.lamps.getContext('2d'), m, m.glow);
    const panes = o.front.filter(p => p.sheet === 'windows'), looks = { ...glassOf(kit.windows) };
    if (kit.windows.litGlow) looks.lit = ASSET_MANAGER.getAsset(kit.windows.litGlow);
    o.glass = panes.length ? Object.fromEntries(Object.entries(looks).map(([look, sheet]) => {
        const c = outsideCanvas(o), g = c.getContext('2d');
        for (const p of panes) g.drawImage(sheet, p.sx, p.sy, p.sw, p.sh, p.x, p.y, p.sw, p.sh);
        return [look, c];
    })) : false;
}

// Building b's outside's body in a look: the roof (in its look's sheet) and the front wall with its
// mark (a pitched roof's eaves over the wall's top), made once a look; its hoods are drawn on their
// own (outsideImages)
function outsideBody(game, o, look) {
    const b = o.outsideOf, kit = BUILDING_KITS[b.kit], key = seasonalImage(kit.roof, look);
    o.bodies = o.bodies || new Map();
    if (o.bodies.has(key)) return o.bodies.get(key);
    const body = outsideCanvas(o), x = body.getContext('2d'), lift = o.hoodBoxes.length ? HOOD_EDGE : 0, h = o.sprite.frameHeight;
    x.save(); x.translate(0, lift);
    const eaves = kitRoof(x, b, body.width, h - lift - KIT_FACE.S.h, o.left, key);
    x.restore();
    for (const p of o.front) x.drawImage(ASSET_MANAGER.getAsset(kit[p.sheet].image || kit.image), p.sx, p.sy, p.sw, p.sh, p.x, p.y, p.sw, p.sh);
    for (const m of o.marks) drawMark(x, m, m.image);
    if (eaves) { x.save(); x.translate(0, lift); eaves(); x.restore(); }
    o.bodies.set(key, body);
    return body;
}

// A blank canvas the size of outside o's sprite
function outsideCanvas(o) {
    const c = document.createElement('canvas');
    c.width = o.sprite.frameWidth; c.height = o.sprite.frameHeight;
    return c;
}

// The sheet `sheet` (a hood's, or its glow) over each back door column of `hoods`, on a strip as
// wide as outside o and as tall as the sheet, its top the outside's: centred on the column
function outsideHoods(o, hoods, sheet) {
    const img = ASSET_MANAGER.getAsset(sheet), c = document.createElement('canvas');
    c.width = o.sprite.frameWidth; c.height = img.height;
    for (const col of hoods) c.getContext('2d').drawImage(img, Math.round((col + 0.5) * params.ART_TILE - o.left - img.width / 2), 0);
    return c;
}

// A window sheet's glass, by each of its looks' images (seasonalImages): a copy of that look's sheet
// with only the pixels that differ between its looks (the glass: the night's goes dark), made once
const GLASS = new Map();
function glassOf(def) {
    if (GLASS.has(def.image)) return GLASS.get(def.image);
    const paths = seasonalImages(def), images = paths.map(p => ASSET_MANAGER.getAsset(p));
    const { width: w, height: h } = images[0];
    const copies = images.map(img => {
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const x = c.getContext('2d'); x.drawImage(img, 0, 0);
        return { c, x, d: x.getImageData(0, 0, w, h) };
    });
    const first = copies[0].d.data;
    for (let i = 0; i < first.length; i += 4)
        if (copies.every(({ d }) => d.data[i] === first[i] && d.data[i + 1] === first[i + 1] && d.data[i + 2] === first[i + 2] && d.data[i + 3] === first[i + 3]))
            for (const { d } of copies) d.data[i + 3] = 0;
    const looks = Object.fromEntries(copies.map(({ c, x, d }, k) => { x.putImageData(d, 0, 0); return [paths[k], c]; }));
    GLASS.set(def.image, looks);
    return looks;
}

// Building b's roof from its kit's roof sheet (tileset-meta `roof`; 32 px cells; `sheet`, the one for
// the look), w art px across
// from `left` (art px, the world's) and `roof` deep (whole cells: the room's rows), on a 2D context,
// its top-left at the outline's. Returns what's drawn after the front
// wall, or null. Flat (4 x 5 cells): a 9-slice over the whole width (its N, W and E carry the
// parapet), the S row's bottom on the front wall's cap, its field cells picked by cellHash among the
// field and its variants (col 3, rows 0..2), about one in ten a feature instead (rows 3..4, but the
// pipe run at (0, 4)). Pitched (3 x 5: left end, middle, right end): the back slope a third of the
// depth, the ridge, the front slope down to the wall, then the eaves, drawn after the wall with
// their top 13 px over its cap's, and its features at their spots (a house's: ROOF_FEATURES)
function kitRoof(x, b, w, roof, left, sheet = BUILDING_KITS[b.kit].roof.image) {
    const C = 32, img = ASSET_MANAGER.getAsset(sheet), rows = Math.round(roof / C), features = [];
    const cell = ([col, row], dx, dy, cw = C) => x.drawImage(img, col * C, row * C, cw, C, dx, dy, cw, C);
    // a row of cells across: its left end, its middle tiled (picked per column, k from 0), its right end
    const across = (dy, left, middle, right) => {
        cell(left, 0, dy);
        for (let dx = C, k = 0; dx < w - C; dx += C, k++) cell(middle(k), dx, dy, Math.min(C, w - C - dx));
        cell(right, w - C, dy);
    };
    if (!BUILDING_KITS[b.kit].pitched) {
        const fields = [[1, 1], [3, 0], [3, 1], [3, 2]], swaps = [[0, 3], [1, 3], [2, 3], [3, 3], [1, 4], [2, 4], [3, 4]];
        for (let r = 0; r < rows; r++) {
            const edge = r === 0 ? 0 : r === rows - 1 ? 2 : 1;
            across(r * C, [0, edge], k => edge !== 1 ? [1, edge]
                : cellHash(b.col + k + 1, b.row + r) % 10 === 0 ? hashPick(swaps, b.col + k, b.row + r) : hashPick(fields, b.col + k + 1, b.row + r), [2, edge]);
        }
        return null;
    }
    const back = roofBackRows(b);
    for (const [name, [col, row]] of Object.entries(BUILDING_KITS[b.kit].roofFeatures || {}))
        if (name in ROOF_FEATURES.cells) features.push([[ROOF_FEATURES.cells[name], 4], (b.col + col) * C - left, (back + 1 + row) * C]);
    for (let r = 0; r < rows; r++) {
        const row = r < back ? 0 : r === back ? 1 : 2;
        across(r * C, [0, row], () => [1, row], [2, row]);
    }
    return () => {
        across(roof - 13, [0, 3], () => [1, 3], [2, 3]);
        for (const f of features) cell(...f);
    };
}

// Where building b's doors are seen from outside, world px boxes: each front door's face, and each
// back door's hood (where a tracked station inside stands in while it's shut: ProjectUISystem)
function outsideDoors(level, b) {
    const ts = level.tileSize, face = KIT_FACE.S.h * params.ART_SCALE, base = (b.row + b.height) * ts;
    return [...kitDoors(level, b, b.row + b.height - 1).map(c => ({ x: c * ts, y: base - face, w: ts, h: face })), ...hoodBoxes(level, b)];
}

// The top of building b's hoods, world px: HOOD_EDGE art px over its roof's top edge
function hoodTop(level, b) {
    return (b.row + 1) * level.tileSize - (KIT_FACE.N.h + HOOD_EDGE) * params.ART_SCALE;
}

// Building b's hoods, world px boxes: one over each back door, centred on its column, its top at
// hoodTop (outsideHoods draws them there)
function hoodBoxes(level, b) {
    const ts = level.tileSize, s = params.ART_SCALE, kit = BUILDING_KITS[b.kit], hood = kit.hood && ASSET_MANAGER.getAsset(kit.hood.image);
    return kitDoors(level, b, b.row).map(c => ({ x: (c + 0.5) * ts - hood.width * s / 2, y: hoodTop(level, b), w: hood.width * s, h: hood.height * s }));
}

// Where a tracked station's mark stands in while its building is shut (design/buildings-outside.md
// §3.1): that building's door nearest the player, seen from outside (outsideDoors), a world px box;
// null if it has none; undefined while the station can be seen (outdoors, or its building open)
function markAt(game, station) {
    const level = game.currentLevel, b = buildingAt(game, station.x, station.y), o = b && game.outsides && game.outsides.find(o => o.outsideOf === b);
    if (!o || o.shut <= 0) return undefined;
    const me = entityCentre(game.player), near = d => getDistance(me, { x: d.x + d.w / 2, y: d.y + d.h });
    return outsideDoors(level, b).sort((a, c) => near(a) - near(c))[0] || null;
}

// The back slope of building b's pitched roof, in rows: about a third of its depth, ridge excluded
function roofBackRows(b) {
    return Math.max(1, Math.round((b.height - 2) / 3));
}

// A house's chimney, where its smoke rises (Wisps): its stack's top middle, world px, at its spot on
// the roof (ROOF_FEATURES; the stack stands CHIMNEY_TOP art px into its cell), and a hash for its
// puffs
const CHIMNEY_TOP = 2;
function chimneyOf(b) {
    const ts = 64, s = params.ART_SCALE, [col, row] = BUILDING_KITS[b.kit].roofFeatures.chimney;
    const top = (b.row + 1) * ts - KIT_FACE.N.h * s;
    return { hash: cellHash(b.col, b.row), x: (b.col + col) * ts + ts / 2, y: top + ((roofBackRows(b) + 1 + row) * 32 + CHIMNEY_TOP) * s };
}

// Whether building b's door card reads OPEN (design/buildings-outside.md §2; `card:` in
// level.buildings, on public buildings only): the shop it names serves (shopOpen), the post it names
// is on (postOpen), else the building's hours (buildingOpen)
function doorCardOpen(game, b) {
    if (b.card.shop) return shopOpen(game, b.card.shop);
    if (b.card.post) return postOpen(game, b.card.post);
    return buildingOpen(b, game.clock);
}

// Whether world point (x, y) is inside building b: on its room floor (with its front doorway), or on
// its back ring row, which the room floor leaves out, in a back doorway or within ROOM_BACK_EDGE px
// of the back wall's base (a rug at the room's back edge; what's planted outside along the wall
// stands further back). The one test for whose building opens (the player's) and who's hidden in a
// shut one (anyone)
function insideOf(level, b, x, y) {
    const ts = level.tileSize, c = Math.floor(x / ts), r = Math.floor(y / ts);
    if (inRoom(b, c, r)) return true;
    if (r !== b.row || c < b.col || c >= b.col + b.width) return false;
    return level.tiles[r][c] === params.TILES.DOOR || y >= (b.row + 1) * ts - params.ROOM_BACK_EDGE;
}

// Whether world point (x, y) is under a roof: in a building, as its opening has it (buildingAt: its
// room floor, a doorway, or the back wall's foot). Where a character's umbrella comes down
// (Rain.canopy) and their outdoor clothes come off (charSheets)
function underRoof(game, x, y) {
    return !!game.currentLevel && !!buildingAt(game, x, y);
}

// Whether world point p can be seen into: outdoors, or inside the building the player is in (the
// one that opens: RenderSystem.shutOutsides), never a ruin
function seenInto(game, p) {
    const b = buildingAt(game, p.x, p.y), o = b && game.outsides && game.outsides.find(o => o.outsideOf === b), g = game.player && groundPoint(game.player);
    return !o || (!b.ruin && !!g && buildingAt(game, g.x, g.y) === b);
}

// How much of an overhead sign shows (a blade or an awning hung on a front, over the street: game.overheads),
// 0 to 1: as much as the building it hangs over (buildingAt its drawn top's middle) is shut, so it
// goes with the front it hangs on while that building is open; all of it over the street
function hungShown(game, d) {
    const box = spriteBox(d), b = game.outsides && buildingAt(game, box.x + box.w / 2, box.y + 1), o = b && game.outsides.find(o => o.outsideOf === b);
    return o ? o.shut : 1;
}

// How much of what's inside a building shows at world point p, 0 to 1: as much as its outside is
// open where p is inside one (buildingAt), all of it anywhere else (game.outsides)
function seenAt(game, p) {
    const b = game.outsides && buildingAt(game, p.x, p.y), o = b && game.outsides.find(o => o.outsideOf === b);
    return o ? 1 - o.shut : 1;
}
