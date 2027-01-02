// Faults (DEVPLAN item 73; design/lab-aide.md §2; params.FAULTS, params.PRINTER): a fault stops a
// station until someone fixes it, and it's the post's work.
// - A fault is an item `fault:<kind>` (the jam's `fault:jam`: params.FAULTS), held by the station
//   it stops (by id), from the minute it came (its `since`). The printer jams as it prints (PilotSystem.print,
//   a seeded 1 in PRINTER.JAM jobs), and while it's jammed it prints nothing. It runs out of paper
//   (DEVPLAN 73c) when a job printed leaves fewer than PRINTER.PAGES sheets in its tray (the
//   `paper` item its panel holds: none yet is a full tray), and loading it fills the tray. A lab
//   computer breaks 1 in `wear` an hour the lab's open, by the clock (postUse: breakComputer), and
//   whoever was on it is its asker (the fault's maker). A station with a fault on it is closed to
//   everything but its fix (stationOpen), so a run on it there lands, as closing does.
// - Its fix is a task at the station: its kind's label, one step of its `step` minutes, no skill,
//   so one step is one success. It's listed for whoever holds a shift of the post that takes
//   orders there (orderPost: the CS Lab's, which `serves` the printer), in that shift's window: Sam
//   on his, the aide on theirs (faultsFrom). Done, the fault goes (and the fixer's
//   `cleared:<fault>` event comes true), and with it any order on it (judgeOrder).
// - Someone it stops asks whoever's on (askAboutFaults): an order (entities/orders.js) whose
//   `fault` names it, made once a server's on (serverNow), so a fault outside anyone's shift waits
//   and patience runs from the shift. For the jam it's whoever's job is next in the queue, wherever
//   they are (a light asker's, the lab's own use, at the tray it `waits` at). Its task is the fix and its deadline the asker's patience, and its container's second
//   stakeholder is whoever judges the server's shift (the aide's manager, or the post's employer
//   for its keeper). You don't ask yourself, and an NPC asker who gave up (`gave-up:<fault>`)
//   doesn't ask again about that fault. With someone asking, the fix is the order's, not the
//   post's: it's listed once.
// It holds nothing of its own: faults and orders are the world's items, rebuilt into containers
// as the courses are (syncCourses).

const faultsIn = world => world.items.filter(i => i.kind.startsWith('fault:'));
// The fault on a station (by id), or null (a function, so a check can plant a printer that ignores it)
function faultOn(world, station) { return world.items.find(i => i.kind.startsWith('fault:') && i.holder === station) || null; }
const faultKind = f => params.FAULTS[f.kind.slice('fault:'.length)];
// One of a fault's kind's words (params.FAULTS) filled in: {n}, its computer's number, and `more`
const faultText = (f, key, more = {}) => fillIn(faultKind(f)[key], { n: computerNumber(f.holder), ...more });
const faultById = (world, id) => world.items.find(i => i.id === id && i.kind.startsWith('fault:')) || null;

// A fault comes to a station (by id): `what`, a kind of params.FAULTS, made `by` whoever it
// stopped (else the station), its fix listed at once (the containers rebuilt), and its short toast
// if you're on with nobody waiting (an asker's order has its own)
function makeFault(game, what, station, by = station) {
    const W = game.world, f = W.make(`fault:${what}`, station, 0, { min: 0, target: 0 }, by);
    syncCourses(game, true);
    const at = game.stationMap[station], post = at && orderPost(game, at);
    if (post && playersOwn(game, serverNow(game, post)) && !faultAsker(game, f)) notify(game, faultText(f, 'alone'), 5);
    return f;
}

// Whom a fault stops, waiting, by name, or null: for a kind that stops the queue (the jam, the
// paper), whoever's job is next in the printer's; else whoever it stopped (its maker)
function faultAsker(game, f) {
    if (!faultKind(f).queue) return f.maker !== f.holder ? f.maker : null;
    const head = game.world.items.filter(i => i.holder === 'printer').sort((a, b) => a.id - b.id)[0];
    return head ? head.maker : null;
}

// A lab computer (by id) breaks, unless it's broken already: whoever's run is on it is its asker
// (their run lands, the station closed to it: stationOpen); the fault, or null
function breakComputer(game, id) {
    if (faultOn(game.world, id)) return null;
    const on = game.people.find(e => e.runs && e.runs.list.some(r => r.station === id));
    return makeFault(game, 'computer', id, on ? on.agent.name : id);
}

// The printer's paper (its panel's `paper` item): the sheets left in its tray, a full TRAY with
// none yet; takePaper takes a job's PAGES, loadPaper fills it
const paperOf = world => world.items.find(i => i.kind === 'paper' && i.holder === params.PRINTER.PANEL) || null;
const sheetsLeft = world => { const p = paperOf(world); return p ? p.sheets : params.PRINTER.TRAY; };
function takePaper(world) {
    const P = params.PRINTER, p = paperOf(world) || world.make('paper', P.PANEL, 0, { min: 0, target: 0 }, P.PANEL, { sheets: P.TRAY });
    p.sheets = Math.max(0, p.sheets - P.PAGES);
    return p.sheets;
}
function loadPaper(world) { const p = paperOf(world); if (p) p.sheets = params.PRINTER.TRAY; }

// A fault's fix: a task at its station (`id`; `produces`, what else it makes: an order's `served:`
// as it starts), one step of its kind's length. Its work is the fixer's `fixing:<fault>` item, the
// same for the order's fix and the post's, so a fix stopped part way goes on from there, and it's
// done at quality 1, when the fault's cleared (clearFault)
function fixTask(game, f, id, produces = []) {
    const K = faultKind(f), at = game.stationMap[f.holder];
    const t = new NetTask({ id, label: faultText(f, 'label'), station: at.type, ...(K.skill ? { skill: K.skill } : {}), difficulty: K.difficulty || 0,
        quality: { min: 0, target: 1, max: 1 }, step: K.step,
        produces: [...produces, { item: `fixing:${f.id}`, resume: true }, { effect: (world, run) => clearFault(world, f.id, run) }] });
    t.at = at.id;
    t.fixes = f.id;                                     // (the one task its station's open to: stationOpen)
    return t;
}

// A fix done (its run at quality 1): the fault goes, the fixer's `cleared:` event (so the
// containers are rebuilt without it)
function clearFault(world, id, run) {
    const f = faultById(world, id);
    if (!f || run.quality < 1) return [];
    if (f.kind === 'fault:paper') loadPaper(world);
    world.useUp(f);
    world.happen(run.agent.id, `cleared:${id}`);
    return [];
}

// Who judges a server's shift of a post (an order's second stakeholder: design/lab-aide.md §2): the
// manager of the job they hold of it (the aide's: Sam), or whose shift of it they hold (a night of
// friends, which nobody's hired into: its inviter, 90a), else the post's employer (Sam's: the CS
// department)
function shiftJudge(game, who, post) {
    const W = game.world, J = allJobs().find(J => J.POST === post && employed(J, W, who)) || allJobs().find(J => J.POST === post && shiftsOf(J, W, who).length);
    return J ? J.MANAGER : params.POSTS[post].employer;
}

// A fault order's container (orderOf): the server's project, its task the fix, its deadline the
// asker's patience (once seen, SERVE minutes), judged by the asker (unless they're light) and by whoever judges the
// server's shift when it's missed (PostSystem). Its row says the patience left, till it's seen
function faultOrderOf(game, o) {
    const W = game.world, O = params.ORDERS, f = faultById(W, o.fault), station = orderStation(game, o);
    if (!f || !station) return null;
    const id = `order-${o.id}-${o.asked}`, served = W.happened(o.holder, `served:${o.id}`), post = orderPost(game, station);
    const fix = fixTask(game, f, `${id}-fix`, [{ event: `served:${o.id}` }]);
    // its row: the patience left while unseen (CONTENT §3), the plain label once seen (read each
    // time: a run started on it keeps its task)
    Object.defineProperty(fix, 'label', { get: () => game.world.happened(o.holder, `served:${o.id}`) !== undefined || seeing(game, o) ? faultText(f, 'label')
        : faultText(f, 'row', { left: Math.max(0, o.asked + O.PATIENCE - game.world.now) }) });
    const c = new Container({ id, label: faultText(f, 'label'), holder: o.holder, deadline: served === undefined ? o.asked + O.PATIENCE : served + O.SERVE,
        tasks: [fix], stakeholders: lightStakes(o, O.WEIGHT, [{ agent: shiftJudge(game, o.holder, post), weight: O.WEIGHT }]) });
    c.kind = 'job';
    c.orderKind = 'fix';
    c.order = o;
    return c;
}

// The faults nobody's asked about as the post's work: for each fault and each holder of a shift
// of the post that takes orders at its station (still to end), a container whose windows are
// their shifts, each holding the fix. One asked of a server is theirs as the order's instead
function faultsFrom(game) {
    const W = game.world, out = [];
    for (const f of faultsIn(W)) {
        const at = game.stationMap[f.holder], post = at && orderPost(game, at);
        if (!post) continue;
        const asked = ordersIn(W).filter(o => o.fault === f.id).map(o => o.holder), byWho = new Map();
        for (const s of presenceWindows(game).filter(x => x.shift.post === post && x.shift.to > W.now && !asked.includes(x.holder)))
            byWho.set(s.holder, [...(byWho.get(s.holder) || []), s.shift]);
        for (const [who, shifts] of byWho) {
            const c = new Container({ id: `fault-${f.id}-${who}`, label: faultText(f, 'label'), holder: who,
                windows: shifts.map(s => ({ kind: 'fault', key: s.key, from: s.from, to: s.to, goals: [],
                                            tasks: [fixTask(game, f, `fault-${f.id}-${s.key}`)] })) });
            c.kind = 'job';
            c.fault = f;
            out.push(c);
        }
    }
    return out;
}

// What a station a fault stops shows you off its fix (CONTENT §3, "Off shift: the chips"): the
// fault's chip by who's on, or due, or next (postOpensAt); null with no fault there. A fault shows
// at its own station and those it `shows` (the jam at the tray)
function faultChip(game, station) {
    const W = game.world, f = faultsIn(W).find(x => x.holder === station.id || (faultKind(x).shows || []).includes(station.id));
    const at = f && game.stationMap[f.holder], post = at && orderPost(game, at);
    if (!post) return null;
    const C = faultKind(f).chips, me = game.player && game.player.agent.name, on = serverNow(game, post);
    if (on) return on === me ? C.yours : fillIn(C.on, { who: firstName(on) });
    const next = postOpensAt(game, post);
    if (!next) return null;
    if (next.from <= W.now) return fillIn(C.due, { who: firstName(next.who) });
    return fillIn(next.who === me ? C.offYours : C.off, { who: firstName(next.who), when: whenText(next.from).replace(':00', '') });
}

// The fault someone waits on unseen, by entity (an order of theirs on it, nobody seeing it), with
// them in its station's room: their line, and the asker's mark; else null
function faultWaitedOn(game, e, seen = false) {
    const W = game.world, o = ordersIn(W).find(x => x.fault !== undefined && x.maker === e.agent.name && (seen || !seeing(game, x)));
    const f = o && faultById(W, o.fault), at = f && game.stationMap[f.holder], room = at && roomAt(game.rooms, at.x, at.y);
    return room && inRoomNow(game, e.agent.name, room.name) ? f : null;
}

// A fix someone's working on before anyone asked goes on as the order's when they're asked (the
// asker seen from then): their run on the post's fix moves to the order's, its minutes and its
// `fixing:` work kept (the two fixes' work is one item), and an NPC's choice with it. Without
// this the run's container goes with the order (faultsFrom) and the run with it, its minutes lost
function carryFix(game, server, f, o) {
    const e = game.people.find(x => x.agent.name === server), from = `fault-${f.id}-${server}`, to = `order-${o.id}-${o.asked}`;
    for (const rec of (e && e.runs ? e.runs.list : []).filter(r => r.container === from)) {
        const was = rec.task;
        Object.assign(rec, { container: to, task: `${to}-fix` });
        if (e.npcState && e.npcState.task && e.npcState.task.id === was) e.npcState.task = { ...e.npcState.task, id: rec.task, container: to };
    }
}

// What a fault's asker says while they wait in its room (saysOf)
const FAULT_SAYS = [{ when: (game, e) => !!faultWaitedOn(game, e, true), line: (game, e) => faultKind(faultWaitedOn(game, e, true)).line }];   // (waiting or being seen)

// Someone a fault stops asks whoever's on (each frame: PostSystem): an order of theirs at the
// fault's station, once, the courses rebuilt to hold it, and its toast if you're the server; a fix
// the server already has under way goes on as the order's (carryFix). A fix's work whose fault has
// gone (cleared) goes with it, once nobody's run is on it
function askAboutFaults(game) {
    const W = game.world;
    for (const i of W.items.filter(i => i.kind.startsWith('fixing:') && !faultById(W, +i.kind.slice('fixing:'.length))))
        if (!game.people.some(e => e.runs && e.runs.list.some(r => r.work === i.id))) W.useUp(i);
    for (const f of faultsIn(W)) {
        const at = game.stationMap[f.holder], post = at && orderPost(game, at), server = post && serverNow(game, post);
        const asker = server && faultAsker(game, f);
        if (!asker || asker === server || W.happened(asker, `gave-up:${f.id}`) !== undefined || orderAt(W, asker, at)) continue;
        const o = W.make(`order:${at.id}`, server, 0, { min: 0, target: 0 }, asker, { asked: W.now, fault: f.id });
        syncCourses(game, true);
        carryFix(game, server, f, o);
        if (playersOwn(game, server)) notify(game, faultText(f, 'toast', { asker: firstName(asker) }), 6);
    }
}
