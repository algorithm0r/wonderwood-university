// Contact — what makes the pieces of a scene one picture (ART.md, "Union"): everything that stands
// touches its ground, and a room's own shape shades it. Three passes, all worked out from the art,
// so a new prop or room gets them with nothing drawn for it:
// - the room, on its floor: the back and side walls' shade in steps, and by day the light that
//   falls in through each back window;
// - the ground under each standing thing: a shadow the width of what touches down (a desk's from
//   its first leg to its last), leaning the way the light does; round for people, animals and trees;
// - the wall behind it: what stands against or hangs on a back wall throws its own silhouette on it.
// Shadows are drawn on the art's pixel grid, flat and hard-edged like the art, and lean right and
// down, away from the art's top-left light. The ground's are drawn before the light map, so night
// darkens them with the floor.
class Contact {
    constructor() {
        this.slabs = new Map();       // "frame of an image" → its ground shadow, a small canvas
        this.masks = new WeakMap();   // image → its silhouette in the shadow's colour
    }

    // Every room in view: wall shade, then the windows' light
    drawRooms(ctx, game, cam, W, viewH) {
        const { WALL, SIDE, INK, WINDOW } = params.CONTACT, k = params.ART_SCALE, ts = 64;
        for (const b of game.currentLevel.buildings) {
            const f = roomRect(b), x = f.c * ts, y = f.r * ts, w = f.w * ts, h = f.h * ts;
            if (x + w < cam.x || x > cam.x + W || y + h < cam.y || y > cam.y + viewH) continue;
            ctx.fillStyle = INK;
            let at = 0;
            for (const [rows, alpha] of WALL) { ctx.globalAlpha = alpha; ctx.fillRect(x, y + at * k, w, rows * k); at += rows; }
            at = 0;
            for (const [cols, alpha] of SIDE) {
                ctx.globalAlpha = alpha;
                ctx.fillRect(x + at * k, y, cols * k, h);
                ctx.fillRect(x + w - (at + cols) * k, y, cols * k, h);
                at += cols;
            }
        }
        const day = game.dark ? 0 : game.weather === 'rain' ? WINDOW.rain : 1;
        if (day) {
            // each window's light, a slanting patch in two panes, a row of art pixels at a time
            ctx.fillStyle = WINDOW.color;
            ctx.globalAlpha = WINDOW.alpha * day;
            for (const p of game.pieces) {
                if (!p.glass || p.wall !== 'N') continue;
                const px = p.position.x, py = p.position.y;
                if (px > cam.x + W || px + 200 < cam.x || py > cam.y + viewH || py + 200 < cam.y) continue;
                for (let r = 0; r < WINDOW.h; r++) {
                    if (r === WINDOW.bar) continue;
                    const lean = Math.floor(r * WINDOW.lean) + 8;
                    for (const pane of [0, WINDOW.pane + 2]) ctx.fillRect(px + (lean + pane) * k, py + (WINDOW.top + r) * k, WINDOW.pane * k, k);
                }
            }
        }
        ctx.globalAlpha = 1;
    }

    // Everything standing in view, on its ground
    drawGround(ctx, game, cam, W, viewH) {
        const m = params.CULL_MARGIN, k = params.ART_SCALE, C = params.CONTACT;
        for (const e of game.entities) {
            if (!e.sprite || !e.sprite.image || e.building || e.overhead) continue;
            if (e.critter && e.critter.alt > 0) continue;
            // a figure's shadow comes and goes with it (a passer-by fading in, a critter into cover);
            // a prop's alpha is the see-through fade near the player, and its shadow stays
            const a = e.propType ? 1 : e.alpha ?? 1;
            if (!(a > 0)) continue;
            const x = e.position.x, y = footY(e);
            if (x > cam.x + W + m || x + e.drawWidth < cam.x - m || y < cam.y - m || y > cam.y + viewH + m) continue;
            const def = e.propType && PROP_TYPES[e.propType];
            if (def && (def.hung || def.foot && !def.footprint && !def.seasons && !def.seat)) continue;   // it isn't on the ground
            const row = game.currentLevel.tiles[Math.floor((y - 1) / 64)], g = groundPoint(e);
            if (row && row[Math.floor(g.x / 64)] === params.TILES.WATER) continue;
            const slab = this.slab(e, def);
            if (!slab) continue;
            const b = spriteBox(e);
            ctx.globalAlpha = C.GROUND * a;
            ctx.drawImage(slab.canvas, b.x + slab.x * k, Math.round(y / k) * k + slab.y * k, slab.canvas.width * k, slab.canvas.height * k);
        }
        ctx.globalAlpha = 1;
    }

    // The silhouette a prop throws on the back wall it's against, drawn just before it (the wall's
    // pieces, based on the same line or above it, are down by then)
    drawOnWall(ctx, game, e) {
        const def = e.propType && PROP_TYPES[e.propType];
        if (!def) return;
        const g = groundPoint(e), y = footY(e), room = roomAt(game.rooms, g.x, y + 8);
        if (!room) return;
        const base = roomRect(room).r * 64;
        if (y - base > params.CONTACT.AGAINST) return;
        const [dx, dy] = params.CONTACT.LEAN, b = spriteBox(e), k = params.ART_SCALE, s = e.sprite;
        const a = ctx.globalAlpha;
        ctx.save();
        ctx.beginPath();
        ctx.rect(b.x, b.y, b.w + dx * k, Math.max(0, base - b.y));     // on the wall only, not the floor
        ctx.clip();
        ctx.globalAlpha = a * params.CONTACT.ONWALL;
        ctx.drawImage(this.mask(s.image), s.frameX, s.frameY, s.frameWidth, b.h / k, b.x + dx * k, b.y + dy * k, b.w, b.h);
        ctx.restore();
        ctx.globalAlpha = a;
    }

    mask(image) {
        let m = this.masks.get(image);
        if (!m) this.masks.set(image, m = tintedCopy(image, params.CONTACT.INK, 'source-in'));
        return m;
    }

    // A sprite frame's ground shadow { canvas, x, y } (art px, x from the frame's left, y from its
    // foot line), or null where nothing touches down; worked out once a frame of an image
    slab(e, def) {
        const s = e.sprite, C = params.CONTACT, foot = Math.round(s.footY ?? s.frameHeight);
        const still = !e.agent && !e.critter && !e.passerby;
        const key = `${s.image.src}|${still ? 0 : s.frameX}|${s.frameY}|${s.frameWidth}|${foot}`;
        if (this.slabs.has(key)) return this.slabs.get(key);
        if (!(s.frameWidth >= 1 && s.frameHeight >= 1)) return null;   // art that didn't load
        const c = document.createElement('canvas');
        c.width = s.frameWidth; c.height = s.frameHeight;
        const x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(s.image, still && def && def.loop ? 0 : s.frameX, s.frameY, s.frameWidth, s.frameHeight, 0, 0, s.frameWidth, s.frameHeight);
        const px = x.getImageData(0, 0, c.width, c.height).data;
        let lo = Infinity, hi = -1;
        const span = (from, to) => {
            for (let r = Math.max(0, from); r < Math.min(c.height, to); r++)
                for (let q = 0; q < c.width; q++) if (px[(r * c.width + q) * 4 + 3] > 40) { lo = Math.min(lo, q); hi = Math.max(hi, q); }
        };
        span(foot - C.TOUCH, foot + 1);
        let out = null;
        if (hi >= lo) {
            const tree = def && def.seasons && c.height > C.TREE;
            const round = tree || e.agent || e.critter || e.passerby;
            if (tree) { lo = Infinity; hi = -1; span(0, foot); const cut = (hi - lo) * 0.2; lo += cut; hi -= cut; }
            else if (e.agent) { const mid = Math.round(c.width / 2); lo = mid - C.PERSON; hi = mid + C.PERSON; }
            const w = Math.round(hi - lo) + 1, h = round ? Math.max(3, Math.round(w * 0.32)) : Math.min(C.DEEP, Math.max(4, Math.round(w * 0.22)));
            const o = document.createElement('canvas');
            o.width = w + (round ? 0 : C.LEAN[0]); o.height = h + (round ? 0 : C.LEAN[1]);
            const q = o.getContext('2d');
            q.fillStyle = C.INK;
            for (let r = 0; r < o.height; r++) {
                // round: an ellipse, row by row; flat: a slab whose far rows step in, so it leans
                const t = (r + 0.5) / o.height * 2 - 1, inset = round ? Math.round(w / 2 * (1 - Math.sqrt(1 - t * t))) : 0;
                const left = round ? inset : Math.max(0, r - h + 2), right = round ? w - inset : Math.min(o.width, w + r - Math.max(0, r - h) * 2);
                q.fillRect(left, r, right - left, 1);
            }
            out = { canvas: o, x: Math.round(lo), y: round ? -Math.round(h * 0.6) : -h };
        }
        this.slabs.set(key, out);
        return out;
    }
}
