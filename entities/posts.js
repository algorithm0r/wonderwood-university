// What NPCs start the game committed to, beyond courses (DEVPLAN item 65; design/systems-core.md,
// "NPCs"): teaching and standing jobs, each a container built from code and the world like a course
// (entities/courses.js) or the café job (entities/job.js). The authored cast is only the state the
// game starts in (Chris 12-09): these are events loaded on some NPCs when the world is made
// (main.js, `commitments`), and the same builders build for whoever holds the event.
// - `teaches:<course>`: a lecturer's teaching (teachingOf). A window for each of the course's
//   class sessions in the quarter's active weeks, each holding a Lecture task at the classroom
//   board (active, a 10-minute step): its run makes `taught:<session key>` as it starts, the event
//   the CS 101 pilot times its worked examples from (taughtAt), and keeps going to the session's
//   end. Its line (on the café shift's pattern, shiftOf) opens GIG_EARLY before. A pilot course's
//   lecturer also proctors its exams and its final (DEVPLAN item 75), at the board the same way,
//   saying the exam's line (params.PILOT.LINES). Nobody judges it yet (what a no-show does to the
//   class is a later need).
// - `staffs:<post>`: a standing job (params.POSTS; postOf), a job with fixed weekly hours and no
//   draw. Its shifts are children on shiftOf's pattern, one for each working block of a day: the
//   line from LINE_EARLY, then the work, a step of presence each step at its station (the step
//   worked, `posted:<shift>`) and, once all but GRACE_STEPS are in, `worked:<shift>`; judged at its
//   end into its employer's favor (PostSystem), unseen for now. A post isn't `hired:`, so the café
//   keeper never enters the café job's weekly draw (cafeWorkers reads `hired:cafe`). Only the
//   shifts of yesterday, today and tomorrow are built (game.posts is rebuilt each day: syncCourses).

// The weeks of the quarter a course runs in: its active weeks
const activeWeeks = quarter => quarter.weekTypes.map((t, i) => t === 'active' ? i + 1 : 0).filter(Boolean);

// The holders of an event's kind (`|<prefix><id>`), each with its id and when it came true
function holdersOf(world, prefix) {
    const out = [];
    for (const [key, at] of world.events) {
        const bar = key.indexOf('|'), ev = key.slice(bar + 1);
        if (ev.startsWith(prefix)) out.push({ who: key.slice(0, bar), id: ev.slice(prefix.length), at });
    }
    return out;
}

// ── Teaching ─────────────────────────────────────────────────────────────────

// `who`'s teaching of a course, as held from `at` (their `teaches:` event): its sessions after then,
// and a pilot course's exams and final, proctored
function teachingOf(game, who, course, at) {
    const code = courseCode(course.label), lead = params.GIG_EARLY, P = params.PILOT, windows = [];
    // a session at the board, from `from` to `to`: its line, then the task there (`label`), which
    // makes `made` and, for a lecture, `taught:`; `says`, the instructor's line while at it
    const atBoard = (key, week, day, from, to, label, made, says) => {
        if (to <= at) return;
        const steps = Math.floor((to - from) / params.CORE.STATIONS[P.BOARD].step);
        const line = new NetTask({ id: `${key}-board-line`, label: `Be at the board by ${clockText(from)}`, station: P.BOARD,
            difficulty: 0, quality: { min: 0, target: 0, max: 0 }, produces: [{ event: `arrived:${key}` }] });
        const task = new NetTask({ id: `${key}-${label.toLowerCase()}`, label: `${label} ${code}`, station: P.BOARD, difficulty: 0,
            quality: { min: 0, target: steps, max: steps },
            produces: [{ item: `${made}:${key}`, resume: true }, ...(made === 'lectured' ? [{ event: `taught:${key}` }] : [])] });
        if (says) task.says = says;
        windows.push({ kind: 'attend', key, week, day, from: from - lead, to: from, goals: [], tasks: [line] });
        windows.push({ kind: 'lecture', key, week, day, from, to, goals: [], tasks: [task] });
    };
    for (const week of activeWeeks(game.quarter)) for (const s of course.sessions) {
        const key = sessionKey(course, week, s.dayOfWeek), from = sessionStart(week, s);
        if (s.type === 'class') atBoard(key, week, s.dayOfWeek, from, from + s.duration, 'Lecture', 'lectured');
        else if (course.pilot) atBoard(key, week, s.dayOfWeek, from, from + P.EXAM_MIN, 'Proctor', 'proctored', P.LINES.exam);
    }
    const final = course.pilot && pilotFinal(course, game.quarter);
    if (final) atBoard(final.key, final.week, final.day, final.from, final.to, 'Proctor', 'proctored', P.LINES.final);
    windows.sort((a, b) => a.from - b.from);
    const c = new Container({ id: `teach-${course.id}`, label: `Teach ${code}`, holder: who,
        windows: windows.length ? windows : [{ from: 0, to: 0, goals: [], tasks: [] }] });
    c.course = course;
    c.kind = 'job';
    return c;
}

// Everyone's teaching, rebuilt from the world's `teaches:` events
function teachingFrom(game) {
    if (!game.quarter) return [];
    return holdersOf(game.world, 'teaches:').map(h => ({ ...h, course: COURSE_CATALOG.find(c => c.id === h.id) }))
        .filter(h => h.course).map(h => teachingOf(game, h.who, h.course, h.at));
}

// The task an NPC is at of its own teaching (a lecture, or waiting at the board between its worked
// examples; proctoring an exam), or null: the task its brain chose, of a container of
// game.teaching that's its own
function teachingTask(game, e) {
    if (!e.npc || e.npcState.state !== 'at-task' || !e.npcState.task) return null;
    const { id, container } = e.npcState.task;
    const c = (game.teaching || []).find(c => c.holder === e.agent.name && c.id === container);
    return c ? c.windows.flatMap(w => w.tasks).find(t => t.id === id) || null : null;
}

// The tutoring the player is being given by `e` at their office hours: the task of their live
// run there that carries a line (`says`, LINES.tutor by kind), its course's instructor `e`; or null
function tutoringBy(game, e) {
    const me = game.player;
    if (!me || !me.runs || !game.courses) return null;
    for (const rec of me.runs.list) for (const c of game.courses) {
        if (c.holder !== me.agent.name || c.course.instructor !== e.agent.name) continue;
        const t = [c, ...c.children].find(x => x.id === rec.container);
        const task = t && t.windows.flatMap(w => w.tasks).find(x => x.id === rec.task);
        if (task && task.says) return task;
    }
    return null;
}

// What a lecturer says (saysOf), anyone's: at the board, the task's line (an exam's), else their
// lecture line (npc.lectureText); tutoring you, the kind's line
const TEACH_SAYS = [
    { when: (game, e) => { const t = teachingTask(game, e); return !!t && !!(t.says || e.npc.lectureText); },
      line: (game, e) => teachingTask(game, e).says || e.npc.lectureText },
    { when: (game, e) => !!tutoringBy(game, e), line: (game, e) => tutoringBy(game, e).says },
];

// ── Standing jobs ────────────────────────────────────────────────────────────

// Who holds a post (`staffs:<post>`), or null
const keeperOf = (world, post) => (holdersOf(world, 'staffs:').find(h => h.id === post) || {}).who || null;

// A post's working blocks on an absolute day, for its holder (`hours`, their work hours: npc.
// workHours): [{ day, from, to, station, at, place }] (absolute minutes), first first. Its
// `within` parts on their weekdays cut the day's hours where they fall
function postBlocks(post, hours, day) {
    const P = params.POSTS[post], base = dayStart(day), weekday = (day - 1) % 7 + 1;
    let blocks = [{ from: hours.arrive, to: hours.depart, station: P.station, at: P.at, place: P.place }];
    for (const x of (P.within || []).filter(x => x.days.includes(weekday))) blocks = blocks.flatMap(b => {
        if (x.to <= b.from || x.from >= b.to) return [b];
        return [{ ...b, to: x.from }, { from: Math.max(b.from, x.from), to: Math.min(b.to, x.to), station: x.station, at: x.at, place: x.place },
                { ...b, from: x.to }].filter(y => y.to > y.from);
    });
    return blocks.map(b => ({ ...b, day, from: base + b.from, to: base + b.to }));
}

// A shift of a post (a block of postBlocks), as a child container on the café shift's pattern
// (shiftOf): its line from LINE_EARLY, then the work, judged by the post's employer at its end.
// A task with an `at` is worked only at that map station (a shop's keeper side)
function postShiftOf(who, post, b) {
    const P = params.POSTS[post], J = params.JOB, key = `post-${post}-${b.day}-${b.from - dayStart(b.day)}`;
    const steps = Math.floor((b.to - b.from) / params.CORE.STATIONS[b.station].step);
    const work = new NetTask({ id: key, label: P.label, station: b.station, difficulty: 0,
        quality: { min: Math.max(0, steps - J.GRACE_STEPS), target: steps, max: steps },
        produces: [{ item: `posted:${key}`, resume: true }, { event: `worked:${key}` }] });
    const line = new NetTask({ id: `${key}-line`, label: `Be at ${b.place} by ${clockText(b.from)}`, station: b.station, difficulty: 0,
        quality: { min: 0, target: 0, max: 0 }, produces: [{ event: `arrived:${key}` }] });
    if (b.at) work.at = line.at = b.at;
    const c = new Container({ id: key, label: `${P.label} — ${shiftText(b)}`, holder: who, windows: [
        { kind: 'attend', key, from: b.from - J.LINE_EARLY, to: b.from, goals: [], tasks: [line] },
        { kind: 'shift', key, day: b.day, from: b.from, to: b.to,
          goals: [{ event: `worked:${key}`, partly: { item: `posted:${key}` } }], tasks: [work] }],
        stakeholders: [{ agent: P.employer, weight: J.SHIFT_WEIGHT }] });
    c.kind = 'job';
    c.shift = { ...b, steps };
    return c;
}

// `who`'s post: a container with no windows of its own, its shifts of yesterday, today and
// tomorrow its children (a closed one is left out by whoever lists it). Its hours are its
// holder's work hours, every day
function postOf(game, who, post) {
    const W = game.world, e = game.entities.find(x => x.agent && x.agent.name === who);
    const c = new Container({ id: `post-${post}`, label: params.POSTS[post].label, holder: who, windows: [] });
    c.kind = 'job';
    c.post = post;
    const hours = e && e.npc && e.npc.workHours, today = dayOfMinute(W.now);
    if (hours) for (let day = Math.max(1, today - 1); day <= today + 1; day++)
        for (const b of postBlocks(post, hours, day)) c.add(postShiftOf(who, post, b));
    return c;
}

// Everyone's posts, rebuilt from the world's `staffs:` events
function postsFrom(game) {
    return holdersOf(game.world, 'staffs:').filter(h => params.POSTS[h.id]).map(h => postOf(game, h.who, h.id));
}

// The shop a post opens is open while someone's run at its station is on (DEVPLAN item 65 (i)):
// the keeper working it. A shop with no post is always open
function postOpen(game, post) {
    const at = params.POSTS[post].at;
    return game.entities.some(e => e.runs && e.runs.list.some(r => r.station === at));
}

// The next time a post opens, from now: its keeper's next shift that hasn't ended ({ from, who }),
// or null
function postOpensAt(game, post) {
    const c = (game.posts || []).find(x => x.post === post), W = game.world;
    const next = c && c.children.map(s => s.shift).filter(s => s.to > W.now).sort((a, b) => a.from - b.from)[0];
    return next ? { from: next.from, who: c.holder } : null;
}
