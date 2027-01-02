// AnimationSystem — picks each character's state (charState) and steps its frames. A state the
// character has no sheet for falls back (params.CHAR_STATES); falling back to walk shows walk
// frame 0, standing. Outdoors, a character dressed for the look draws from that look's set
// (charSheets: a coat in winter), and a state falls back inside the set, so the coat never
// flickers off. Walking takes its row from velocity; other 8-row states keep the facing.
// It keeps the one animation clock, game.animTime (its only writer; it stops while the game is
// paused), and steps the looping props (game.loopingProps) on it, each from its phase. Animated
// tiles and icons read the same clock where they draw
class AnimationSystem {
    static view = true;   // it draws, or keeps a view: skipping time leaves it out (stepGame)

    constructor() {
        this.time = 0;
    }

    // The player's sheets are a cache of their Outfit: dressed again from the loaded one
    afterLoad(game) {
        if (game.player) dressStudent(game.player);
    }

    update(deltaTime, game) {
        this.time += deltaTime;
        game.animTime = this.time;
        for (const prop of game.loopingProps) {
            const { frames, fps, phase } = prop.loop;
            prop.sprite.frameX = (Math.floor(this.time * fps + phase) % frames) * prop.sprite.frameWidth;
        }

        const look = lookOf(game), own = game.player && game.player.outfit ? outfitKey(game.player.outfit) : null;   // (the demo's player, Marriott, has none)
        for (const entity of game.entities) {
            if (entity.npc && entity.npc.dressedAs !== undefined && entity.npc.dressedAs !== own) dressNpc(game, entity);   // (the player's outfit changed)
            const { animator, sprite, velocity } = entity;
            if (!animator || !sprite || !velocity) continue;
            const sheets = charSheets(entity, look, game);

            const wanted = charState(entity, game);
            const seat   = SEATED_STATES.includes(wanted) && workSeat(game, entity) || null;
            animator.seat = seat;
            animator.stand = wanted === 'perform' && game.stands.get(workCell(entity)) || null;
            // in a table's chair, side on (`lap`): from the wardrobe's sit sheet, facing the table,
            // its foot where the crowd's sitters' is (lapFoot); at a table's seat facing it (the
            // communal bench, 71c), sunk as in a chair, wherever it's drawn in the order (sortLift).
            // (91) At a seat across the table facing us (`front`: the far bench), standing, facing us
            // (idle, or talking to whoever it talks to), sunk SIT.front more, the table's top
            // hiding the rest (its cut: spriteBox): anyone with an idle sheet sits there, a sit sheet or not
            // (91) A wardrobe's sit sheet is side on (sitsSideOn): at a seat seen from behind (the
            // communal table's near bench), its idle sheet's row the seat's, sunk and cut as a sit sheet is
            const lap = seat && seat.lap ? lapFoot(seat) : null, front = !!seat && !!seat.front, behind = !!seat && !lap && !front && sitsSideOn(entity);
            sprite.footX = lap ? lap.x : params.CHAR_CELL / 2;
            sprite.footY = lap ? lap.y : params.CHAR_FOOT_Y + (seat ? sortLift(seat) : 0) - (front ? params.SIT.front : 0);
            let state = lap ? 'lap' : front ? (talkPartner(entity, game) && !writing(game, entity) ? 'talk' : 'idle') : behind ? 'idle' : wanted;
            while (!sheets[state]) state = params.CHAR_STATES[state].fallback;
            const fmt   = params.CHAR_STATES[state];
            const still = state === 'walk' && wanted !== 'walk';
            if (state !== animator.state) {
                animator.state = state;
                animator.frame = state === 'walk' ? 0 : animator.phase % fmt.frames;
                animator.frameTimer = 0;
            }

            if (state === 'walk' && !still) animator.row = dirIndex8(velocity.dx, velocity.dy);
            if (state === 'lap' || front || behind) animator.row = seat.row;
            if (wanted === 'talk' && fmt.rows > 1) {   // (the player has no talk sheet: idle, facing the same way)
                const other = talkPartner(entity, game);
                if (other) animator.row = dirIndex8(other.position.x - entity.position.x,
                                                    other.position.y - entity.position.y);
            }
            if (still || animator.gesture) {   // a gesture over it (GestureSystem): held, to start again from 0
                animator.frame = 0;
                animator.frameTimer = 0;
            } else {
                animator.frameTimer += deltaTime;
                while (animator.frameTimer >= 1 / fmt.fps) {
                    animator.frameTimer -= 1 / fmt.fps;
                    animator.frame = (animator.frame + 1) % fmt.frames;
                }
            }

            sprite.image  = sheets[state];
            sprite.frameX = animator.frame * sprite.frameWidth;
            sprite.frameY = (fmt.rows === 1 ? 0 : animator.row) * sprite.frameHeight;
        }
    }
}

// The set of sheets a character draws from: outdoors (not underRoof, as the rain tests), the
// first key of the look ([night, weather, season]) it's dressed for, so a snow day falls through
// to winter; indoors, or undressed for the look, its own
function charSheets(entity, look, game) {
    const { looks, sheets } = entity.animator, g = groundPoint(entity);
    const key = look.find(k => looks[k]);
    return key && !underRoof(game, g.x, g.y) ? looks[key] : sheets;
}

// Posture at work, by station type; a station not listed is worked standing
// The states drawn in a station's seat when it has one
const SEATED_STATES = ['sit', 'type', 'write'];

const STATION_POSES = {
    'computer-lab': 'type', 'office-desk': 'type', 'faculty-desk': 'type', 'library-terminal': 'type',
    'classroom-desk': 'write', 'reading-table': 'write', 'study-group': 'write', 'cafe-seating': 'sit', 'chair': 'sit',   // a chair: a seat of its own (game.readSeats)
    'lab-bench': 'work', 'cafe-counter': 'work', 'bookstore-register': 'work', 'sandwich-counter': 'work',
    'classroom-board': 'work', 'staff-post': 'work', 'lectern': 'work',   // standing: a lecturer at the board, a keeper at the counter, a proctor
    'aide-desk': 'type',                                // the lab's keeper at his desk
    'karaoke-mic': 'perform',                           // (90a) singing at the Ballast's mic: on the stage (game.stands)
    'pub-table': 'sit',                                 // (90a) in the Ballast's booth, a side of its table
    'club-seat': 'sit',                                 // (91) at the book club, your seat on the near bench
    'stats-faculty-desk': 'write', 'stats-office-desk': 'write',   // Nair's seminar table, her chair and the student's: work by hand
};

// What a character is doing: walking if it moves; talking if it's in the open dialogue (an NPC's
// or a scene's: the speaker, and the player listening); working at a station (workStation);
// else idle. Sitting or typing at a station with a seat, it's drawn in the seat
function charState(entity, game) {
    const v = entity.velocity;
    if (v.dx !== 0 || v.dy !== 0) return 'walk';
    const pose = workPose(entity);
    const singing = pose === 'perform' && game.orders && orderPartner(game, entity);   // (90a) a song asked for is sung, not talked: on the stage
    if (talkPartner(entity, game) && !singing && !seenSeated(game, entity)) return writing(game, entity) ? 'idle' : 'talk';
    return pose;
}

// Whether someone's words up now are written, not said: the speaker of a scene's `note` line, or
// (91) one who writes (SPEECH.WRITTEN) with a line of theirs up over them, or talking with you.
// They stand, or sit facing us, their notebook held up (GestureSystem): Casey, who's Deaf, at the
// dorm desk and at the book club (GDD §2.25; the lead, 12-31, 1-1)
function writing(game, e) {
    const s = game.activeScene, node = s && s.index < s.nodes.length && s.nodes[s.index];
    if (node) return !!node.note && inScene(game, e);
    return writes(e) && (!!game.npcDialogue && game.npcDialogue.entity === e || !!e.npc.showSpeech && !!speechOf(game, e));
}

// (91) Whether someone writes their words, never says them (SPEECH.WRITTEN)
const writes = e => !!e.npc && !!e.agent && params.SPEECH.WRITTEN.includes(e.agent.name);

// Whether someone's the speaker of the scene's line up now
function inScene(game, e) {
    const s = game.activeScene, node = s && s.index < s.nodes.length && s.nodes[s.index];
    return !!node && !!e.agent && e.agent.name === node.speaker;
}

// Whether someone talking stays in their seat: an asker seen where they sit, helped at their lab
// computer (askedHelpAt), or whose coffee for here is brought to their seat (a professor at the
// communal table, 71c: the tester, 12-31, they stood up while Dani made it), or whose small thing
// at a night is done somewhere else (90b: Jordan in the booth while you sing the duet). A server stands to
// talk, facing whoever they see
function seenSeated(game, e) {
    if (e.workingAt && askedHelpAt(game, e) === e.workingAt) return true;
    // (90a) two across one table talking stay in their seats: Jordan and you in the Ballast's booth
    const other = talkPartner(e, game), mine = SEATED_STATES.includes(workPose(e)) && workSeat(game, e), theirs = other && seatOf(game, other);
    if (mine && theirs && mine.table && mine.table === theirs.table) return true;
    const name = e.agent && e.agent.name;
    return !!name && SEATED_STATES.includes(workPose(e)) &&
        ordersIn(game.world).some(o => o.maker === name && (o.drink !== undefined || o.small !== undefined) && seeing(game, o));
}

// The pose a still character works in, whether or not it's talking: at work, the NPC's own pose
// where its work has no station (npc.workPose: Nair's table, the bench behind Webb), else its
// station's; else idle. Whose seat a seat is reads it (seatOf), so a talk doesn't free it
function workPose(entity) {
    const npc = entity.npc;
    const working = npc && entity.npcState.state === 'at-work';
    if (working && npc.gig) return npc.gig.pose;
    if (working && npc.workPose) return npc.workPose;
    const station = workStation(entity);
    if (station) return STATION_POSES[station.type] || 'idle';
    return 'idle';
}

// The cell a character works in now ("c,r"): its station's, or for an NPC at work, its work cell;
// else null. A seat whose base is in that cell is where it's drawn sitting (game.seats), but at a
// table with side-on chairs, the chair it holds (workSeat)
function workCell(entity) {
    const station = workStation(entity);
    if (station) return `${Math.floor(station.x / 64)},${Math.floor(station.y / 64)}`;
    const npc = entity.npc;
    const spot = npc && entity.npcState.state === 'at-work' && (npc.gig ? npc.gig.at : npc.work);
    if (spot) return `${Math.floor(spot.x / 64)},${Math.floor(spot.y / 64)}`;
    return null;
}

// The station a character works at now: entity.workingAt (a run there: the player's or an NPC's),
// or for an NPC there, the desk it waits at (npc.desk: on shift, NPCSystem.waitAtDesk; at a
// lecture, goToTask's `stay`), else for one at work on the stand-in schedule the station at its
// work cell; else null
function workStation(entity) {
    const npc = entity.npc;
    return entity.workingAt || (npc && !npc.gig && (npc.desk || (entity.npcState.state === 'at-work' && npc.workStation))) || null;
}

// The station an NPC's gig is at while it's on it (its id: stationGig), or null
const gigStation = e => !!e.npc && e.npcState.state === 'at-work' && !!e.npc.gig && e.npc.gig.station || null;

// The other party to the open dialogue, for its speaker or the player; or to an order being seen
// (entities/orders.js: a student at Marriott's desk and Marriott, facing each other); else null
function talkPartner(entity, game) {
    const seen = game.orders && orderPartner(game, entity);
    if (seen) return seen;
    const scene   = game.activeScene;
    const speaker = game.npcDialogue ? game.npcDialogue.name
                  : scene && scene.index < scene.nodes.length ? scene.nodes[scene.index].speaker : null;
    if (!speaker) return null;
    if (entity === game.player) return game.people.find(e => e.agent.name === speaker) || null;
    return entity.agent && entity.agent.name === speaker ? game.player : null;
}
