// MovementSystem - moves whatever has a velocity; a mover with a collider (a person's feet,
// params.MOVE.FEET) is blocked by impassable tiles and solid things (moveEntity)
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
// at walking speed, decided afresh each frame
function moveEntity(game, entity, dt) {
    const p = entity.position, { dx, dy } = entity.velocity;
    const newX = p.x + dx * dt, newY = p.y + dy * dt;
    if (!game.currentLevel || !entity.collider) { p.x = newX; p.y = newY; return; }
    const free = (x, y) => !isBlocked(game, colliderBox(entity, x, y));
    if ((dx === 0) !== (dy === 0)) {
        if (free(newX, newY)) { p.x = newX; p.y = newY; return; }
        const alongX = dx !== 0, side = nudgeOf(game, entity, alongX, alongX ? dx * dt : dy * dt);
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
function nudgeOf(game, entity, alongX, fwd) {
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
        if (!isBlocked(game, slide) && !isBlocked(game, moved(s, fwd))) return s;
    }
    return 0;
}

// A box is blocked if it leaves the map, touches an impassable tile, or overlaps a solid thing
// (game.solidCells: the solid props and wall boxes by the cells they cover)
function isBlocked(game, box) {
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
