// RenderSystem - draws the tilemap and all entities, camera-aware, in the hour's light (Lighting):
// the ground is shaded by the light map before the station markers, and every sprite after it is
// drawn from its tinted image; labels are never darkened. The rain (Rain) falls in two passes: on
// the ground after its light, and in the air after the overheads; umbrellas go up over their owners.
// Every building but the one the player is in is shut: its outside (game.outsides) drawn over it,
// and nothing inside it shows (seenAt): no one in it, their tags and marks, its glints or its lamps
class RenderSystem {
    static view = true;   // it draws, or keeps a view: skipping time leaves it out (stepGame)

    constructor() {
        this.lighting = new Lighting();
        this.rain     = new Rain();
        this.wisps    = new Wisps();
        this.contact  = new Contact();
    }

    update(deltaTime, game) {
        const ctx = game.ctx;
        const W   = ctx.canvas.width;
        const H   = ctx.canvas.height;
        const cam = game.camera || { x: 0, y: 0 };
        const viewH = H - UI_HEIGHT;

        ctx.clearRect(0, 0, W, H);

        // Clip world draw to the area below the HUD
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, UI_HEIGHT, W, viewH);
        ctx.clip();

        ctx.translate(-cam.x, UI_HEIGHT - cam.y);

        this.lighting.begin(game);
        this.hour = clockHour(game.clock);   // the clocks' hands (drawHands)
        this.rain.begin(game, this.lighting);
        this.wisps.begin(game, this.lighting);
        if (game.currentLevel) {
            this.drawTilemap(ctx, game, cam, W, viewH);
            this.drawMats(ctx, game);
            this.contact.drawRooms(ctx, game, cam, W, viewH);
            this.drawProps(ctx, game.decals, cam, W, viewH);
            this.contact.drawGround(ctx, game, cam, W, viewH);
            this.lighting.shadeGround(ctx, cam, W, viewH, p => seenAt(game, p));
            this.drawGroundLights(ctx, game.decals, cam, W, viewH);
            this.rain.drawGround(ctx, game.decals, cam, W, viewH);
            this.drawCritterShadows(ctx, game);
            this.drawStationMarkers(ctx, game);
        }

        // Back to front by ground line, characters, props and the buildings' outsides alike (an
        // outside after whatever shares its line), and the café's mugs at theirs (mugOf: the two-tops', the communal table's);
        // skip what can't reach the view, by its whole box
        const m = params.CULL_MARGIN, view = { x: cam.x - m, y: cam.y - m, w: W + 2 * m, h: viewH + 2 * m };
        const mugs = [...(game.crowd || []), ...(game.people || [])].map(e => mugOf(game, e)).filter(Boolean);
        const lineOf = e => e.by ? e.line : footY(e);
        const drawn = [...game.entities, ...(game.outsides || [])]
            .filter(e => e.position && !(e.critter && e.critter.alt > 0) && boxesOverlap(drawnBox(e), view))
            .concat(mugs).sort((a, b) => lineOf(a) - lineOf(b));
        this.shutOutsides(deltaTime, game);
        this.fadeTallProps(deltaTime, game);
        for (let entity of drawn) {
            if (entity.outsideOf) { this.drawOutside(ctx, game, entity); continue; }
            if (entity.by) { this.drawMug(ctx, game, entity); continue; }
            const seen = entity.wall ? 1 : seenAt(game, groundPoint(entity));   // (a wall piece: its own alpha, fadeTallProps)
            if (!seen) continue;
            ctx.globalAlpha = (entity.alpha ?? 1) * seen;
            this.contact.drawOnWall(ctx, game, entity);
            this.drawEntity(ctx, entity, true);
            for (const mask of this.lighting.masks(entity)) {
                if (mask.add) ctx.globalCompositeOperation = 'lighter';
                this.drawFrame(ctx, entity, mask.image);
                ctx.globalCompositeOperation = 'source-over';
            }
            if (entity.overlay) this.drawOverlay(ctx, entity, game.animTime || 0);
            this.rain.drawUmbrella(ctx, entity);
            ctx.globalAlpha = 1;

            // Debug: draw collider box
            const debugCheckbox = document.getElementById('debugMode');
            if (debugCheckbox && debugCheckbox.checked && entity.collider) {
                ctx.strokeStyle = 'rgba(0, 150, 255, 0.8)';
                ctx.lineWidth = 2;
                ctx.strokeRect(
                    entity.position.x + entity.collider.offsetX,
                    entity.position.y + entity.collider.offsetY,
                    entity.collider.width,
                    entity.collider.height
                );
            }
        }

        // Halos round what's lit, in the air over everything standing, with the birds, the steam
        // and the smoke
        this.drawAir(ctx, game, cam, W, viewH);
        if (game.currentLevel) this.wisps.draw(ctx, game, cam, W, viewH);
        this.lighting.drawHalos(ctx, p => seenAt(game, p));

        // Overhead props (awnings, hanging signs) over everyone who walks under them, each as much
        // as its front is there (hungShown)
        this.drawProps(ctx, game.overheads, cam, W, viewH, true, d => hungShown(game, d));

        // The rain, falling past everything toward the camera
        this.rain.drawAir(ctx, cam, W, viewH);

        // Labels over everything drawn, so a tall prop in front never buries one
        if (game.currentLevel) this.drawBuildingLabels(ctx, game);
        this.drawLabels(ctx, game, drawn);

        ctx.restore();
    }

    // Over each figure, stacked up from its head: its name tag where it's near the player (spec row
    // 23; the player's own name is the HUD's), the asker's mark while it waits on an order, then its
    // speech bubble above them (an NPC's speechOf; the player's or a light asker's one-off line,
    // saidBy, near the player as an NPC's is). Every label is
    // a box laid out nearest figure (lowest on screen) first; one that would overlap a label already
    // placed rises just clear of it, and the bubble then sits on its own tag, so no two labels ever
    // print over each other. The station prompt over your head (game.promptBox, as ProjectUISystem
    // drew it) is placed first, so the bubble of whoever you sit across from rises above it. A line
    // in passing (not toYou) is placed after all the rest, so it gives way, and isn't drawn where it
    // would go under the top bar, above the view (the lead, 1-1: the café's customers pushed up over
    // Casey's note, their last word showing under the bar). A toast
    // is over everything for the seconds it's up, and the music's readout with it (topChips): a label
    // one would print over waits under it, not drawn till it goes (the tester, 12-31: "Jordan wants
    // you to meet Finn." over his "Come meet Finn")
    drawLabels(ctx, game, drawn) {
        const people = drawn.filter(e => (e.agent || (e.passerby && e.passerby.asker !== undefined)) && seenAt(game, groundPoint(e)) > 0)
            .sort((p, q) => footY(q) - footY(p));
        const placed = game.promptBox ? [game.promptBox] : [];
        const cam = game.camera || { x: 0, y: 0 }, over = topChips(game, ctx.canvas.width).map(c => ({ ...c, x: c.x + cam.x, y: c.y + cam.y }));
        const shown = b => !over.some(c => boxesOverlap(b, c));
        // no tag over whoever you sit across a table from: you know who you sat down with (the lead, 12-31)
        const mine = game.player && seatOf(game, game.player), across = e => !!mine && !!mine.table && !!seatOf(game, e) && seatOf(game, e).table === mine.table;
        const place = (b, keep = true) => {
            for (let hit; (hit = placed.find(o => boxesOverlap(b, o))); ) b.y = hit.y - b.h - 2;
            if (keep) placed.push(b);
            return b;
        };
        const passing = [];
        const speak = ({ cx, top, says, who, written, alpha }, inPassing) => {
            ctx.globalAlpha = alpha;
            const { w, h } = bubbleBox(says, written);
            const b = place({ x: cx - w / 2, y: top - 2 - h, w, h }, false), under = inPassing && b.y < cam.y, seen = !under && shown(b);
            if (!under) placed.push(b);
            if (seen) this.drawSpeechBubble(ctx, cx, b.y + h, says, written);
            if (who !== undefined && says === saidBy(game, who)) saidCovered(game, who, !seen);     // (a one-off line waits out a toast over it)
        };
        for (const e of people) {
            const cx = drawnCentre(game, e).x;   // over where they're drawn: in their seat, side on in a booth's
            ctx.globalAlpha = seenAt(game, groundPoint(e));   // fading with their building's outside
            // from the head, or from an open umbrella's top: in rain the tag carries who it is
            const canopy = this.rain.canopy(e);
            let top = canopy ? Math.min(headTop(e), canopy.y) : headTop(e);
            if (e.agent && e !== game.player && !across(e) && nearPlayer(game, groundPoint(e), params.NAME_RADIUS)) {
                const w = textWidth(e.agent.name, 'body') + 8, h = TEXT_LINE - 2;
                const tag = place({ x: cx - w / 2, y: top - 2 - h, w, h });
                if (shown(tag)) {
                    drawPanel(ctx, 'chip', tag.x, tag.y, w, h);
                    drawText(ctx, e.agent.name, cx, tag.y + 16, 'body', PANEL_LOOKS.chip.ink.text, 'center');
                    ctx.textAlign = 'left';
                }
                top = tag.y;
            }
            // the asker's mark, untinted, over the tag, while their order waits unseen (CONTENT §3): a
            // light asker's body is the crowd's, marked by it (CrowdSystem)
            if (e.passerby ? e.passerby.waiting : waitingAsker(game, e)) {
                const s = ICONS.cell * params.ART_SCALE, mark = place({ x: cx - s / 2, y: top - 2 - s, w: s, h: s });
                if (shown(mark)) drawIcon(ctx, 'asker', mark.x, mark.y);
                top = mark.y;
            }
            const who = e.agent ? e.agent.name : e.passerby.who;
            const says = e.npc ? e.npc.showSpeech && !(game.npcDialogue && game.npcDialogue.entity === e) && !inScene(game, e) && speechOf(game, e)   // (not over whom you're talking to, nor a scene's speaker: the panel says it)
                : who !== undefined && nearPlayer(game, groundPoint(e), params.SPEECH.RADIUS) && saidBy(game, who);
            if (says) {
                const line = { cx, top, says, who, written: writes(e), alpha: ctx.globalAlpha };
                if (toYou(game, e, says)) speak(line, false);
                else passing.push(line);
            }
        }
        for (const line of passing) speak(line, true);
        ctx.globalAlpha = 1;
    }

    // Tall things fade while they hide the player (ART.md §5): any prop taller than FADE_HEIGHT whose
    // base is south of the player's feet and whose sprite overlaps the player (head to feet across
    // the box) eases toward FADE_ALPHA, and back to opaque once it doesn't. A building's back wall
    // fades the same way, all of it at once (game.backWalls)
    fadeTallProps(deltaTime, game) {
        const player = game.player;
        if (!player) return;
        const top  = headTop(player);
        const seen = { x: player.position.x, y: top, w: player.drawWidth, h: footY(player) - top };
        const step = deltaTime / params.FADE_TIME * (1 - params.FADE_ALPHA);
        const ease = (e, target) => {
            const a = e.alpha ?? 1;
            e.alpha = a < target ? Math.min(target, a + step) : Math.max(target, a - step);
        };
        for (const e of game.props) {
            if (e.sprite.frameHeight * params.ART_SCALE <= params.FADE_HEIGHT) continue;
            ease(e, footY(e) > footY(player) && boxesOverlap(spriteBox(e), seen) ? params.FADE_ALPHA : 1);
        }
        for (const t of game.tops || []) t.alpha = t.topOf.alpha;   // a top fades with its prop (createTop)
        // A back wall fades as one, with its side strips and what hangs on it, while the player's
        // ground point is in its shadow (design/doors.md §3.2): fading one piece would open a hole,
        // fading the whole wall opens none. Its members are the room's, so they show only as much
        // as its building is open; shut, its outside fades with the wall in their place (drawOutside)
        const g = groundPoint(player);
        for (const wall of game.backWalls || []) {
            const s = wall.shadow, behind = g.x >= s.x && g.x < s.x + s.w && g.y >= s.y && g.y <= s.y + s.h;
            ease(wall, behind ? params.FADE_ALPHA : 1);
        }
        for (const o of game.outsides || []) for (const e of o.wall.members) e.alpha = o.wall.alpha * (1 - o.shut);
        // a shut building's hoods, which stand whole over its fading roof, fade by themselves while
        // one covers the player (drawn after them: the outside sorts on its front's base)
        for (const o of game.outsides || [])
            if (o.hoodBoxes.length) ease(o.hoodFade, footY(o) > footY(player) && o.hoodBoxes.some(d => boxesOverlap(d, seen)) ? params.FADE_ALPHA : 1);
    }

    // Only the building the player is in opens (buildingAt, by insideOf: its room floor or a
    // doorway): its outside eases away over OUTSIDE_EASE s, and back as they leave; every other stays
    // shut, a ruin always. A still frame (no time passed: a picture of the game as it stands) shows
    // each settled
    shutOutsides(deltaTime, game) {
        const g = game.player && groundPoint(game.player), mine = g && buildingAt(game, g.x, g.y);
        const step = deltaTime > 0 ? deltaTime / params.OUTSIDE_EASE : 1;
        for (const o of game.outsides || []) {
            const open = o.outsideOf === mine && !mine.ruin;
            o.shut = open ? Math.max(0, o.shut - step) : Math.min(1, o.shut + step);
        }
    }

    // A building's outside while it isn't open (kitOutside), its image made on its first draw: its
    // roof and front in the light outdoors (the street's: Lighting.lightOf at its front's foot); its
    // front glass lit warm (untinted: it gives light) while it's dark and the building is lit, else
    // in its look's sheet in its building's light, as the back wall's glass is; its mark's lamps lit
    // (untinted) while it's dark; the part over the
    // back wall fading with the wall while the player is behind it, so behind a building you see
    // yourself and the ground, never the room; its hoods whole over that, the way in, with their
    // lamps lit while it's dark, faded only while one covers the player (hoodFade); then its door
    // card, if it's a public building's (`card`), OPEN or CLOSED (doorCardOpen): at its kit's spot
    // on each front door, or, for a building whose only doors are at the back (the Ballast), at the
    // foot of each hood
    drawOutside(ctx, game, o) {
        if (o.shut <= 0) return;
        outsideImages(game, o);
        const L = this.lighting, b = spriteBox(o), k = params.ART_SCALE, h = o.sprite.frameHeight, cut = (o.cut - b.y) / k;
        const building = o.outsideOf, kit = BUILDING_KITS[building.kit], lit = game.dark && L.lit && L.lit.has(building);
        const glass = o.glass && (lit ? o.glass.lit : o.glass[seasonalImage(kit.windows, lookOf(game))]);
        const layers = [L.image(o), glass && (L.on && !lit ? L.tinted(glass, L.lightOf(o.inside)) : glass), game.dark && o.lamps];
        for (const [y, rows, alpha] of [[0, cut, o.shut * (o.wall.alpha ?? 1)], [cut, h - cut, o.shut]]) {
            ctx.globalAlpha = alpha;
            for (const image of layers) if (image) ctx.drawImage(image, 0, y, b.w / k, rows, b.x, b.y + y * k, b.w, rows * k);
        }
        const hood = o.shut * o.hoodFade.alpha;
        if (o.hoodImage) {
            ctx.globalAlpha = hood;
            for (const image of [L.on ? L.tinted(o.hoodImage, L.lightOf(o)) : o.hoodImage, game.dark && o.hoodGlow])
                if (image) ctx.drawImage(image, b.x, b.y, image.width * k, image.height * k);
        }
        if (building.card && game.posts) {
            const card = ASSET_MANAGER.getAsset(DOOR_CARD[doorCardOpen(game, building) ? 'open' : 'closed']), image = L.on ? L.tinted(card, L.lightOf(o)) : card;
            const doors = o.front.filter(p => p.sheet === 'doors'), F = KIT_FACE.S;
            const spots = doors.length ? (kit.card ? doors.map(p => [p.x + kit.card[0] - F.x, p.y + kit.card[1] - F.y, o.shut]) : [])
                : o.hoodBoxes.map(d => [(d.x - b.x + d.w / 2) / k - card.width / 2, HOOD_EDGE - card.height, hood]);
            for (const [x, y, alpha] of spots) {
                ctx.globalAlpha = alpha;
                ctx.drawImage(image, b.x + Math.round(x) * k, b.y + y * k, card.width * k, card.height * k);
            }
        }
        ctx.globalAlpha = 1;
    }

    // The doormats in the front doorways, on the floor, under everyone (kitMats: from a kit's doorway
    // sheet, once it's in), shaded with the ground
    drawMats(ctx, game) {
        const art = params.ART_TILE, ts = game.currentLevel.tileSize;
        for (const b of game.currentLevel.buildings) for (const m of kitMats(game.currentLevel, b))
            ctx.drawImage(ASSET_MANAGER.getAsset(m.image), m.sx, m.sy, art, art, m.x, m.y, ts, ts);
    }

    // The doormats in the front doorways, on the floor, under everyone (kitMats: from a kit's doorway
    // sheet), shaded with the ground
    drawMats(ctx, game) {
        const art = params.ART_TILE, ts = game.currentLevel.tileSize;
        for (const b of game.currentLevel.buildings) for (const m of kitMats(game.currentLevel, b))
            ctx.drawImage(ASSET_MANAGER.getAsset(m.image), m.sx, m.sy, art, art, m.x, m.y, ts, ts);
    }

    // An entity's sprite, from its image tinted by its light if it's `lit` (the ground's decals
    // aren't: the light map shades them), else its colour box
    drawEntity(ctx, entity, lit) {
        const x = entity.position.x;
        const y = entity.position.y;
        const w = entity.drawWidth;
        const h = entity.drawHeight;

        if (entity.sprite && entity.sprite.image) {
            this.drawFrame(ctx, entity, lit ? this.lighting.image(entity) : entity.sprite.image);
            if (entity.hands) this.drawHands(ctx, entity, lit);
        } else if (entity.color) {
            ctx.fillStyle = entity.color;
            ctx.fillRect(x, y, w, h);

            // Facing dot
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            const cx = x + w / 2;
            const cy = y + h / 2;
            const f  = entity.facing ? entity.facing.direction : 'down';
            const dotOffset = 12;
            const dx = f === 'left' ? -dotOffset : f === 'right' ? dotOffset : 0;
            const dy = f === 'up'   ? -dotOffset : f === 'down'  ? dotOffset : 0;
            ctx.beginPath();
            ctx.arc(cx + dx, cy + dy, 5, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // A served customer's mug on the two-top in front of them (mugOf), at its line, just after the
    // table's top, so it stands on it; in its customer's light, fading and shut in with them
    drawMug(ctx, game, mug) {
        const S = params.ART_SCALE, e = mug.by;
        ctx.globalAlpha = (e.alpha ?? 1) * seenAt(game, groundPoint(e));
        const image = this.lighting.on ? this.lighting.tinted(mug.image, this.lighting.lightOf(e)) : mug.image;
        ctx.drawImage(image, mug.x, mug.y, mug.image.width * S, mug.image.height * S);
        ctx.globalAlpha = 1;
    }

    // A clock's hands on its face, at the hour, in its light as its face is tinted
    drawHands(ctx, entity, lit) {
        const b = spriteBox(entity), S = params.ART_SCALE, { colour } = entity.hands;
        const light = lit && this.lighting.on ? this.lighting.lightOf(entity) : [255, 255, 255];
        ctx.fillStyle = rgb(...colour.map((v, i) => Math.round(v * Math.min(255, light[i]) / 255)));
        for (const [x, y] of clockHandPixels(entity.hands, this.hour)) ctx.fillRect(b.x + x * S, b.y + y * S, S, S);
    }

    // An entity's sprite frame drawn from an image laid out like its own (its tinted copy, its glow
    // mask): the frame's ground point stands on the bottom-centre of the box
    // A prop's overlay (setPropOverlay): its strip's frame by the time, over the prop's box,
    // untinted; its glow added over the first frame while the lights are on
    drawOverlay(ctx, entity, t) {
        const o = entity.overlay, b = spriteBox(entity);
        if (!o.image || !o.image.width) return;
        const n = Math.floor(t * o.fps) % o.frames, w = o.image.width / o.frames, h = b.h / params.ART_SCALE;
        ctx.drawImage(o.image, n * w, 0, w, h, b.x, b.y, b.w, b.h);
        if (n !== 0 || !o.glow || !this.lighting.on) return;
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(o.glow, 0, 0, w, h, b.x, b.y, b.w, b.h);
        ctx.globalCompositeOperation = 'source-over';
    }

    drawFrame(ctx, entity, image) {
        const s = entity.sprite, b = spriteBox(entity);
        if (!entity.flip) { ctx.drawImage(image, s.frameX, s.frameY, s.frameWidth, b.h / params.ART_SCALE, b.x, b.y, b.w, b.h); return; }
        // mirrored (a critter heading west: its art faces east), about its own box
        ctx.save();
        ctx.translate(b.x + b.w, b.y);
        ctx.scale(-1, 1);
        ctx.drawImage(image, s.frameX, s.frameY, s.frameWidth, b.h / params.ART_SCALE, 0, 0, b.w, b.h);
        ctx.restore();
    }

    // The air pass (design/ambient-life.md §4): each bird in the air, raised by its altitude over
    // its ground point and lit by the light there; then the crow commute crossing high, in the
    // ambient light
    drawAir(ctx, game, cam, W, viewH) {
        for (const e of game.critters || []) {
            if (!(e.critter.alt > 0)) continue;
            ctx.save();
            ctx.translate(0, -Math.round(e.critter.alt));     // on whole pixels, as the camera is
            this.drawEntity(ctx, e, true);
            ctx.restore();
        }
        const birds = game.clock ? crowCommute(game, W, viewH) : [];
        if (!birds.length) return;
        const fly = params.CRITTERS.crow.art.fly, img = ASSET_MANAGER.getAsset(fly.image), fw = fly.w;
        const lit = this.lighting.on ? this.lighting.tinted(img, this.lighting.ambient) : img, k = params.ART_SCALE;
        for (const b of birds)   // eastward, as the art faces
            ctx.drawImage(lit, b.frame * fw, 0, fw, img.height, Math.round(cam.x + b.x), Math.round(cam.y + b.y), fw * k, img.height * k);
    }

    // Each bird in the air's shadow on the ground beneath it: a small dark ellipse that shrinks a
    // little with height (to a quarter), on the ground pass, so it never draws over anyone; none
    // over a building, shut or open
    drawCritterShadows(ctx, game) {
        const shade = params.CRITTERS.SHADOW;
        ctx.fillStyle = 'rgb(0, 0, 0)';
        for (const e of game.critters || []) {
            const alt = e.critter.alt, g = groundPoint(e);
            if (!(alt > 0) || roomAt(game.rooms, g.x, g.y)) continue;   // over a building, shut or open, no shadow
            const r = e.sprite.frameWidth * params.ART_SCALE * 0.4 * Math.max(0.25, 1 - alt / 200);   // an eagle high off its snag keeps a small one
            ctx.globalAlpha = shade;
            ctx.beginPath();
            ctx.ellipse(g.x, g.y - 2, r, r * 0.4, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }

    drawTilemap(ctx, game, cam, viewW, viewH) {
        const { tiles, tileSize } = game.currentLevel;
        const art = params.ART_TILE;

        // Only draw tiles visible in the current viewport
        const startCol = Math.max(0, Math.floor(cam.x / tileSize));
        const endCol   = Math.min(tiles[0].length - 1, Math.ceil((cam.x + viewW) / tileSize));
        const startRow = Math.max(0, Math.floor(cam.y / tileSize));
        const endRow   = Math.min(tiles.length - 1, Math.ceil((cam.y + viewH) / tileSize));

        // (a back doorway's floor only while its building's open; shut, the ground behind it)
        const shut = b => (game.outsides || []).some(o => o.outsideOf === b && o.shut > 0);
        for (let row = startRow; row <= endRow; row++) {
            for (let col = startCol; col <= endCol; col++) {
                const cell = game.tileLayout[row][col], t = cell.ground && shut(cell.building) ? cell.ground : cell;
                const x = col * tileSize, y = row * tileSize;
                // An animated tile (open water) steps along its strip from its phase
                const sx = t.loop ? t.sx + ((Math.floor(game.animTime * t.loop.fps) + t.phase) % t.loop.frames) * art : t.sx;
                if (!t.flip) {
                    ctx.drawImage(game.tileSheets[t.set], sx, t.sy, art, art, x, y, tileSize, tileSize);
                    continue;
                }
                // A mirrored tile draws through a left-right flip about its own cell
                ctx.save();
                ctx.translate(x + tileSize, y);
                ctx.scale(-1, 1);
                ctx.drawImage(game.tileSheets[t.set], sx, t.sy, art, art, 0, 0, tileSize, tileSize);
                ctx.restore();
            }
        }
    }

    // Props drawn in a pass of their own, not sorted: decals under everything, overheads over it
    // (entities/props.js); overheads are `lit`, decals are shaded with the ground, except a decal
    // that's light (its type `lit`), drawn with the ground's lights (drawGroundLights); each as much
    // as `shown` says (an overhead sign goes with the front of an open building: hungShown)
    drawProps(ctx, props, cam, W, viewH, lit, shown = () => 1) {
        const m = params.CULL_MARGIN;
        for (const d of props) {
            if (d.decal && PROP_TYPES[d.propType].lit) continue;
            const b = spriteBox(d), a = shown(d);
            if (!a || b.x + b.w < cam.x - m || b.x > cam.x + W + m || b.y + b.h < cam.y - m || b.y > cam.y + viewH + m) continue;
            ctx.globalAlpha = a;
            this.drawEntity(ctx, d, lit);
            ctx.globalAlpha = 1;
        }
    }

    // The light on the shaded ground, added over it: each lit decal in view while it's lit (the
    // lamps' reflections on the water), and each puddle that lies in a pool of light outdoors,
    // drawn again as a smear of the pool's colour (Lighting.glint)
    drawGroundLights(ctx, decals, cam, W, viewH) {
        if (!this.lighting.on) return;
        const m = params.CULL_MARGIN;
        ctx.globalCompositeOperation = 'lighter';
        for (const d of decals) {
            const def = PROP_TYPES[d.propType];
            if (!def.glints && !def.lit) continue;
            const b = spriteBox(d);
            if (b.x + b.w < cam.x - m || b.x > cam.x + W + m || b.y + b.h < cam.y - m || b.y > cam.y + viewH + m) continue;
            if (def.lit) { if (this.lighting.shines(d)) this.drawFrame(ctx, d, d.sprite.image); continue; }
            const glint = this.lighting.glint(d);
            if (!glint) continue;
            ctx.globalAlpha = glint.alpha;
            this.drawFrame(ctx, d, tintImage(propArt(d.propType, d.variant).image, rgb(...glint.color), 'source-in'));
            ctx.globalAlpha = 1;
        }
        ctx.globalCompositeOperation = 'source-over';
    }

    // A station the player can use glints on the floor, under whoever stands there (its name and a
    // running task's dots are overlays: ProjectUISystem.drawStations); not the one they sit at side on,
    // in a chair of its table away from its cell (a two-top, the Ballast's booth: the lead, 12-31)
    drawStationMarkers(ctx, game) {
        if (!game.stationMap || !game.player) return;
        const half = ICONS.cell * params.ART_SCALE / 2, seat = game.player.animator && game.player.animator.seat;
        for (const s of Object.values(game.stationMap))
            if (nearPlayer(game, s, params.INTERACT_RADIUS) && !(seat && seat.lap && game.player.workingAt === s))
                drawIcon(ctx, 'marker', s.x - half, s.y - half, game.animTime);
    }

    // A line too long for BUBBLE_WIDTH wraps, and the bubble grows upward to hold it
    // (91) One who writes (SPEECH.WRITTEN: Casey) has a note, not a bubble: the words on a page of
    // the notebook held up, no tail, since nothing's said
    drawSpeechBubble(ctx, cx, bottomY, text, written = false) {
        const look = written ? 'notebook' : 'bubble', B = bubbleBox(text, written);
        const bx  = cx - B.w / 2;
        const by  = bottomY - B.h;

        // The tail's top row (row 5 of its icon cell) lies over the bubble's bottom outline
        drawPanel(ctx, look, bx, by, B.w, B.body);
        if (!written) drawIcon(ctx, 'bubble_tail', cx - ICONS.cell * params.ART_SCALE / 2, by + B.body - 2 - 5 * params.ART_SCALE);

        ctx.fillStyle = PANEL_LOOKS[look].ink.text;
        if (written) B.lines.forEach((l, i) => drawText(ctx, l, bx + B.left, by + B.top + (i + 1) * B.row - 1, 'note'));   // (each on a rule, past the margin)
        else {
            ctx.textAlign = 'center';
            B.lines.forEach((l, i) => drawText(ctx, l, cx, by + (i + 1) * TEXT_LINE - 4, 'note'));
            ctx.textAlign = 'left';
        }
    }

    // A building's name shows by its door while the player is near it (game.buildingSigns; a ruin
    // carries none: it's a shell, not a place yet)
    drawBuildingLabels(ctx, game) {
        if (!game.buildingSigns || !game.player) return;
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.textAlign = 'center';
        for (const sign of game.buildingSigns) {
            if (nearPlayer(game, sign.door, params.NAME_RADIUS)) drawText(ctx, sign.name, sign.x, sign.y, 'bodyBold');
        }
        ctx.textAlign = 'left';
    }
}
