// The café's orders (DEVPLAN 71a, 71b; design/lab-aide.md §6; params.CAFE): while its post has a server
// (Dani in her hours, you on your shift beside her: serversNow), its crowd's light askers
// (entities/askers.js) order a coffee at the counter, PER_PERSON an hour for each person in it and
// PER_LINE for each in its morning line, by a running tally of the day (cafeHalf), and an hour of
// your shift with none brings a passer-by (cafeFloor): drawn by the clock, so a skip and a load make
// the same ones (postUse). An order goes to whoever holds fewer (serverFor: a
// tie to you), and stays theirs. It's made at its server's own place (serverPlace: the bar, or her
// side of the counter), one STEP-minute step, no skill, and handed across: its success ends it
// (answeredOrderOf), its server saying a line as it goes across. The asker waits in the line at the counter (ASKERS.WAIT); missed, it costs
// the server with whoever judges their shift (Dani for you), and the asker goes.
// (71c) On Tuesdays the professors come for coffee (askForCoffee): named askers, each ordering for
// here at their seat at the communal table; one missed costs its server with them too.
// Holds nothing: the orders are the world's.

// A coffee's container (orderOf): making it at its server's place, one step, no skill; as it's
// handed across, the server's line, and for here the asker's thanks (cafeLine). A named asker (a
// professor, 71c) judges it at ASKER_WEIGHT; a light one not at all (lightStakes)
function coffeeOrderOf(game, o) {
    const C = params.CAFE, W = C.WORDS, station = orderStation(game, o), place = station && serverPlace(game, o, station);
    if (!place) return null;
    const words = { asker: firstName(o.maker) }, here = station.id !== C.AT;
    const handed = { line: cafeLine(o, [...W.handOver, here ? W.forHere : W.toGo], 1), thanks: here ? cafeLine(o, W.thanks, 2) : null };
    // (a named asker's coffee brought is their `coffee-brought:<day>`: their mug, mugOf)
    const done = isLight(o.maker) ? null : world => { world.happen(o.maker, coffeeDay('coffee-brought', world.now)); return []; };
    return answeredOrderOf(game, o, place, { name: 'coffee', label: fillIn(W.label, words), row: fillIn(W.row, { ...words, left: '{left}' }),
        difficulty: 0, step: C.STEP, weight: C.ASKER_WEIGHT, handed, done, ...(here ? { bring: { station, label: fillIn(W.bring, words) } } : {}) });
}

// The professors' coffee (71c; design/lab-aide.md §6.5; params.CAFE.COFFEE), each frame (PostSystem):
// on its days, each of its cast, there for it (their gig at their seat, arrived, in reach of it),
// orders a coffee for here at their seat of whoever's on (serverNow: Dani, as the shifts stand),
// once that day (their `coffee:<day>`, so a load doesn't order again), saying their line; the toast
// if it's yours. Missed, it's judged as any coffee, and they sit on without it till the gig ends
function askForCoffee(game) {
    const C = params.CAFE, K = C.COFFEE, W = game.world, server = serverNow(game, C.POST);
    if (!server || !daysHold(K.days, game.clock)) return;
    for (const [name, me] of Object.entries(K.who)) {
        const e = game.people.find(x => x.agent.name === name), at = game.stationMap[me.at], gig = e && e.npc && e.npc.gig, done = coffeeDay('coffee', W.now);
        if (!at || !gig || gig.from !== me.from || gig.to !== K.to || e.npcState.state !== 'at-work' || !inReach(e, at) ||
            W.happened(name, done) !== undefined || orderAt(W, name, at)) continue;
        W.make(`order:${at.id}`, server, 0, { min: 0, target: 0 }, name, { asked: W.now, drink: 0 });
        W.happen(name, done);
        syncCourses(game, true);
        sayOver(game, name, me.asks, 0, server);
        if (playersOwn(game, server)) notify(game, fillIn(C.WORDS.toastHere, { asker: firstName(name) }), 6);
    }
}

// A coffee's fact for a day: `<kind>:<the day of world minute m>` (asked, brought)
const coffeeDay = (kind, m) => `${kind}:${dayOfMinute(m)}`;

// The mug in front of someone seated side on at a two-top, or null: a light asker whose coffee for
// here was brought (Bring's `answered:<order>`, its server's: the order is gone by then), while
// their body sits there, till it goes (their thanks said: CrowdSystem), fading with it. Which of
// the two mugs by their body's seed. { image, x, y, line, by }: its top left, in world px, on the
// table's top (its chair's `table`, tableSeats) on its sitter's side of the middle, the line it's drawn at (params.TOP_SORT:
// over the top) and whose it is (the lead, 12-31: view only, from the world's events; the
// player's bought coffee leaves none, so they have none). A named asker's (a professor at the
// communal table, 71c) is at their seat's `mug` once theirs was brought today (coffee-brought), for
// as long as they sit there, drawn just after the table, behind its sitters
function mugOf(game, e) {
    const p = e.passerby, M = params.CAFE.MUG, A = params.ART_SCALE, W = game.world, seat = e.agent && e.animator && e.animator.seat;
    if (!W) return null;
    if (seat) {
        const image = seat.mug && W.happened(e.agent.name, coffeeDay('coffee-brought', W.now)) !== undefined && cafeMug(seat.mug.i);
        return image ? { image, x: seat.mug.x, y: seat.mug.y, line: seat.table.y + 1, by: e } : null;
    }
    if (!p || p.asker === undefined || !p.spot || !p.spot.lap || !p.spot.table || p.spot.table.top === undefined) return null;
    if (!game.people.some(o => game.world.happened(o.agent.name, `answered:${p.asker}`) !== undefined)) return null;
    const image = cafeMug(p.seed % M.at.length), t = p.spot.table, toward = Math.sign(p.spot.x - t.x);
    return image && { image, x: Math.round(t.x + (toward * M.side - M.w / 2) * A), y: Math.round(t.top + (M.down + 1 - M.h) * A), line: t.y + params.TOP_SORT + 1, by: e };
}

// The i-th mug (params.CAFE.MUG), cut once from its image (null till it's loaded)
const CAFE_MUGS = [];
function cafeMug(i) {
    if (CAFE_MUGS[i]) return CAFE_MUGS[i];
    const M = params.CAFE.MUG, from = ASSET_MANAGER.getAsset(M.image), [x, y] = M.at[i];
    if (!from || !from.width) return null;
    const c = document.createElement('canvas'), cx = c.getContext('2d');
    c.width = M.w; c.height = M.h;
    cx.drawImage(from, x, y, M.w, M.h, 0, 0, M.w, M.h);
    c.src = `${M.image}:mug${i}`;   // a name, as an image's (the light's tinted copies are kept by it)
    return CAFE_MUGS[i] = c;
}

// One of `lines` for order `o`, by its seed (KEYS.say + `k`): the same order says the same
function cafeLine(o, lines, k) { return lines[cellHash(o.id, params.CAFE.KEYS.say + k) % lines.length]; }

// Where an order asked at world minute `m` is had (71b, design/lab-aide.md §6.3): from a `line`
// hour of the crowd, to go (the counter); else for here, at a table with a chair free (its tables in
// an order drawn for the minute, KEYS.table), or to go if none is
function cafeTableFor(game, m) {
    const C = params.CAFE, W = game.world;
    if (crowdRoomCount(game, C.ROOM, clockAt(m), false).line) return null;
    const n = C.TABLES.length, k = clockDraw(C.KEYS.table, m) % n;
    for (let i = 0; i < n; i++) {
        const t = game.stationMap[C.TABLES[(k + i) % n]];
        if (t && ordersIn(W).filter(o => o.kind === `order:${t.id}`).length < askerTableSeats(game, t).length) return t;   // (a chair a named person sits in isn't free)
    }
    return null;
}

// The café's orders (71b, design/lab-aide.md §6.4): a tally, not a rate. Every minute of the day
// adds the rule's share, PER_PERSON / 60 an order for each person in the café and PER_LINE / 60
// for each in its line (cafeRate); each half hour of the clock brings the whole orders the running
// tally crossed in it, counted from a fraction drawn for the day (KEYS.day), the i-th at a minute
// drawn in the half hour (KEYS.order + 2i: a minute taken moves to the next) and its asker drawn
// with it. Worked out from the clock, never kept: a skip and a load make the same ones. Each
// [minute, key] of the half hour starting at world minute `h`
function cafeHalf(game, h) {
    const C = params.CAFE, cache = game.cafeHalves || (game.cafeHalves = new Map());
    if (!cache.has(h)) {
        const d0 = h - minuteParts(h).minute, u = clockDraw(C.KEYS.day, d0) / 2 ** 32;
        let T = 0, e = 0;
        for (let m = d0; m < h; m++) T += cafeRate(game, m) / 60;
        for (let m = h; m < h + 30; m++) e += cafeRate(game, m) / 60;
        const n = Math.floor(T + e + u) - Math.floor(T + u), taken = new Set(), out = [];
        for (let i = 0; i < n; i++) {
            let x = clockDraw(C.KEYS.order + 2 * i, h) % 30;
            while (taken.has(x)) x = (x + 1) % 30;
            taken.add(x);
            out.push([h + x, C.KEYS.order + 2 * i]);
        }
        cache.set(h, out);
    }
    return cache.get(h);
}

// The rule's orders an hour at world minute `m`, by the café's crowd then (staffed or not: Dani
// keeps its hours), in that day's weather; worked out once a minute a game
function cafeRate(game, m) {
    const C = params.CAFE, rates = game.cafeRates || (game.cafeRates = new Map());
    if (!rates.has(m)) { const c = crowdRoomCount(game, C.ROOM, clockAt(m), false); rates.set(m, c.count * (c.line ? C.PER_LINE : C.PER_PERSON)); }
    return rates.get(m);
}

// The floor (71b): an hour of your café shift that the tally gave no order gets one passer-by, at a
// minute drawn for the hour (KEYS.floor), while the café's open (before its crowd's closing): to
// go, whatever the hour, as they came in for one. [minute, key] or null
function cafeFloor(game, m) {
    const C = params.CAFE, me = game.player && game.player.agent.name;
    if (!C.PER_PERSON && !C.PER_LINE) return null;           // (a café whose rule brings none brings no passer-by either)
    const s = me && presenceWindows(game, me).map(c => c.shift).find(s => s.post === C.POST && m >= s.from && m < s.to);
    if (!s) return null;
    const h0 = s.from + Math.floor((m - s.from) / 60) * 60, last = cafeLast(game, h0);
    if (last <= h0 || [h0, h0 + 30].some(h => cafeHalf(game, h).some(([t]) => t >= h0 && t < h0 + 60))) return null;
    const x = h0 + clockDraw(C.KEYS.floor, h0) % Math.min(60, last - h0);
    return x < last ? [x, C.KEYS.floor] : null;
}

// The first world minute from `from` on, within its hour, that the café's crowd has gone (CLOSING), or the hour's end
function cafeLast(game, from) {
    const b = game.currentLevel.buildings.find(b => b.name === params.CAFE.ROOM), today = b && hoursToday(b, clockAt(from));
    if (!today) return from;
    const end = from - minuteParts(from).minute + Math.round((today[1] - params.CROWD.CLOSING - DAY_START_HOUR) * 60);
    return Math.min(from + 60, end);
}

// The café's use for a minute it's open: the coffees the tally (or the floor) brings at `m`, as of
// that minute. A minute the clock jumped over (a night's sleep) whose asker would have given up by
// now orders nothing (gaveUpBy): waking to the morning's line all at once at the counter isn't the café
function cafeMinute(game, m, scale, post) {
    const C = params.CAFE, W = game.world, at = game.stationMap[C.AT];
    if (!at || gaveUpBy(W, m)) return;
    const h = m - minuteParts(m).minute % 30, floor = cafeFloor(game, m);
    for (const [t, key] of [...cafeHalf(game, h), ...(floor ? [floor] : [])]) {
        if (t !== m) continue;
        const asker = lightAt(key, h), server = serverNow(game, post);
        if (!server || ordersIn(W).some(o => o.maker === asker && o.drink !== undefined)) continue;
        const table = key === C.KEYS.floor ? null : cafeTableFor(game, m), where = table || at;   // (the floor's passer-by came in for one to go)
        W.make(`order:${where.id}`, server, 0, { min: 0, target: 0 }, asker, { asked: m, drink: 0 });
        syncCourses(game, true);
        if (playersOwn(game, server)) notify(game, fillIn(table ? C.WORDS.toastHere : C.WORDS.toast, { asker: firstName(asker) }), 6);
    }
}

POST_USES.cafe = { minute: cafeMinute };
