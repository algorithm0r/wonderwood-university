// The background crowd (Stage 16, items 85 and 87; design/visual-pass/lists.md §7; CONTENT.md §5,
// "Background students"): students dressed by seed from the wardrobe (entities/wardrobe.js),
// walking the outdoor paths and sitting, standing and queueing in the rooms, by place and hour.
//
// Scenery only. A passer-by is an entity with a position, a sprite and `passerby` (its own state),
// nothing else: no agent, no collider, no name, nothing saved, so nothing that counts people (an
// NPC, a check, a save) sees one, and nobody but the player is blocked by one, and only by one
// seated, by the named's rule (settledBox; the lead, 12-28). The animals do see them, as people
// (game.crowd: CritterSystem's threats). A view system, so a skip of time leaves it out; it counts
// again each EVERY s and the crowd catches up.
//
// - Outdoors, walkers cross the view: each comes in from a path cell just beyond one side of it and
//   leaves by one beyond another, by the pathfinder's way, and is retired there. How many by the
//   hour (a class change's wave, between, the evening, none at night), fewer at weekends, in a
//   shower (and quicker), and in a downpour; Larch Hill and the waterfront have their own (QUIET).
//   With the Grand Staircase in view, the wave is on its flights (STAIRS), some in twos side by
//   side; on dry autumn afternoons pairs cross the lawns slowly (LAWNS). Nobody's way enters a
//   place someone has to themselves (ALONE: Webb's staircase about 6 PM), and any walker there goes.
// - In a room near the view (params.CROWD.ROOMS), its count by day and hour: first, in its rush, a
//   line behind its counter (`line`, bending round what's in its way: crowdLine), then a seat: a
//   desk's chair (the idle sheet's north row, or typing at a keyboard: outfitTyping, sunk
//   SEAT_DROP + 3 px and cut at the seat) or a
//   table's (tableSeats: its chairs, facing as drawn; one seen side on (`lap`) drawn from the
//   outfit's sit sheet, its thigh on the seat: params.SIT),
//   then the open floor, standing. Anyone seated is dressed without their bag. Outside a
//   building's doors before its classes (DOORS), groups of two and three standing, facing in.
//   Never within CLEAR px of a named person, nor of a named person's home, work or gig spot
//   whether they're there or not (the named come first: crowdClear), nor coming within
//   params.SCENES.CLEAR of a small scene that's running (one already there stays), and a room
//   where one runs fills at most half its seats; never on a cell a solid prop stands on
//   (game.walkable), and the player's stations are never seats (game.readSeats leaves them out). A
//   room is open within its building's own hours, emptying CLOSING hours before it shuts, and a room
//   a post opens only while it's open (the CS Lab while Sam's on: postOpen, DEVPLAN item 88), empty
//   the moment it closes; one that leaves the view's margin empties.
// - A light asker waiting on an order (lightWaits: entities/askers.js, DEVPLAN 73b) is lent a body
//   where they wait, standing (seated at a chair, typing: a lab desk's, 73e, and whoever of the
//   crowd sat there already is that asker), their own roster seed's while it's free and dressed, else another
//   (in a line, its first place nobody in the crowd holds: one body a place, the tester 12-30; and
//   none within CLEAR of a small scene's actors there, so one standing there when it starts steps
//   back to the next free place: the lead, 12-30);
//   marked `waiting` while unseen (the asker's mark: RenderSystem), saying their order's line as
//   they come (askerLineOf). The named don't move them on, and they go when the order ends, once
//   what they're saying is said (a coffee's thanks: sayOver).
// - No two in view wear the same seed (ROSTER), none is dressed as the player (outfitKey: the
//   player never meets their double), and none appears before it's dressed: each frame spends up
//   to BUDGET ms on the roster's sheets (outfitReady).
class CrowdSystem {
    static view = true;
    constructor() {
        this.list = [];       // the passers-by
        this.timer = 0;       // s to the next count
        this.places = null;   // per room name: { chairs, floor, line }, worked out once
        this.own = null;      // the player's outfit's key, and the roster seeds dressed as it (passed over)
        this.twins = new Set();
    }

    update(dt, game) {
        game.crowd = this.list;
        const own = game.player ? outfitKey(game.player.outfit) : null;
        if (own !== this.own) {
            this.own = own;
            this.twins = new Set(Array.from({ length: params.CROWD.ROSTER }, (_, i) => i)
                .filter(i => [false, true].some(seated => outfitKey(crowdOutfit(i, seated)) === own)));
        }
        if (game.paused || !game.clock) return;
        const C = params.CROWD, view = viewBox(game), m = 2 * 64;
        const near = { x: view.x - m, y: view.y - m, w: view.w + 2 * m, h: view.h + 2 * m };
        if (!this.places) this.places = crowdPlaces(game);
        this.dress(C.BUDGET);
        this.askers(game);
        for (const e of this.list) this.step(e, dt, game);
        // retired: a walker at its way's end, anyone faded out, a room's people once it's far off
        this.list = this.list.filter(e => {
            const p = e.passerby, gone = p.done || (p.leaving && e.alpha <= 0) || (p.room && !inBox(groundPoint(e), near));
            if (gone) e.removeFromWorld = true;
            return !gone;
        });
        game.crowd = this.list;
        if ((this.timer -= dt) > 0) return;
        this.timer = C.EVERY;
        this.walkers(game, view, near);
        for (const [room, place] of Object.entries(this.places)) if (place.cells.some(c => inBox(c, near))) this.room(game, room, place);
    }

    // Dress the roster a little at a time, so a body is ready when wanted: standing, then seated
    dress(ms) {
        const until = performance.now() + ms;
        for (const seated of [false, true])
            for (let i = 0; i < params.CROWD.ROSTER && performance.now() < until; i++)
                outfitReady(crowdOutfit(i, seated), until - performance.now());
    }

    // The light askers waiting: each lent a body at their spot (their own seed's: ownBody, else body), marked
    // waiting while unseen, saying their line as it comes; one whose order has ended goes once
    // they've said what they're saying
    askers(game) {
        const waits = lightWaits(game), ids = new Set(waits.map(w => w.order.id));
        const actors = (game.smallScenes || []).flatMap(r => [...r.cast.values()]).filter(e => e && e.position).map(groundPoint);
        const free = p => !crowdHeld(this.list, p) && actors.every(a => Math.hypot(a.x - p.x, a.y - p.y) >= params.CROWD.CLEAR);
        for (const e of this.list) if (e.passerby.asker !== undefined && !ids.has(e.passerby.asker) && !saidBy(game, e.passerby.who, true)) e.passerby.leaving = true;
        for (const w of waits) {
            const had = this.list.find(e => e.passerby.asker === w.order.id && !e.passerby.leaving);
            if (had) {
                had.passerby.waiting = !w.seen;
                const p = had.passerby.spot, to = w.line && !actors.every(a => Math.hypot(a.x - p.x, a.y - p.y) >= params.CROWD.CLEAR) && w.line.find(free);
                if (to) Object.assign(had.passerby, { spot: { x: to.x, y: to.y, row: to.row }, way: [{ x: p.x, y: p.y }, { x: to.x, y: to.y }], pos: { x: p.x, y: p.y }, at: 0, side: 0, dir: null, speed: params.CROWD.SPEED });   // (walks back to it)
                continue;
            }
            const at = w.line ? w.line.find(free) : w.spot;
            if (!at) continue;
            const sitter = at.sit && this.list.find(e => e.passerby.asker === undefined && !e.passerby.leaving && crowdHeld([e], at));
            if (at.sit && !sitter && this.list.some(e => !e.passerby.leaving && crowdHeld([e], at))) continue;   // (another asker's chair: one to a seat)
            const line = askerLineOf(game, w.order);
            if (sitter) {
                Object.assign(sitter.passerby, { asker: w.order.id, who: w.who, waiting: !w.seen }); delete sitter.passerby.room; delete sitter.passerby.spotKey;
                if (line) sayOver(game, w.who, line, 0, w.order.holder);
                continue;
            }
            const body = this.ownBody(lightSeed(w.who), !!at.sit) || this.body(!!at.sit);
            if (!body) continue;
            const spot = at.sit ? { ...at } : { x: at.x, y: at.y, row: at.row };    // (a table's chair side on: its lap and sort with it)
            this.add(game, body, { asker: w.order.id, who: w.who, waiting: !w.seen, spot }, spot);
            if (line) sayOver(game, w.who, line, 0, w.order.holder);
        }
    }

    // Roster seed `i`, standing (or `seated`), if it's not in the crowd now, not dressed as the
    // player, and dressed ({ seed, sheets }); else null
    ownBody(i, seated = false) {
        const sheets = WARDROBE_CACHE.get(outfitKey(crowdOutfit(i, seated)));
        return sheets && !this.twins.has(i) && !this.list.some(e => e.passerby.seed === i) ? { seed: i, sheets } : null;
    }

    // A roster seed not in the crowd now, dressed (`seated`, without its bag); or null. Its top in
    // a colour nobody in the crowd wears (all of them in or near the view), while any is left; and
    // never the piece or the colour of its companions' (`mates`, their seeds: a pair, a door's group)
    body(seated, mates = []) {
        const worn = new Set(this.list.map(e => e.passerby.seed)), top = crowdTop;
        const shown = new Set(this.list.map(e => top(e.passerby.seed).colour));
        const unlike = i => mates.every(m => top(i).piece !== top(m).piece && top(i).colour !== top(m).colour);
        let fallback = null;
        for (let i = 0; i < params.CROWD.ROSTER; i++) {
            if (worn.has(i) || this.twins.has(i) || !unlike(i)) continue;
            const sheets = WARDROBE_CACHE.get(outfitKey(crowdOutfit(i, seated)));
            if (!sheets) continue;
            if (!shown.has(top(i).colour)) return { seed: i, sheets };
            fallback = fallback || { seed: i, sheets };
        }
        return fallback;
    }

    // Outdoors: as many walkers as the hour says, each in from beyond one side of the view: on the
    // paths, on the staircase's flights (some in twos), and across the lawns in twos; any in a place
    // someone has to themselves goes
    walkers(game, view, near) {
        const C = params.CROWD, want = crowdOutdoors(game, view), alone = crowdAlone(game);
        const walking = this.list.filter(e => !e.passerby.room);
        for (const e of walking) if (alone.some(b => inBox(groundPoint(e), b))) e.passerby.leaving = true;
        const minute = Math.floor(clockMinute(game.clock));
        for (const [kind, count, salt] of [['stairs', want.stairs, 1], ['lawn', want.lawns, 2], ['path', want.count - want.stairs, 0]]) {
            let n = walking.filter(e => e.passerby.kind === kind).length;
            while (n < count) {
                const seed = (n + 1) * 7919 + minute + salt * 104729, way = crowdWay(game, view, near, seed, kind, alone);
                if (!way) break;
                const pair = kind === 'lawn' || (kind === 'stairs' && count - n >= 2 && cellHash(seed, 5) % 100 < C.STAIRS.PAIR * 100);
                const speed = C.SPEED * (want.fast ? C.FAST : 1) * (kind === 'lawn' ? C.LAWNS.SLOW : 1);
                const mates = [];
                for (const side of pair ? [-0.5, 0.5] : [0]) {
                    const body = this.body(false, mates);
                    if (!body) return;
                    mates.push(body.seed);
                    this.add(game, body, { way, at: 0, speed, kind, side: side * C.STAIRS.SIDE, pos: { x: way[0].x, y: way[0].y } }, way[0]);
                    n++;
                }
            }
        }
    }

    // A room (or a door's groups): its count now, the extra going, the missing coming (to a line, a
    // group's place, a seat, the floor); while a small scene runs in it, at most half its seats taken
    room(game, name, place) {
        const now = place.count ? place.count(game) : crowdRoomCount(game, name), want = now.count;
        const here = this.list.filter(e => e.passerby.room === name && !e.passerby.leaving);
        for (const e of here.slice(want)) { e.passerby.leaving = true; }
        if (here.length >= want) return;
        const clear = crowdClear(game, this.list);
        const day = game.clock.week * 7 + game.clock.day;
        const order = list => list.filter(clear).sort((a, b) => cellHash(a.x + day, a.y) - cellHash(b.x + day, b.y));
        const line = place.line && now.line ? place.line.filter(clear) : [];
        const scene = (game.smallScenes || []).some(r => { const at = roomAt(game.rooms, r.place.x, r.place.y); return at && (at.name || at.id) === name; });
        const seats = scene ? Math.max(0, Math.floor(place.chairs.length / 2) - here.filter(e => e.passerby.spot.sit).length) : Infinity;
        const spots = [...line, ...(place.stand || []).filter(clear), ...order(place.chairs).slice(0, seats), ...order(place.floor)];
        for (let n = here.length; n < want && spots.length; n++) {
            // a door group's members, there already or just come, are each other's companions
            const g = spots[0].group, mates = g === undefined ? [] : this.list.filter(e => e.passerby.room === name && e.passerby.spot.group === g).map(e => e.passerby.seed);
            const body = this.body(!!spots[0].sit, mates);
            if (!body) return;
            const spot = spots.shift();
            this.add(game, body, { room: name, spot, spotKey: spot.key }, spot);
        }
    }

    add(game, body, state, at) {
        const C = params.CHAR_CELL;
        const e = {
            removeFromWorld: false, drawWidth: 0, drawHeight: 0, alpha: 0,
            position: new Position(at.x, at.y),
            sprite: new Sprite(body.sheets.idle, 0, 0, C, C, params.CHAR_FOOT_Y),
            passerby: { seed: body.seed, sheets: body.sheets, clock: 0, ...state },
        };
        if (state.spot && state.spot.sit) { e.position.y = (state.spot.sort ?? state.spot.y) - 2; if (!state.spot.lap) e.clipY = state.spot.cut ?? state.spot.y; }
        game.addEntity(e);
        this.list.push(e);
        this.step(e, 0, game);   // placed and drawn from its first frame (a pair side by side)
    }

    // One passer-by's frame: fade, walk its way or keep its spot, and its sheet's cell
    step(e, dt, game) {
        const p = e.passerby, s = e.sprite, C = params.CHAR_STATES, F = params.CROWD.FADE;
        p.clock += dt;
        // a named person come to its spot: it goes (the named come first); seated, it keeps its seat
        // with the player by it, as a named person does (it stops the player there: seatOf; the lead, 12-28)
        if (p.spot && !p.leaving && p.asker === undefined && game.entities.some(a => a.agent && !(p.spot.sit && a === game.player) &&
            Math.hypot(groundPoint(a).x - p.spot.x, groundPoint(a).y - p.spot.y) < params.CROWD.CLEAR / 2)) p.leaving = true;
        e.alpha = Math.max(0, Math.min(1, e.alpha + (p.leaving ? -dt : dt) / F));
        let typing = null;   // at a keyboard: its typing strip (outfitTyping)
        if (p.way) {
            // along the way (p.pos), and drawn `side` px to its right of it (one of a pair)
            let go = p.speed * dt;
            const pos = p.pos, next = p.way[Math.min(p.at + 1, p.way.length - 1)], d0 = Math.hypot(next.x - pos.x, next.y - pos.y);
            if (!p.dir && d0 > 0) p.dir = { x: (next.x - pos.x) / d0, y: (next.y - pos.y) / d0 };   // a pair apart from the first frame
            while (go > 0 && p.at < p.way.length - 1) {
                const to = p.way[p.at + 1], dx = to.x - pos.x, dy = to.y - pos.y, d = Math.hypot(dx, dy);
                if (d > 0) { p.row = dirIndex8(dx, dy); p.dir = { x: dx / d, y: dy / d }; }
                if (d <= go) { pos.x = to.x; pos.y = to.y; go -= d; p.at++; }
                else { pos.x += dx / d * go; pos.y += dy / d * go; go = 0; }
            }
            const dir = p.dir || { x: 0, y: 0 };
            e.position.x = pos.x - dir.y * p.side; e.position.y = pos.y + dir.x * p.side;
            if (p.at >= p.way.length - 1) { if (p.asker !== undefined) delete p.way; else p.done = true; }   // (an asker stepping back stands at its new place)
            s.image = p.sheets.walk; s.footY = params.CHAR_FOOT_Y;
            s.frameX = Math.floor(p.clock * C.walk.fps * (p.speed / params.CROWD.SPEED)) % C.walk.frames * s.frameWidth;
        } else {
            const spot = p.spot;
            typing = spot.type ? outfitTyping(p.sheets) : null;
            p.row = spot.row;
            s.image = typing || (spot.lap ? p.sheets.sit : p.sheets.idle);
            // seated: side on, the thigh on the seat (lapFoot); else sunk SEAT_DROP + 3 below the
            // seat, or its own `drop`; wherever it's drawn in the order (`sort`)
            const lap = spot.lap ? lapFoot(spot) : null;
            s.footX = lap ? lap.x : params.CHAR_CELL / 2;
            s.footY = lap ? lap.y : spot.sit ? params.CHAR_FOOT_Y - (spot.drop ?? params.SEAT_DROP + 3) + sortLift(spot) : params.CHAR_FOOT_Y;
            // typing at its own pace (three quarters to one and a quarter the sheet's) from its own frame
            s.frameX = typing ? Math.floor(p.clock * C.type.fps * (0.75 + (p.seed % 6) / 10) + p.seed) % C.type.frames * s.frameWidth
                              : Math.floor(p.clock * C.idle.fps + (p.seed % 4)) % C.idle.frames * s.frameWidth;
        }
        s.frameY = typing ? 0 : (p.row || 0) * s.frameHeight;
    }
}

// The roster's i-th top ({ piece, colour }), kept once worked out
const CROWD_TOPS = new Map();
function crowdTop(i) {
    if (!CROWD_TOPS.has(i)) CROWD_TOPS.set(i, crowdOutfit(i, false).top);
    return CROWD_TOPS.get(i);
}

// The roster's i-th outfit, by seed; `seated`, without its bag (nobody keeps a backpack on at a table)
function crowdOutfit(i, seated) {
    const outfit = dressBySeed(params.CROWD.ROSTER_SEED + i);
    if (seated) delete outfit.back;
    return outfit;
}

// How many walkers outdoors now, how many of them on the staircase's flights, how many more
// crossing the lawns, and whether they hurry (in rain): { count, stairs, lawns, fast }. `strength`:
// the rain's (0 dry, 1 a downpour), by default the day's
function crowdOutdoors(game, view, strength = game.weather === 'rain' && game.quarter ? rainOf(game.quarter, game.clock) : 0) {
    const { OUT: O, STAIRS, LAWNS } = params.CROWD, clock = game.clock, h = clockHour(clock), minute = Math.round(clock.gameMinute) % 60;
    const row = Math.floor((view.y + view.h / 2) / 64), quiet = O.QUIET.some(([a, b]) => row >= a && row <= b);
    const weekday = clock.day >= 2 && clock.day <= 6;
    const pick = ([lo, hi], salt = 0) => lo + cellHash(Math.floor(clock.gameMinute / 10), clock.day + salt) % (hi - lo + 1);
    if (h >= O.NIGHT || h < 7) return { count: 0, stairs: 0, lawns: 0 };
    if (strength >= 1) return { count: pick(O.downpour), stairs: 0, lawns: 0, fast: true };
    const change = weekday && h >= 8 && h < 17 && (Math.min(minute % 30, 30 - minute % 30) <= O.CHANGE);
    const hour = h >= O.EVENING ? 'evening' : change ? 'change' : 'between';
    const flights = !quiet && view.x < (STAIRS.cols[1] + 1) * 64 && view.x + view.w > STAIRS.cols[0] * 64 &&
        view.y < (STAIRS.rows[1] + 1) * 64 && view.y + view.h > STAIRS.rows[0] * 64;
    let count = pick(quiet ? O.quiet : O[hour]), stairs = flights ? pick(STAIRS[hour], 7) : 0;
    const thin = n => Math.round(n * (!quiet && !weekday ? O.WEEKEND : 1) * (strength > 0 ? O.SHOWER : 1));
    count = Math.max(thin(count), thin(stairs)); stairs = thin(stairs);
    const autumn = game.season === 'fall' && strength === 0 && !quiet && h >= LAWNS.from && h < LAWNS.to;
    const lawns = autumn ? Math.max(0, Math.min(2 * pick(LAWNS.pairs, 13), (change ? O.CAP_CHANGE : O.CAP) - count)) : 0;
    return { count, stairs, lawns: lawns - lawns % 2, fast: strength > 0 };
}

// A room's count now (params.CROWD.ROOMS), or at another minute's `clock` (clockAt: the post
// still as it is now): none outside its building's hours (or within CLOSING of its shutting), nor
// while a post that opens it is closed (roomPost; `staffed` false, as if it were: the café's tally,
// whose past minutes Dani kept), else its first row that holds, one more in rain
// where it says; and whether a line forms ({ count, line })
function crowdRoomCount(game, name, clock = game.clock, staffed = true) {
    const def = params.CROWD.ROOMS[name], h = clockHour(clock), d = clock.day;
    const b = game.currentLevel.buildings.find(b => b.name === name), today = b && hoursToday(b, clock);
    if (!today || h < today[0] || h >= today[1] - params.CROWD.CLOSING) return { count: 0 };
    const post = staffed && roomPost(game, name);
    if (post && game.world && !postOpen(game, post)) return { count: 0 };
    const row = def.hours.find(([days, from, to]) => daysHold(days, clock) && h >= from && h < to);
    if (!row) return { count: 0 };
    const [, , , lo, hi, line] = row;
    const weather = clock === game.clock || !game.quarter ? game.weather : weatherOf(game.quarter, clock);   // (another day's its own: the café's tally)
    const rain = def.rain && weather === 'rain' ? 1 : 0;
    return { count: lo + cellHash(Math.floor(clock.gameMinute / 30), name.length + d) % (hi - lo + 1) + rain, line: line === 'line' };
}

// A walker's way: from an outdoor cell just beyond one side of the view to one beyond another (the
// pathfinder's way between them, as world points), or null. By `kind`: 'path', path cells; 'stairs',
// the staircase's flights and landings (STAIRS.cols), from above the view's middle to below it or
// back; 'lawn', grass. None that enters a place someone has to themselves (`alone`: crowdAlone)
function crowdWay(game, view, near, seed, kind = 'path', alone = []) {
    const L = game.currentLevel, T = params.TILES, ts = L.tileSize, { cols: [c0, c1], rows: [r0, r1] } = params.CROWD.STAIRS;
    const fits = (t, c, r) => kind === 'stairs' ? c >= c0 && c <= c1 && r >= r0 && r <= r1 && (t === T.STAIR || t === T.PAVERS || t === T.PATH)
                                                : t === (kind === 'lawn' ? T.GRASS : T.PATH);
    const ring = [];
    for (let r = Math.max(0, Math.floor(near.y / ts)); r < Math.min(L.tiles.length, Math.ceil((near.y + near.h) / ts)); r++)
        for (let c = Math.max(0, Math.floor(near.x / ts)); c < Math.min(L.tiles[0].length, Math.ceil((near.x + near.w) / ts)); c++) {
            const p = { x: c * ts + ts / 2, y: r * ts + ts / 2 };
            if (fits(L.tiles[r][c], c, r) && game.walkable[r][c] && !roomAt(game.rooms, p.x, p.y) && !inBox(p, view)) ring.push(p);
        }
    if (ring.length < 2) return null;
    const from = ring[seed % ring.length], mid = view.y + view.h / 2;
    const far = ring.filter(p => kind === 'stairs' ? (p.y < mid) !== (from.y < mid) : Math.hypot(p.x - from.x, p.y - from.y) > view.w / 2);
    if (!far.length) return null;
    const to = far[cellHash(seed, 3) % far.length];
    const path = findPath(game.walkable, ts, from.x, from.y, to.x, to.y);
    if (!path || !path.length || [from, ...path].some(p => alone.some(b => inBox(p, b)))) return null;
    return [from, ...path];
}

// The places someone has to themselves now (params.CROWD.ALONE), as boxes in px: each on its days
// and hours while its person is inside it
function crowdAlone(game) {
    const h = clockHour(game.clock);
    return params.CROWD.ALONE.filter(a => daysHold(a.days, game.clock) && h >= a.from && h < a.to)
        .map(a => ({ x: a.cols[0] * 64, y: a.rows[0] * 64, w: (a.cols[1] - a.cols[0] + 1) * 64, h: (a.rows[1] - a.rows[0] + 1) * 64, who: a.who }))
        .filter(b => game.entities.some(e => e.agent && e.agent.name === b.who && inBox(groundPoint(e), b)));
}

// How many stand outside a building's doors now (params.CROWD.DOORS): its count within BEFORE
// minutes of a class held at one of its stations (a course session at a station type it has),
// half in rain; else none ({ count })
function crowdDoorCount(game, name) {
    const D = params.CROWD.DOORS[name], clock = game.clock, m = clock.gameMinute;
    const b = game.currentLevel.buildings.find(b => b.name === name);
    const inside = s => inBuilding(b, Math.floor(s.x / 64), Math.floor(s.y / 64));
    const types = new Set(game.currentLevel.stations.filter(inside).map(s => s.type));
    const due = COURSE_CATALOG.some(c => types.has(c.location) && c.sessions.some(s => s.dayOfWeek === clock.day && m >= s.startMinute - D.BEFORE && m < s.startMinute));
    if (!due) return { count: 0 };
    const [lo, hi] = D.count, n = lo + cellHash(Math.floor(m / 30), clock.day) % (hi - lo + 1);
    return { count: game.weather === 'rain' ? Math.round(n / 2) : n };
}

// Where the named people belong whether they're there or not: each one's home, work and gig cells
// (their middles), so the crowd never takes them
function namedSpots(game) {
    const ts = game.currentLevel.tileSize;
    return game.entities.filter(e => e.npc).flatMap(e => [e.npc.home, e.npc.work, ...(e.npc.gigs || []).map(g => g.at)])
        .filter(Boolean).map(p => ({ x: p.x + ts / 2, y: p.y + ts / 2 }));
}

// Whether someone in the crowd (`list`) holds a place, by its spot's key or where it is (an asker's
// place in a line has no key)
const crowdHeld = (list, s) => list.some(e => { const p = e.passerby.spot; return !!p && (s.key !== undefined && e.passerby.spotKey === s.key || Math.hypot(p.x - s.x, p.y - s.y) < 8); });

// Whether a spot is free to a passer-by: no one in the crowd (`list`) holds it, no named person
// sits in it (seatOf: a table's chair the player holds), it's CLEAR px from everyone and from
// every named person's spot (namedSpots), and params.SCENES.CLEAR px from the place of every small
// scene running (game.smallScenes)
function crowdClear(game, list) {
    const people = [...game.people.map(groundPoint), ...namedSpots(game)];
    const seated = game.people.map(e => seatOf(game, e)).filter(Boolean);
    const scenes = (game.smallScenes || []).map(r => r.place);
    return s => !crowdHeld(list, s) && !seated.some(h => sameSeat(h, s)) && people.every(p => Math.hypot(p.x - s.x, p.y - s.y) >= params.CROWD.CLEAR) &&
        scenes.every(p => Math.hypot(p.x - s.x, p.y - s.y) >= params.SCENES.CLEAR);
}

// A line of n behind a counter station, LINE_STEP px a person: on south from it while the floor's
// free, else bending west or east (never back north), each spot walkable (so off every solid prop),
// in the room (`inRoom`) and off a station's cell, with no gap; each faces the one ahead
function crowdLine(game, counter, inRoom, n = 3) {
    const L = game.currentLevel, ts = L.tileSize, step = params.CROWD.LINE_STEP, line = [];
    const stationCell = new Set(L.stations.map(s => `${Math.floor(s.x / ts)},${Math.floor(s.y / ts)}`));
    const ok = p => { const c = Math.floor(p.x / ts), r = Math.floor(p.y / ts);
        return game.walkable[r] && game.walkable[r][c] && inRoom(p) && !stationCell.has(`${c},${r}`) &&
            line.every(q => Math.hypot(q.x - p.x, q.y - p.y) >= step * 0.9); };
    let at = { x: counter.x, y: counter.y + 8 }, dir = [0, 1];
    for (let k = 0; k < n; k++) {
        const ways = [dir, [0, 1], [-1, 0], [1, 0]].filter((d, i, all) => all.findIndex(e => e[0] === d[0] && e[1] === d[1]) === i);
        const d = ways.find(([dx, dy]) => ok({ x: at.x + dx * step, y: at.y + dy * step }));
        if (!d) break;
        const p = { x: at.x + d[0] * step, y: at.y + d[1] * step };
        line.push({ ...p, row: dirIndex8(at.x - p.x, at.y - p.y), line: true });
        at = p; dir = d;
    }
    return line;
}

// The seats drawn at tables (a prop type's `seats`): { x, y } the seat, `sort` the line it's drawn
// at (just in front of its table, so it draws over the chair), `cut` where the body stops (none
// side on, `lap`, its lap drawn `up` to the floor), `row` the way it faces; a mirrored table's
// mirrored. `table`, its table's ground point { x, y } and, for one with its top drawn apart
// (`top`: createTop), `top`, the world y of the top's first drawn row (what's set on it: mugOf);
// `station`, the station it's the seat of, for a table that names one a seat (its `stations`: the
// communal bench, 71c), a seat the crowd leaves to it (crowdPlaces), as a chair in a station's cell;
// `mug`, where its sitter's mug stands once brought ({ x, y } its top left in world px, `i` which:
// mugOf), for a seat that sets one; `front`, a seat across the table facing us (91: the communal
// table's far bench), its sitter drawn standing, sunk, cut at `cut` (AnimationSystem)
function tableSeats(game, props = game.props) {
    const A = params.ART_SCALE;
    const seatsOf = p => { const s = PROP_TYPES[p.propType].seats; return !s ? [] : Array.isArray(s) ? s : s[p.variant] || []; };
    return props.filter(p => seatsOf(p).length).flatMap(p => {
        const g = groundPoint(p), flip = p.flip ? -1 : 1;
        const box = { x: p.position.x, y: p.position.y, w: p.drawWidth, h: p.drawHeight };
        const table = { x: g.x, y: g.y, ...(PROP_TYPES[p.propType].top ? { top: propInk({ type: p.propType, variant: p.variant, box, flip: p.flip, top: true }).top } : {}) };
        return seatsOf(p).map((s, i) => ({ x: g.x + flip * s.dx * A, y: g.y - s.up * A, sort: g.y + (s.front ? 2.5 : 3),   // (91) the far side's before the near's
            cut: g.y - (s.cut ?? s.up) * A, lap: s.lap, front: s.front, up: s.up, drop: s.drop, sit: true, row: p.flip ? (8 - s.row) % 8 : s.row, table,
            ...(p.stations ? { station: p.stations[i] } : {}),
            ...(s.mug ? { mug: mugAt(spriteBox(p), s.mug, p.flip) } : {}) }));
    });
}

// A seat's mug ([left x, top y, which] in its table's image, art px) in the world: { x, y } its top
// left in px, `i` which, the table drawn into `box` (spriteBox), mirrored with it
function mugAt(box, [x, y, i], flip = false) {
    const A = params.ART_SCALE, w = params.CAFE.MUG.w;
    return { x: flip ? box.x + box.w - (x + w) * A : box.x + x * A, y: box.y + y * A, i };
}

// Whether a chair faces a keyboard: a desk whose type has one (`keyboard`) just north of it
// (withSeats puts a chair 32 px below its desk: maps/campus.js)
function atKeysOf(game) {
    const keys = game.props.filter(p => PROP_TYPES[p.propType].keyboard).map(groundPoint);
    return s => keys.some(k => Math.abs(k.x - s.x) < 33 && s.y - k.y > 0 && s.y - k.y <= 48);
}

// Per room name in params.CROWD.ROOMS: its cells, the chairs someone is drawn sitting in (facing
// north, at a desk or table), its open floor (walkable, a cell clear of stations and chairs), and its line's spots (crowdLine, behind its `line` station)
function crowdPlaces(game) {
    const atKeys = atKeysOf(game);
    const L = game.currentLevel, ts = L.tileSize, places = {};
    const name = (x, y) => { const r = roomAt(game.rooms, x, y); return r && (r.name || r.id); };
    const key = p => `${Math.round(p.x)},${Math.round(p.y)}`;
    for (const [room, def] of Object.entries(params.CROWD.ROOMS)) {
        const cells = [];
        L.tiles.forEach((row, r) => row.forEach((t, c) => { const p = { x: c * ts + ts / 2, y: r * ts + ts / 2 }; if (name(p.x, p.y) === room) cells.push(p); }));
        const chairs = [...game.readSeats.filter(s => s.type === 'chair' && name(s.x, s.y - 2) === room).map(s => ({ x: s.x, y: s.y, sit: true, row: 4, type: atKeys(s) })),
                        ...tableSeats(game).filter(s => !s.station && name(s.x, s.sort - 2) === room)];
        const busy = [...L.stations, ...chairs].map(s => `${Math.floor(s.x / ts)},${Math.floor(s.y / ts)}`);
        const floor = cells.filter(p => game.walkable[Math.floor(p.y / ts)][Math.floor(p.x / ts)] && !busy.includes(`${Math.floor(p.x / ts)},${Math.floor(p.y / ts)}`))
            .map(p => ({ x: p.x + (cellHash(p.x, p.y) % 24) - 12, y: p.y + 8, row: [0, 1, 7, 2, 6][cellHash(p.y, p.x) % 5] }));
        const counter = def.line && L.stations.find(s => s.type === def.line);   // a station's x, y: its cell's middle
        const line = counter ? crowdLine(game, counter, p => name(p.x, p.y) === room) : null;
        for (const s of [...chairs, ...floor, ...(line || [])]) s.key = key(s);
        places[room] = { cells, chairs, floor, line };
    }
    for (const name of Object.keys(params.CROWD.DOORS)) {
        const stand = doorGroups(game, name);
        for (const s of stand) s.key = key(s);
        places[`${name} doors`] = { cells: stand, chairs: [], floor: [], line: null, stand, count: g => crowdDoorCount(g, name) };
    }
    return places;
}

// Where groups stand outside a building's doors (params.CROWD.DOORS): beside each door on the
// street side, a group of three facing in (two either side, one behind facing us), ordered so that
// any count of four to six makes groups of two and three (a1 a2 b1 b2 a3 b3 ...); each spot
// walkable and off the door's own column
function doorGroups(game, name) {
    const L = game.currentLevel, b = L.buildings.find(b => b.name === name), T = params.TILES, groups = [];
    for (let c = b.col; c < b.col + b.width; c++) for (const r of [b.row, b.row + b.height - 1]) {
        if (L.tiles[r][c] !== T.DOOR) continue;
        const out = r === b.row ? r - 1 : r + 1, away = groups.length % 2 ? 1 : -1;
        const x = c * 64 + 32 + away * 96, y = out * 64 + 40;
        const group = groups.length;   // its members are companions (CrowdSystem.body)
        groups.push([{ x: x - 20, y, row: 2, group }, { x: x + 20, y, row: 6, group }, { x, y: y - 16, row: 0, group }]);
    }
    const ok = s => { const c = Math.floor(s.x / 64), r = Math.floor(s.y / 64); return game.walkable[r] && game.walkable[r][c] && L.tiles[r][c] !== T.DOOR && !roomAt(game.rooms, s.x, s.y); };
    const pairs = groups.flatMap(g => g.slice(0, 2)), thirds = groups.map(g => g[2]);
    return [...pairs.slice(0, 4), ...thirds.slice(0, 2), ...pairs.slice(4), ...thirds.slice(2)].filter(ok);
}
