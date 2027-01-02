// The lab's own use (DEVPLAN 73b; design/lab-aide.md §2.1; params.LAB_USE): while the CS Lab is open
// (its post has a server: serverNow), other students use it, light askers (entities/askers.js):
// - they print, PRINTS an hour: a print job of theirs joins the printer's queue (PilotSystem.print
//   works it as any job, so it can jam, and its owner takes it from the tray as it's done);
// - they bring one of CONTENT's machine questions to the server's desk, ASKS an hour: an order there
//   (entities/orders.js), whose task is answering it, on coding at the question's difficulty
//   (LEVEL points a level), STEP-minute steps until one succeeds;
// - (DEVPLAN 73c) its computers wear: at the start of each hour it's open, each of COMPUTERS breaks
//   1 in FAULTS.computer.wear (breakComputer, entities/faults.js), whatever the crowd;
// - (73e) its other students raise hands: two drawn a block, the first if it's open, the second if
//   it's full (labHands);
// - (73e) no asker of a minute the clock jumped over (a night's sleep) whose patience would have
//   run out by now: the café's rule (gaveUpBy), so waking at 11 doesn't find 9 to 11's all at once;
// prints and questions at the lab's USUAL crowd, scaled by its crowd now (crowdRoomCount: the day before homework's
// due, three and a half times as busy) up to FULL (past that, the extra come to sit), a draw for each world minute by the clock (comesAt), so a
// skip of time and a load make the same ones. PostSystem calls it each frame with the minutes
// since it last looked, of which only those since the shift on now began count (the clock jumps
// only at a new day: a shift started since was open only from its start). While the lab's closed nobody comes, and the print jobs of those who did
// and didn't stay are taken back (CONTENT §3, lock up: the uncollected printouts recycled).
// Holds nothing: the jobs and orders are the world's.

// A post's use over world minutes (from, to] (design/lab-aide.md §6.2): while it's open, its use's
// draw for each minute since the earliest shift on now began (POST_USES: the lab's prints,
// questions and wear), scaled by its crowd now (`scale`, if it has one); while it's closed, its use's `closed`
function postUse(game, post, from, to) {
    const use = POST_USES[post], on = use ? serversNow(game, post) : [];
    if (!use) return;
    if (!on.length) { if (use.closed) use.closed(game); return; }
    const start = Math.min(...on.map(s => s.shift.from)), scale = use.scale ? use.scale(game) : 1;
    for (let m = Math.max(from, start - 1) + 1; m <= to; m++) use.minute(game, m, scale, post);
}

// The lab's use for a minute it's open: each hour on, each computer may break; prints and
// questions at its USUAL crowd, `scale`d
function labMinute(game, m, scale, post) {
    const U = params.LAB_USE, W = game.world, wear = params.FAULTS.computer.wear;
    if (wear && m % 60 === 0) U.COMPUTERS.forEach((id, i) => {
        if (game.stationMap[id] && !faultOn(W, id) && clockDraw(U.KEYS.wear + i, m) % wear === 0) breakComputer(game, id);
    });
    if (comesAt(U.KEYS.print, m, U.PRINTS * scale))
        W.make(`job:${U.PRINT}`, 'printer', 0, { min: 0, target: 0 }, lightAt(U.KEYS.print, m), { left: params.PRINTER.JOB_MIN });
    if (gaveUpBy(W, m)) return;                         // (the askers of a minute the clock jumped over)
    if (comesAt(U.KEYS.ask, m, U.ASKS * scale))
        askQuestion(game, serverNow(game, post), lightAt(U.KEYS.ask, m), clockDraw(U.KEYS.which, m) % U.QUESTIONS.length, m);
    labHands(game, m, post);
}

// The lab's hand-ups at world minute `m` (73e; design/lab-aide.md §2.2): its day cut into BLOCK-
// minute blocks from HANDS.FROM, at each block's start the clock draws two, each at a minute in
// its first BLOCK − LAST. The first comes at its minute (the lab's open: labMinute); the second
// only if the lab's full then (its crowd at that minute at least FULL × USUAL). Counts with drawn
// times, not a rate: a stuck student is the one thing a shift always brings
function labHands(game, m, post) {
    const U = params.LAB_USE, H = U.HANDS, off = minuteParts(m).minute - (H.FROM - DAY_START_HOUR) * 60;
    if (off < 0) return;
    const b = m - off % H.BLOCK;
    for (let i = 0; i < 2; i++) {
        const key = H.KEYS.at + 2 * i;
        if (m !== b + clockDraw(key, b) % (H.BLOCK - H.LAST)) continue;
        if (i && crowdRoomCount(game, U.ROOM, clockAt(m)).count < U.FULL * U.USUAL) continue;
        raiseHand(game, serverNow(game, post), lightAt(key, b), m);
    }
}

// A light asker's hand up at world minute `m`: at the first of the lab's DESKS with no order at it,
// counting from a drawn one; stuck on help or a bug (`hand`: HANDS.KINDS), at the week's level
// plus one of SPREAD (`d`, fixed now, so a load keeps it); the order the server's, its toast if
// that's you. None if they've an order up already, or every desk has one
function raiseHand(game, server, asker, m) {
    const U = params.LAB_USE, H = U.HANDS, W = game.world, first = clockDraw(H.KEYS.desk, m) % U.DESKS.length;
    const desk = U.DESKS.map((_, k) => game.stationMap[U.DESKS[(first + k) % U.DESKS.length]]).find(s => s && !ordersIn(W).some(o => o.kind === `order:${s.id}`));
    if (!server || !desk || ordersIn(W).some(o => o.maker === asker)) return null;
    const hand = clockDraw(H.KEYS.kind, m) % H.KINDS.length, d = weekLevel(minuteParts(m).week) + H.SPREAD[clockDraw(H.KEYS.level, m) % H.SPREAD.length];
    const o = W.make(`order:${desk.id}`, server, 0, { min: 0, target: 0 }, asker, { asked: m, hand, d });
    syncCourses(game, true);
    if (playersOwn(game, server)) notify(game, fillIn(H[H.KINDS[hand]].toast, { asker: firstName(asker), n: deskNumber(desk.id) }), 6);
    return o;
}

// Each post's use, by post (postUse): its minute's draw, its crowd's scale, and what its closing
// does (the lab's: the print jobs of light askers taken back)
const POST_USES = {
    'cs-lab': { minute: labMinute, scale: game => Math.min(params.LAB_USE.FULL, crowdRoomCount(game, params.LAB_USE.ROOM).count / params.LAB_USE.USUAL),
                closed: game => { for (const j of game.world.items.filter(i => i.holder === 'printer' && isLight(i.maker))) game.world.useUp(j); } },
};

// A light asker brings question `q` (of LAB_USE.QUESTIONS) to the server's desk, as of minute
// `asked`: an order there, the courses rebuilt to hold it, and its toast if you're the server
function askQuestion(game, server, asker, q, asked = game.world.now) {
    const W = game.world, U = params.LAB_USE, desk = game.stationMap[U.DESK];
    if (!desk || orderAt(W, asker, desk)) return null;
    const o = W.make(`order:${desk.id}`, server, 0, { min: 0, target: 0 }, asker, { asked, q });
    syncCourses(game, true);
    if (playersOwn(game, server)) notify(game, fillIn(U.WORDS.toast, { asker: firstName(asker), line: U.QUESTIONS[q].line }), 6);
    return o;
}

// An order the server works till a step of it succeeds: a question answered at the lab's desk, a
// help beside a computer (orderOf). Its container is the server's project, its one task `name`d
// (its `label`; while unseen, its `row` with the patience left) at `place`, on `skill` at
// `difficulty`, `step`-minute steps (the kind's; LAB_USE.STEP), `steps` of them to succeed (Sam's talk, 90b: two); its deadline the asker's patience (once seen, SERVE minutes),
// judged when it's missed by the asker at `weight` (the kind's: ORDERS.WEIGHT, a coffee's
// CAFE.ASKER_WEIGHT; unless they're light) and by whoever judges the server's shift, at its kind's
// cost (`name`'s, ORDERS.KINDS: missOrder). Its work is the server's `seeing:` item, so a run stopped part way goes on from there.
// Its last step that succeeds (quality `steps`) is the server's `answered:<order>`, and the order ends with it
// (judgeOrder), with what `done` makes then (world, run); a kind that's `answered` (a night's
// small thing, 90a) gives its named asker that, times their weight. `handed` (handOver) is said as
// it ends
// For here (`bring`: { station, label }, 71b): the first step makes `made:<id>`, the server's to
// carry, and a second at `bring.station`, a press, needs and uses it and ends the order
// What's said as an order ends (`handed`: the café's hand-over, 71b; a night's small thing's end,
// 90a), each line after the one before has shown: the server's `line`, the asker's `thanks`, and
// `then`'s ({ who, line }), any of them absent. What was said as it started (`says`, a toast: the
// duet's line at the mic) goes as these begin (the tester, 1-1: it hid his line after)
function handOver(game, o, handed, says) {
    if (says && game.notifications) game.notifications = game.notifications.filter(n => n.message !== says);
    let after = 0;
    for (const [who, line, to] of [[o.holder, handed.line, o.maker], [o.maker, handed.thanks, o.holder], [handed.then && handed.then.who, handed.then && handed.then.line, o.holder]])
        if (line) { sayOver(game, who, line, after, to); after += params.SPEECH.SAID; }
}

function answeredOrderOf(game, o, place, { name, label, row, skill, difficulty, says, fixed, done, step = params.LAB_USE.STEP, steps = 1, weight = params.ORDERS.WEIGHT, bring = null, handed = null, needs = [], standing = false }) {
    const W = game.world, O = params.ORDERS, U = params.LAB_USE;
    const id = `order-${o.id}-${o.asked}`, served = W.happened(o.holder, `served:${o.id}`);
    const K = O.KINDS[name], thanks = world => { if (K.answered && !isLight(o.maker)) world.shiftFavor(o.maker, o.holder, K.answered * weight); };
    const answered = (world, run) => {
        if (run.quality < steps) return [];
        world.happen(run.agent.id, `answered:${o.id}`);
        thanks(world);
        if (fixed) serverSays(game, o.holder, fixed);
        if (handed) handOver(game, o, handed, says);
        return done ? done(world, run) : [];
    };
    const made = `made:${o.id}`;
    const task = new NetTask({ id: `${id}-${name}`, label, station: place.type, ...(skill ? { skill } : {}), difficulty,
        quality: { min: 0, target: steps, max: steps }, step, needs,
        produces: [{ event: `served:${o.id}` }, { item: `seeing:${o.id}`, resume: true }, bring ? { item: made } : { effect: answered }] });
    task.at = place.id;
    task.handed = !!handed && !bring;      // (its end said by who's there, handOver: no "done" toast over their lines; the tester, 1-1)
    if (standing) task.standing = true;   // (91) done at its asker's own seat: theirs, not asked for (seatFor)
    const tasks = [task];
    if (bring) {
        const b = new NetTask({ id: `${id}-bring`, label: bring.label, station: bring.station.type, difficulty: 0,
            quality: { min: 0, target: 0, max: 0 }, needs: [{ item: made, used: true }],
            produces: [{ effect: (world, run) => {
                world.happen(run.agent.id, `answered:${o.id}`);
                thanks(world);
                if (handed) handOver(game, o, handed, says);
                return done ? done(world, run) : [];
            } }] });
        b.at = bring.station.id;
        b.handed = !!handed;
        b.standing = true;   // handed over standing: no chair asked for (seatFor), the asker in one
        tasks.push(b);
    }
    if (says) task.says = says;
    Object.defineProperty(task, 'label', { get: () => game.world.happened(o.holder, `served:${o.id}`) !== undefined || seeing(game, o) ? label
        : fillIn(row, { left: Math.max(0, o.asked + O.PATIENCE - game.world.now) }) });
    const c = new Container({ id, label, holder: o.holder, deadline: served === undefined ? o.asked + O.PATIENCE : served + O.SERVE,
        tasks, stakeholders: lightStakes(o, weight, [{ agent: shiftJudge(game, o.holder, orderPost(game, orderStation(game, o))), weight: O.WEIGHT }]) });
    c.kind = 'job';
    c.orderKind = name;
    c.order = o;
    return c;
}

// A question's container: answering it at the desk, on SKILL at its level's difficulty
function questionOrderOf(game, o) {
    const U = params.LAB_USE, Q = U.QUESTIONS[o.q], desk = orderStation(game, o);
    if (!Q || !desk) return null;
    const words = { asker: firstName(o.maker) };
    return answeredOrderOf(game, o, desk, { name: 'answer', label: fillIn(U.WORDS.label, words), row: fillIn(U.WORDS.row, { ...words, left: '{left}' }),
        skill: U.SKILL, difficulty: Q.level * U.LEVEL });
}

// ── Help (DEVPLAN 73d; design/lab-aide.md §2) ─────────────────────────────────────────────────
// - A student stuck at one of the lab's computers (HELP.at: the task they're working there reads
//   out of reach for them, zoneOf) asks whoever's on, in the room, not them (askForHelp, each
//   frame: PostSystem): an order at their computer, and its toast if you're the server. They work
//   on while they wait, saying HELP.line, and wear the asker's mark.
// - You ask too, at any of the lab's computers while someone else is on (helpAsksOf: "Ask
//   <server> for help", an order made as office hours' are, askAt), so the server is a second,
//   smaller office hours.
// - Its task (helpOrderOf) is worked beside the computer (its side, params.ORDERS.SIDE), on the
//   stuck task's skill at its difficulty, at the server's level, till a step succeeds (a stronger
//   server helps sooner). That success gives the asker a note on the task's kind, as tutoring does
//   (giveHelp): never quality on the work itself. The server says HELP.says as it starts.
// - Missed, the asker's favor toward the server falls, and they work on alone, asking no more on
//   that shift (`gave-up:help:<shift>`: judgeOrder). A student still out of reach after a note
//   asks again. Nothing counts the asks.
// - A hand up for a bug (Chris 12-29) is a help with a `bug`: a student with a found bug on a
//   problem, on its Debug at one of the lab's computers, asks the server to fix it, an NPC where
//   that Debug reads one of BUG.zones for them (where asking pays), you by "Ask <server> about a
//   bug (<problem>)". The order names one bug (its item), so one bug an ask. While it's up, that
//   problem's Debug waits (bugWaits: a run on it keeps its seat, and its minutes don't count), so
//   the asker can't fix it under the server; the rest of their work goes on. Its task is worked
//   on Debug's skill at the problem's difficulty, and its success fixes that bug (fixBug). None
//   within SERVE: the server doesn't know this one, and the bug stays the asker's. Its words are
//   BUG's.
// It holds nothing: the orders are the world's, and what a help is about is read from the asker
// (helpTopic, bugOf).

// Whether an order is a help: not a fault's or a question, asked at one of the lab's computers (or,
// a hand up, 73e, at one of its desks)
const isHelp = (game, o) => o.fault === undefined && o.q === undefined && [params.LAB_USE.HELP.at, params.LAB_USE.HANDS.AT].includes((orderStation(game, o) || {}).type);

// The computer someone's asked for help at (waiting or being helped), or null: they're at it, seated (TaskInteractionSystem)
function askedHelpAt(game, e) {
    const o = e.agent && game.world && helpOrders(game, x => x.maker === e.agent.name)[0];
    return o ? orderStation(game, o) : null;
}

// The task of someone's run (its record), or null
function runTask(game, who, rec) {
    const c = containersOf(game, who).find(x => x.id === rec.container);
    return (c && c.windows.flatMap(w => w.tasks).find(t => t.id === rec.task)) || null;
}

// What a help at a computer is about, for its asker: the task they're on there (their run's),
// else (you, asking before you start) one of theirs open there that's worked on a skill and isn't
// done (one you can't start yet too: a Write Code without its handout), of the work due soonest
// (overdue work after the rest); with its course and the note to give: of the notes its container's tasks read, the kind
// they hold worst (none, then the lowest; the first, of equals). { task, course, note } or null
function helpTopic(game, who, station) {
    const W = game.world, e = game.people.find(x => x.agent.name === who), cs = containersOf(game, who);
    const rec = e && e.runs && e.runs.list.find(r => r.station === station.id);
    let task = rec ? runTask(game, who, rec) : null, c = task && cs.find(x => x.id === rec.container);
    if (!rec && e) {
        const due = x => { const w = x.windows[0]; return x.windows.length === 1 && w.from === undefined && w.to >= W.now ? w.to : Infinity; };   // (a project's deadline)
        for (const x of [...cs].sort((a, b) => due(a) - due(b))) {
            const o = x.offered(W.now).find(o => o.task.station === station.type && o.task.skill &&
                workStatus(W, doerOf(e), o.task).status !== 'complete');
            if (o) { task = o.task; c = x; break; }
        }
    }
    if (!task || !c || !c.course) return null;
    const notes = [...new Set(c.windows.flatMap(w => w.tasks).flatMap(t => t.needs).map(n => n.item).filter(k => k && k.startsWith('notes:')))];
    const best = k => Math.max(-1, ...W.held(who, k).map(i => i.quality));
    return { task, course: c.course, note: notes.reduce((a, k) => a === null || best(k) < best(a) ? k : a, null) };
}

// A problem's Debug: the task that needs its found bugs (at a computer, or on paper)
const isDebug = t => !!t.kinds && t.needs.some(n => n.item === t.kinds.found);

// A hand up's bug, still in the world, and the asker's Debug of it at the order's computer
// ({ item, task }), or null
function bugOf(game, o, station) {
    const item = o.bug !== undefined && game.world.items.find(i => i.id === o.bug);
    const task = item && containersOf(game, o.maker).flatMap(c => c.windows.flatMap(w => w.tasks))
        .find(t => t.station === station.type && isDebug(t) && t.kinds.found === item.kind);
    return task ? { item, task } : null;
}

// Whether `who`'s run on `task` waits: it's a Debug whose problem's bug is with the server (a hand
// up of theirs names a bug of its kind)
function bugWaits(game, who, task) {
    return isDebug(task) && ordersIn(game.world).some(o => o.maker === who && o.bug !== undefined &&
        game.world.items.some(i => i.id === o.bug && i.kind === task.kinds.found));
}

// A help's container (orderOf): helping beside the computer, on the stuck task's skill and
// difficulty (none stuck: nothing to work out, difficulty 0), or a hand up's, on its Debug's; a
// light asker's hand at a desk (73e, `o.hand`), on SKILL at its `d`, its success nothing more
// (no notes to hold, no bug item: an answered question's)
function helpOrderOf(game, o) {
    const U = params.LAB_USE, bug = o.bug !== undefined, H = bug ? U.BUG : U.HELP;
    const station = orderStation(game, o), side = station && serverPlace(game, o, station);
    if (!side) return null;
    if (o.hand !== undefined) {
        const K = helpWords(o), words = { asker: firstName(o.maker), n: deskNumber(station.id) };
        return answeredOrderOf(game, o, side, { name: 'help', label: fillIn(K.label, words), row: fillIn(K.row, { ...words, left: '{left}' }),
            skill: U.SKILL, difficulty: o.d, says: K.says, fixed: U.HANDS.KINDS[o.hand] === 'bug' ? U.BUG.fixed : undefined });
    }
    const on = bug ? bugOf(game, o, station) : helpTopic(game, o.maker, station), words = { asker: firstName(o.maker), n: computerNumber(station.id) };
    return answeredOrderOf(game, o, side, { name: 'help', label: fillIn(H.label, words), row: fillIn(H.row, { ...words, left: '{left}' }),
        skill: on && on.task.skill, difficulty: on ? on.task.difficulty : 0, says: H.says, fixed: H.fixed,
        done: () => bug ? fixBug(game, o, station) : giveHelp(game, o, station) });
}

// A hand up that worked: its bug fixed (used up), as a step of Debug fixes one
function fixBug(game, o, station) {
    const b = bugOf(game, o, station);
    if (!b || b.item.holder !== o.maker) return [];
    game.world.useUp(b.item);
    return [{ fixed: b.item.kind }];
}

// A help that worked: the asker's note on its kind (helpTopic, read now), at its target, made by
// the server, if theirs is below it; else nothing new
function giveHelp(game, o, station) {
    const W = game.world, topic = helpTopic(game, o.maker, station), N = topic && topic.course.rules.NOTES;
    if (!topic || !topic.note || W.held(o.maker, topic.note).some(i => i.quality >= N.target)) return [];
    return [W.make(topic.note, o.maker, N.target, { min: N.min, target: N.target }, o.holder)];
}

// Students stuck at the lab's computers ask whoever's on (each frame: PostSystem)
function askForHelp(game) {
    const W = game.world, U = params.LAB_USE, on = serverFor(game, U.POST);
    if (!on) return;
    for (const e of game.people) {
        const who = e.agent && e.agent.name;
        if (!e.npc || !e.runs || who === on.holder || W.happened(who, `gave-up:help:${on.shift.key}`) !== undefined) continue;
        for (const rec of e.runs.list) {
            const at = game.stationMap[rec.station], t = at && at.type === U.HELP.at && !orderAt(W, who, at) && runTask(game, who, rec);
            if (!t || !t.skill) continue;
            // (on a Debug, a hand up for its bug where asking pays; else help, out of reach)
            const zone = zoneOf(skillFor(W, doerOf(e), t), t.difficulty), bug = isDebug(t) && W.held(who, t.kinds.found)[0];
            if (isDebug(t) ? !bug || !U.BUG.zones.includes(zone) : zone !== 'reach') continue;
            W.make(`order:${at.id}`, on.holder, 0, { min: 0, target: 0 }, who, { asked: W.now, ...(bug ? { bug: bug.id } : {}) });
            syncCourses(game, true);
            if (playersOwn(game, on.holder)) notify(game, fillIn((bug ? U.BUG : U.HELP).toast, { asker: firstName(who), n: computerNumber(at.id) }), 6);
        }
    }
}

// Your asks for help: in each shift of the lab's post someone else holds, "Ask <them> for help" at
// its computers, and "Ask <them> about a bug (<problem>)" for each problem you've a found bug on
// there (`asks`: an order, askAt, naming the bug, `asksFor`; the post's words while you wait);
// none while you're being helped (seen: there's nothing more to ask), or null
function helpAsksOf(game) {
    const me = game.player && game.player.agent.name, U = params.LAB_USE, W = game.world;
    if (!me || !W || ordersIn(W).some(o => o.maker === me && isHelp(game, o) && W.happened(o.holder, `served:${o.id}`) !== undefined)) return null;
    const debugs = containersOf(game, me).flatMap(c => c.windows.flatMap(w => w.tasks)).filter(t => t.station === U.HELP.at && isDebug(t));
    const bugs = [...new Map(debugs.map(t => [t.kinds.found, t])).values()].filter(t => !bugWaits(game, me, t))   // (one hand up a problem)
        .map(t => ({ t, bug: W.held(me, t.kinds.found)[0] })).filter(x => x.bug);
    const ask = (id, label, extra) => {
        const t = new NetTask({ id, label, station: U.HELP.at, difficulty: 0, quality: { min: 0, target: 0, max: 0 }, produces: [] });
        t.asks = true;
        if (extra) t.asksFor = extra;
        return t;
    };
    const windows = [...(game.posts || []), ...(game.jobs || [])].flatMap(c => c.children)
        .filter(s => s.shift && s.shift.post === U.POST && s.holder !== me).map(s => {
            const server = firstName(s.holder), tasks = [ask(`help-ask-${s.shift.key}`, fillIn(U.HELP.ask, { server })),
                ...bugs.map(({ t, bug }) => Object.assign(ask(`bug-ask-${s.shift.key}-${t.problem}`, fillIn(U.BUG.ask, { server, problem: t.problem }), { bug: bug.id }),
                    { about: t.id }))];       // (in a computer's menu, right after its Debug's homework: TaskInteractionSystem)
            return { kind: 'help', from: s.shift.from, to: s.shift.to, goals: [], tasks };
        });
    if (!windows.length) return null;
    const c = new Container({ id: 'help-asks', label: U.HELP.entry, holder: me, windows });
    c.aside = true;                                     // (offers, not work: the work list puts it with the all-quarter entries)
    return c;
}

// What help's asker says while they wait unseen, and its server as they help (saysOf)
const helpOrders = (game, test) => ordersIn(game.world).filter(o => isHelp(game, o) && test(o));
// (a hand up's words are BUG's; a light asker's at a desk, its kind's: HANDS)
function helpWords(o) {
    const U = params.LAB_USE;
    return o.hand !== undefined ? U.HANDS[U.HANDS.KINDS[o.hand]] : o.bug !== undefined ? U.BUG : U.HELP;
}
const askingFor = (game, e) => helpOrders(game, o => o.maker === e.agent.name)[0];   // (waiting or being helped)
const helpingWith = (game, e) => helpOrders(game, o => o.holder === e.agent.name && !!seeing(game, o))[0];
// A server's one-off line (BUG's fixed and stuck): yours a toast; an NPC's over them (sayOver)
function serverSays(game, who, text) {
    if (playersOwn(game, who)) { notify(game, text, 5); return; }
    sayOver(game, who, text);
}
const HELP_SAYS = [
    { when: (game, e) => !!askingFor(game, e), line: (game, e) => helpWords(askingFor(game, e)).line },
    { when: (game, e) => !!helpingWith(game, e), line: (game, e) => helpWords(helpingWith(game, e)).says },
];
