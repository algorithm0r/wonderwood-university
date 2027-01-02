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
//   lecturer also proctors its exams and its final (DEVPLAN item 75), which is presence (DEVPLAN
//   item 88; design/job-shape.md §4.2): a child on a post shift's shape (proctorOf), in the
//   Lecture Hall, its desk the lectern, where he preps; he says the exam's line
//   (its rules' LINES) while he's there. Nobody judges either yet (what a no-show does to the
//   class is a later need).
// - `staffs:<post>`: a standing job (params.POSTS; postOf), a job with fixed weekly hours and no
//   draw. Its shifts are children on shiftOf's pattern, one for each working block of a day: the
//   line from LINE_EARLY, then the shift, which is presence (DEVPLAN item 88; design/job-shape.md
//   §1): no task, its minutes counted while its holder stands in its room (`present:<shift>`) and,
//   once all but GRACE are in, `worked:<shift>`; judged at its end into its employer's favor
//   (PostSystem), unseen for now. With nothing to do, the holder waits at its desk (NPCSystem).
//   While someone on a shift of it is in the room the post is open (postOpen): its shop serves and
//   the stations it opens work. A job's shifts can be presence of a post too (the aide's of the CS
//   Lab: entities/job.js), so whoever's on, Sam or the aide, is its server (serverNow). A post isn't
//   `hired:`, so the café keeper never enters the café job's weekly draw (workersOf reads
//   `hired:cafe`). Only the shifts of yesterday, today and tomorrow are built (game.posts is
//   rebuilt each day: syncCourses).

// The weeks of the quarter a course runs in: its active weeks
const activeWeeks = quarter => quarter.weekTypes.map((t, i) => t === 'active' ? i + 1 : 0).filter(Boolean);

// The holders of an event's kind (`|<prefix><id>`), each with its id and when it came true
function holdersOf(world, prefix) {
    return eventsFound(world.events, `|${prefix}`, () => {
        const out = [];
        for (const [key, at] of world.events) {
            const bar = key.indexOf('|'), ev = key.slice(bar + 1);
            if (ev.startsWith(prefix)) out.push({ who: key.slice(0, bar), id: ev.slice(prefix.length), at });
        }
        return out;
    }).map(h => ({ ...h }));
}

// ── Teaching ─────────────────────────────────────────────────────────────────

// `who`'s teaching of a course, as held from `at` (their `teaches:` event): its sessions after then,
// and a pilot course's exams and final, proctored
function teachingOf(game, who, course, at) {
    const code = courseCode(course.label), lead = params.GIG_EARLY, P = course.rules, windows = [];
    // a session at the board, from `from` to `to`: its line, then the task there (`label`), which
    // makes `made` and, for a lecture, `taught:`; `says`, the instructor's line while at it
    const atBoard = (key, week, day, from, to, label, made, says) => {
        if (to <= at) return;
        const steps = Math.floor((to - from) / params.CORE.STATIONS[course.board].step);
        const line = new NetTask({ id: `${key}-board-line`, label: `Be at the board by ${clockText(from)}`, station: course.board,
            difficulty: 0, quality: { min: 0, target: 0, max: 0 }, produces: [{ event: `arrived:${key}` }] });
        const task = new NetTask({ id: `${key}-${label.toLowerCase()}`, label: `${label} ${code}`, station: course.board, difficulty: 0,
            quality: { min: 0, target: steps, max: steps },
            produces: [{ item: `${made}:${key}`, resume: true }, ...(made === 'lectured' ? [{ event: `taught:${key}` }] : [])] });
        if (says) task.says = says;
        windows.push({ kind: 'attend', key, week, day, from: from - lead, to: from, goals: [], tasks: [line] });
        windows.push({ kind: 'lecture', key, week, day, from, to, goals: [], tasks: [task] });
    };
    const sat = [];
    for (const week of activeWeeks(game.quarter)) for (const s of course.sessions) {
        const key = sessionKey(course, week, s.dayOfWeek), from = sessionStart(week, s);
        if (s.type === 'class') atBoard(key, week, s.dayOfWeek, from, from + s.duration, 'Lecture', 'lectured');
        else if (course.pilot && P.PROCTOR_AT && from + P.EXAM_MIN > at) sat.push(proctorOf(game, who, course, key, from, from + P.EXAM_MIN, P.LINES.exam));
    }
    const final = course.pilot && P.PROCTOR_AT && pilotFinal(course, game.quarter);
    if (final && final.to > at) sat.push(proctorOf(game, who, course, final.key, final.from, final.to, P.LINES.final));
    windows.sort((a, b) => a.from - b.from);
    const c = new Container({ id: `teach-${course.id}`, label: `Teach ${code}`, holder: who,
        windows: windows.length ? windows : [{ from: 0, to: 0, goals: [], tasks: [] }] });
    c.course = course;
    c.kind = 'job';
    for (const p of sat) c.add(p);
    return c;
}

// Proctoring an exam (`key`, from `from` to `to`): presence on a post shift's shape (postShiftOf),
// its line from GIG_EARLY to be at the lectern by its start, then the window, its room the
// building the lectern stands in, its desk the lectern, where he preps (entities/prep.js) and
// waits with nothing to do; `says`, his line while he's in the room in it (TEACH_SAYS). Nobody
// judges it, so its minutes are counted (`present:`) but nothing comes of them yet
function proctorOf(game, who, course, key, from, to, says) {
    const at = course.rules.PROCTOR_AT, desk = game.stationMap ? deskStation(game, at) : null, room = desk && buildingOf(game, desk.id);
    const line = new NetTask({ id: `${key}-proctor-line`, label: `Be at the lectern by ${clockText(from)}`, station: at, difficulty: 0,
        quality: { min: 0, target: 0, max: 0 }, produces: [{ event: `arrived:${key}` }] });
    if (desk) line.at = desk.id;
    const c = new Container({ id: `${key}-proctor`, label: `Proctor ${courseCode(course.label)} — ${clockText(from)}`, holder: who, windows: [
        { kind: 'attend', key, from: from - params.GIG_EARLY, to: from, goals: [], tasks: [line] },
        { kind: 'shift', key, from, to, goals: [], tasks: [] }] });
    c.kind = 'job';
    c.shift = { key, from, to, day: dayOfMinute(from), desk: at, room: room ? room.name : null, minutes: to - from };
    c.says = says;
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

// What a lecturer says (saysOf), anyone's: at the board, the task's line, else their lecture line
// (npc.lectureText); proctoring, in the room, the exam's line; tutoring you, the kind's line
const proctoring = (game, e) => { const s = presenceOf(game, e.agent.name); return s && s.says && inRoomNow(game, e.agent.name, s.shift.room) ? s : null; };
const TEACH_SAYS = [
    { when: (game, e) => { const t = teachingTask(game, e); return !!t && !!(t.says || e.npc.lectureText); },
      line: (game, e) => teachingTask(game, e).says || e.npc.lectureText },
    { when: (game, e) => !!proctoring(game, e), line: (game, e) => proctoring(game, e).says },
    { when: (game, e) => !!tutoringBy(game, e), line: (game, e) => tutoringBy(game, e).says },
];

// ── Standing jobs ────────────────────────────────────────────────────────────

// Who holds a post (`staffs:<post>`), or null
const keeperOf = (world, post) => (holdersOf(world, 'staffs:').find(h => h.id === post) || {}).who || null;

// The map station a desk names (params.POSTS): the station of that id, else the first of that type
const deskStation = (game, desk) => game.stationMap[desk] || Object.values(game.stationMap).find(s => s.type === desk) || null;

// A post's working blocks on an absolute day, for its holder (`hours`, their work hours: npc.
// workHours, the post's own `hours` if it has them): [{ day, from, to, desk, place }] (absolute
// minutes), first first. Its `within` parts on their weekdays cut the day's hours where they fall,
// with their `gap` for the walk either side. A course's office hours (its `course`) have none on
// the day of that course's own final in the `quarter` (the lead, 12-29: tutoring just after it is no use)
function postBlocks(post, hours, day, quarter) {
    const P = params.POSTS[post], base = dayStart(day), weekday = (day - 1) % 7 + 1;
    const final = P.course && quarter && pilotFinal(COURSE_FILES[P.course], quarter);
    if (final && dayOfMinute(final.from) === day) return [];
    const week = P.hours || (hours ? [{ days: [1, 2, 3, 4, 5, 6, 7], from: hours.arrive, to: hours.depart }] : []);
    let blocks = week.filter(h => h.days.includes(weekday)).map(h => ({ from: h.from, to: h.to, desk: P.desk, place: P.place }));
    for (const x of (P.within || []).filter(x => x.days.includes(weekday))) blocks = blocks.flatMap(b => {
        if (x.to <= b.from || x.from >= b.to) return [b];
        const gap = x.gap || 0;
        return [{ ...b, to: x.from - gap }, { from: Math.max(b.from, x.from), to: Math.min(b.to, x.to), desk: x.desk, place: x.place },
                { ...b, from: x.to + gap }].filter(y => y.to > y.from);
    });
    return blocks.map(b => ({ ...b, day, from: base + b.from, to: base + b.to }));
}

// A shift of a post (a block of postBlocks), as a child container on the café shift's pattern
// (shiftOf): its line from LINE_EARLY, at its desk, then the shift, which is presence
// (design/job-shape.md §1.1): no task, a window with its `room` (the building its desk stands in),
// whose minutes PostSystem counts while its holder is in the room (`present:<shift>`, an item), and
// once all but GRACE are in, `worked:<shift>`; judged at its end by the post's employer: worked,
// cut short (`partly`) or missed
function postShiftOf(game, who, post, b) {
    const P = params.POSTS[post], J = JOB_TERMS, key = `post-${post}-${b.day}-${b.from - dayStart(b.day)}`;
    const desk = deskStation(game, b.desk), room = desk && buildingOf(game, desk.id);
    const line = new NetTask({ id: `${key}-line`, label: `Be at ${b.place} by ${clockText(b.from)}`, station: desk.type, difficulty: 0,
        quality: { min: 0, target: 0, max: 0 }, produces: [{ event: `arrived:${key}` }] });
    if (game.stationMap[b.desk]) line.at = b.desk;
    line.presence = true;           // (being there uses nothing: a fault on its desk doesn't close it, stationOpen)
    const c = new Container({ id: key, label: `${P.label} — ${shiftText(b)}`, holder: who, windows: [
        { kind: 'attend', key, from: b.from - J.LINE_EARLY, to: b.from, goals: [], tasks: [line] },
        { kind: 'shift', key, day: b.day, from: b.from, to: b.to,
          goals: [{ event: `worked:${key}`, partly: { item: `present:${key}` } }], tasks: [] }],
        stakeholders: [{ agent: P.employer, weight: J.SHIFT_WEIGHT }] });
    c.kind = 'job';
    c.shift = { ...b, key, post, room: room ? room.name : null, minutes: b.to - b.from };
    return c;
}

// A post's own work (its `work`: Travis's thesis), a project with no deadline: a task at each of
// its stations, making one piece of work in progress that's never done (it resumes, up to OWN_MAX)
function postWorkOf(who, post) {
    const P = params.POSTS[post], max = params.PRESENCE.OWN_MAX;
    const tasks = P.work.map(w => new NetTask({ id: `${post}-work-${w.station}`, label: w.label, station: w.station, difficulty: 0,
        quality: { min: 0, target: max, max }, produces: [{ item: `work:${post}`, resume: true }] }));
    const c = new Container({ id: `${post}-work`, label: P.label, holder: who, deadline: Number.MAX_SAFE_INTEGER, tasks });
    c.kind = 'job';
    return c;
}

// `who`'s post: a container with no windows of its own, its shifts of yesterday, today and
// tomorrow its children (a closed one is left out by whoever lists it), and its own work if it has
// any. Its hours are its own, else its holder's work hours, every day
function postOf(game, who, post) {
    const W = game.world, e = game.people.find(x => x.agent.name === who);
    const c = new Container({ id: `post-${post}`, label: params.POSTS[post].label, holder: who, windows: [] });
    c.kind = 'job';
    c.post = post;
    const hours = e && e.npc && e.npc.workHours, today = dayOfMinute(W.now);
    for (let day = Math.max(1, today - 1); day <= today + 1; day++)
        for (const b of postBlocks(post, hours, day, game.quarter)) c.add(postShiftOf(game, who, post, b));
    if (params.POSTS[post].work) c.add(postWorkOf(who, post));
    return c;
}

// Everyone's posts, rebuilt from the world's `staffs:` events
function postsFrom(game) {
    return holdersOf(game.world, 'staffs:').filter(h => params.POSTS[h.id]).map(h => postOf(game, h.who, h.id));
}

// `who`'s presence windows, or everyone's with no `who`: their posts' shifts, their proctoring
// (game.teaching's children), and their jobs' shifts that are presence (the aide's: `presence`),
// each a container with its `shift`
const presenceWindows = (game, who) => [...(game.posts || []), ...(game.teaching || []), ...(game.jobs || [])]
    .filter(c => who === undefined || c.holder === who).flatMap(c => c.children)
    .filter(s => s.shift && (!s.shift.job || s.shift.presence));

// The shift `who` is on now, its window open (presenceWindows), or null
function presenceOf(game, who) {
    const now = game.world.now;
    return presenceWindows(game, who).find(s => now >= s.shift.from && now < s.shift.to) || null;
}

// Whether someone (by name) stands in a building's room now (its floor: game.rooms)
function inRoomNow(game, who, room) {
    const e = game.people.find(x => x.agent.name === who), at = e && roomAt(game.rooms, entityCentre(e).x, entityCentre(e).y);
    return !!at && at.name === room;
}

// Everyone serving a post now (design/lab-aide.md §3, §6.3): whoever is on a shift of it, its
// window open, standing in its room ({ holder, shift }), its keeper's shifts before a job's (Sam
// in his hours, the aide in theirs, never at once; at the café, Dani and you at once). Worked out
// from the shifts and where people stand, never stored
function serversNow(game, post) {
    const now = game.world.now, out = [];
    for (const c of [...(game.posts || []), ...(game.jobs || [])]) for (const s of c.children)
        if (s.shift && s.shift.post === post && now >= s.shift.from && now < s.shift.to && inRoomNow(game, s.holder, s.shift.room)) out.push({ holder: s.holder, shift: s.shift });
    return out;
}

// Who a post's next order goes to (§6.3): of those serving it now, whoever holds fewer orders,
// seen or not; a tie to the one hired for the shift (a job's), not the keeper; or null, nobody on
function serverFor(game, post) {
    const held = who => ordersIn(game.world).filter(o => o.holder === who).length;
    return serversNow(game, post).reduce((a, s) => !a || held(s.holder) < held(a.holder) ||
        held(s.holder) === held(a.holder) && !!s.shift.job && !a.shift.job ? s : a, null);
}

// Who serves a post now, by name (serverFor's), or null
function serverNow(game, post) { const s = serverFor(game, post); return s ? s.holder : null; }

// A post is open while someone on its shift stands in its room (design/job-shape.md §1.2): it has
// a server. It opens the shop its keeper keeps, and the stations it `opens`
function postOpen(game, post) { return serversNow(game, post).length > 0; }

// The post that opens stations in a room (its `opens`, its desk in that building), or null: the
// crowd and the screens follow it
function roomPost(game, name) {
    return Object.keys(params.POSTS).find(p => params.POSTS[p].opens && (buildingOf(game, params.POSTS[p].desk) || {}).name === name) || null;
}

// The post that opens a station's type (its `opens`), or null
const openerOf = type => Object.keys(params.POSTS).find(p => (params.POSTS[p].opens || []).includes(type)) || null;

// Whether a station works now, for `task`: one with a fault on it, only for its fix (and a shift's
// line, which is being there: a broken computer is still the place to be by the start); one a post
// opens, while it's open (the CS Lab's computers while Sam's on); any other, always
function stationOpen(game, station, task = null) {
    const f = station && game.world && faultOn(game.world, station.id);
    if (f && !(task && (task.fixes === f.id || task.presence))) return false;   // a fault: open only to its fix, and to being there (entities/faults.js)
    const post = station && openerOf(station.type);
    return !post || postOpen(game, post);
}

// The next time a post opens, from now: the next shift of it that hasn't ended, its holder's
// within a week or a job's drawn one (the aide's: design/lab-aide.md §3) ({ from, who }: a `from`
// already past means the shift is on and whoever's on it isn't in), or null; `later`, the next to
// begin after now (by its hours, whoever is in)
function postOpensAt(game, post, later = false) {
    const W = game.world, who = keeperOf(W, post), e = who && game.people.find(x => x.agent.name === who);
    if (!e) return null;
    const after = s => later ? s.from > W.now : s.to > W.now;
    let best = null;
    for (let day = dayOfMinute(W.now); day <= dayOfMinute(W.now) + 7 && !best; day++) {
        const next = postBlocks(post, e.npc && e.npc.workHours, day, game.quarter).find(after);
        if (next) best = { from: next.from, who };
    }
    for (const J of allJobs().filter(J => J.POST === post)) for (const w of workersOf(J, W)) {
        const s = shiftsOf(J, W, w).find(after);
        if (s && (!best || s.from < best.from)) best = { from: s.from, who: w };
    }
    return best;
}

// The words a closed post shows (its `words`, CONTENT §3): the station's chip (`chip`), or a work
// list row's note (`row`), its {when} the next shift's start ("Mon 9 AM"), {who} whoever's on it;
// when that's you, the `yours` forms ("your shift"); while that shift has begun and they're not
// yet in, the `due` forms
function closedWords(game, post, form) {
    const next = postOpensAt(game, post), words = params.POSTS[post].words;
    if (!next) return form === 'row' ? 'Closed' : 'Closed.';
    const who = firstName(next.who), due = next.from <= game.world.now, mine = !!game.player && next.who === game.player.agent.name;
    const which = due ? (form === 'row' ? 'dueRow' : 'due') : mine ? (form === 'row' ? 'rowYours' : 'chipYours') : form;
    return fillIn(words[which], { who, when: whenText(next.from).replace(':00', '') });
}
const closedLine = (game, post) => closedWords(game, post, 'chip');
const closedUntil = (game, post) => closedWords(game, post, 'row');

// A post's hours on its notice board (its `board`, its words' `notice`), worked out from its
// weekly hours ("Mon–Thu 9–5, Fri 9–1"), days with the same hours run together
function postNotice(game, post) {
    const P = params.POSTS[post], who = keeperOf(game.world, post), hour = m => ((Math.floor(m / 60) + DAY_START_HOUR - 1) % 12) + 1;
    const days = [2, 3, 4, 5, 6, 7, 1].map(d => ({ d, text: (P.hours || []).filter(h => h.days.includes(d)).map(h => `${hour(h.from)}–${hour(h.to)}`).join(', ') }));
    const runs = [];
    for (const x of days.filter(x => x.text)) {
        const last = runs[runs.length - 1];
        if (last && last.text === x.text && last.to === (x.d + 5) % 7 + 1) last.to = x.d;
        else runs.push({ from: x.d, to: x.d, text: x.text });
    }
    const span = r => r.from === r.to ? DAY_NAMES[r.from - 1] : `${DAY_NAMES[r.from - 1]}–${DAY_NAMES[r.to - 1]}`;
    return [fillIn(P.words.notice, { hours: runs.map(r => `${span(r)} ${r.text}`).join(', '), who: who ? firstName(who) : '' })];
}
