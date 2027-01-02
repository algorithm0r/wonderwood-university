// Orders (DEVPLAN item 88; design/job-shape.md §1.3; params.ORDERS): something asked of someone at a
// station, with someone waiting and a limited patience: a student at Marriott's office hours, you
// at Sam's desk about the aide's job (ShopSystem), someone a fault stops (its `fault`: the
// jam's, entities/faults.js, whose task is the fix and whose asker is wherever they are), and a
// light asker's machine question at the lab's desk (its `q`: entities/labuse.js), a coffee at the
// café's counter (its `drink`: entities/cafe.js). A light asker
// (entities/askers.js) waits where they asked, or where its fault `waits`, in a body the crowd lends.
// - The asker makes it: an item `order:<station>` (the station asked at), held by its server (the
//   keeper of the post whose desk is the station's side: serverAt), `asked` the minute its patience
//   runs from. It's the print job's pattern: a `job:` made by the student, held by the printer.
// - Its container (orderOf), rebuilt from the order items as the courses are from the world
//   (syncCourses), is the server's project: one task, "See <asker>", pinned to the server's side of
//   the station, which makes `served:<order id>` as it starts and stays on while the asker works
//   (its time the server's item `seeing:<order id>`, as a lecture's is `lectured:`, so it's never
//   done while the order stands).
//   It's listed by its deadline, `asked` + PATIENCE, so the server is pulled off what they're at
//   (that run's work lands, and resumes later). Seen, it's open SERVE minutes at most.
// - The asker's tasks there (`asks`: office hours') work only while the server's run on their
//   order is on (servedHere): the shops' rule, keyed to the order. Runs are saved, so it reads only
//   state.
// - It ends (endOrder) when the asker's run on an asked task ends, or when they walk away. Unseen by
//   its deadline it's missed (PostSystem): the asker's favor toward the server falls (JUDGE.MISSED
//   × WEIGHT, unseen for now); the player, still there, keeps waiting (`asked` moves on, and a
//   toast says so), anyone else gives up. Unseen when its post's shift ends (orderShift), it ends
//   then, with no toast: missed once more if its patience had run out or the server isn't in.
//   Several askers are several orders: the soonest deadline
//   is seen first, so first come, first served.

// The orders asked now: the world's order items
const ordersIn = world => world.items.filter(i => i.kind.startsWith('order:'));

// The station an order was asked at
const orderStation = (game, o) => game.stationMap[o.kind.slice('order:'.length)] || null;

// Where an order's asker waits: a fault's at the station its kind `waits` at (the jam's owner at
// the tray), else the station asked at; or null
function askerPlace(game, o) {
    const f = o.fault !== undefined && faultById(game.world, o.fault), waits = f && faultKind(f).waits;
    return waits ? game.stationMap[waits] || null : orderStation(game, o);
}

// A station's server side: its SIDE (the office desk's is Marriott's side), else itself
const sideOf = (game, station) => game.stationMap[params.ORDERS.SIDE[station.id]] || station;

// Where an order's server works it (design/lab-aide.md §6.2): for a post whose orders are worked
// at its servers' own places (`at: 'desk'`: the café's, two at once), the desk of its server's
// shift (orderShift: the bar yours, her side of the counter Dani's); else the station's side
function serverPlace(game, o, station) {
    const post = orderPost(game, station), s = post && params.POSTS[post].at === 'desk' && orderShift(game, o);
    return (s && deskStation(game, s.desk)) || sideOf(game, station);
}

// The post that takes orders at a station: the one whose desk is its server side (the office
// desk's: Marriott's office hours), or that `serves` it (the CS Lab's printer); or null
function orderPost(game, station) {
    const side = sideOf(game, station), P = params.POSTS;
    return Object.keys(P).find(p => P[p].desk === side.id || P[p].desk === side.type || (P[p].serves || []).includes(station.id)) || null;
}

// Who serves a station from its other side, there now: the keeper of a shop's post (shopPost: Dani at
// the café's) or an order's (orderPost: Marriott at his side of the office desk, Sam at his), at
// work at the post's desk; else null
function serverOf(game, station) {
    const post = shopPost(station.type) || orderPost(game, station), who = post && keeperOf(game.world, post);
    const e = who && game.people.find(x => x.agent.name === who), at = e && workStation(e);
    return at && (at.type === params.POSTS[post].desk || at.id === params.POSTS[post].desk) ? e : null;
}

// Who serves at a station: whoever's on its post now (serverNow: the aide on theirs), else its
// keeper; or null
function serverAt(game, station) {
    const post = orderPost(game, station);
    return post ? serverNow(game, post) || keeperOf(game.world, post) : null;
}

// `asker`'s order at a station, or null
const orderAt = (world, asker, station) => world.items.find(i => i.kind === `order:${station.id}` && i.maker === asker) || null;

// An order's container: the server's project, its one task seeing the asker at the station's side.
// No goal of its own: it's listed while the order stands (by its deadline), and judged only when
// it's missed (PostSystem)
function orderOf(game, o) {
    if (o.small !== undefined) return smallOrderOf(game, o);
    if (o.fault !== undefined) return faultOrderOf(game, o);
    if (o.q !== undefined) return questionOrderOf(game, o);
    if (o.drink !== undefined) return coffeeOrderOf(game, o);
    if (isHelp(game, o)) return helpOrderOf(game, o);
    const W = game.world, O = params.ORDERS, station = orderStation(game, o), side = station && serverPlace(game, o, station);
    if (!side) return null;
    const id = `order-${o.id}-${o.asked}`, served = W.happened(o.holder, `served:${o.id}`), max = params.PRESENCE.OWN_MAX;
    const see = new NetTask({ id: `${id}-see`, label: `See ${o.maker}`, station: side.type, difficulty: 0,
        quality: { min: 0, target: max, max }, produces: [{ event: `served:${o.id}` }, { item: `seeing:${o.id}`, resume: true }] });
    see.at = side.id;
    const c = new Container({ id, label: `See ${o.maker}`, holder: o.holder, deadline: served === undefined ? o.asked + O.PATIENCE : served + O.SERVE,
        tasks: [see], stakeholders: [{ agent: o.maker, weight: O.WEIGHT }] });
    c.kind = 'job';
    c.orderKind = 'see';            // (its terms: params.ORDERS.KINDS)
    c.order = o;
    return c;
}

// Every order's container, rebuilt from the order items, and your asks for help (helpAsksOf)
const ordersFrom = game => [...ordersIn(game.world).map(o => orderOf(game, o)), helpAsksOf(game)].filter(Boolean);

// The server's run on an order, if it's on (its See): the run's record, or null
function seeing(game, o) {
    const server = game.people.find(e => e.agent.name === o.holder);
    return (server && server.runs && server.runs.list.find(r => r.container.startsWith(`order-${o.id}-`))) || null;
}

// The other party to an order being seen, for its asker or its server (an entity), or null
function orderPartner(game, entity) {
    const name = entity.agent && entity.agent.name;
    if (!name) return null;
    for (const o of ordersIn(game.world)) {
        const other = o.holder === name ? o.maker : o.maker === name ? o.holder : null;
        if (other && seeing(game, o)) return game.people.find(e => e.agent.name === other) || null;
    }
    return null;
}

// The shift an order waits on: its post's first window ending after it was asked (presenceWindows), or null
function orderShift(game, o) {
    const station = orderStation(game, o), post = station && orderPost(game, station);
    return presenceWindows(game, o.holder).map(c => c.shift).filter(s => s.post === post && s.to > o.asked)
        .sort((a, b) => a.to - b.to)[0] || null;
}

// Whether `asker` is being seen at a station now: the server's run on their order there is on
const servedHere = (game, asker, station) => { const o = orderAt(game.world, asker, station); return !!o && !!seeing(game, o); };

// `asker` asks at a station: their order, made once (the courses rebuilt to hold it), with what it
// carries (`extra`: a hand up's bug), or null if nobody serves there
function askAt(game, asker, station, extra = {}) {
    const W = game.world, server = serverAt(game, station);
    if (!server) return null;
    const had = orderAt(W, asker, station);
    if (had) return had;
    const o = W.make(`order:${station.id}`, server, 0, { min: 0, target: 0 }, asker, { asked: W.now, ...extra });
    syncCourses(game, true);
    return o;
}

// An order ends: used up with the server's time on it and anything made for it, the courses
// rebuilt without it (the server's run on it ends with it)
function endOrder(game, o) {
    const W = game.world;
    for (const i of [...W.held(o.holder, `seeing:${o.id}`), ...W.held(o.holder, `made:${o.id}`), ...W.held(o.holder, `said:${o.id}`)]) W.useUp(i);   // (a coffee made for it poured out: 71b; 91, its answer)
    W.useUp(o);
    syncCourses(game, true);
    // (its server, if they're an NPC, thinks again at once, not at the next minute: Dani back at
    // her post between coffees, the tester 12-30)
    const server = game.people && game.people.find(e => e.agent && e.agent.name === o.holder);
    if (server && server.npcState) server.npcState.thought = null;
}

// Whether someone (an entity) waits on an order unseen, here to be seen or wherever a fault keeps
// them (faultWaitedOn: in its room): they wear the asker's mark (RenderSystem)
// (90a) Or they're asking something else, unanswered (an inviter's ask: ASKING, each a test of
// (game, e) that the files with asks add: entities/nights.js)
const ASKING = [];
const waitingAsker = (game, e) => !!game.world && (ordersIn(game.world).some(o => o.maker === e.agent.name && !seeing(game, o) &&
    (o.fault === undefined || !!faultWaitedOn(game, e))) || ASKING.some(asks => asks(game, e)));

// What the asker reads at the station while their order waits (its post's words, CONTENT §3), or
// null: the server not in yet, or with someone else
function orderLine(game, asker, station) {
    const o = orderAt(game.world, asker, station), post = orderPost(game, station), words = post && params.POSTS[post].words;
    if (!o || !words || seeing(game, o)) return null;
    if (!postOpen(game, post)) return words.notIn;
    const other = ordersIn(game.world).find(x => x !== o && x.holder === o.holder && seeing(game, x));
    return other ? fillIn(words.busy, { who: firstName(other.maker) }) : null;
}

// What a station asked at says outside its post's hours (Marriott's office desk: "Office hours Tue
// and Thu, 2–4."), from the post's hours, or null
function askHoursLine(game, station) {
    const post = orderPost(game, station), P = post && params.POSTS[post];
    if (!P || !P.words || !P.words.hours || !P.hours) return null;
    const hour = m => ((Math.floor(m / 60) + DAY_START_HOUR - 1) % 12) + 1, b = P.hours;
    const days = [...new Set(b.flatMap(h => h.days))].sort((x, y) => x - y).map(d => DAY_NAMES[d - 1]).join(' and ');
    return fillIn(P.words.hours, { days, span: `${hour(b[0].from)}–${hour(b[0].to)}` });
}
