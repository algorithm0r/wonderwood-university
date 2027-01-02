// Jordan's study group (DEVPLAN item 72; design/systems-core.md, Stations, "Study"; params.GROUP,
// its words CONTENT §4's). When the player first enrols in a course, Jordan enrols in the same one;
// if it has kinds (CS 101's pilot), he runs a study group on it, Thursdays in the library. Every
// fact of it is an event or an item of the world:
// - Jordan's `enrolled:<course>`: his course, a container like yours, which his brain works
//   (DEVPLAN item 65: lectures at a classroom desk, homework, the hand-in, the exams), and, when
//   the group is founded with it, his `joined:<group>` and `founded:<group>`. Whoever holds
//   `founded:` is the group's founder (groupOf): its judge, its sheet's head, its lines; no code
//   below names him;
// - everyone else's `joined:<group>` and `left:<group>` (a second is `joined:<group>:2`, and so on),
//   from the sign-up sheet on the dorm lobby's board: a member while their joins outnumber their
//   leaves. Leaving costs LEAVE_FAVOR with Jordan and drops the sessions left; there's no floor;
// - each session a member holds start to end is a child container on the café shift's pattern
//   (shiftOf): its line, then the session, a passive task at `study-group`, its steps the item
//   `studied:<day>` and, once all but GRACE_STEPS are in, `attended-group:<day>`. Jordan judges it
//   at its end, at WEIGHT on the core's JUDGE (StudyGroupSystem); nobody judges him on his own;
// - at its end, if the member came for a step, the members who came pool their notes
//   (`pooled:<day>`, theirs; poolNotes): on each kind lectured so far, whoever's best is worse gets
//   a copy of the best. Jordan's are what he took down: coming is each member's own choice.
// Jordan's lines by state are GROUP_SAYS's rows (saysOf), the sheet the board's notice (sheetLines).

const groupKey    = course => `study-${course.id}`;
const studiedOf   = day => `studied:${day}`;
const attendedOf  = day => `attended-group:${day}`;
const pooledOf    = day => `pooled:${day}`;

// Whether a course has kinds (its lectures cover them, so notes on them can be pooled): one on the pilot's way
const hasKinds = course => !!course.pilot;

// The course the player's friend (params.FRIEND) took with them and when: { course, at }, or null
function friendCourse(world) {
    const [first] = world.eventsOf(params.FRIEND, 'enrolled:');
    const course = first && COURSE_CATALOG.find(c => c.id === first[0]);
    return course ? { course, at: first[1] } : null;
}

// The group, once founded (its `founded:` event): { id, course, at: its founding, founder }, else null
function groupOf(world) {
    const [f] = holdersOf(world, 'founded:');
    const course = f && COURSE_CATALOG.find(c => groupKey(c) === f.id);
    return course ? { id: f.id, course, at: f.at, founder: f.who } : null;
}

// Whether `e` is the group's founder (its lines are theirs)
const foundsGroup = (game, e) => { const g = groupOf(game.world); return !!g && !!e && !!e.agent && e.agent.name === g.founder; };

// The player's first enrolment brings their friend into the same course, in the same transition
// (made before theirs, so it's their first); if it has kinds, the friend founds the group on it, its
// first member
function enrolWith(world, who, course) {
    const F = params.FRIEND;
    if (world.eventsOf(who, 'enrolled:').length || friendCourse(world)) return;
    world.happen(F, `enrolled:${course.id}`);
    if (hasKinds(course)) { world.happen(F, `joined:${groupKey(course)}`); world.happen(F, `founded:${groupKey(course)}`); }
}

// A weekly time ({ day, from, to }: Sun = 1, minutes of the day) on each of the quarter's active
// weeks, starting after `after`: [{ day (absolute), week, weekday, from, to }], first first
function weeklyAfter(quarter, t, after) {
    const out = [];
    for (let week = 1; week <= quarter.weekTypes.length; week++) {
        if (quarter.weekType(week) !== 'active') continue;
        const day = (week - 1) * 7 + t.day, from = dayStart(day) + t.from;
        if (from > after) out.push({ day, week, weekday: t.day, from, to: dayStart(day) + t.to });
    }
    return out;
}

// The group's sessions: Thursdays from the first after Jordan enrols, in the active weeks
function groupSessions(quarter, group) { return weeklyAfter(quarter, params.GROUP.SESSION, group.at); }


// ── Membership ───────────────────────────────────────────────────────────────

const joinsOf  = (world, who, id) => world.eventsOf(who, `joined:${id}`).map(([, at]) => at);
const leavesOf = (world, who, id) => world.eventsOf(who, `left:${id}`).map(([, at]) => at);

// Whether `who` is a member at minute `m`: their joins by then outnumber their leaves (they alternate)
function memberAt(world, who, id, m = world.now) {
    return joinsOf(world, who, id).filter(t => t <= m).length > leavesOf(world, who, id).filter(t => t <= m).length;
}

// Everyone who has ever signed the group's sheet (held a `joined:`), Jordan first, in the order they first did
function signersOf(world, group) {
    const key = `|joined:${group.id}`;
    return [...new Set([...world.events.keys()].filter(k => k.includes(key)).map(k => k.slice(0, k.indexOf('|'))))];
}

// When the offer and the sheet go up: 6:00 the day after Jordan enrols, and not before OFFER
function offerAt(group) {
    const O = params.GROUP.OFFER;
    return Math.max(dayStart(dayOfMinute(group.at) + 1), dayStart((O.week - 1) * 7 + O.day) + O.minute);
}

// The group whose sheet is up now, or null
function sheetUp(world) {
    const g = groupOf(world);
    return g && world.now >= offerAt(g) ? g : null;
}

// Signing the sheet: `who` must hold the course and not be on it. A toast's text, or null if refused
function joinGroup(world, who) {
    const G = params.GROUP, g = sheetUp(world);
    if (!g || world.happened(who, `enrolled:${g.course.id}`) === undefined || memberAt(world, who, g.id)) return null;
    const n = joinsOf(world, who, g.id).length;
    world.happen(who, n ? `joined:${g.id}:${n + 1}` : `joined:${g.id}`);
    return n ? G.REJOINED : G.JOINED;
}

// Leaving: costs LEAVE_FAVOR with Jordan, and drops the sessions left (sessionsOf), unjudged. A
// run on one of them lands first, as walking off would (they came: cameTo), though they're off
// the sheet at its close. A toast's text, or null if `who` isn't on the sheet
function leaveGroup(game, who) {
    const G = params.GROUP, world = game.world, g = groupOf(world);
    if (!g || !memberAt(world, who, g.id)) return null;
    const e = game.people.find(x => x.agent.name === who && x.runs);
    const ti = game.systems.find(s => s instanceof TaskInteractionSystem);
    if (e && ti) ti.finishWhere(game, e, c => !!c.studyGroup && c.studyGroup.id === g.id);
    const n = leavesOf(world, who, g.id).length;
    world.happen(who, n ? `left:${g.id}:${n + 1}` : `left:${g.id}`);
    world.shiftFavor(g.founder, who, G.LEAVE_FAVOR);
    return `${G.LEFT} — ${g.founder} ${G.LEAVE_FAVOR >= 0 ? '+' : ''}${G.LEAVE_FAVOR}`;
}


// ── The containers ───────────────────────────────────────────────────────────

// The group's sessions `who` holds: each they're a member for from its start to its end (joining
// late leaves one out, and leaving drops the ones left)
function sessionsOf(world, quarter, group, who) {
    const leaves = leavesOf(world, who, group.id);
    return groupSessions(quarter, group)
        .filter(s => memberAt(world, who, group.id, s.from) && !leaves.some(t => t >= s.from && t < s.to));
}

// A session of `who`'s as a child container, on the café shift's pattern: its line (from
// ATTEND_EARLY before: being at the table, its pointer and tracking, as a lecture's), then the
// session, judged by Jordan at its end. Its work is a passive task at the library's table: each
// step there is a step attended (`studied:`), and the attended event once all but GRACE_STEPS are
// (its min; its target the whole session). It lists ahead from a week before
function groupSessionOf(who, group, s) {
    const G = params.GROUP, early = group.course.rules.ATTEND_EARLY, key = `${group.id}-${s.day}`;
    const steps = Math.floor((s.to - s.from) / params.CORE.STATIONS[G.STATION].step);
    const work = new NetTask({ id: `group-${key}`, label: 'Study with the group', station: G.STATION, difficulty: 0,
        quality: { min: Math.max(0, steps - G.GRACE_STEPS), target: steps, max: steps },
        produces: [{ item: studiedOf(s.day), resume: true }, { event: attendedOf(s.day) }] });
    const line = new NetTask({ id: `group-${key}-line`, label: `Be at the library table by ${clockText(s.from)}`, station: G.STATION,
        difficulty: 0, quality: { min: 0, target: 0, max: 0 }, produces: [{ event: `arrived:${group.id}:${s.day}` }] });
    const c = new Container({ id: `group-${key}`, label: `Study group — ${shiftText(s)}`, holder: who, windows: [
        { kind: 'attend', key, from: s.from - early, to: s.from, goals: [], tasks: [line] },
        { kind: 'group', key, day: s.day, from: s.from, to: s.to,
          goals: [{ event: attendedOf(s.day), partly: { item: studiedOf(s.day) } }], tasks: [work] }],
        stakeholders: who === group.founder ? [] : [{ agent: group.founder, weight: G.WEIGHT }] });
    c.kind = 'group';
    c.ahead = true;
    c.aheadFrom = s.from - 7 * params.COURSES.DAY_MINUTES;
    c.session = { ...s, steps };
    c.studyGroup = group;
    c.header = world => world.now < s.from - early ? `the library, starts ${whenText(s.from)}`
                      : world.now < s.from ? `Study group at ${clockText(s.from)} — the library`
                      : `the library, until ${clockText(s.to)}`;
    return c;
}

// Someone's study group: a container with no windows of its own, its sessions its children
function groupContainerOf(world, quarter, group, who) {
    const c = new Container({ id: group.id, label: `${courseCode(group.course.label)} Study Group`, holder: who, windows: [] });
    for (const s of sessionsOf(world, quarter, group, who)) c.add(groupSessionOf(who, group, s));
    c.studyGroup = group;
    c.kind = 'group';
    return c;
}

// Everyone's study groups, rebuilt from the world: one for each agent who has ever signed the
// sheet (Jordan, who founded it, included)
function groupsFrom(game) {
    const W = game.world, g = groupOf(W);
    if (!g || !game.quarter) return [];
    return signersOf(W, g).map(w => groupContainerOf(W, game.quarter, g, w));
}


// ── Pooling ──────────────────────────────────────────────────────────────────

// The kinds lectured by `now` in `who`'s course (kindsCovered, on their course's container)
function coveredFor(game, who, course, now) {
    const c = (game.courses || []).find(x => x.holder === who && x.course && x.course.id === course.id);
    return c ? kindsCovered(c, now) : [];
}

// Whether `who` came to a session for a step (their `studied:<day>`)
const cameTo = (world, who, s) => world.held(who, studiedOf(s.day)).some(i => i.quality > 0);

// A session's end (its container `c`): its holder and the group's other members who came pool
// their notes, once (`pooled:<day>`, the holder's). On each kind lectured by then, the best notes
// any of them holds are copied to each whose best is worse: an item held by them, made by the
// best's holder, at its quality, with the notes' target. Nothing is ever lowered.
// { mine: [{ kind, quality, from }], theirs: [{ kind, to }] } (copies to the holder, and of the
// holder's to others), or null if it had pooled
function poolNotes(game, c) {
    const W = game.world, who = c.holder, g = c.studyGroup, s = c.session, N = g.course.rules.NOTES;
    if (W.happened(who, pooledOf(s.day)) !== undefined) return null;
    W.happen(who, pooledOf(s.day));
    const came = signersOf(W, g).filter(m => m !== who && memberAt(W, m, g.id, s.to) && cameTo(W, m, s));
    const party = [who, ...came], out = { mine: [], theirs: [] };
    for (const kind of coveredFor(game, who, g.course, s.to)) {
        const key = notesOf(g.course, kind), best = m => W.held(m, key)[0];
        const top = party.map(best).filter(Boolean).sort((a, b) => b.quality - a.quality)[0];
        if (!top) continue;
        for (const m of party) {
            const own = best(m);
            if (own && own.quality >= top.quality) continue;
            W.make(key, m, top.quality, { min: N.min, target: N.target }, top.holder);
            if (m === who) out.mine.push({ kind, quality: top.quality, from: top.holder });
            else if (top.holder === who) out.theirs.push({ kind, to: m });
        }
    }
    return out;
}

// "a", "a and b", "a, b and c"
const andList = xs => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
const firstName = who => isLight(who) ? lightName(who) : who.split(' ')[0];   // (a light asker's by seed: entities/askers.js)

// The pooling's toast (CONTENT §4): what you copied and from whom, what was copied of yours
function pooledText(p) {
    if (!p.mine.length && !p.theirs.length) return 'Notes compared. Nothing to copy either way.';
    const by = (xs, k) => [...new Set(xs.map(x => x[k]))].map(v => [v, xs.filter(x => x[k] === v)]);
    const mine = by(p.mine, 'from').map(([from, xs]) => `You copied ${firstName(from)}'s on ${andList(xs.map(x => `${x.kind} (${x.quality})`))}.`);
    const theirs = by(p.theirs, 'to').map(([to, xs]) => `${firstName(to)} copied yours on ${andList(xs.map(x => x.kind))}.`);
    return ['Notes pooled.', ...mine, ...theirs].join(' ');
}


// ── What Jordan says, by state (f) ───────────────────────────────────────────

// The group's session running now, or null
function sessionNow(game) {
    const W = game.world, g = groupOf(W);
    return g && game.quarter ? groupSessions(game.quarter, g).find(s => W.now >= s.from && W.now < s.to) || null : null;
}

// His line in a session (CONTENT §4): the two hours cut evenly into the week's opening, then a part
// for each kind covered so far, in lecture order; all session, his lone line if you're not signed up
function sessionLine(game) {
    const G = params.GROUP, W = game.world, s = sessionNow(game), g = groupOf(W), me = game.player.agent.name;
    if (!memberAt(W, me, g.id)) return byWeek(G.ALONE, s.week);
    const kinds = coveredFor(game, me, g.course, W.now), parts = 1 + kinds.length;
    const part = Math.min(parts - 1, Math.floor((W.now - s.from) * parts / (s.to - s.from)));
    return part > 0 && byWeek(G.TALK[kinds[part - 1]] || [], s.week) || byWeek(G.TALK.opening, s.week);
}

// His word after a session you held and missed: from 6:00 the day after it until the next
// session's line goes up (after the last, the quarter's end); else null
function missedLine(game) {
    const G = params.GROUP, W = game.world, g = groupOf(W), Q = game.quarter, me = game.player.agent.name;
    if (!g || !Q) return null;
    const last = sessionsOf(W, Q, g, me).filter(s => s.to <= W.now).pop();
    if (!last || W.held(me, studiedOf(last.day)).some(i => i.quality > 0)) return null;
    const next = groupSessions(Q, g).find(s => s.from > last.from);
    const until = next ? next.from - g.course.rules.ATTEND_EARLY : dayStart(Q.weekTypes.length * 7 + 1);
    return W.now >= dayStart(last.day + 1) && W.now < until ? byWeek(G.MISSED, last.week) : null;
}

// The offer: from the sheet's going up, while you've never signed it
const offerOpen = game => { const g = sheetUp(game.world); return !!g && !joinsOf(game.world, game.player.agent.name, g.id).length; };

// The group's rows of the lines by state (saysOf), first match first: its session's while it
// runs, SESSION_SAYS, before a night's ask (NIGHT_SAYS: CONTENT §4, 90a); then the rest
const SESSION_SAYS = [
    { when: (game, e) => foundsGroup(game, e) && !!sessionNow(game), line: sessionLine },
];
const GROUP_SAYS = [
    { when: (game, e) => foundsGroup(game, e) && !!missedLine(game), line: missedLine },
    { when: (game, e) => foundsGroup(game, e) && offerOpen(game), line: params.GROUP.OFFER_LINE },
    { who: params.GROUP.NEIGHBOR.who, when: game => { const s = sessionNow(game); return !!s && game.world.now < s.from + params.GROUP.NEIGHBOR.minutes; },
      line: game => byWeek(params.GROUP.NEIGHBOR.lines, sessionNow(game).week) },
];

// The friend's own lines (saysOf), after the group's: his word on his week-2 exam (FRIEND_EXAM)
const FRIEND_SAYS = [
    { who: params.FRIEND, when: game => friendExamLine(game), line: params.FRIEND_EXAM.lines },
];

// Whether it's the friend's exam word's time: his week-`week` exam in the pilot course, the course
// he took with you, marked (its grader's `marked:`), and his week-`until` group session not begun
function friendExamLine(game) {
    const F = params.FRIEND, X = params.FRIEND_EXAM, W = game.world, took = friendCourse(W), g = groupOf(W);
    if (!took || !took.course.pilot || !g || !game.quarter) return false;
    const c = (game.courses || []).find(x => x.holder === F && x.course.id === took.course.id);
    const exam = c && c.windows.find(w => w.kind === 'exam' && !w.final && w.week === X.week);
    const [marked] = exam ? holdersOf(W, `marked:${F}:${exam.key}`) : [];
    const until = groupSessions(game.quarter, g).find(s => s.week === X.until);
    return !!marked && W.now >= marked.at && (!until || W.now < until.from);
}

// The founder's parting word, by week: a toast in their voice
const partingWord = (week, founder) => `"${byWeek(params.GROUP.PARTING, week)}" — ${firstName(founder)}`;


// ── The sheet (e) ────────────────────────────────────────────────────────────

// The sheet on a board, as the notice's pages (its heading; who's signed, a leaver crossed out and
// a rejoin a new line), or null if it isn't up there
function sheetLines(world, station) {
    const G = params.GROUP, g = station.id === G.BOARD && sheetUp(world);
    if (!g) return null;
    const signers = signersOf(world, g).filter(w => w !== g.founder);   // its founder heads it (SHEET_LEADER)
    const signed = signers.flatMap(w => joinsOf(world, w, g.id).map((at, i) => ({ at, line: `${w}${leavesOf(world, w, g.id).length > i ? ' (crossed out)' : ''}` })))
        .sort((a, b) => a.at - b.at);
    return [G.SHEET.join('\n'), [G.SHEET_LEADER, ...signed.map(s => s.line)].map((n, i) => `${i + 1}. ${n}`).join('\n')];
}

// The sheet's action for `who`, the café counter's form ({ name, desc, tag, act() → toast }): sign
// up, needing the course, or leave; null if there's no sheet here or nothing they can do
function sheetAction(game, station, who) {
    const G = params.GROUP, world = game.world, g = station.id === G.BOARD && sheetUp(world);
    if (!g || world.happened(who, `enrolled:${g.course.id}`) === undefined) return null;
    return memberAt(world, who, g.id)
        ? { ...G.LEAVE, tag: `${G.LEAVE_FAVOR} favor`, act: () => leaveGroup(game, who) }
        : { ...G.SIGN_UP, tag: '', act: () => joinGroup(world, who) };
}
