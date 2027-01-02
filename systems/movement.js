// MovementSystem - moves whatever has a velocity; a mover with a collider (a person's feet,
// params.MOVE.FEET) is blocked by impassable tiles and solid things, and the player also by
// people settled at work or in a seat (moveEntity, settledPeople)
class MovementSystem {
    update(deltaTime, game) {
        for (const entity of game.entities) {
            if (entity.position && entity.velocity) moveEntity(game, entity, deltaTime);
        }
    }
}

// One frame of an entity's move (design/collision.md §3). With a collider, a diagonal move tries x,
// then y, so it slides along a wall; a move along one axis only that's blocked nudges round the
// corner instead of stopping dead: sideways toward the nearest offset it can pass from (nudgeOf),
// at walking speed, decided afresh each frame. The player's people (settledPeople) block it as
// solid things do; nobody else's move changes
function moveEntity(game, entity, dt) {
    const p = entity.position, { dx, dy } = entity.velocity;
    const newX = p.x + dx * dt, newY = p.y + dy * dt;
    if (!game.currentLevel || !entity.collider) { p.x = newX; p.y = newY; return; }
    const people = entity === game.player && (dx || dy) ? settledPeople(game, entity) : [];
    const free = (x, y) => !isBlocked(game, colliderBox(entity, x, y), people);
    if ((dx === 0) !== (dy === 0)) {
        if (free(newX, newY)) { p.x = newX; p.y = newY; return; }
        const alongX = dx !== 0, side = nudgeOf(game, entity, alongX, alongX ? dx * dt : dy * dt, people);
        const step = Math.sign(side) * Math.min(Math.abs(side), Math.hypot(dx, dy) * dt);
        if (alongX) p.y += step; else p.x += step;
        return;
    }
    if (free(newX, p.y)) p.x = newX;
    if (free(p.x, newY)) p.y = newY;
}

// The sideways offset, signed, a mover blocked going `fwd` px along x (alongX) or y could pass
// from: the nearest within MOVE.NUDGE px whose slide there and forward move from there are free
// (the slide's whole swept box, so a nudge never passes through a blocker); at equal distance the
// side the box's centre leans toward from its cell's centre, dead centre east or south. 0 if none.
// Offsets go a pixel at a time from where the box stands, the first of them to the next whole
// pixel, so a box partway there finds the rest exactly
function nudgeOf(game, entity, alongX, fwd, people = []) {
    const box = colliderBox(entity), ts = game.currentLevel.tileSize, at = alongX ? box.y : box.x;
    const mid = at + (alongX ? box.h : box.w) / 2;
    const lean = mid < (Math.floor(mid / ts) + 0.5) * ts ? -1 : 1;
    const first = { 1: Math.ceil(at) - at || 1, [-1]: at - Math.floor(at) || 1 };
    const moved = (s, f) => alongX ? { ...box, x: box.x + f, y: box.y + s } : { ...box, x: box.x + s, y: box.y + f };
    const tries = [];
    for (const side of [lean, -lean]) for (let d = first[side]; d <= params.MOVE.NUDGE; d++) tries.push(side * d);
    tries.sort((a, b) => Math.abs(a) - Math.abs(b) || (Math.sign(b) === lean) - (Math.sign(a) === lean));
    for (const s of tries) {
        const slide = alongX ? { ...box, y: Math.min(box.y, box.y + s), h: box.h + Math.abs(s) }
                             : { ...box, x: Math.min(box.x, box.x + s), w: box.w + Math.abs(s) };
        if (!isBlocked(game, slide, people) && !isBlocked(game, moved(s, fwd), people)) return s;
    }
    return 0;
}

// A box is blocked if it leaves the map, touches an impassable tile, or overlaps a solid thing
// (game.solidCells: the solid props and wall boxes by the cells they cover) or one of `people`'s
// boxes
function isBlocked(game, box, people = []) {
    if (people.some(p => boxesOverlap(box, p))) return true;
    const level = game.currentLevel;
    const { c0, c1, r0, r1 } = boxCells(box, level.tileSize);
    for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
            if (r < 0 || c < 0 || r >= level.tiles.length || c >= level.tiles[0].length) return true;
            if (!level.passableTiles.includes(level.tiles[r][c])) return true;
            const here = game.solidCells.get(r * level.tiles[0].length + c);
            if (here && here.some(p => boxesOverlap(box, colliderBox(p)))) return true;
        }
    }
    return false;
}

// The people who stop the player (the lead, 12-28), as their boxes (settledBox), but for any the
// player's feet already overlap, so the player can always walk off
function settledPeople(game, player) {
    const mine = colliderBox(player);
    return game.entities.filter(e => e !== player).map(e => settledBox(game, e)).filter(b => b && !boxesOverlap(mine, b));
}

// The box a person stops the player with, or null: anyone holding a seat (seatOf: seated, or stood
// up to talk there, a server at a post, a professor at a desk, a student at theirs: the lead, 12-31),
// their feet on the seat and half a tile below (seatBox), so nobody walks onto Marriott at his desk
// nor stands drawn over him; or anyone else standing still at work at a station (workStation),
// their feet where they stand (the lead, 12-28). Not someone walking or standing about, so nobody
// can box the player in a doorway or a corridor; and the player already in a box walks out of it
// (settledPeople)
function settledBox(game, e) {
    if (!e.passerby && (!e.agent || !e.collider || !e.velocity || e.velocity.dx !== 0 || e.velocity.dy !== 0)) return null;
    const seat = seatOf(game, e);
    return seat ? seatBox(seat) : !e.passerby && workStation(e) ? colliderBox(e) : null;
}

// The seat a person holds now ({ x, y }, its base), or null: a named person still, working in a
// seated pose (workPose, talking or not: a talk doesn't free their seat, sitterAt; the tester,
// 12-28; they stop the player from it, settledBox) with a seat where they work
// (workSeat), as AnimationSystem draws them, or one of the crowd at a seat of its
// place, not leaving it (CrowdSystem): one rule for both (the lead, 12-28)
function seatOf(game, e) {
    if (e.passerby) { const s = e.passerby.spot; return s && s.sit && !e.passerby.leaving ? s : null; }
    return !!e.agent && seatedStill(e) && workSeat(game, e) || null;
}

// (91) The station whose seat someone's in (their work's, or their gig's), or null: reached as it
// is (reachOf: across the book club's table)
const seatStation = (game, e) => seatOf(game, e) && (workStation(e) || game.stationMap[gigStation(e)]) || null;

// Whether a named person is still and works in a seated pose (workPose)
const seatedStill = e => !!e.velocity && e.velocity.dx === 0 && e.velocity.dy === 0 && SEATED_STATES.includes(workPose(e));

// Whether someone can be drawn seated side on: with the wardrobe's sit sheet (`lap`: the player,
// and anyone dressed from the wardrobe, dressStudent); a named person with sheets of their own
// (CHARACTER_SHEETS) has none, and works at a table as before, standing by it
const sitsSideOn = e => !!(e.animator && e.animator.sheets.lap);

// The seat a person's work puts them in, or null: at a table station with side-on chairs
// (game.tableChairs: a café two-top, the Ballast's booth), working there or on a gig at it
// (gigStation), for one who sits side on, the chair they hold there (tableChair); else the seat in
// their work cell (game.seats)
function workSeat(game, e) {
    const station = workStation(e), id = station ? station.id : gigStation(e), chairs = id && game.tableChairs.get(id);
    if (chairs) return sitsSideOn(e) ? tableChair(game, e, chairs) : null;
    return game.seats.get(workCell(e)) || null;
}

// The chair of its table (`chairs`) a named person working there holds: one to a seat, whoever got
// there first (the lead, 12-28). The one they took (game.chairsHeld) while nobody else is in it,
// else the free one nearest where they stand, taken now; null with none free. Someone else is in
// a chair who of the crowd is seated in it (seatOf), or who of the named holds it and is still
// seated at work at this table. A hold is a view of who sat first, never saved: after a load
// whoever works there takes a free chair again
function tableChair(game, e, chairs) {
    const held = game.chairsHeld, mine = held.get(e);
    const atTable = o => { const s = workStation(o); return !!s && game.tableChairs.get(s.id) === chairs && seatedStill(o); };
    const taken = c => (game.crowd || []).some(o => sameSeat(seatOf(game, o), c)) ||
                       game.people.some(o => o !== e && held.get(o) === c && atTable(o));
    if (mine && chairs.includes(mine) && !taken(mine)) return mine;
    const g = { x: e.position.x + e.drawWidth / 2, y: e.position.y + e.drawHeight }, d = c => Math.hypot(c.x - g.x, c.y - g.y);
    const free = chairs.filter(c => !taken(c)).sort((a, b) => d(a) - d(b))[0] || null;
    if (free) held.set(e, free); else held.delete(e);
    return free;
}

// game.solidCells from game.solidProps: each solid thing listed under every cell its box covers,
// so a blocked test looks only where it stands. Built once the props are (setup.js), and again by
// anything that changes what's solid
function indexSolids(game) {
    const level = game.currentLevel, cols = level.tiles[0].length;
    game.solidCells = new Map();
    for (const p of game.solidProps) {
        const { c0, c1, r0, r1 } = boxCells(colliderBox(p), level.tileSize);
        for (let r = Math.max(r0, 0); r <= r1; r++) for (let c = Math.max(c0, 0); c <= Math.min(c1, cols - 1); c++) {
            const k = r * cols + c;
            if (!game.solidCells.has(k)) game.solidCells.set(k, []);
            game.solidCells.get(k).push(p);
        }
    }
}
