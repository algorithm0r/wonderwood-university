// The game's setup, shared by main.js and the art demo (demo/pixellab.html), so the demo draws the
// campus the game draws: queueGameArt queues every image the game draws, and setUpLevel builds a
// level's world on a game (its tiles, buildings, props and the lookups the systems read).

// Every image the game draws, queued on an asset manager
function queueGameArt(assets) {
    for (const sheets of Object.values(CHARACTER_SHEETS))
        for (const path of characterImages(sheets)) assets.queueDownload(path);
    // Outdoor sheets and props, each with its season variants (SeasonSystem picks among them)
    for (const def of Object.values(OUTDOOR_SHEETS))
        for (const image of seasonalImages(def)) assets.queueDownload(image);
    // Props: each type's images and states, then each further variant's looks and states (propArts); and the
    // masks of every variant of the props lit at night (Lighting)
    for (const [type, def] of Object.entries(PROP_TYPES)) {
        for (const image of propImages(def)) assets.queueDownload(image);
        for (const art of propArts(type).slice(1)) for (const image of propImages(art)) assets.queueDownload(image);
        for (const art of propArts(type))
            for (const mask of (def.lit && def.lit.masks) || []) assets.queueDownload(maskImage(art, mask));
    }
    // The critters' art, for the kinds whose art is in (params.CRITTERS)
    for (const def of Object.values(params.CRITTERS)) if (def && def.art) {
        for (const way of critterColourways(def.art)) { assets.queueDownload(way.image); if (way.fly) assets.queueDownload(way.fly); }
        if (def.art.fly) assets.queueDownload(def.art.fly.image);
    }
    for (const file of wardrobeFiles()) assets.queueDownload(file);   // the wardrobe's layers (entities/wardrobe.js)
    assets.queueDownload(UI_FRAMES.image);
    assets.queueDownload(params.CAFE.MUG.image);   // the café's mugs (mugOf)
    assets.queueDownload(ICONS.image);
    assets.queueDownload(FONT.image);
    for (const image of Object.values(FLOOR_VARIANTS.sheets)) assets.queueDownload(image);
    for (const f of Object.values(FINISHES)) {
        for (const def of [f.image, f.doors]) assets.queueDownload(def.image);
        for (const image of seasonalImages(f.windows)) assets.queueDownload(image);
    }
    for (const kit of Object.values(BUILDING_KITS)) {
        assets.queueDownload(kit.image);
        for (const image of seasonalImages(kit.windows)) assets.queueDownload(image);   // and at night
        if (kit.doors) assets.queueDownload(kit.doors.image);
        if (kit.doorway) assets.queueDownload(kit.doorway.image);   // its doorways from inside
        for (const image of [...seasonalImages(kit.roof), ...(kit.hood ? [...seasonalImages(kit.hood), kit.hood.glow] : []), kit.windows.litGlow])
            if (image) assets.queueDownload(image);   // its outside's roof, hoods and lit glass
    }
    for (const card of Object.values(DOOR_CARD)) assets.queueDownload(card);
    for (const path of new Set(Object.values(FRONT_MARKS).flat().flatMap(m => [m.image, m.glow]).filter(Boolean))) assets.queueDownload(path);   // the marks
}

// A level's world, built on a game once its art is loaded: the level is the game's current one
function setUpLevel(game, level) {
    game.currentLevel = level;
    game.camera = { x: 0, y: 0 };
    for (const b of level.buildings) openKitRing(level, b);
    game.tileLayout = layoutTiles(level);
    // The outdoor sheets (OUTDOOR_SHEETS) are SeasonSystem's: it sets them for the look on its
    // first tick, before anything draws
    game.tileSheets = {};
    for (const [name, kit] of Object.entries(BUILDING_KITS)) game.tileSheets[name] = ASSET_MANAGER.getAsset(kit.image);
    for (const [set, image] of Object.entries(FLOOR_VARIANTS.sheets)) game.tileSheets[set] = ASSET_MANAGER.getAsset(image);

    // Buildings (maps/buildingkit.js): wall pieces, then wall boxes, which block instead of the
    // ring. Pieces go first, so a prop on a wall's base line draws in front of the wall
    // Its windows move out from behind the props that would hide them (kitWindows), so the props
    // are laid out first and made after
    const kitWalls = [], specs = levelProps(level), inks = specs.map(propInk);
    game.pieces = [];
    for (const b of level.buildings) {
        for (const p of kitBuildingPieces(level, b, kitWindows(level, b, inks))) game.pieces.push(createKitPiece(game, b, p));
        for (const box of kitWallBoxes(level, b)) kitWalls.push(createKitWall(game, box));
    }

    // Props: trees in tree cells + the map's placements. Solid ones block movement and paths; tall
    // ones fade while they hide the player (RenderSystem). SeasonSystem dresses them for the look,
    // and lays the street's decals for the season beside them (game.decals, game.loopingProps)
    game.props      = specs.map(p => createProp(game, p));
    game.tops       = game.props.filter(p => PROP_TYPES[p.propType].top).map(p => createTop(game, p));   // drawn over who sits at them
    game.solidProps = [...kitWalls, ...game.props.filter(p => p.collider)];
    game.overheads  = game.props.filter(p => p.overhead);
    // Every seat (a chair or stool someone may sit in), by the cell its base is in: whoever works
    // at that cell is drawn in it (AnimationSystem)
    game.seats = new Map(game.props.filter(p => p.seat).map(p => {
        const x = p.position.x + p.drawWidth / 2, y = p.position.y + p.drawHeight;
        return [`${Math.floor(x / 64)},${Math.floor(y / 64)}`, { x, y }];
    }));
    // The side-on chairs at each table station (its table names the station, its `seats` seen side
    // on, `lap`: the café's two-tops; tableSeats), by station id: whoever works there sits in one,
    // and who holds which (game.chairsHeld, tableChair) is kept while they sit, never saved
    game.tableChairs = new Map(level.stations.map(s => [s.id, tableSeats(game, game.props.filter(p => p.station === s.id)).filter(c => c.lap)])
        .filter(([, chairs]) => chairs.length));
    // (71c) a table's seat that's a station's own (its `stations`: the communal bench), seen from
    // behind, is the seat of that station's cell: whoever works there sits on it, as in a chair
    for (const s of tableSeats(game).filter(s => s.station && !s.lap)) {
        const st = level.stations.find(x => x.id === s.station);
        if (st) game.seats.set(`${Math.floor(st.x / 64)},${Math.floor(st.y / 64)}`, s);
    }
    game.chairsHeld = new Map();
    indexSolids(game);
    game.walkable = walkableGrid(level, game.solidProps);
    // Each building's back wall, which fades as one while the player is behind it (RenderSystem)
    game.backWalls = level.buildings.map(b => backWall(game, b));
    // Each building's outside, shut but the one the player is in (RenderSystem), its front windows
    // moved out from behind what stands in front of them (kitWindows); a view only
    game.outsides = level.buildings.map(b => kitOutside(game, b, kitWindows(level, b, inks, true)));
    game.rooms    = roomGrid(level);
    // Every platform's stand point (the stage), by the walkable cell nearest it: whoever works at
    // that cell is drawn standing on the platform, sorting just after it (AnimationSystem)
    game.stands = new Map(game.props.filter(p => p.stand).map(p => {
        const b = spriteBox(p), x = b.x + p.stand.x * params.ART_SCALE, y = b.y + p.stand.y * params.ART_SCALE;
        let best = null;
        game.walkable.forEach((row, r) => row.forEach((ok, c) => {
            const d = ok && Math.hypot(c * 64 + 32 - x, r * 64 + 32 - y);
            if (ok && (!best || d < best.d)) best = { c, r, d };
        }));
        return [`${best.c},${best.r}`, { x, y, sort: footY(p) + 1 }];
    }));

    game.stationMap = {};
    for (const s of level.stations) game.stationMap[s.id] = s;

    // The core's world, and each map station's core Station (core/station.js), by its id: the map
    // stations sharing a `pool` share one, with a seat for each of them (the CS Lab's computers);
    // any other is open, as one of its own. Its step and mode come by type (params.CORE.STATIONS)
    game.world = new WorldState();
    game.coreStation = {};
    for (const s of level.stations) {
        const id = s.pool || s.id;
        const pool = s.pool ? level.stations.filter(o => o.pool === s.pool) : [s];
        if (pool.some(o => o.type !== s.type)) throw new Error(`pool ${id} mixes station types`);
        game.coreStation[s.id] = Object.values(game.coreStation).find(c => c.id === id) ||
            new Station({ id, type: s.type, capacity: s.pool ? pool.length : null });
    }

    // Where a carried station (a book in hand) is worked: at any seat. A map station whose type is
    // a seat (a reading table, the dorm desk), or with a sittable prop in its cell (a lab
    // computer's chair), reads there too (game.readAt, its ids); every other sittable prop (a
    // bench, a sofa, a chair) is a seat of its own (game.readSeats: { id, name, type, x, y } at its
    // base point, type 'chair' where someone is drawn sitting in it, else 'seat'). Each carried
    // type has one open core Station (game.carriedStation, by type) that every run of it holds
    const cellOf = (x, y) => `${Math.floor(x / level.tileSize)},${Math.floor(y / level.tileSize)}`;
    const stationCells = new Map(level.stations.map(s => [cellOf(s.x, s.y), s.id]));
    const sits = game.props.filter(p => p.sit).map(p => ({ p, x: p.position.x + p.drawWidth / 2, y: p.position.y + p.drawHeight }));
    game.readAt = new Set([...level.stations.filter(s => (params.CORE.STATIONS[s.type] || {}).seat).map(s => s.id),
                           ...sits.map(s => stationCells.get(cellOf(s.x, s.y))).filter(Boolean)]);
    // (a solid one, a bench or sofa you stand at, reads from just in front of it: SEAT_FRONT px
    // below its base; one drawn from behind, from SEAT_FRONT px above the cell it stands in)
    const front = s => !s.p.collider ? s.y : (PROP_TYPES[s.p.propType].behind || []).includes(s.p.variant)
        ? Math.floor((s.y - 1) / level.tileSize) * level.tileSize - params.SEAT_FRONT : s.y + params.SEAT_FRONT;
    game.readSeats = sits.filter(s => !stationCells.has(cellOf(s.x, s.y)))
        .map((s, i) => ({ id: `seat-${i}`, name: s.p.sit, type: s.p.seat ? 'chair' : 'seat', x: s.x, y: front(s) }));
    game.carriedStation = Object.fromEntries(Object.entries(params.CORE.STATIONS).filter(([, k]) => k.carried)
        .map(([type]) => [type, new Station({ id: type, type })]));
}

// A game of its own on an offscreen canvas, built from code and data with no audio and no loop
// running (buildGame), its step dice seeded, its player named and dressed as given (by default as
// the game begins with no one choosing): for checks, and anything else that runs a game the player
// doesn't see
function headlessGame(seed, name = params.PLAYER_NAME, width = 320, height = 180, outfit = params.PLAYER_OUTFIT) {
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const game = new GameEngine({ debugging: false });
    game.init(canvas.getContext('2d'));
    buildGame(game, name, outfit);
    game.dice = seededRng(seed);
    return game;
}

// Runs a game's loop `frames` times at `dt` s a frame, whatever its timer says. Without `draw`,
// it runs only the transitions: a system that draws or keeps a view (`static view = true`) is left
// out, so the game moves on exactly as it would have, only faster (skipping time: the dev panel)
function stepGame(game, dt, frames = 1, draw = true) {
    if (!draw) {
        const transitions = game.systems.filter(s => !s.constructor.view);
        for (let i = 0; i < frames; i++) {
            game.clockTick = dt;
            for (const s of transitions) s.update(dt, game);
            seeKeys(game);
            game.entities = game.entities.filter(e => !e.removeFromWorld);
            game.people = game.people.filter(e => !e.removeFromWorld);
        }
        return;
    }
    const tick = game.timer.tick;
    game.timer.tick = () => dt;
    try { for (let i = 0; i < frames; i++) game.loop(); } finally { game.timer.tick = tick; }
}

// One frame of a skip: the transitions only, at params.DEV.SKIP_DT, with no keys held (time flies;
// the player's input waits for the skip to end)
function skipStep(game) {
    const keys = game.keys;
    game.keys = {};
    try { stepGame(game, params.DEV.SKIP_DT, 1, false); } finally { game.keys = keys; }
}

// Runs a game on to an absolute game minute (clockMinute), a skip frame at a time (skipStep): the
// printer, the borrowers and everyone move as they would have, and the clock advances itself,
// never written. Returns the frames run (stopping at `max`)
function skipTo(game, minute, max = 100000) {
    let n = 0;
    for (; n < max && clockMinute(game.clock) < minute; n++) skipStep(game);
    return n;
}

// A skip the game's own loop runs a slice at a time, so the page draws while it goes (the dev
// panel's H and N): while game.skip is { from, to, done }, each of the loop's frames is skip frames
// (skipStep, the same ones skipTo runs, so it lands in the same game) for params.DEV.SKIP_MS ms or to
// the minute `to`, then the views (`static view = true`) draw it. At `to` the skip ends, and
// done(game) is its toast, if it gives one. A `trip` (Seattle's bus) isn't stopped (DevPanelSystem)
function skipFrame(game) {
    const s = game.skip, until = performance.now() + params.DEV.SKIP_MS;
    while (clockMinute(game.clock) < s.to && performance.now() < until) skipStep(game);
    if (clockMinute(game.clock) >= s.to) { game.skip = null; const t = s.done(game); if (t) notify(game, t); }
    for (const v of game.systems) if (v.constructor.view) v.update(game.clockTick, game);
}

// An absolute game minute as a day and a time: "Tue 7:00 AM"
const dayTimeText = m => `${DAY_NAMES[minuteParts(m).day - 1]} ${clockText(m)}`;

// The next hour on the clock, as an absolute game minute
const nextHour = game => { const now = clockMinute(game.clock); return now - now % 60 + 60; };

// The next time the player's alarm hour comes round, as an absolute game minute: today's, if it's
// still to come, else tomorrow's. Where the bed wakes you, the hours its summary promises, and the
// dev panel's N, all by this (the lead, 12-31: to bed at 6:04 AM with the alarm at 8, the summary
// promised 1.9 h and you woke the next day at 8)
function nextAlarm(game) {
    const now = clockMinute(game.clock), today = now - game.clock.gameMinute + (game.player.settings.alarm - DAY_START_HOUR) * 60;
    return today > now ? today : today + params.COURSES.DAY_MINUTES;
}
