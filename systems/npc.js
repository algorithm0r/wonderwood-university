// NPCSystem — goal-directed movement with BFS pathfinding
// An NPC with commitments works them on the core (DEVPLAN item 65; design/systems-core.md, "NPCs"):
// once a game minute its brain chooses a task from its containers (chooseTask), and it walks to the
// station it chose (goToTask), where its run starts and steps as the player's would
// (TaskInteractionSystem). With nothing chosen, NPCs with home + work keep the stand-in schedule,
// navigating to work and home by their hours, and each day starts where the schedule puts them
// (placeOnSchedule). NPCs without home/work fall back to random wander. Every NPC keeps its body:
// on screen or off, it walks, queues and works the same.

const NPC_ARRIVE_DIST = 40;   // px — how close counts as "arrived at waypoint"
const SPEECH_RADIUS   = 220;  // px — max distance to show ambient speech bubble

class NPCSystem {
    // A loaded game is on the day it was saved: nobody is re-placed (they were loaded where they were)
    afterLoad(game) { this.day = game.clock.week * 7 + game.clock.day; }

    update(deltaTime, game) {
        if (!game.clock || !game.currentLevel) return;
        const minute = game.clock.gameMinute;

        // A new day (the first included): every scheduled NPC starts where its schedule has it now
        const day = game.clock.week * 7 + game.clock.day;
        if (this.day !== day) {
            this.day = day;
            for (const e of game.entities) if (e.npc && e.npc.home && e.npc.work) {
                placeOnSchedule(game, e, minute);
                if (game.world) placeOnTask(game, e);
            }
        }

        const player = game.player;

        for (let entity of game.entities) {
            if (!entity.npc || !entity.velocity || !entity.facing) continue;
            const npc = entity.npc, live = entity.npcState;

            if (live.escort) {
                this.updateEscort(entity, npc, live, game);
            } else if (npc.home && npc.work) {
                if (game.world && live.thought !== game.world.now) {
                    chooseTask(game, entity);
                    live.thought = game.world.now;
                }
                if (live.task) this.goToTask(entity, npc, live, game);
                else this.updateScheduled(entity, npc, live, minute, game);
            } else {
                this.updateWander(deltaTime, entity, npc);
            }

            // Speech bubble flag — read by RenderSystem
            npc.showSpeech = false;
            if (player && speechOf(game, entity)) {
                const dx = (entity.position.x + 24) - (player.position.x + 24);
                const dy = (entity.position.y + 24) - (player.position.y + 24);
                if (dx * dx + dy * dy < SPEECH_RADIUS * SPEECH_RADIUS) {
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
        const place = game.stationMap[live.task.at], goalKey = `task:${place.id}`;
        npc.gig = null;
        if (inReach(entity, place)) {
            if (live.state !== 'at-task') faceToward(entity, place);
            entity.velocity.dx = entity.velocity.dy = 0;
            Object.assign(live, { state: 'at-task', at: goalKey, path: [], pathIndex: 0, goal: goalKey });
            return;
        }
        if (live.goal !== goalKey) {
            const ts = game.currentLevel.tileSize, c = entityCentre(entity), to = approachCell(game, place, walkField(game, entity));
            live.path = (to && findPath(game.walkable, ts, c.x, c.y, to.c * ts + ts / 2, to.r * ts + ts / 2)) || [];
            live.pathIndex = 0;
            live.goal = goalKey;
        }
        live.state = 'going-task';
        if (live.pathIndex < live.path.length) this.followPath(entity, live, npc.speed);
        if (live.pathIndex >= live.path.length) {
            // the last leg: from the cell it's reached from, straight at the station
            const c = entityCentre(entity), dx = place.x - c.x, dy = place.y - c.y, d = Math.hypot(dx, dy) || 1;
            entity.velocity.dx = dx / d * npc.speed;
            entity.velocity.dy = dy / d * npc.speed;
            faceToward(entity, place);
        }
    }

    updateScheduled(entity, npc, live, minute, game) {
        // back from the brain's choice: the route to its station isn't the schedule's
        if (live.state === 'going-task' || live.state === 'at-task') Object.assign(live, { state: 'idle', at: null, goal: null, path: [], pathIndex: 0 });
        // Set out early by the length of the walk, so the NPC arrives as work starts
        const shouldWork  = minute >= npc.workHours.arrive - commuteOf(game, npc) && minute < npc.workHours.depart;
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

        // Need to move — compute path if not already heading there
        if (live.state !== movingState || live.path.length === 0) {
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
    // where they stand, never carried from the last (it isn't saved: a loaded game walks the same)
    followPath(entity, live, speed) {
        const cx = entity.position.x + 24, cy = entity.position.y + 24;
        const off = () => { const wp = live.path[live.pathIndex]; return { dx: wp.x - cx, dy: wp.y - cy }; };
        while (live.pathIndex < live.path.length && Math.hypot(off().dx, off().dy) < NPC_ARRIVE_DIST) live.pathIndex++;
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

// Game-minutes a walk takes at `speed`, from one cell (its top-left `from`) to another: the
// path's length
function walkMinutes(game, from, to, speed) {
    const ts   = game.currentLevel.tileSize;
    const path = findPath(game.walkable, ts, from.x + ts / 2, from.y + ts / 2, to.x + ts / 2, to.y + ts / 2);
    return path ? path.length * ts / speed * params.MINUTES_PER_SECOND : 0;
}

// Game-minutes an NPC takes to walk from home to work: a cache, found the first time it's asked
function commuteOf(game, npc) {
    if (npc.commute === null) npc.commute = walkMinutes(game, npc.home, npc.work, npc.speed);
    return npc.commute;
}

// The gig an NPC is on at `minute` of today, or null, from the time it sets out until it ends,
// whatever its work hours: one of npc.gigs ({ day, from, to, at }: weekly, by weekday; Finn's
// Friday set). It sets out its `lead` early, the walk there and GIG_EARLY more (worked out once), so
// it's there as the gig starts: from work, or from home if that's where its schedule has it then
// (`origin`)
function gigOf(game, npc, minute) {
    return (npc.gigs || []).find(g => {
        if (g.lead === undefined) gigLead(game, npc, g);
        return g.day === game.clock.day && minute >= g.from - g.lead && minute < g.to;
    }) || null;
}

// A gig's lead and origin: the walk from work, unless setting out then falls outside the work
// hours (before arriving, the morning's walk to work included: a small scene's 7:30 coffee), when
// it's the walk from home
function gigLead(game, npc, g) {
    const { arrive, depart } = npc.workHours, lead = walkMinutes(game, npc.work, g.at, npc.speed) + params.GIG_EARLY;
    const atWork = g.from - lead >= arrive && g.from - lead < depart;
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
    const { arrive, depart } = npc.workHours, commute = commuteOf(game, npc);
    const working = minute >= arrive - commute && minute < depart;
    const gig = gigOf(game, npc, minute);
    const [from, to]  = gig ? [gig.origin, gig.at] : working ? [npc.home, npc.work] : [npc.work, npc.home];
    const walked      = minute - (gig ? gig.from - gig.lead : working ? arrive - commute : depart);
    const path        = findPath(game.walkable, ts, from.x + ts / 2, from.y + ts / 2, to.x + ts / 2, to.y + ts / 2) || [];
    const along       = walked / params.MINUTES_PER_SECOND * npc.speed / ts;   // cells walked

    live.path = [];
    live.goal = null;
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
    return game.entities.some(o => o !== self && o.position && (
        (o.runs && o.runs.list.some(r => r.station === station.id)) ||
        (o.npcState && o.npcState.task && o.npcState.task.at === station.id) ||
        (o === game.player && inReach(o, station))));
}

// Where an NPC would work a task, and how many cells away (none if it's in reach of it already):
// { station, cells }, or null. A task pinned to a station (`at`: a keeper's side) is worked there;
// else at the nearest of its type with nobody at it (the one it chose already, if nobody else has
// it), or, all of them taken, the nearest (where it queues for a pooled seat, or waits)
function placeFor(game, e, task, field) {
    const chosen = e.npcState.task && e.npcState.task.at;
    const all = task.at ? [game.stationMap[task.at]] : Object.values(game.stationMap).filter(s => s.type === task.station);
    const reach = all.map(station => ({ station, a: approachCell(game, station, field) })).filter(x => x.a)
        .map(x => ({ station: x.station, cells: inReach(e, x.station) ? 0 : x.a.cells, taken: stationTaken(game, x.station, e) }))
        .sort((a, b) => (a.station.id !== chosen) - (b.station.id !== chosen) || a.cells - b.cells);
    return reach.find(x => !x.taken) || reach.sort((a, b) => a.cells - b.cells)[0] || null;
}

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

// What an NPC could work at now (the brain's list): the tasks of its containers of a kind it works
// (params.NPC.WEIGHT) whose needs are met and that aren't done: in an open window, the next steps
// toward its goals (nextTasks, the pointer's), or any of a window with no goals of its own (a
// line, a worked example, a lecture); in a window not open yet, any. Each is listed once it's due
// within the NPC's walk to it plus GIG_EARLY (dueAt), and the one it chose stays listed (set out,
// it keeps going, though the walk left grows shorter), while it can still get there before the
// window ends (`placing`, placeOnTask: while the window hasn't ended), and only within its DAY.
// Each { task, window, container, at (the station), cells, score (minutes to the window's end over
// its kind's weight), line, rank (its preference for the station's type) }, best first: the
// soonest end, a line on a tie, then the preferred station, then the nearest
function npcOptions(game, e, placing = false) {
    const W = game.world, N = params.NPC, who = e.agent.name, now = W.now, ofDay = now - dayStart(dayOfMinute(now));
    if (ofDay < N.DAY.from || ofDay >= N.DAY.to) return [];
    const doer = doerOf(e), done = t => workStatus(W, doer, t).status === 'complete', chosen = e.npcState.task && e.npcState.task.id;
    const field = walkField(game, e), perCell = game.currentLevel.tileSize / e.npc.speed * params.MINUTES_PER_SECOND;
    const prefer = N.PREFER[who] || [], rank = type => prefer.includes(type) ? prefer.indexOf(type) : prefer.length;
    const out = [];
    for (const c of containersOf(game, who)) {
        const weight = N.WEIGHT[c.kind];
        if (!weight) continue;
        const steps = new Set(nextTasks(W, doer, c));
        for (const w of c.windows) {
            const open = w.from === undefined || (now >= w.from && now < w.to);
            // (a window due beyond the furthest walk it could take isn't near: none of its tasks are)
            if (!open && dueAt(c, w, done) - field.max * perCell - params.GIG_EARLY > now && !w.tasks.some(t => t.id === chosen)) continue;
            for (const t of w.tasks) {
                if (open ? !steps.has(t) && !(!w.goals.length && readyFor(W, doer, t)) : !readyFor(W, doer, t)) continue;
                const place = placeFor(game, e, t, field);
                if (!place) continue;
                const walk = place.cells * perCell, due = dueAt(c, w, done);
                if (w.to - now <= (placing ? 0 : walk) || (due !== undefined && due - walk - params.GIG_EARLY > now && t.id !== chosen)) continue;
                out.push({ task: t, window: w, container: c, at: place.station.id, cells: place.cells, walk, due,
                           score: (w.to - now) / weight, line: w.kind === 'attend', rank: rank(t.station) });
            }
        }
    }
    return out.sort((a, b) => a.score - b.score || b.line - a.line || a.rank - b.rank || a.cells - b.cells);
}

// Whether option `a` is better than `b` enough to pre-empt it: its window ends sooner, or as soon
// and it's a line
function preempts(a, b) { return a.score < b.score || (a.score === b.score && a.line && !b.line); }

// The brain chooses (once a game minute: NPCSystem): the best of its list (npcOptions), unless the
// task it chose is still listed and nothing pre-empts it. Leaving a run lands its work, as walking
// off does, and the run resumes later. A choice not yet started (no run) moves to a free station
// if someone else has taken the one it chose. Nothing listed, nothing chosen: the stand-in
// schedule has it. Its choice is NPCState.task ({ id, container, at }), saved
function chooseTask(game, e, placing = false) {
    const live = e.npcState, options = npcOptions(game, e, placing), best = options[0] || null;
    const cur = live.task && options.find(o => o.task.id === live.task.id && o.container.id === live.task.container);
    const pick = cur && !(best && preempts(best, cur)) ? cur : best;
    if (!pick) { live.task = null; return null; }
    const running = e.runs.list.some(r => r.task === pick.task.id);
    const at = pick === cur && (running || !stationTaken(game, game.stationMap[live.task.at], e)) ? live.task.at : pick.at;
    live.task = { id: pick.task.id, container: pick.container.id, at };
    return pick;
}
