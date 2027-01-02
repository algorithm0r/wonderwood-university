// Light askers (DEVPLAN 73b; design/lab-aide.md §2.1 and §6, built once for the lab and the café):
// someone by seed who asks at a station and waits there, with nobody holding favor for them.
// - A light asker is a name `light:<n>`, n a crowd roster seed (params.CROWD.ROSTER): the maker of
//   an order or a print job, with a first name by n (params.ASKERS.NAMES) and no agent. While an
//   order of theirs stands, the crowd lends them a body at the station they wait at
//   (params.ASKERS.WAIT: CrowdSystem), its own roster seed's while it's free, with the asker's mark
//   while they wait unseen (RenderSystem).
// - Who comes, and when, is drawn by the clock (clockDraw): the same minute gives the same draw in
//   any game, played frame by frame or skipped, before a save or after a load. The game has no seed
//   of its own to draw from (its dice are a stream a skip draws differently), so, as with the
//   weather and the crowd's counts, every game's light askers are the same ones.
// - Missed, an order of theirs costs the server only with whoever else judges it (lightStakes),
//   and they don't ask again (PostSystem: judgeOrder).
// - As their body comes, they say their order's line over it (askerLineOf, sayOver: 71b), and a
//   body goes only once what they're saying is said (a coffee's thanks).
// It holds nothing: what a light asker asked is the world's items, and their body is the crowd's.

const LIGHT = 'light:';
const isLight = who => typeof who === 'string' && who.startsWith(LIGHT);
const lightSeed = who => +who.slice(LIGHT.length);
const lightName = who => params.ASKERS.NAMES[lightSeed(who) % params.ASKERS.NAMES.length];

// A whole number drawn for `key` (a whole number: what's drawn) at world minute `m` (functions, so a
// check can plant a draw that isn't the clock's)
function clockDraw(key, m) { return cellHash(m, key); }

// Whether someone comes at world minute `m`, at `perHour` on average
function comesAt(key, m, perHour) { return clockDraw(key, m) % 1000000 < perHour / 60 * 1000000; }

// Who comes for `key` at world minute `m`: a light asker
function lightAt(key, m) { return `${LIGHT}${clockDraw(key + 1, m) % params.CROWD.ROSTER}`; }

// Whether an asker drawn for world minute `m` would have given up by now (design/lab-aide.md §2.1,
// §6.4): a minute the clock jumped over (a night's sleep) whose asker asks nothing, so waking
// doesn't find the morning's askers all at once; one still in time asks as of `m` (a skip's
// frames are a fraction of a minute: they come as played). The questions', hand-ups' and
// coffees' one guard
function gaveUpBy(W, m) { return W.now - m >= params.ORDERS.PATIENCE; }

// An order's stakeholders who judge its server: its asker at `weight` unless they're light, and
// `others` ({ agent, weight })
function lightStakes(o, weight, others = []) { return [...(isLight(o.maker) ? [] : [{ agent: o.maker, weight }]), ...others]; }

// What a light asker says as their body comes, by their order `o` (71b): a coffee's line (by its
// seed, cafeLine), a question's, a fault's, a hand up's; else null
function askerLineOf(game, o) {
    const U = params.LAB_USE;
    if (o.drink !== undefined) return cafeLine(o, params.CAFE.WORDS.asks, 0);
    if (o.q !== undefined) return U.QUESTIONS[o.q] ? U.QUESTIONS[o.q].line : null;
    if (o.fault !== undefined) { const f = faultById(game.world, o.fault); return f ? faultKind(f).line : null; }
    return isHelp(game, o) ? helpWords(o).line : null;
}

// The crowd's chair in cell [c, r] as an asker's place: seated, facing north, typing if it's at
// keys, as the crowd sits (crowdPlaces); or null. Worked out once a game
function askerChair(game, [c, r]) {
    const cache = game.askerChairs || (game.askerChairs = new Map()), k = `${c},${r}`, ts = game.currentLevel.tileSize;
    if (!cache.has(k)) {
        const s = game.readSeats.find(s => s.type === 'chair' && Math.floor(s.x / ts) === c && Math.floor(s.y / ts) === r);
        cache.set(k, s ? { x: s.x, y: s.y, sit: true, row: 4, type: atKeysOf(game)(s) } : null);
    }
    return cache.get(k);
}

// The light askers waiting now: for each order a light asker made, where they wait (askerPlace:
// a point and a facing, params.ASKERS.WAIT; at a `line`, its places, `line`, the first free one
// theirs as they come: CrowdSystem.askers; at a `chair`, seated in it: askerChair), whether
// they're seen yet, and who
function lightWaits(game) {
    const W = game.world, out = [];
    if (!W) return out;
    for (const o of ordersIn(W).sort((a, b) => a.id - b.id)) {
        if (!isLight(o.maker)) continue;
        const place = askerPlace(game, o), wait = place && params.ASKERS.WAIT[place.id];
        if (!wait) continue;
        const line = wait.line ? askerLine(game, place) : null;
        const spot = line ? line[0] : wait.chair ? askerChair(game, wait.chair) : wait.table ? askerTableSeat(game, place, o) : wait;
        // (seen once served too: a coffee for here, made and on its way, 71b)
        if (spot) out.push({ order: o, who: o.maker, spot, line, seen: !!seeing(game, o) || W.happened(o.holder, `served:${o.id}`) !== undefined });
    }
    return out;
}

// The chairs at a table station's table a light asker may take (game.tableChairs: seated side on,
// `lap`): those no named person sits in (seatOf: the player at the table, or anyone dressed from
// the wardrobe; one to a seat, whoever got there first)
function askerTableSeats(game, station) {
    const named = game.people.map(e => seatOf(game, e)).filter(Boolean);
    return (game.tableChairs.get(station.id) || []).filter(c => !named.some(s => sameSeat(s, c)));
}

// An order's chair at its table: the light askers' orders there, first asked first, each the next chair
function askerTableSeat(game, station, o) {
    const seats = askerTableSeats(game, station), here = ordersIn(game.world).filter(x => isLight(x.maker) && x.kind === o.kind).sort((a, b) => a.id - b.id);
    return seats[here.indexOf(o)] || null;
}

// The places in line at a station (crowdLine: on south from it, in its room), ASKERS.LINE of them,
// worked out once
function askerLine(game, station) {
    const lines = game.askerLines || (game.askerLines = {});
    if (!lines[station.id]) {
        const room = roomAt(game.rooms, station.x, station.y), name = room && (room.name || room.id);
        lines[station.id] = crowdLine(game, station, p => { const r = roomAt(game.rooms, p.x, p.y); return !!r && (r.name || r.id) === name; }, params.ASKERS.LINE);
    }
    return lines[station.id];
}
