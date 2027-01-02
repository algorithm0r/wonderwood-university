// NPCSystem — goal-directed movement with BFS pathfinding
// An NPC with commitments works them on the core (DEVPLAN item 65; design/systems-core.md, "NPCs"):
// once a game minute its brain chooses a task from its containers (chooseTask), and it walks to the
// station it chose (goToTask), where its run starts and steps as the player's would
// (TaskInteractionSystem). With nothing chosen, an NPC on shift waits at its shift's desk
// (presence: entities/posts.js); otherwise NPCs with home + work keep the stand-in schedule,
// navigating to work and home by their hours (one holding a post is at work only on its shifts),
// and each day starts where the schedule puts them (placeOnSchedule). NPCs without home/work fall back to random wander. Every NPC keeps its body:
// on screen or off, it walks, queues and works the same.

const NPC_ARRIVE_DIST = 40;   // px — how close counts as "arrived at waypoint"

class NPCSystem {
    // A loaded game is on the day it was saved: nobody is re-placed (they were loaded where they were)
    afterLoad(game) { this.day = game.clock.week * 7 + game.clock.day; }

    update(deltaTime, game) {
        if (!game.clock || !game.currentLevel) return;
        const minute = game.clock.gameMinute;
        // the brain chooses from the containers as the world is now: they're rebuilt (syncCourses)
        // after the runs land (CourseSystem), so on a game's first frame, or the frame a day changes,
        // they'd be the last frame's (a day's posts not yet built: Dani gone home at 6:00, late for 7:00)
        if (game.world && game.courses) syncCourses(game);

        // A new day (the first included): every scheduled NPC starts where its schedule has it now
        const day = game.clock.week * 7 + game.clock.day;
        if (this.day !== day) {
            this.day = day;
            for (const e of game.people) if (e.npc && e.npc.home && e.npc.work) {
                placeOnSchedule(game, e, minute);
                if (game.world) placeOnTask(game, e);
            }
        }

        const player = game.player;

        for (let entity of game.entities) {
            if (!entity.npc || !entity.velocity || !entity.facing) continue;
            const npc = entity.npc, live = entity.npcState;
            // whom you're talking to stands till the talk closes (the tester, 1-1: Jordan walked on to
            // class, past LEAVE_RADIUS, and the talk closed on his ask before your answer)
            if (game.npcDialogue && game.npcDialogue.entity === entity) { entity.velocity.dx = entity.velocity.dy = 0; continue; }

            if (live.escort) {
                this.updateEscort(entity, npc, live, game);
            } else if (npc.home && npc.work) {
                if (game.world && live.thought !== game.world.now) {
                    chooseTask(game, entity);
                    live.thought = game.world.now;
                }
                const desk = !live.task && deskFor(game, entity);
                npc.desk = null;
                if (live.task) this.goToTask(entity, npc, live, game);
                else if (desk) this.waitAtDesk(entity, npc, live, game, desk);
                else this.updateScheduled(entity, npc, live, minute, game);
            } else {
                this.updateWander(deltaTime, entity, npc);
            }

            // Speech bubble flag — read by RenderSystem
            npc.showSpeech = false;
            if (player && speechOf(game, entity)) {
                const dx = (entity.position.x + 24) - (player.position.x + 24);
                const dy = (entity.position.y + 24) - (player.position.y + 24);
                if (dx * dx + dy * dy < params.SPEECH.RADIUS ** 2) {
                    npc.showSpeech = true;
                }
            }
        }
    }

    // An escort walks at the player's pace and holds at its target until the scene clears it
    updateEscort(entity, npc, live, game) {
        const target  = live.escort;
        const goalKey = `${target.x},${target.y}`;

        if (live.goal !== goalKey) {
            const cx   = entity.position.x + 24;
            const cy   = entity.position.y + 24;
            const path = findPath(game.walkable, game.currentLevel.tileSize, cx, cy, target.x, target.y);
            live.path       = path || [];
            live.pathIndex  = 0;
            live.goal = goalKey;
            live.state      = 'escorting';
        }

        if (live.pathIndex < live.path.length) {
            this.followPath(entity, live, game.player.playercontrolled.speed);
        } else {
            live.state          = 'escort-waiting';
            entity.velocity.dx = 0;
            entity.velocity.dy = 0;
        }
    }

    // Walks an NPC to the station its brain chose (NPCState.task: `at`), by path to the cell it's
    // reached from (approachCell), then straight at it until it's in reach, and waits there,
    // facing it: TaskInteractionSystem starts its run once the task's window is open
    goToTask(entity, npc, live, game) {
        // in a small scene that's running, an errand waits for its end where it stands (71b; the lead,
        // 12-30: one set off mid-scene cut the scene off)
        if (live.task.errand && entity.animator && entity.animator.scene && !inReach(entity, game.stationMap[live.task.at])) {
            entity.velocity.dx = entity.velocity.dy = 0;
            return;
        }
        this.goTo(entity, npc, live, game, game.stationMap[live.task.at], 'task', 'at-task', paceOf(entity, !!live.task.errand));
        if (live.task.stay && live.state === 'at-task') npc.desk = game.stationMap[live.task.at];   // sitting there (sittingAt)
    }

    // Waits at its shift's desk (deskFor) with nothing listed, as goToTask goes to a task's station,
    // in the state the stand-in schedule's work has ('at-work'), and its desk the station it's drawn
    // working at (npc.desk: workStation)
    waitAtDesk(entity, npc, live, game, desk) {
        this.goTo(entity, npc, live, game, desk, 'desk', 'at-work');
        if (live.state === 'at-work') npc.desk = desk;
    }

    // Walks to a station and stays there in state `arrived`, facing it (goal `<kind>:<id>`), at `speed`.
    // It's there once the station's in reach, but one on its way walks its route to the end first:
    // to the middle of the cell it's reached from (approachCell, followPath), not the first place in
    // reach of it (Marriott, in from the south, stopped in the office desk's cell, where its visitor
    // stands: the tester, 12-31)
    goTo(entity, npc, live, game, place, kind, arrived, speed = npc.speed) {
        const goalKey = `${kind}:${place.id}`;
        npc.gig = null;
        const onTheWay = live.goal === goalKey && live.state !== arrived && live.pathIndex < live.path.length;
        if (inReach(entity, place) && !onTheWay) {
            if (live.state !== arrived || live.at !== goalKey) faceToward(entity, place);
            entity.velocity.dx = entity.velocity.dy = 0;
            Object.assign(live, { state: arrived, at: goalKey, path: [], pathIndex: 0, goal: goalKey });
            return;
        }
        // a new goal, this one's reached and lost (moved off it), or the route's lost (moved off
        // it: its next waypoint more than LOST cells away): the way there from here
        const next = live.path[live.pathIndex], ts = game.currentLevel.tileSize;
        const lost = !!next && getDistance(entityCentre(entity), next) > params.NPC.LOST * ts;
        if (live.goal !== goalKey || live.state === arrived || lost) {
            const c = entityCentre(entity), to = approachCell(game, place, walkField(game, entity));
            live.path = (to && findPath(game.walkable, ts, c.x, c.y, to.c * ts + ts / 2, to.r * ts + ts / 2)) || [];
            live.pathIndex = 0;
            live.goal = goalKey;
        }
        live.state = kind === 'task' ? 'going-task' : 'going-work';
        if (live.pathIndex < live.path.length) this.followPath(entity, live, speed);
        if (live.pathIndex >= live.path.length) {
            // the last leg: from the cell it's reached from, straight at the station
            const c = entityCentre(entity), dx = place.x - c.x, dy = place.y - c.y, d = Math.hypot(dx, dy) || 1;
            entity.velocity.dx = dx / d * speed;
            entity.velocity.dy = dy / d * speed;
            faceToward(entity, place);
        }
    }

    updateScheduled(entity, npc, live, minute, game) {
        // back from the brain's choice or a desk: the route to its station isn't the schedule's
        if (live.state === 'going-task' || live.state === 'at-task' || (live.goal || '').startsWith('desk:'))
            Object.assign(live, { state: 'idle', at: null, goal: null, path: [], pathIndex: 0 });
        // Set out early by the length of the walk, so the NPC arrives as work starts, on the days its
        // workplace opens (worksOn); one holding a post works only on its shifts (deskFor)
        const shouldWork  = !holdsPost(game, entity) && worksOn(game, npc, game.clock.day) && minute >= npc.workHours.arrive - commuteOf(game, npc) && minute < npc.workHours.depart;
        // A gig running now, or due once the walk there is done, takes the work spot, whatever the
        // work hours (npc.gig: read by AnimationSystem for its pose)
        npc.gig = gigOf(game, npc, minute);
        const out         = shouldWork || !!npc.gig;
        const targetState = out ? 'at-work'     : 'at-home';
        const movingState = out ? 'going-work'  : 'going-home';
        const targetPos   = npc.gig ? npc.gig.at : shouldWork ? npc.work : npc.home;
        const goalKey     = `${targetPos.x},${targetPos.y}`;

        // Already at destination (the state, and the spot: a gig moves an NPC already at work)
        if (live.state === targetState && live.at === goalKey) {
            entity.velocity.dx = 0;
            entity.velocity.dy = 0;
            return;
        }

        // Need to move — compute path if not already heading there. A goal changed on the way is
        // a new route: a gig due while walking to work is the same 'going-work' (the tester, 1-1:
        // Alex, on the way to the Writing Center when the book club's lead began, walked on there,
        // and arriving was taken for arriving at the club)
        if (live.state !== movingState || live.path.length === 0 || live.goal !== goalKey) {
            if (live.goal !== goalKey) {
                const cx   = entity.position.x + 24;
                const cy   = entity.position.y + 24;
                const path = findPath(game.walkable, game.currentLevel.tileSize, cx, cy,
                                      targetPos.x + 32, targetPos.y + 32);
                live.path       = path || [];
                live.pathIndex  = 0;
                live.goal = goalKey;
            }
            live.state = movingState;
        }

        // Follow path
        if (live.path.length > 0 && live.pathIndex < live.path.length) {
            this.followPath(entity, live, npc.speed);
        } else {
            // Arrived (or no path found — snap to destination state)
            live.state      = targetState;
            live.at         = goalKey;
            live.path       = [];
            live.goal = null;
            entity.velocity.dx = 0;
            entity.velocity.dy = 0;
        }
    }

    // Walks an NPC along their route (NPCState: its waypoints and how far along it they are): past
    // every waypoint they've reached, then toward the next. Velocity is set afresh every frame from
    // where they stand, never carried from the last (it isn't saved: a loaded game walks the same).
    // The last, the middle of the cell the walk ends in, is reached only within params.NPC.SETTLE of
    // it: NPC_ARRIVE_DIST is most of a cell, and short of the middle can be the next cell over
    // (Marriott, in from the south to his chair, stood in the office desk's, where its visitor
    // stands: the tester, 12-31)
    followPath(entity, live, speed) {
        const cx = entity.position.x + 24, cy = entity.position.y + 24;
        const off = () => { const wp = live.path[live.pathIndex]; return { dx: wp.x - cx, dy: wp.y - cy }; };
        const near = () => Math.hypot(off().dx, off().dy) < (live.pathIndex < live.path.length - 1 ? NPC_ARRIVE_DIST : params.NPC.SETTLE);
        while (live.pathIndex < live.path.length && near()) live.pathIndex++;
        if (live.pathIndex >= live.path.length) {
            entity.velocity.dx = 0;
            entity.velocity.dy = 0;
            return;
        }
        const { dx, dy } = off(), dist = Math.sqrt(dx * dx + dy * dy);

        entity.velocity.dx = (dx / dist) * speed;
        entity.velocity.dy = (dy / dist) * speed;
        faceToward(entity, live.path[live.pathIndex]);
    }

    updateWander(deltaTime, entity, npc) {
        npc.wanderTimer -= deltaTime;
        if (npc.wanderTimer <= 0) {
            const choices = ['up', 'down', 'left', 'right', 'idle', 'idle'];
            const choice  = choices[Math.floor(Math.random() * choices.length)];
            const speed   = npc.speed;

            entity.velocity.dx = 0;
            entity.velocity.dy = 0;

            if (choice === 'up')    { entity.velocity.dy = -speed; entity.facing.direction = 'up'; }
            if (choice === 'down')  { entity.velocity.dy =  speed; entity.facing.direction = 'down'; }
            if (choice === 'left')  { entity.velocity.dx = -speed; entity.facing.direction = 'left'; }
            if (choice === 'right') { entity.velocity.dx =  speed; entity.facing.direction = 'right'; }

            npc.wanderTimer = 1 + Math.random() * 2;
        }
    }
}

// The pace an NPC walks at (px/s): on an order's errand (its task's container an order: fetching,
// making, bringing) the player's, else its own. At an ordinary walk a coffee for here took a
// server ~25 game minutes there and back, past an asker's patience (71b; the lead, 12-30)
function paceOf(e, errand) { return errand ? params.PLAYER_SPEED : e.npc.speed; }

// Game-minutes a walk takes at `speed`, from one cell (its top-left `from`) to another: the
// path's length
function walkMinutes(game, from, to, speed) {
    const ts   = game.currentLevel.tileSize;
    const path = findPath(game.walkable, ts, from.x + ts / 2, from.y + ts / 2, to.x + ts / 2, to.y + ts / 2);
    return path ? path.length * ts / speed * params.MINUTES_PER_SECOND : 0;
}

// Whether an NPC works on the clock's weekday `day`: its workplace's building opens that day, or it
// keeps no hours (a building without them, or none). Work hours are the same every day it works
// (DEVPLAN Backlog, 12-09: Alex and Casey sat in the Writing Center at weekends while it was closed)
function worksOn(game, npc, day) {
    const b = game.currentLevel.buildings.find(b => inBuilding(b, Math.floor(npc.work.x / 64), Math.floor(npc.work.y / 64)));
    return !b || !b.hours || !!hoursToday(b, { getDayName: () => DAY_NAMES[(day - 1) % 7] });
}

// Game-minutes an NPC takes to walk from home to work: a cache, found the first time it's asked
function commuteOf(game, npc) {
    if (npc.commute === null) npc.commute = walkMinutes(game, npc.home, npc.work, npc.speed);
    return npc.commute;
}

// The gig an NPC is on at `minute` of today, or null, from the time it sets out until it ends,
// whatever its work hours: one of npc.gigs ({ day, from, to, at }: weekly, by weekday; Finn's
// Friday set; or in its `weeks` only, Jordan's at the bus on Seattle's Saturdays). It sets out its `lead` early, the walk there and GIG_EARLY more (worked out once), so
// it's there as the gig starts: from work, or from home if that's where its schedule has it then
// (`origin`)
function gigOf(game, npc, minute) {
    return (npc.gigs || []).find(g => {
        if (g.lead === undefined) gigLead(game, npc, g);
        return g.day === game.clock.day && (!g.weeks || g.weeks.includes(game.clock.week)) && minute >= g.from - g.lead && minute < g.to;
    }) || null;
}

// A gig's lead and origin: the walk from work, unless setting out then falls outside the work
// hours (before arriving, the morning's walk to work included: a small scene's 7:30 coffee), when
// it's the walk from home
function gigLead(game, npc, g) {
    const { arrive, depart } = npc.workHours, lead = walkMinutes(game, npc.work, g.at, npc.speed) + params.GIG_EARLY;
    const atWork = worksOn(game, npc, g.day) && g.from - lead >= arrive && g.from - lead < depart;
    g.origin = atWork ? npc.work : npc.home;
    g.lead = atWork ? lead : walkMinutes(game, npc.home, g.at, npc.speed) + params.GIG_EARLY;
}

// Put a scheduled NPC where its schedule has it at `minute`, in the state updateScheduled expects:
// it sets out for work `commute` minutes before it's due, for a gig its `lead` before it starts
// (gigOf), and for home when it departs, so between those it's partway along the walk (one set out
// before the day began is already on the road) and walks on from there; otherwise it's at work,
// at its gig, or at home
function placeOnSchedule(game, entity, minute) {
    const npc = entity.npc, live = entity.npcState, ts = game.currentLevel.tileSize;
    const { arrive, depart } = npc.workHours, commute = commuteOf(game, npc), posted = holdsPost(game, entity);
    const working = !posted && worksOn(game, npc, game.clock.day) && minute >= arrive - commute && minute < depart;
    const gig = gigOf(game, npc, minute);
    const [from, to]  = gig ? [gig.origin, gig.at] : working ? [npc.home, npc.work] : [npc.work, npc.home];
    const walked      = minute - (gig ? gig.from - gig.lead : working ? arrive - commute : depart);
    const path        = findPath(game.walkable, ts, from.x + ts / 2, from.y + ts / 2, to.x + ts / 2, to.y + ts / 2) || [];
    const along       = walked / params.MINUTES_PER_SECOND * npc.speed / ts;   // cells walked

    live.path = [];
    live.goal = null;
    // on shift, at its desk
    const desk = game.world && deskFor(game, entity);
    if (desk && !gig) {
        entity.position.x = from.x; entity.position.y = from.y;
        const to = approachCell(game, desk, walkField(game, entity));
        if (to) { entity.position.x = to.c * ts + ts / 2 - 24; entity.position.y = to.r * ts + ts / 2 - 24; live.state = 'going-work'; return; }
    }
    if (walked < 0 || along >= path.length) {
        // Not on the road: at the end of the last walk
        live.state = working || gig ? 'at-work' : 'at-home';
        entity.position.x = to.x;
        entity.position.y = to.y;
        return;
    }
    // Between waypoint i - 1 (the start cell for i = 0) and waypoint i, heading for i
    const pts = [{ x: from.x + ts / 2, y: from.y + ts / 2 }, ...path];
    const i = Math.floor(along), f = along - i;
    live.state      = working || gig ? 'going-work' : 'going-home';
    live.path       = path;
    live.pathIndex  = i;
    live.goal = `${to.x},${to.y}`;
    entity.position.x = pts[i].x + (pts[i + 1].x - pts[i].x) * f - 24;
    entity.position.y = pts[i].y + (pts[i + 1].y - pts[i].y) * f - 24;
}

// A brain's NPC starts the day where its first choice has it (after placeOnSchedule): if it would
// have set out for it before the day began (its walk plus GIG_EARLY before it's due, as a gig's
// lead was), it's as far along the way to the station as it would have walked since. Its choice is
// made `placing`: it set out in time, so a window under way it couldn't reach from where the
// schedule puts it (a skip that lands mid-lecture) still counts, and it's there
function placeOnTask(game, entity) {
    const live = entity.npcState, ts = game.currentLevel.tileSize;
    live.task = null;
    const pick = chooseTask(game, entity, true);
    live.thought = game.world.now;
    if (!pick || !(pick.due > -Infinity)) return;
    const walked = game.world.now - (pick.due - pick.walk - params.GIG_EARLY);
    if (walked <= 0) return;
    const c = entityCentre(entity), to = approachCell(game, game.stationMap[pick.at], walkField(game, entity));
    const path = (to && findPath(game.walkable, ts, c.x, c.y, to.c * ts + ts / 2, to.r * ts + ts / 2)) || [];
    if (!path.length) return;
    const pts = [c, ...path], along = Math.min(walked / params.MINUTES_PER_SECOND * entity.npc.speed / ts, path.length);
    const i = Math.min(Math.floor(along), path.length - 1), f = along - i;
    Object.assign(live, { state: 'going-task', at: null, goal: `task:${pick.at}`, path, pathIndex: i });
    entity.position.x = pts[i].x + (pts[i + 1].x - pts[i].x) * f - 24;
    entity.position.y = pts[i].y + (pts[i + 1].y - pts[i].y) * f - 24;
}

// ── The brain (DEVPLAN item 65; design/systems-core.md, "NPCs") ─────────────────────────────────

// Turns an entity toward a point ({ x, y } px), along the axis it's furthest off on
function faceToward(entity, at) {
    const c = entityCentre(entity), dx = at.x - c.x, dy = at.y - c.y;
    entity.facing.direction = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
}

// Cells walked to every cell from where an entity stands (BFS on game.walkable; -1 where it can't
// get), by index r * cols + c: a cache on its NPC, found again when it's in another cell
function walkField(game, entity) {
    const ts = game.currentLevel.tileSize, grid = game.walkable, rows = grid.length, cols = grid[0].length;
    const c0 = entityCentre(entity), sc = Math.floor(c0.x / ts), sr = Math.floor(c0.y / ts), cell = sr * cols + sc;
    const npc = entity.npc;
    if (npc.field && npc.field.cell === cell) return npc.field;
    const dist = new Int32Array(rows * cols).fill(-1), queue = [cell];
    dist[cell] = 0;
    for (let i = 0; i < queue.length; i++) {
        const at = queue[i], r = Math.floor(at / cols), c = at % cols;
        for (const [dc, dr] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
            const nc = c + dc, nr = r + dr, n = nr * cols + nc;
            if (nc < 0 || nc >= cols || nr < 0 || nr >= rows || !grid[nr][nc] || dist[n] >= 0) continue;
            dist[n] = dist[at] + 1;
            queue.push(n);
        }
    }
    npc.field = { cell, cols, dist, max: dist[queue[queue.length - 1]] };   // max: the furthest it can walk
    return npc.field;
}

// The cell a station is worked from, nearest by a walk field ({ c, r, cells }), or null if none can
// be reached: its own cell if it can be walked on, else the nearest open cell around it (a desk or
// a counter closes its own; the last leg is straight at it: NPCSystem.goToTask)
function approachCell(game, station, field) {
    const ts = game.currentLevel.tileSize, sc = Math.floor(station.x / ts), sr = Math.floor(station.y / ts);
    let best = null;
    for (const [dc, dr] of [[0, 0], [0, 1], [0, -1], [-1, 0], [1, 0], [-1, 1], [1, 1], [-1, -1], [1, -1]]) {
        if (best && best.c === sc && best.r === sr) break;     // its own cell, if open, wins
        const c = sc + dc, r = sr + dr, d = field.dist[r * field.cols + c];
        if (d >= 0 && (!best || d < best.cells)) best = { c, r, cells: d };
    }
    return best;
}

// Whether someone other than `self` is at a station, or on their way to it: working there (a run
// there, or the player in reach of it), or an NPC whose brain chose it
function stationTaken(game, station, self) {
    return game.people.some(o => o !== self && o.position && (
        (o.runs && o.runs.list.some(r => r.station === station.id)) ||
        (o.npcState && o.npcState.task && o.npcState.task.at === station.id) ||
        (o === game.player && inReach(o, station))));
}

// Where an NPC would work a task, and how many cells away (none if it's in reach of it already):
// { station, cells }, or null. A task pinned to a station (`at`: a keeper's side) is worked there;
// else at the nearest of its type with nobody at it (the one it chose already, if nobody else has
// it), or, all of them taken, the nearest (where it queues for a pooled seat, or waits). Never at
// a closed station (stationOpen: a dark lab's computers, a broken one); on shift, in its `room` if it can be
function placeFor(game, e, task, field, room = null) {
    const chosen = e.npcState.task && e.npcState.task.at;
    const open = (task.at ? [game.stationMap[task.at]] : Object.values(game.stationMap).filter(s => s.type === task.station))
        .filter(s => stationOpen(game, s, task));
    const inside = room ? open.filter(s => roomOfStation(game, s) === room) : [];
    const all = inside.length ? inside : open;
    const reach = all.map(station => ({ station, a: approachCell(game, station, field) })).filter(x => x.a)
        .map(x => ({ station: x.station, cells: inReach(e, x.station) ? 0 : x.a.cells }))
        .sort((a, b) => (a.station.id !== chosen) - (b.station.id !== chosen) || a.cells - b.cells);
    return reach.find(x => sittingAt(e, x.station.id) || !stationTaken(game, x.station, e)) || reach.sort((a, b) => a.cells - b.cells)[0] || null;
}

// Whether an NPC sits at a station (by id) now, waiting there (`stay`: through a lecture, or for its
// next worked example): its desk while it sits, so nobody else, the player near it included, takes
// it from it (the tester, 12-28)
function sittingAt(e, id) { return !!e.npcState.task && !!e.npcState.task.stay && e.npcState.state === 'at-task' && e.npcState.task.at === id; }

// The windows that are a session's time (a lecture, an exam, a shift, a study group's): an NPC
// in one waits there for its next task (a worked example) between tasks
const SESSION_KINDS = ['class', 'exam', 'lecture', 'shift', 'group'];

// When an NPC must be at a window's tasks by: its own start; a line's (an attend window's), its
// session's start (it sets out to arrive GIG_EARLY before the session, wherever its line opens);
// a session whose line it has done (`done`, a task done), now: it waits there for it to start; a
// window inside a session (an example), the session's start. Undefined for a project's
function dueAt(c, w, done) {
    if (w.kind === 'attend') { const s = c.windows.find(x => x.key === w.key && x.kind !== 'attend'); return s ? s.from : w.to; }
    if (w.from === undefined) return undefined;
    if (c.windows.some(x => x.kind === 'attend' && x.key === w.key && x.tasks.every(done))) return -Infinity;
    const session = c.windows.find(x => x !== w && SESSION_KINDS.includes(x.kind) && x.from <= w.from && w.from <= x.to);
    return session ? Math.min(session.from, w.from) : w.from;
}

// Whether an NPC holds a post (a `staffs:` event) that has it at work only on its shifts: any but
// one held `besides` its work hours (Marriott's office hours)
const holdsPost = (game, e) => (game.posts || []).some(c => c.holder === e.agent.name && !params.POSTS[c.post].besides);

// The building a station stands in, by name (buildingOf), or null
const roomOfStation = (game, s) => { const b = buildingOf(game, s.id); return b ? b.name : null; };

// The shift an NPC waits at the desk of: the one whose line it has done (`arrived:`), waiting for it
// to start, else the open one (presenceOf) (design/job-shape.md §1.4)
function shiftFor(game, who) {
    const W = game.world;
    return presenceWindows(game, who).find(s => s.shift.from > W.now && W.happened(who, `arrived:${s.shift.key}`) !== undefined) || presenceOf(game, who);
}

// The desk an NPC waits at on shift (shiftFor; its shift's `desk`): that map station, else the
// nearest of that type in its room nobody else is at (the one it waits at already, if so); null
// off shift
function deskFor(game, e) {
    const on = shiftFor(game, e.agent.name);
    if (!on) return null;
    const desk = on.shift.desk;
    if (game.stationMap[desk]) return game.stationMap[desk];
    const here = (e.npcState.at || '').startsWith('desk:') && game.stationMap[e.npcState.at.slice(5)];
    if (here && here.type === desk) return here;
    const c = entityCentre(e), all = Object.values(game.stationMap).filter(s => s.type === desk && roomOfStation(game, s) === on.shift.room)
        .sort((a, b) => getDistance(c, a) - getDistance(c, b));
    return all.find(s => !stationTaken(game, s, e)) || all[0] || null;
}

// What an NPC could work at now (the brain's list): the tasks of its containers of a kind it works
// (params.NPC.WEIGHT) whose needs are met and that aren't done: in an open window, the next steps
// toward its goals (nextTasks, the pointer's), or any of a window with no goals of its own (a
// line, a worked example, a lecture); in a window not open yet, any. Each is listed once it's due
// within the NPC's walk to it plus GIG_EARLY (dueAt), and the one it chose stays listed (set out,
// it keeps going, though the walk left grows shorter), while it can still get there before the
// window ends (`placing`, placeOnTask: while the window hasn't ended), and only within its DAY. On
// shift, or arrived for one (shiftFor; design/job-shape.md §1.4), a task at a station outside the shift's room is
// listed only if it would pre-empt the shift (scored as an option is); own work with no
// deadline (a post's `work`) is listed only on shift; and a task whose stations are all closed
// isn't listed (placeFor).
// Each { task, window, container, at (the station), cells, score (minutes to the window's end over
// its kind's weight), line, rank (the task's own preference among its stations, `rank`: prep's
// desk before the lectern; else the NPC's for the station's type), and `stay` where it sits at a
// lecture's desk: its examples', once attended, and the lecture's own to its end (no task of its
// own: `<lecture>-sit`, never started) }, best first: the soonest end,
// a line on a tie, then the preferred station, then the nearest; its own printout where it stands
// first of its task work (collectFirst)
function npcOptions(game, e, placing = false) {
    const W = game.world, N = params.NPC, who = e.agent.name, now = W.now, ofDay = now - dayStart(dayOfMinute(now));
    if (ofDay < N.DAY.from || ofDay >= N.DAY.to) return [];
    const on = shiftFor(game, who), room = on && on.shift.room;     // on shift, or arrived for one
    const shift = on && { score: (on.shift.to - now) / N.WEIGHT[on.kind], line: false };   // the shift, scored as an option
    const doer = doerOf(e), done = t => workStatus(W, doer, t).status === 'complete', chosen = e.npcState.task && e.npcState.task.id;
    const field = walkField(game, e), perCellOf = c => game.currentLevel.tileSize / paceOf(e, !!c.order) * params.MINUTES_PER_SECOND;
    const prefer = N.PREFER[who] || N.PREFER[e.agent.stage] || [], rank = type => prefer.includes(type) ? prefer.indexOf(type) : prefer.length;
    const out = [];
    for (const c of containersOf(game, who)) {
        const weight = N.WEIGHT[c.kind];
        if (!weight) continue;
        const steps = new Set(nextTasks(W, doer, c)), perCell = perCellOf(c);
        for (const w of c.windows) {
            if (!on && w.to >= Number.MAX_SAFE_INTEGER) continue;     // own work, only on shift
            const open = w.from === undefined || (now >= w.from && now < w.to);
            // (a window due beyond the furthest walk it could take isn't near: none of its tasks are)
            if (!open && dueAt(c, w, done) - field.max * perCell - params.GIG_EARLY > now && !w.tasks.some(t => t.id === chosen)) continue;
            const wait = readyToHandIn(game, who, w);
            for (const t of w.tasks) {
                if (wait.held.has(t)) continue;
                const step = steps.has(t) || wait.listed.has(t) && readyFor(W, doer, t, w);
                if ((open ? !step && !(!w.goals.length && readyFor(W, doer, t, w)) : !readyFor(W, doer, t, w)) && !(open && outToday(game, doer, c, t))) continue;
                const place = placeFor(game, e, t, field, room);
                if (!place) continue;
                const walk = place.cells * perCell, due = dueAt(c, w, done);
                if (w.to - now <= (placing ? 0 : walk) || (due !== undefined && due - walk - params.GIG_EARLY > now && t.id !== chosen)) continue;
                const option = { task: t, window: w, container: c, at: place.station.id, cells: place.cells, walk, due,
                                 score: (w.to - now) / weight, line: w.kind === 'attend', rank: t.rank !== undefined ? t.rank : rank(t.station) };
                // a worked example of a lecture it has attended it waits for sitting there (`stay`)
                if (w.kind === 'example' && W.happened(who, `attended:${w.lecture}`) !== undefined) option.stay = true;
                // the in-room rule: elsewhere only what pre-empts the shift
                if (on && roomOfStation(game, place.station) !== room && !preempts(option, shift)) continue;
                out.push(option);
            }
        }
        // a lecture it has attended (its line done) it sits through, to its end, with or without an
        // example left to take (the lead, 12-28): `stay`, at a desk there, as long as the lecture
        // runs; an example, ending sooner, comes first
        for (const w of c.windows.filter(x => x.kind === 'class' && now < x.to && W.happened(who, `attended:${x.key}`) !== undefined)) {
            const line = c.windows.find(x => x.kind === 'attend' && x.key === w.key), place = line && placeFor(game, e, line.tasks[0], field, room);
            if (!place) continue;
            out.push({ task: { id: `${w.key}-sit`, station: line.tasks[0].station }, window: w, container: c, at: place.station.id, cells: place.cells,
                       walk: place.cells * perCell, due: w.from, score: (w.to - now) / weight, line: false, rank: rank(line.tasks[0].station), stay: true });
        }
    }
    collectFirst(game, who, !!on, out);
    return out.sort((a, b) => a.score - b.score || !!b.first - !!a.first || b.line - a.line || a.rank - b.rank || a.cells - b.cells);
}

// The windows that hold an NPC to a time and place: a session's (SESSION_KINDS), a worked
// example's, office hours'. An option is a commitment if it's one of these, a line, or sat (`stay`)
const COMMITTED_KINDS = [...SESSION_KINDS, 'example', 'office-hours'];
const committed = o => o.line || !!o.stay || COMMITTED_KINDS.includes(o.window.kind);

// Taking out its own printout (a take that's `mine`) while it stands in the printer's room comes
// first of its task work, scored as the best of the rest and first on a tie (`first`), so the lab
// going dark never sends it off with its printout left in the tray (it waits there while the job
// prints: outToday). Never ahead of a commitment: on shift, or with any commitment listed (a line
// due, a lecture or example it sits, an exam, office hours, a study group), the scores stand
function collectFirst(game, who, onShift, options) {
    if (onShift || options.some(committed)) return;
    const mine = o => (o.task.produces || []).some(p => p.take && p.mine) && inRoomNow(game, who, roomOfStation(game, game.stationMap[o.at]));
    const takes = options.filter(mine), rest = options.filter(o => !takes.includes(o));
    const top = rest.length ? Math.min(...rest.map(o => o.score)) : Infinity;
    for (const o of takes) if (top <= o.score) { o.score = top; o.first = true; }
}

// Whether all `task` lacks is what its doer's own work in `c` will yield later today (a need met
// by a task's `yields`, `pending` while its job is queued: a printout, PilotSystem.print), so it's
// listed now and its doer waits at its station, its run starting once that's out, rather than
// walking off and back (the tester, the lead, 12-29). Where it ranks against the rest (npcOptions'
// sort) is whether there's somewhere more useful to be meanwhile
function outToday(game, doer, c, task) {
    const W = game.world, missing = task.missing(W, doer);
    return missing.length > 0 && missing.every(n => {
        const p = n.item && c.windows.flatMap(w => w.tasks).flatMap(t => t.produces).find(x => x.yields === n.item && x.pending);
        const job = p && W.items.find(i => i.kind === p.pending && i.maker === doer.id);
        return !!job && printReadyIn(game, job) !== null;
    });
}

// An NPC student finishes a piece before handing it in when it can in time (the lead, 88a;
// design/job-shape.md §1.4). Testing and debugging are optional (no step of the goal's plan), so
// the step that hands the piece in waits (its Print where the course prints, else its Hand In:
// the lead, 12-29), and what it waits on is listed:
// - while it has found bugs (its `found:` items) and TEST_SPARE is left before the window ends:
//   its Debug (the dorm desk is never closed, so a closed lab doesn't hold it up);
// - while its Test Code is still to do and testing can start (now, at an open station, else when
//   the post that opens them next opens, by its hours, not by who's in) TEST_SPARE before the
//   window ends: its Test Code. Tested is its testing (the item its run resumes) at its target,
//   where an NPC stops.
// Otherwise it hands in what it has. The player decides for themselves (only NPCs list options).
// { held, listed }
function readyToHandIn(game, who, w) {
    const W = game.world, held = new Set(), listed = new Set(), spare = params.NPC.TEST_SPARE;
    const tested = x => x.produces.some(p => p.item && p.resume && W.held(who, p.item).some(i => i.quality >= x.quality.target));
    const prints = x => /-print-/.test(x.id), handsIn = x => x.problem !== undefined && /-submit$/.test(x.id);
    for (const t of w.tasks.filter(x => prints(x) || handsIn(x) && !w.tasks.some(y => y.problem === x.problem && prints(y)))) {
        const of = re => w.tasks.filter(x => x.problem === t.problem && re.test(x.id));
        const debugs = of(/-debug-/), found = !!t.kinds && W.held(who, t.kinds.found).length > 0;
        if (found && debugs.length && W.now + spare <= w.to) { held.add(t); for (const x of debugs) listed.add(x); continue; }
        const tests = of(/-test-/);
        if (!tests.length || tests.some(tested)) continue;
        const open = Object.values(game.stationMap).some(s => tests.some(x => x.station === s.type) && stationOpen(game, s));
        const post = !open && openerOf(tests[0].station), next = post && postOpensAt(game, post, true);
        const from = open ? W.now : next ? next.from : null;
        if (from === null || from + spare > w.to) continue;
        held.add(t);
        for (const x of tests) listed.add(x);
    }
    return { held, listed };
}

// The brain's list while a gig of its NPC's is on (gigOf: from setting out for it to its end), off
// shift (71c; the lead, 12-31): no new task is chosen, so the gig has them (the professors' coffee,
// a small scene's). A task already running goes on to its end, and a window at a set time still
// beats the gig: a line, a lecture, a class, an exam, a shift (SESSION_KINDS); on shift, the post's
// desk beats it as before (NPCSystem). Off a gig, or on shift, the list as it is
function gigHeld(game, e, options) {
    if (!e.npc.gigs || !gigOf(game, e.npc, game.clock.gameMinute) || shiftFor(game, e.agent.name)) return options;
    return options.filter(o => o.line || SESSION_KINDS.includes(o.window.kind) ||
        e.runs.list.some(r => r.task === o.task.id && r.container === o.container.id));
}

// Whether option `a` is better than `b` enough to pre-empt it: its window ends sooner, or as soon
// and it's a line, or its own printout to take (collectFirst)
function preempts(a, b) { return a.score < b.score || (a.score === b.score && (a.line && !b.line || !!a.first && !b.first)); }

// The brain chooses (once a game minute: NPCSystem): the best of its list (npcOptions), unless the
// task it chose is still listed and nothing pre-empts it. Leaving a run lands its work, as walking
// off does, and the run resumes later. A choice not yet started (no run) moves to a free station
// if someone else has taken the one it chose. Nothing listed, nothing chosen: the stand-in
// schedule has it. Its choice is NPCState.task ({ id, container, at, and `stay` where it sits at a
// lecture's desk: sittingAt, `errand` where its container is an order: paceOf }), saved
function chooseTask(game, e, placing = false) {
    const live = e.npcState, options = gigHeld(game, e, npcOptions(game, e, placing)), best = options[0] || null;
    const cur = live.task && options.find(o => o.task.id === live.task.id && o.container.id === live.task.container);
    // (an order's drink in hand, made, it takes to its table before anything else: a new order would
    // have it make that one with the cup in hand, or turn back with it and set out again, 71b)
    const carried = options.find(o => o.container.order && (o.task.needs || []).some(n => n.used && game.world.held(e.agent.name, n.item).length));
    const pick = carried || (cur && !(best && preempts(best, cur)) ? cur : best);
    if (!pick) { live.task = null; return null; }
    const running = e.runs.list.some(r => r.task === pick.task.id);
    const was = game.stationMap[live.task && live.task.at];             // (kept while it's open to the task: not once it's broken or dark)
    const at = pick === cur && stationOpen(game, was, pick.task) && (running || sittingAt(e, live.task.at) || !stationTaken(game, was, e)) ? live.task.at : pick.at;
    live.task = { id: pick.task.id, container: pick.container.id, at, ...(pick.stay ? { stay: true } : {}), ...(pick.container.order ? { errand: true } : {}) };
    return pick;
}
