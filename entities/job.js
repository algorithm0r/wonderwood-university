// The café barista job on the core (DEVPLAN item 62a; design/systems-core.md, "The first job: the
// café barista"; params.JOB). A job is a container like a course, held by its worker, and every
// fact of it is an event of the world, so it's rebuilt from code and the world at any time:
// - `hired:cafe` (the first hire; a rehire is `hired:cafe:<day>`), and its end, `quit:cafe:<day>`
//   or `lost:cafe:<day>` (the manager's favor fell below JOB.FLOOR): you hold the job from your
//   last hire until an end after it;
// - `shift:cafe:<day>`, a shift the manager assigned you on that absolute game day (Sun of week 1
//   is day 1; at most one slot falls on a day, so the day names the slot), made by the weekly draw
//   (assignShifts) or by your hire's own; `dropped:cafe:<day>`, one you dropped; a quit or a lost
//   job drops the shifts it leaves, unjudged;
// - `blocked:cafe:<day>`, a slot you blocked off before its draw, which the draw skips for you;
// - the draw's own, `drawn:cafe:<week>`, held by the manager: the Sunday draw has run.
// The schedule is never a field: the job's windows are built from these events.
// Each shift is a child container judged at its end by the manager (JOB.SHIFT_WEIGHT on the core's
// JUDGE): worked (every step but GRACE_STEPS) ON_TIME, some LATE (its `partly`), none MISSED. Its
// work is a passive task at the café bar, a step of presence each 10 minutes, its product the
// steps worked (`hours:cafe:<day>`), and at the end its pay, JOB.PAY × worked ÷ steps. Before it,
// from LINE_EARLY, its line is up (the work list, tracking and the pointer turn to the bar).

// An absolute game day (1 is Sunday of week 1) and its first minute; a minute's day
const dayStart = day => (day - 1) * params.COURSES.DAY_MINUTES;
const dayOfMinute = m => Math.floor(m / params.COURSES.DAY_MINUTES) + 1;
const weekOfDay = day => Math.floor((day - 1) / 7) + 1;

// The slot that falls on a day, as an absolute window { day, from, to }, or null
function slotOn(day) {
    const s = params.JOB.SLOTS.find(x => x.day === (day - 1) % 7 + 1);
    return s ? { day, from: dayStart(day) + s.from, to: dayStart(day) + s.to } : null;
}

// The slots starting in [from, to) in the weeks shifts run (JOB.WEEKS), first first
function slotsIn(quarter, from, to) {
    const out = [];
    for (let day = dayOfMinute(from); dayStart(day) < to; day++) {
        const s = slotOn(day);
        if (s && s.from >= from && s.from < to && params.JOB.WEEKS.includes(quarter.weekType(weekOfDay(day)))) out.push(s);
    }
    return out;
}

// The weekly draw's minute in a week, and the next one after `now` (strictly)
const drawAt = week => dayStart((week - 1) * 7 + params.JOB.DRAW_AT.day) + params.JOB.DRAW_AT.minute;
const nextDrawAfter = now => { const w = minuteParts(now).week; return drawAt(w) > now ? drawAt(w) : drawAt(w + 1); };

// When the café starts hiring (JOB.HOOK)
const hookAt = () => { const H = params.JOB.HOOK; return dayStart((H.week - 1) * 7 + H.day) + H.minute; };

// The events of the job, by day
const shiftKey   = day => `shift:${params.JOB.ID}:${day}`;
const hoursOf    = day => `hours:${params.JOB.ID}:${day}`;
const workedOf   = day => `worked:${params.JOB.ID}:${day}`;
const HEARD_HIRING = 'heard:cafe-hiring';

// Someone's hires, and the job's ends (a quit, a lost job), as the minutes they came true
const hiresOf = (world, who) => world.eventsOf(who, `hired:${params.JOB.ID}`).map(([, at]) => at);
function endsOf(world, who, kinds = ['quit', 'lost']) {
    return kinds.flatMap(k => world.eventsOf(who, `${k}:${params.JOB.ID}:`)).map(([, at]) => at);
}

// Whether someone holds the job: hired, and no quit or loss since their last hire
function employed(world, who) {
    const hires = hiresOf(world, who);
    if (!hires.length) return false;
    const ends = endsOf(world, who);
    return !ends.length || Math.max(...hires) > Math.max(...ends);
}

// Everyone holding the job (the café's workers: the player, for now; item 65 adds others by their
// holding `hired:cafe`)
function cafeWorkers(world) {
    const key = `|hired:${params.JOB.ID}`, who = [...world.events.keys()].filter(k => k.endsWith(key)).map(k => k.slice(0, -key.length));
    return who.filter(w => employed(world, w));
}

// Someone's live shifts, first first: assigned (`shift:` events), not dropped, and not left by a
// quit or a lost job (one that came after the assignment and before the shift's end): [{ day,
// from, to, at }], `at` when it was assigned
function shiftsOf(world, who) {
    const ends = endsOf(world, who);
    return world.eventsOf(who, `shift:${params.JOB.ID}:`).map(([d, at]) => ({ ...slotOn(Number(d)), at }))
        .filter(s => s.from !== undefined && world.happened(who, `dropped:${params.JOB.ID}:${s.day}`) === undefined &&
                     !ends.some(e => e >= s.at && e < s.to))
        .sort((a, b) => a.from - b.from);
}

// Whether a slot's day is blocked off by someone
function blockedBy(world, who, day) { return world.happened(who, `blocked:${params.JOB.ID}:${day}`) !== undefined; }

// How many of `workers` are on a day's slot
function slotStaff(world, workers, day) {
    return workers.filter(w => shiftsOf(world, w).some(s => s.day === day)).length;
}

// A worker's count for a period: drawn uniformly from JOB.SHIFTS, capped by the slots open to them
function shiftCount(dice, open) {
    return Math.min(open, drawIn(dice, params.JOB.SHIFTS[0], params.JOB.SHIFTS[1]));
}

// A shift's pay for its steps worked: JOB.PAY × worked ÷ steps, rounded down
function shiftPay(worked, steps) {
    return Math.floor(params.JOB.PAY * worked / steps);
}

// "Tue 4:00–8:00 PM" (or, `short`, "Tue 4–8 PM"; "Sat 8 AM–12 PM")
function shiftText(s, short = false) {
    const t = m => { const x = clockText(m); return short ? x.replace(':00', '') : x; };
    const a = t(s.from), b = t(s.to), [ah, ap] = a.split(' '), [, bp] = b.split(' ');
    return `${DAY_NAMES[(s.day - 1) % 7]} ${ap === bp ? ah : a}–${b}`;
}

// A list in words: "a", "a and b", "a, b and c"
const inWords = list => list.length <= 1 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;

// ── The draw ──────────────────────────────────────────────────────────────────

// The manager's draw for [from, to): each worker (`workers`, by default everyone holding the job),
// in an order shuffled by `dice` (the game's, saved), is dealt their count for the period, drawn
// uniformly from JOB.SHIFTS and capped by the slots open to them (in the weeks shifts run, not
// started by now, not blocked by them, not full: SLOT_STAFF workers already on it), that many
// distinct slots drawn from those, each a `shift:` event of theirs. Returns { who: [slot] }
function assignShifts(world, dice, from, to, quarter, workers = cafeWorkers(world)) {
    const J = params.JOB, slots = slotsIn(quarter, from, to).filter(s => s.from > world.now), out = {};
    const order = [...workers];
    for (let i = order.length - 1; i > 0; i--) { const j = dice() % (i + 1); [order[i], order[j]] = [order[j], order[i]]; }
    const everyone = [...new Set([...cafeWorkers(world), ...order])];
    for (const who of order) {
        const open = slots.filter(s => !blockedBy(world, who, s.day) && slotStaff(world, everyone, s.day) < J.SLOT_STAFF);
        const count = shiftCount(dice, open.length);
        const pool = [...open], got = [];
        for (let n = 0; n < count && pool.length; n++) got.push(pool.splice(dice() % pool.length, 1)[0]);
        got.sort((a, b) => a.from - b.from);
        for (const s of got) world.happen(who, shiftKey(s.day));
        out[who] = got;
    }
    return out;
}

// The notice a draw posts for a worker: their shifts in it
function scheduleNotice(slots) {
    return slots.length ? `Café schedule's up: you're on ${inWords(slots.map(s => shiftText(s, true)))}.`
                        : "Café schedule's up: no shifts for you this week.";
}

// ── At the counter: asking, blocking, dropping, quitting ──────────────────────
// Each returns { ok, why } (why it's refused, or what it did), changing the world only when ok

// Whether you may ask about shifts: you've heard the café is hiring, don't hold the job, are in
// the manager's favor (at or above the floor), and if you quit, the weekly draw has come since
function canAsk(world, who) {
    const J = params.JOB;
    if (world.happened(who, HEARD_HIRING) === undefined) return { ok: false, why: "The café isn't hiring that you know of" };
    if (employed(world, who)) return { ok: false, why: 'You already work here' };
    if (world.favorOf(J.MANAGER, who) < J.FLOOR) return { ok: false, why: `${J.MANAGER.split(' ')[0]} won't take you back` };
    const quits = world.eventsOf(who, `quit:${J.ID}:`).map(([, at]) => at);
    if (quits.length && world.now < nextDrawAfter(Math.max(...quits))) return { ok: false, why: 'Not before the next schedule' };
    return { ok: true };
}

// "Ask about shifts": you're hired (`hired:cafe`, or `hired:cafe:<day>` on a rehire), and the
// manager draws your shifts for what's left of the period at once (not blockable: blocking starts
// with the next period). Returns { ok, slots }
function askAboutShifts(game, who) {
    const W = game.world, J = params.JOB, can = canAsk(W, who);
    if (!can.ok) return can;
    const first = !hiresOf(W, who).length;
    W.happen(who, first ? `hired:${J.ID}` : `hired:${J.ID}:${dayOfMinute(W.now)}`);
    if (first && J.START_FAVOR) W.shiftFavor(J.MANAGER, who, J.START_FAVOR);
    const slots = assignShifts(W, game.dice, W.now, nextDrawAfter(W.now), game.quarter, [who])[who] || [];
    return { ok: true, slots };
}

// The slots of the coming period (the next draw's: Monday to Sunday after it) you may block, with
// whether each is blocked
function blockable(game, who) {
    const D = nextDrawAfter(game.world.now);
    return slotsIn(game.quarter, D, D + 7 * params.COURSES.DAY_MINUTES).map(s => ({ ...s, blocked: blockedBy(game.world, who, s.day) }));
}

// Blocking off a slot before its draw (`blocked:cafe:<day>`), for BLOCK_FAVOR with the manager: only
// while you hold the job, only the coming period's slots (after a slot's draw a block would be a
// drop), at most BLOCK_MAX a period
function blockShift(game, who, day) {
    const W = game.world, J = params.JOB, open = blockable(game, who);
    if (!employed(W, who)) return { ok: false, why: "You don't work here" };
    const s = open.find(x => x.day === day);
    if (!s) return { ok: false, why: "That shift's schedule is already up" };
    if (s.blocked) return { ok: false, why: 'Already blocked off' };
    if (open.filter(x => x.blocked).length >= J.BLOCK_MAX) return { ok: false, why: `At most ${J.BLOCK_MAX} a week` };
    W.happen(who, `blocked:${J.ID}:${day}`);
    W.shiftFavor(J.MANAGER, who, J.BLOCK_FAVOR);
    return { ok: true };
}

// Dropping an assigned shift before it starts (`dropped:cafe:<day>`): gone, unpaid and unjudged,
// for DROP_FAVOR with the manager
function dropShift(game, who, day) {
    const W = game.world, J = params.JOB, s = shiftsOf(W, who).find(x => x.day === day);
    if (!s) return { ok: false, why: "You're not on that shift" };
    if (W.now >= s.from) return { ok: false, why: "It's already started" };
    W.happen(who, `dropped:${J.ID}:${day}`);
    W.shiftFavor(J.MANAGER, who, J.DROP_FAVOR);
    return { ok: true };
}

// Quitting (`quit:cafe:<day>`): the job ends and its shifts left are dropped unjudged, for
// QUIT_FAVOR with the manager; you may ask again from the next weekly draw on
function quitJob(game, who) {
    const W = game.world, J = params.JOB;
    if (!employed(W, who)) return { ok: false, why: "You don't work here" };
    W.happen(who, `quit:${J.ID}:${dayOfMinute(W.now)}`);
    W.shiftFavor(J.MANAGER, who, J.QUIT_FAVOR);
    return { ok: true };
}

// ── The containers ────────────────────────────────────────────────────────────

// A shift of `who`'s as a child container: its line (from LINE_EARLY before: being at the bar,
// its pointer and tracking, as a lecture's attending line), then the shift itself, judged by the
// manager when it ends. Its work is a passive task at the café bar: each step there is a step
// worked (`hours:`), and the worked event once all but GRACE_STEPS are (its min; its target the
// whole shift). It lists ahead (the work
// list shows it from its assignment)
function shiftOf(who, s) {
    const J = params.JOB, steps = Math.floor((s.to - s.from) / params.CORE.STATIONS[J.STATION].step), key = `${J.ID}-${s.day}`;
    const label = 'Work the café bar';
    const work = new NetTask({ id: `shift-${key}`, label, station: J.STATION, difficulty: 0,
        quality: { min: Math.max(0, steps - J.GRACE_STEPS), target: steps, max: steps },
        produces: [{ item: hoursOf(s.day), resume: true }, { event: workedOf(s.day) }] });
    const line = new NetTask({ id: `shift-${key}-line`, label: `Be at the café bar by ${clockText(s.from)}`, station: J.STATION, difficulty: 0,
        quality: { min: 0, target: 0, max: 0 }, produces: [{ event: `arrived:${J.ID}:${s.day}` }] });
    const c = new Container({ id: `shift-${key}`, label: `Café shift — ${shiftText(s)}`, holder: who, windows: [
        { kind: 'attend', key, from: s.from - J.LINE_EARLY, to: s.from, goals: [], tasks: [line] },
        { kind: 'shift', key, day: s.day, from: s.from, to: s.to,
          goals: [{ event: workedOf(s.day), partly: { item: hoursOf(s.day) } }], tasks: [work] }],
        stakeholders: [{ agent: J.MANAGER, weight: J.SHIFT_WEIGHT }] });
    c.ahead = true;
    c.shift = { ...s, steps };
    c.header = world => world.now < s.from - J.LINE_EARLY ? `the café bar, starts ${whenText(s.from)}`
                      : world.now < s.from ? `Café shift at ${clockText(s.from)} — the café bar`
                      : `the café bar, until ${clockText(s.to)}`;
    return c;
}

// Someone's job: a container with no windows of its own, its shifts its children (one for each
// live shift); nobody judges it whole
function jobOf(who, world) {
    const J = params.JOB, job = new Container({ id: `job-${J.ID}`, label: J.LABEL, holder: who, windows: [] });
    for (const s of shiftsOf(world, who)) job.add(shiftOf(who, s)).kind = 'job';
    job.job = J.ID;
    job.kind = 'job';   // the brain works it (params.NPC.WEIGHT)
    return job;
}

// Everyone's jobs, rebuilt from the world: one for each agent ever hired
function jobsFrom(game) {
    const key = `|hired:${params.JOB.ID}`;
    return [...game.world.events.keys()].filter(k => k.endsWith(key)).map(k => jobOf(k.slice(0, -key.length), game.world));
}

// The café's rows of the lines by state (saysOf): the manager, over her own line, says the café's
// hiring, from the hook, while the player doesn't hold the job
const JOB_SAYS = [
    { who: params.JOB.MANAGER, when: game => game.world.now >= hookAt() && !employed(game.world, game.player.agent.name),
      line: params.JOB.HOOK_LINE },
];

// What a bulletin board says: the café's, its help-wanted notice from the hook; the dorm lobby's,
// the study group's sheet while it's up (sheetLines); else its flyers
function noticeLines(game, station) {
    const J = params.JOB;
    if (station.id === J.BOARD && game.world && game.world.now >= hookAt()) return J.NOTICE;
    return (game.world && sheetLines(game.world, station)) || ['Flyers: a lost cat, a poetry night, a bike for sale.'];
}
