// Jobs on the core (DEVPLAN items 62a and 73; design/systems-core.md, "The first job: the café
// barista"; design/lab-aide.md, the CS Lab aide; params.JOBS, an entry J for each, `<job>` its ID).
// A job is a container like a course, held by its worker, and every fact of it is an event of the
// world, so it's rebuilt from code and the world at any time:
// - `hired:<job>` (the first hire; a rehire is `hired:<job>:<day>`), and its end, `quit:<job>:<day>`
//   or `lost:<job>:<day>` (the manager's favor fell below J.FLOOR): you hold the job from your
//   last hire until an end after it;
// - `shift:<job>:<day>`, a shift the manager assigned you on that absolute game day (Sun of week 1
//   is day 1; at most one slot falls on a day, so the day names the slot), made by the weekly draw
//   (assignShifts) or by your hire's own; `dropped:<job>:<day>`, one you dropped (only those
//   assigned before it: a night of friends taken back and then turned up to is assigned again,
//   `shift:<job>:<day>:came`, entities/nights.js); a quit or a lost job drops the shifts it
//   leaves, unjudged;
// - `blocked:<job>:<day>`, a slot you blocked off before its draw, which the draw skips for you;
// - the draw's own, `drawn:<job>:<week>`, held by the manager: the Sunday draw has run.
// The schedule is never a field: the job's windows are built from these events. The draw skips a
// slot you can't keep (keepable: design/lab-aide.md §1), so two jobs and a course never book you
// twice.
// Each shift is a child container judged at its end by the manager (J.SHIFT_WEIGHT on the core's
// JUDGE): worked ON_TIME, some LATE (its `partly`), none MISSED; and paid J.PAY × the part worked.
// A shift is presence of the job's post (J.POST; entities/posts.js): PostSystem counts its minutes
// in the room (`present:<job>:<day>`), it's worked with all but PRESENCE.GRACE, and the post is
// open while they're in it (the lab; the café beside Dani). Its work is the post's orders. Before
// it, from LINE_EARLY, its line is up (the work list, tracking and the pointer turn to where it's
// worked).

// An absolute game day (1 is Sunday of week 1) and its first minute; a minute's day
const dayStart = day => (day - 1) * params.COURSES.DAY_MINUTES;
const dayOfMinute = m => Math.floor(m / params.COURSES.DAY_MINUTES) + 1;
const weekOfDay = day => Math.floor((day - 1) / 7) + 1;

// Every job's entry, the order they're listed in (the café's first)
const allJobs = () => Object.values(params.JOBS);

// The slot of a job that falls on a day, as an absolute window { day, from, to }, or null
function slotOn(J, day) {
    const s = J.SLOTS.find(x => x.day === (day - 1) % 7 + 1);
    return s ? { day, from: dayStart(day) + s.from, to: dayStart(day) + s.to } : null;
}

// A job's slots starting in [from, to) in the weeks its shifts run (J.WEEKS), first first
function slotsIn(J, quarter, from, to) {
    const out = [];
    for (let day = dayOfMinute(from); dayStart(day) < to; day++) {
        const s = slotOn(J, day);
        if (s && s.from >= from && s.from < to && J.WEEKS.includes(quarter.weekType(weekOfDay(day)))) out.push(s);
    }
    return out;
}

// A job's weekly draw's minute in a week, and the next one after `now` (strictly)
const drawAt = (J, week) => dayStart((week - 1) * 7 + J.DRAW_AT.day) + J.DRAW_AT.minute;
const nextDrawAfter = (J, now) => { const w = minuteParts(now).week; return drawAt(J, w) > now ? drawAt(J, w) : drawAt(J, w + 1); };

// When a job starts hiring (J.HOOK), or the start of the game for one with no hook (the aide's,
// posted from Day 1)
const hookAt = J => { const H = J.HOOK; return H ? dayStart((H.week - 1) * 7 + H.day) + H.minute : 0; };

// The events of a job, by day
const shiftKey = (J, day) => `shift:${J.ID}:${day}`;
const workedOf = (J, day) => `worked:${J.ID}:${day}`;
const heardOf  = J => `heard:${J.ID}-hiring`;

// Someone's hires of a job, and its ends (a quit, a lost job), as the minutes they came true
const hiresOf = (J, world, who) => world.eventsOf(who, `hired:${J.ID}`).map(([, at]) => at);
function endsOf(J, world, who, kinds = ['quit', 'lost']) {
    return kinds.flatMap(k => world.eventsOf(who, `${k}:${J.ID}:`)).map(([, at]) => at);
}

// Whether someone holds a job: hired, and no quit or loss since their last hire
function employed(J, world, who) {
    const hires = hiresOf(J, world, who);
    if (!hires.length) return false;
    const ends = endsOf(J, world, who);
    return !ends.length || Math.max(...hires) > Math.max(...ends);
}

// Everyone ever hired into a job, and everyone holding it now
function everHired(J, world) {
    const key = `|hired:${J.ID}`;
    return [...world.events.keys()].filter(k => k.endsWith(key)).map(k => k.slice(0, -key.length));
}
// Everyone with a job's container: those ever hired into it, and anyone ever given a shift of it
// (a night of friends, which nobody's hired into: entities/nights.js)
function everOn(J, world) {
    const key = `|shift:${J.ID}:`;
    return [...new Set([...everHired(J, world), ...[...world.events.keys()].filter(k => k.includes(key)).map(k => k.slice(0, k.indexOf('|')))])];
}
const workersOf = (J, world) => everHired(J, world).filter(w => employed(J, world, w));

// Someone's live shifts of a job, first first: assigned (`shift:` events: its day, and after it
// anything else, a night's `:came`), not dropped since, and not left by a quit or a lost job (one
// that came after the assignment and before the shift's end): [{ day, from, to, at }], `at` when it
// was assigned
function shiftsOf(J, world, who) {
    const ends = endsOf(J, world, who), dropped = s => world.happened(who, `dropped:${J.ID}:${s.day}`);
    return world.eventsOf(who, `shift:${J.ID}:`).map(([d, at]) => ({ ...slotOn(J, parseInt(d, 10)), at }))
        .filter(s => s.from !== undefined && !(dropped(s) >= s.at) && !ends.some(e => e >= s.at && e < s.to))
        .sort((a, b) => a.from - b.from);
}

// Whether a slot's day is blocked off by someone
function blockedBy(J, world, who, day) { return world.happened(who, `blocked:${J.ID}:${day}`) !== undefined; }

// How many of `workers` are on a day's slot
function slotStaff(J, world, workers, day) {
    return workers.filter(w => shiftsOf(J, world, w).some(s => s.day === day)).length;
}

// A worker's count for a period: drawn uniformly from J.SHIFTS, capped by the slots open to them
function shiftCount(J, dice, open) {
    return Math.min(open, drawIn(dice, J.SHIFTS[0], J.SHIFTS[1]));
}

// A shift's pay for the part worked (`worked` of `of`: steps, or minutes present): J.PAY × worked
// ÷ of, rounded down
function shiftPay(J, worked, of) {
    return Math.floor(J.PAY * worked / of);
}

// "Tue 4:00–8:00 PM" (or, `short`, "Tue 4–8 PM"; "Sat 8 AM–12 PM")
function shiftText(s, short = false) {
    const t = m => { const x = clockText(m); return short ? x.replace(':00', '') : x; };
    const a = t(s.from), b = t(s.to), [ah, ap] = a.split(' '), [, bp] = b.split(' ');
    return `${DAY_NAMES[(s.day - 1) % 7]} ${ap === bp ? ah : a}–${b}`;
}

// A list in words: "a", "a and b", "a, b and c"
const inWords = list => list.length <= 1 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;

// ── The skip rule (design/lab-aide.md §1) ─────────────────────────────────────

// Where a window someone holds is worked: its first task's station (the one it's pinned to, else
// the first of its type), else its session's line's (a lecture's, an exam's), else its shift's
// desk; or null
function windowPlace(game, c, w) {
    const t = w.tasks[0] || ((c.windows.find(x => x !== w && x.key !== undefined && x.key === w.key && x.tasks.length) || {}).tasks || [])[0];
    const id = t ? t.at || t.station : c.shift && c.shift.desk;
    return id ? game.stationMap[id] || Object.values(game.stationMap).find(s => s.type === id) || null : null;
}

// The gap two places need between windows (design/job-shape.md §1.1): the walk between them, the
// pathfinder's at an NPC's speed, plus GIG_EARLY, rounded up to WALK_ROUND; unknown places, just
// GIG_EARLY rounded. Cached on the game (the map doesn't move)
function gapBetween(game, a, b) {
    const round = m => Math.ceil((m + params.GIG_EARLY) / params.WALK_ROUND) * params.WALK_ROUND;
    if (!a || !b || !game.walkable) return round(0);
    const key = `${a.id}>${b.id}`, gaps = game.gaps || (game.gaps = new Map());
    if (!gaps.has(key)) gaps.set(key, round(walkMinutes(game, openCellNear(game, a), openCellNear(game, b), params.NPC.SPEED)));
    return gaps.get(key);
}

// The top-left of the walkable cell a station is worked from: its own, else the first open one
// around it (a desk closes its own)
function openCellNear(game, s) {
    const ts = game.currentLevel.tileSize, c = Math.floor(s.x / ts), r = Math.floor(s.y / ts);
    for (const [dc, dr] of [[0, 0], [0, 1], [0, -1], [-1, 0], [1, 0], [-1, 1], [1, 1], [-1, -1], [1, -1]])
        if (game.walkable[r + dr] && game.walkable[r + dr][c + dc]) return { x: (c + dc) * ts, y: (r + dr) * ts };
    return { x: c * ts, y: r * ts };
}

// Whether `who` can keep a slot of a job: no window of a session's kind they hold (a lecture, an
// exam, a shift, a study group's: SESSION_KINDS) overlaps it, or comes closer to it than the walk
// between them needs (gapBetween)
function keepable(game, J, who, s) { return !clashOf(game, J, who, s); }

// The container whose window keeps `who` from a slot of a job (keepable), or null
function clashOf(game, J, who, s) {
    const here = game.stationMap[J.STATION] || null, far = 12 * 60;
    for (const c of containersOf(game, who)) for (const w of c.windows) {
        if (c.shift && c.shift.key === `${J.ID}:${s.day}`) continue;     // (91) the slot itself: the night you said yes to greets you (greet)
        if (!SESSION_KINDS.includes(w.kind) || w.from === undefined || w.to + far < s.from || w.from > s.to + far) continue;
        const gap = gapBetween(game, here, windowPlace(game, c, w));
        if (w.from < s.to + gap && s.from < w.to + gap) return c;
    }
    return null;
}

// ── The draw ──────────────────────────────────────────────────────────────────

// A job's draw for [from, to): each worker (`workers`, by default everyone holding the job), in an
// order shuffled by the game's dice (saved), is dealt their count for the period, drawn uniformly
// from J.SHIFTS and capped by the slots open to them (in the weeks shifts run, not started by now,
// not blocked by them, not full: SLOT_STAFF workers already on it, and one they can keep), that
// many distinct slots drawn from those, each a `shift:` event of theirs. Returns { who: [slot] }
function assignShifts(J, game, from, to, workers = workersOf(J, game.world)) {
    const W = game.world, dice = game.dice, slots = slotsIn(J, game.quarter, from, to).filter(s => s.from > W.now), out = {};
    const order = [...workers];
    for (let i = order.length - 1; i > 0; i--) { const j = dice() % (i + 1); [order[i], order[j]] = [order[j], order[i]]; }
    const everyone = [...new Set([...workersOf(J, W), ...order])];
    for (const who of order) {
        const open = slots.filter(s => !blockedBy(J, W, who, s.day) && slotStaff(J, W, everyone, s.day) < J.SLOT_STAFF && keepable(game, J, who, s));
        const count = shiftCount(J, dice, open.length);
        const pool = [...open], got = [];
        for (let n = 0; n < count && pool.length; n++) got.push(pool.splice(dice() % pool.length, 1)[0]);
        got.sort((a, b) => a.from - b.from);
        for (const s of got) W.happen(who, shiftKey(J, s.day));
        out[who] = got;
    }
    return out;
}

// The notice a draw posts for a worker: their shifts in it
function scheduleNotice(J, slots) {
    return slots.length ? `${J.WORDS.schedule}: you're on ${inWords(slots.map(s => shiftText(s, true)))}.`
                        : `${J.WORDS.schedule}: no shifts for you this week.`;
}

// ── At the counter: asking, blocking, dropping, quitting ──────────────────────
// Each returns { ok, why } (why it's refused, or what it did), changing the world only when ok

// Whether someone passes a job's skill test (J.SKILL, a state test on their skills), if it has one
function passes(J, game, who) {
    if (!J.SKILL) return true;
    const e = game.people.find(x => x.agent.name === who);
    return !!e && game.world.holds(J.SKILL, who, doerOf(e).xp);
}

// Whether you may ask about a job: you've heard it's hiring, don't hold it, pass its skill test,
// are in the manager's favor (at or above the floor), and if you quit, the weekly draw has come
// since
function canAsk(J, game, who) {
    const W = game.world;
    if (W.happened(who, heardOf(J)) === undefined) return { ok: false, why: J.WORDS.notHiring };
    if (employed(J, W, who)) return { ok: false, why: 'You already work here' };
    if (!passes(J, game, who)) return { ok: false, why: J.WORDS.tooEarly };
    if (W.favorOf(J.MANAGER, who) < J.FLOOR) return { ok: false, why: `${firstName(J.MANAGER)} won't take you back` };
    const quits = W.eventsOf(who, `quit:${J.ID}:`).map(([, at]) => at);
    if (quits.length && W.now < nextDrawAfter(J, Math.max(...quits))) return { ok: false, why: 'Not before the next schedule' };
    return { ok: true };
}

// Asking: you're hired (`hired:<job>`, or `hired:<job>:<day>` on a rehire), and the manager draws
// your shifts for what's left of the period at once (not blockable: blocking starts with the next
// period). Returns { ok, slots }
function askAboutShifts(J, game, who) {
    const W = game.world, can = canAsk(J, game, who);
    if (!can.ok) return can;
    const first = !hiresOf(J, W, who).length;
    W.happen(who, first ? `hired:${J.ID}` : `hired:${J.ID}:${dayOfMinute(W.now)}`);
    if (first && J.START_FAVOR) W.shiftFavor(J.MANAGER, who, J.START_FAVOR);
    const slots = assignShifts(J, game, W.now, nextDrawAfter(J, W.now), [who])[who] || [];
    return { ok: true, slots };
}

// The slots of the coming period (the next draw's: Monday to Sunday after it) you may block, with
// whether each is blocked
function blockable(J, game, who) {
    const D = nextDrawAfter(J, game.world.now);
    return slotsIn(J, game.quarter, D, D + 7 * params.COURSES.DAY_MINUTES).map(s => ({ ...s, blocked: blockedBy(J, game.world, who, s.day) }));
}

// Blocking off a slot before its draw (`blocked:<job>:<day>`), for BLOCK_FAVOR with the manager:
// only while you hold the job, only the coming period's slots (after a slot's draw a block would
// be a drop), at most BLOCK_MAX a period
function blockShift(J, game, who, day) {
    const W = game.world, open = blockable(J, game, who);
    if (!employed(J, W, who)) return { ok: false, why: "You don't work here" };
    const s = open.find(x => x.day === day);
    if (!s) return { ok: false, why: "That shift's schedule is already up" };
    if (s.blocked) return { ok: false, why: 'Already blocked off' };
    if (open.filter(x => x.blocked).length >= J.BLOCK_MAX) return { ok: false, why: `At most ${J.BLOCK_MAX} a week` };
    W.happen(who, `blocked:${J.ID}:${day}`);
    W.shiftFavor(J.MANAGER, who, J.BLOCK_FAVOR);
    return { ok: true };
}

// Dropping an assigned shift before it starts (`dropped:<job>:<day>`): gone, unpaid and unjudged,
// for DROP_FAVOR with the manager
function dropShift(J, game, who, day) {
    const W = game.world, s = shiftsOf(J, W, who).find(x => x.day === day);
    if (!s) return { ok: false, why: "You're not on that shift" };
    if (W.now >= s.from) return { ok: false, why: "It's already started" };
    W.happen(who, `dropped:${J.ID}:${day}`);
    return { ok: true, by: W.shiftFavor(J.MANAGER, who, J.DROP_FAVOR) };
}

// Quitting (`quit:<job>:<day>`): the job ends and its shifts left are dropped unjudged, for
// QUIT_FAVOR with the manager; you may ask again from the next weekly draw on
function quitJob(J, game, who) {
    const W = game.world;
    if (!employed(J, W, who)) return { ok: false, why: "You don't work here" };
    W.happen(who, `quit:${J.ID}:${dayOfMinute(W.now)}`);
    W.shiftFavor(J.MANAGER, who, J.QUIT_FAVOR);
    return { ok: true };
}

// ── The containers ────────────────────────────────────────────────────────────

// A shift of `who`'s as a child container, judged by the manager when it ends: presence of its
// job's post (the aide's of the CS Lab: design/lab-aide.md §1; the barista's of the café, §6): its
// line, at its STATION, then the shift, a window of the post (`shift.post`, its `room` the building
// its STATION stands in) whose minutes PostSystem counts while its worker is in the room
// (`present:<job>:<day>`), worked once all but PRESENCE.GRACE are in. Its task ("Keep the lab
// open", "Work the café bar") is there to be seen: it takes nothing to do, and presence is the
// work, with the post's orders. It lists ahead (the work list shows it from its assignment)
function shiftOf(J, game, who, s) {
    const words = J.WORDS, key = `${J.ID}:${s.day}`, id = `shift-${J.ID}-${s.day}`;
    const desk = game.stationMap && deskStation(game, J.STATION), room = desk && buildingOf(game, desk.id);
    const line = new NetTask({ id: `${id}-line`, label: `Be at ${words.place} by ${clockText(s.from)}`, station: J.STATION, difficulty: 0,
        quality: { min: 0, target: 0, max: 0 }, produces: [{ event: `arrived:${key}` }] });
    const keep = new NetTask({ id, label: words.work, station: J.STATION, difficulty: 0, quality: { min: 0, target: 0, max: 0 }, produces: [] });
    // (91) a shift at one station of a type, named by id (the book club's seat, club-near-2), is done
    // there only, as a task pinned to a station is (`at`): stations are found by type (stationsInReach)
    if (desk && desk.id === J.STATION && desk.type !== J.STATION) for (const t of [line, keep]) Object.assign(t, { station: desk.type, at: desk.id });
    const c = new Container({ id, label: `${words.shift} — ${shiftText(s)}`, holder: who, windows: [
        { kind: 'attend', key, from: s.from - J.LINE_EARLY, to: s.from, goals: [], tasks: [line] },
        { kind: 'shift', key, day: s.day, from: s.from, to: s.to,
          goals: [{ event: workedOf(J, s.day), partly: { item: `present:${key}` } }], tasks: [keep] }],
        stakeholders: [{ agent: J.MANAGER, weight: J.SHIFT_WEIGHT }] });
    return shiftLooks(J, c, { ...s, key, job: J.ID, post: J.POST, desk: J.STATION, room: room ? room.name : null,
                              minutes: s.to - s.from, presence: true });
}

// A shift container's own: what it is (`shift`), that it lists ahead, and its work list line
function shiftLooks(J, c, shift) {
    const place = J.WORDS.place, s = shift;
    c.ahead = true;
    c.shift = shift;
    c.header = world => world.now < s.from - J.LINE_EARLY ? `${place}, starts ${whenText(s.from)}`
                      : world.now < s.from ? `${J.WORDS.line || J.WORDS.shift} at ${clockText(s.from)} — ${place}`
                      : `${place}, until ${clockText(s.to)}`;
    return c;
}

// Someone's job: a container with no windows of its own, its shifts its children (one for each
// live shift); nobody judges it whole
function jobOf(J, game, who) {
    const job = new Container({ id: `job-${J.ID}`, label: J.LABEL, holder: who, windows: [] });
    for (const s of shiftsOf(J, game.world, who)) job.add(shiftOf(J, game, who, s)).kind = 'job';
    job.job = J.ID;
    job.kind = 'job';   // the brain works it (params.NPC.WEIGHT)
    return job;
}

// Everyone's jobs, rebuilt from the world: one for each agent ever hired into each, or given a
// shift of it (everOn: a night)
function jobsFrom(game) {
    return allJobs().flatMap(J => everOn(J, game.world).map(who => jobOf(J, game, who)));
}

// ── Hearing of it ─────────────────────────────────────────────────────────────

// Whether a job is hiring `who` now: from its hook, to someone who passes its skill test and
// doesn't hold it
const hiring = (J, game, who) => game.world.now >= hookAt(J) && !employed(J, game.world, who) && passes(J, game, who);

// The manager's hiring line for the player: its one line, else by whether they take the course it
// names (the aide's: "You're in 101, right?")
function hookLine(J, game) {
    if (typeof J.HOOK_LINE === 'string') return J.HOOK_LINE;
    const me = game.player.agent.name, takes = Object.keys(J.HOOK_LINE).find(id => game.courses.some(c => c.holder === me && c.course.id === id));
    return J.HOOK_LINE[takes || 'else'];
}

// The jobs that hire (a HOOK_LINE: a night of friends hires nobody), and the job a line is the
// hiring line of, or null
const hiringJobs = () => allJobs().filter(J => J.HOOK_LINE);
const hookOf = line => hiringJobs().find(J => typeof J.HOOK_LINE === 'string' ? J.HOOK_LINE === line : Object.values(J.HOOK_LINE).includes(line)) || null;

// The jobs posted on a board now (their BOARD, from their hook)
const postedOn = (game, station) => allJobs().filter(J => J.BOARD === station.id && !!game.world && game.world.now >= hookAt(J));

// The jobs' rows of the lines by state (saysOf): each manager, over their own line, says their job
// is hiring while it's hiring the player (hiring)
const JOB_SAYS = hiringJobs().map(J => ({ who: J.MANAGER, when: game => hiring(J, game, game.player.agent.name), line: game => hookLine(J, game) }));

// What a bulletin board says: the jobs posted on it, then a post's hours (the lab's: postNotice);
// the dorm lobby's, the study group's sheet while it's up (sheetLines); else its flyers
function noticeLines(game, station) {
    const jobs = postedOn(game, station).flatMap(J => J.NOTICE);
    const post = Object.keys(params.POSTS).find(p => params.POSTS[p].board === station.id);   // a post's hours (the lab's)
    if (post && game.world) return [...jobs, ...postNotice(game, post)];
    if (jobs.length) return jobs;
    return (game.world && sheetLines(game.world, station)) || ['Flyers: a lost cat, a poetry night, a bike for sale.'];
}
