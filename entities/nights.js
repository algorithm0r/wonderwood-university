// Nights of friends (DEVPLAN 90a; design/friendship.md §1-§3; params.JOBS' entries with an ASK, the
// first karaoke at the Ballast with Jordan; their words CONTENT §4). Friendship is favor with no
// marks: only showing up counts, in shows (FRIEND_SHOW). A night is a job on the job's own machinery
// (entities/job.js, systems/job.js), nobody hired into it and nothing drawn:
// - its shift is presence of its post (the Ballast's nights, staffed by nobody), its line an hour
//   before, judged at its close by the inviter, the job's MANAGER, at SHIFT_WEIGHT: there a show,
//   part of it half, a yes and not there −1 show (JobSystem.settle). No pay, no floor;
// - the inviter asks (an offer with a deadline, not an order, §2): the ask is up from its weekday
//   the week before (ASK: Thursday 6:00), the first night's from your registration, until he heads
//   out (ASK.until, 18:45), and it's asked (`asked:<job>:<day>`, yours) the first time it reaches
//   you: his line shown over him, or talking to him. While it stands it's his line and he wears the
//   asker's mark (ASKING, waitingAsker); nothing goes on the work list. His talk panel has the
//   answers (nightActions):
//   - yes: the night's `shift:<job>:<day>`, as a draw would assign it; greyed, saying why, for a
//     night a window you hold keeps you from (keepable's clashOf);
//   - no (`declined:<job>:<day>`), DECLINE_FAVOR with him; the ask, asked and unanswered when he
//     heads out, lapses the same (`lapsed:<job>:<day>`), without a word. Either costs nothing when
//     a window you hold is why;
//   - after a yes, till he heads out, "Can't make it after all": the job's drop (DROP_FAVOR);
// - turning up is a yes: in its room during a night you hold no shift of, you're given it then
//   (`shift:<job>:<day>`, or, after a yes taken back, `shift:<job>:<day>:came`), so it's judged
//   from when you came (its presence counts from then); a rung's night he never asked you to only with
//   him, in earshot, and Seattle's bus never: it takes a yes (the lead, 1-1). What a no or a take-back cost stands. His
//   line as you come in is the job's arrival (JobSystem.arrive: WORDS.came);
// - its small things (SMALL) are orders addressed to whoever's on (the post's use, as the lab's
//   questions: drawn by the clock, a minute a night, made only with you in the room then and if
//   it's for then: smallFor), each asked by its asker at their station and done where its kind
//   says (smallOrderOf). Their kind's terms (ORDERS.KINDS): answered, a quarter show with the
//   asker; let go, nothing, and its line;
// - meeting (90b, §4): `met:<name>`, yours, from an introduction answered (with MEET_FAVOR from
//   the newcomer), talking to an inviter, or the first time either of you sees the other's order
//   (meetByOrders). Sam's talk waits on it, and the regulars judge only once they've met you;
// - at its close, after the inviter's judging, the REGULARS there who had met you by then, at
//   REGULAR_WEIGHT, on a night you came to (judgeRegulars);
// - the lines (NIGHT_SAYS): the inviter's ask while it stands; after a yes broken, "missed you"
//   until his next ask; at the night, each small thing's asker's while it waits, and while you're
//   on it (the duet's at the mic, Sam's talk a step at a time); the inviter's at the booth, and the
//   regulars' at their places (SEATS), one a stretch.
// - (90c, §4, the ladder) the bigger nights (params.JOBS friday, seattle), asked only while the
//   inviter's favor is at least their rung (ASK.favor), one ask at a time, the soonest night's
//   (askWindow); several nights on one post, each its own minutes (nightAt). Seattle is off the
//   map: the bus at the shelter, its fare, and a skip to its end (busStop). His greeting as you come
//   in is from before a night begins (greet)
// It holds nothing: every fact is an event, an item or the world's favor.

// The nights' jobs (params.JOBS with an ASK)
const NIGHT_JOBS = Object.values(params.JOBS).filter(J => J.ASK);

// A line of a list drawn by the clock for `n` (a day, an order's id) and a key: "one by seed"
const drawnLine = (lines, n, key) => lines[cellHash(n, key) % lines.length];

// J's night on an absolute day, a slot ({ day, from, to }), in a week its nights run (and, a
// night of some weeks only, one of its ON_WEEKS: Seattle's); else null
function nightOn(J, game, day) {
    const s = day > 0 && slotOn(J, day);
    return s && J.WEEKS.includes(game.quarter.weekType(weekOfDay(day))) && (!J.ON_WEEKS || J.ON_WEEKS.includes(weekOfDay(day))) ? s : null;
}

// J's ask for its night `s`, { from, to }: up from its weekday the week before, not before the
// player's registration (none until then), nor (91) before you've met them if it says (`met`:
// Alex's), until the inviter heads out; or null. (90c) A rung's
// only while it's open (rungOpen); and one ask at a time: not before the ask of the night before
// it is answered, or he's headed out (askBefore, answeredAt)
function askWindow(J, game, s, depth = 0) {
    const A = J.ASK, W = game.world, me = game.player.agent.name, reg = W.happened(me, 'registration-exited');
    const met = A.met ? W.happened(me, `met:${J.MANAGER}`) : reg;      // (91) Alex's: only once you've met them, from then
    if (!s || reg === undefined || met === undefined || !rungOpen(J, game, s)) return null;
    const prev = depth < 3 ? askBefore(J, game, s, depth) : null;
    return { from: Math.max(reg, met, dayStart(s.day - askBack(J, s)) + A.minute, prev ? answeredAt(prev.J, W, me, prev.s, prev.ask) : -Infinity),
             to: dayStart(s.day) + A.until };
}

// How many days before its night `s` J's ask goes up (its ASK.day, the week before: Thursday's for
// a Sunday, Monday's for a Saturday)
const askBack = (J, s) => ((s.day - 1) % 7 + 1 - J.ASK.day + 7) % 7 || 7;

// Whether a rung's night is asked (§4): the inviter's favor at least its ASK.favor (karaoke's has
// none: always), or it's been asked or answered already, which stands whatever his favor does
function rungOpen(J, game, s) {
    const W = game.world, me = game.player.agent.name;
    return !J.ASK.favor || W.favorOf(J.MANAGER, me) >= J.ASK.favor || W.happened(me, `asked:${J.ID}:${s.day}`) !== undefined || !!nightAnswer(J, W, me, s.day);
}

// The ask before J's for night `s`: the inviter's latest night in the six days before it that's
// asked at all (askWindow), { J, s, ask }; or null
function askBefore(J, game, s, depth) {
    for (let d = s.day - 1; d > s.day - 7; d--)
        for (const K of NIGHT_JOBS.filter(K => K.MANAGER === J.MANAGER)) {
            const n = nightOn(K, game, d), ask = n && askWindow(K, game, n, depth + 1);
            if (ask) return { J: K, s: n, ask };
        }
    return null;
}

// When J's ask for night `s` was done with: answered (a yes, a no), lapsed, or he headed out, the first
const answeredAt = (J, W, who, s, ask) => Math.min(ask.to, ...[shiftKey(J, s.day), `declined:${J.ID}:${s.day}`, `lapsed:${J.ID}:${s.day}`]
    .map(k => W.happened(who, k)).filter(t => t !== undefined));

// The night of J whose ask is up now, its slot with its ask ({ ...s, ask }), or null
function nightAsked(J, game) {
    const now = game.world.now;
    for (let d = dayOfMinute(now); d <= dayOfMinute(now) + 7; d++) {
        const s = nightOn(J, game, d), ask = askWindow(J, game, s);
        if (ask && now >= ask.from && now < ask.to) return { ...s, ask };
    }
    return null;
}

// What's become of J's ask for its night on `day`, for `who`: 'yes' (a shift of it assigned),
// 'taken back', 'no', 'lapsed', or null (unanswered)
function nightAnswer(J, W, who, day) {
    if (W.happened(who, `dropped:${J.ID}:${day}`) !== undefined) return 'taken back';
    if (W.happened(who, shiftKey(J, day)) !== undefined) return 'yes';
    if (W.happened(who, `declined:${J.ID}:${day}`) !== undefined) return 'no';
    if (W.happened(who, `lapsed:${J.ID}:${day}`) !== undefined) return 'lapsed';
    return null;
}

// Whether `who` said yes to night `s` before it began, and kept it (not taken back)
const saidYes = (J, W, who, s) => W.happened(who, shiftKey(J, s.day)) < s.from && W.happened(who, `dropped:${J.ID}:${s.day}`) === undefined;

// J's ask standing now, unanswered (its night's slot with its ask), or null
function askStanding(J, game) {
    const s = nightAsked(J, game);
    return s && !nightAnswer(J, game.world, game.player.agent.name, s.day) ? s : null;
}

// How many of J's nights `who` has been to before `day` (any of it: its presence counted)
const nightsBeen = (J, W, who, day) => W.items.filter(i => i.holder === who && i.kind.startsWith(`present:${J.ID}:`) &&
    parseInt(i.kind.split(':')[2], 10) < day && i.quality > 0).length;

// Whether an inviter (an entity) is asking you something you haven't answered (their ask standing):
// they wear the asker's mark (ASKING). Off before your registration
function asksYou(game, e) {
    const W = game.world, me = game.player && game.player.agent && game.player.agent.name;
    if (!me || !e.agent || !game.quarter || W.happened(me, 'registration-exited') === undefined) return false;
    return NIGHT_JOBS.some(J => J.MANAGER === e.agent.name && !!askStanding(J, game));
}
ASKING.push(asksYou);

// Talking to an inviter (an entity) is meeting them, `met:<name>` (Jordan's greeting at the tutorial is his:
// SceneSystem); whether it's the first time. Only inviters for now: 90b's introductions make everyone else's
function meetInviter(game, e) {
    if (!NIGHT_JOBS.some(J => e && e.agent && J.MANAGER === e.agent.name)) return false;
    const me = game.player.agent.name, met = `met:${e.agent.name}`, first = game.world.happened(me, met) === undefined;
    game.world.happen(me, met);
    return first;
}

// The ask an inviter (an entity) stands asking you now (asksYou), its line; else null: while it stands, it's
// what their talk panel says, over its answers (NPCDialogueSystem.talking)
function askNow(game, e) {
    if (!asksYou(game, e)) return null;
    const J = NIGHT_JOBS.find(J => J.MANAGER === e.agent.name && askStanding(J, game));
    return askLine(J, game, askStanding(J, game));
}

// The ask's line (CONTENT §4): an ask up the night's own day (askWindow: the night of the day you
// registered), `tonight`; else the week's (the
// week its ask goes up in, from week 1, and round again), a `{ been }` one only once you've been to a
// night, else the one before it. (90c) A rung's: by seed (`seeded`: Finn's set, Alex's book club), or
// its week's (`weeks`: Seattle's)
function askLine(J, game, s) {
    const A = J.WORDS.ask, me = game.player.agent.name, up = askWindow(J, game, s);
    if (A.weeks) return A.weeks[weekOfDay(s.day)];
    if (A.seeded) return drawnLine(A.seeded, s.day, J.KEYS.ask);
    if (up && dayOfMinute(up.from) === s.day) return A.tonight;
    const i = (weekOfDay(s.day - askBack(J, s)) - 1) % A.weekly.length, line = A.weekly[i];
    return typeof line === 'string' ? line : nightsBeen(J, game.world, me, s.day) ? line.been : A.weekly[i - 1];
}

// The night of J's whose yes was broken (said, kept, and not come to), if it's "missed you" time:
// from the next day's start until his next ask of it goes up, or (90c) its MISSED window, minutes
// from the start of the night's day (Friday's, 6:00 till noon the next day; the book club's, 91,
// from its close till noon on Monday); else null
function brokenYes(J, game) {
    const W = game.world, me = game.player.agent.name, today = dayOfMinute(W.now), M = J.MISSED;
    for (let d = today; d >= today - 7; d--) {
        const s = nightOn(J, game, d), next = s && !M && askWindow(J, game, nightOn(J, game, d + 7));
        const from = dayStart(d) + (M ? M.from : 24 * 60), end = M ? dayStart(d) + M.until : next ? next.from : Infinity;
        if (!s || W.now < from || W.now >= end || !saidYes(J, W, me, s)) continue;
        if (!shiftsOf(J, W, me).some(x => x.day === d)) continue;
        const made = W.held(me, `present:${J.ID}:${d}`)[0];
        return made && made.quality > 0 ? null : s;
    }
    return null;
}

// J's night on now with you in its room, or null
function nightHere(J, game) {
    const W = game.world, s = nightOn(J, game, dayOfMinute(W.now)), room = buildingOf(game, J.STATION);
    return s && W.now >= s.from && W.now < s.to && room && inRoomNow(game, game.player.agent.name, room.name) ? s : null;
}

// The inviter's line at the booth: the stretch of the night it is, one of its lines by seed (a
// `{ second }` one only from your second night)
function boothLine(J, game, s) {
    const B = J.WORDS.booth, at = game.world.now - s.from, i = B.reduce((k, b, j) => at >= b.from ? j : k, 0);
    const been = nightsBeen(J, game.world, game.player.agent.name, s.day) > 0;
    const lines = B[i].lines.filter(l => typeof l === 'string' || been).map(l => typeof l === 'string' ? l : l.second);
    return drawnLine(lines, s.day, J.KEYS.booth + i);
}

// A small thing of J's waiting on you, its asker `asker`'s, unseen: the order, or null
const smallWaiting = (J, game, asker) => ordersIn(game.world).find(o => o.small !== undefined && o.maker === asker && orderNight(game, o) === J &&
    o.holder === game.player.agent.name && !seeing(game, o) && game.world.happened(o.holder, `served:${o.id}`) === undefined) || null;

// A small thing of J's kind `k` you're on now (its server's run on it: seeing), or null
const smallSeen = (J, game, k) => ordersIn(game.world).find(o => o.small === J.SMALL.indexOf(k) && orderNight(game, o) === J &&
    o.holder === game.player.agent.name && !!seeing(game, o)) || null;

// The night a small thing's order is of (its place in that night's SMALL is `o.small`): its
// station's post's night as it was asked (the tester, 1-1: Friday's "up front", third on its
// list, read as karaoke's duet, third on karaoke's), or null
function orderNight(game, o) { const st = orderStation(game, o); return st ? nightAt(game, orderPost(game, st), o.asked) : null; }

// Who an intro's order is for: its `meet`, the place in its kind's `at` of who it's for (an item
// holds numbers); else null
const newcomerOf = (k, o) => o.meet !== undefined && typeof k.at !== 'string' ? Object.keys(k.at)[o.meet] : null;

// What a small thing's asker says while it waits (`waiting`: one by seed; an intro's, by who it's for)
const waitingLine = (J, k, o) => Array.isArray(k.words.waiting) ? drawnLine(k.words.waiting, o.id, J.KEYS.wait) : k.words.waiting[newcomerOf(k, o)];

// How many of a kind's small things `who` has answered on nights before `day` (a Friday counts as a night)
const heardBefore = (W, who, k, day) => W.eventsOf(who, `${k.kind}:`).filter(([e]) => !e.endsWith(`:${day}`)).length;

// Sam's talk for an order (`talks`, in turn, one a night: the first, the second, the third, then
// round again from the second, its `again` in place of its first step and close; one alone, again
// and again: the book club's regulars'): { steps, close }.
// Dmitri's letter's the same, and asked no more once all are heard (`once`: smallFor)
function talkOf(J, game, k, o) {
    const n = heardBefore(game.world, o.holder, k, dayOfMinute(o.asked));
    const T = k.words.talks, i = n < T.length ? n : T.length < 2 ? 0 : 1 + (n - T.length) % (T.length - 1), t = T[i], again = n >= T.length && t.again;
    return again ? { steps: [again.first, ...t.steps.slice(1)], close: again.close } : t;
}

// What Sam says while you hear him out: his talk's step (its steps done so far, the run's quality);
// (91) Alex's while you talk about the book, one of its `running` by seed
function seenLine(J, game, k, o) {
    if (!k.words.talks) return drawnLine(k.words.running, o.id, J.KEYS.run);
    const done = (seeing(game, o) || { quality: 0 }).quality, steps = talkOf(J, game, k, o).steps;
    return steps[Math.min(done, steps.length - 1)];
}

// A regular's line at their place (SEATS: one by seed for the stretch of the night it is, those
// of the last stretch with any you can hear: `{ met }` ones once you've met who they name);
// Dmitri's SUNG instead once you've sung that night and met him, till the last stretch
function seatLine(J, game, who, s) {
    const W = game.world, me = game.player.agent.name, at = W.now - s.from, S = J.SEATS[who];
    const heard = l => typeof l === 'string' || W.happened(me, `met:${l.met}`) !== undefined;
    const i = S.reduce((k, b, j) => at >= b.from ? j : k, 0);
    if ((J.SUNG || {})[who] && i < S.length - 1 && W.happened(me, `sing:${J.ID}:${s.day}`) !== undefined && W.happened(me, `met:${who}`) !== undefined) return J.SUNG[who];
    for (let j = i; j >= 0; j--) {
        const lines = S[j].lines.filter(heard).map(l => typeof l === 'string' ? l : l.line);
        if (lines.length) return drawnLine(lines, s.day, J.KEYS.seat + j);
    }
    return null;
}

// Whether `who` is in J's room (the night's, the Ballast)
const inNightRoom = (J, game, who) => { const room = buildingOf(game, J.STATION); return !!room && inRoomNow(game, who, room.name); };

// The nights' lines by state (saysOf): the inviter's ask while it stands, his "missed you": a
// window's (MISSED: Friday's, Seattle's, the book club's) ahead of the ask, karaoke's, till his next, after it.
// The morning's, and an ask while it's fresh (not yet heard, or heard under SPEECH.ASK minutes ago),
// come ahead of his own word (NIGHT_FIRST_SAYS, before FRIEND_SAYS: the tester, 1-1, his exam line
// over the asks); a heard ask after it, and it's answered by talking to him as before
const missedSays = J => ({ who: J.MANAGER, when: game => !!brokenYes(J, game), line: J.WORDS.missed });
const askFresh = (J, game, s) => { const at = game.world.happened(game.player.agent.name, `asked:${J.ID}:${s.day}`); return at === undefined || game.world.now < at + params.SPEECH.ASK; };
const askSays = fresh => NIGHT_JOBS.map(J => ({ who: J.MANAGER, when: game => { const s = askStanding(J, game); return !!s && askFresh(J, game, s) === fresh; },
                                                line: game => askLine(J, game, askStanding(J, game)) }));
const NIGHT_FIRST_SAYS = [...NIGHT_JOBS.filter(J => J.MISSED).map(missedSays), ...askSays(true)];
const NIGHT_SAYS = [...askSays(false), ...NIGHT_JOBS.filter(J => !J.MISSED).map(missedSays)];

// At the night, with you there (saysOf, ahead of anyone's week: the tester, 12-31, Jordan's exam
// word talked over his intro): each small thing's asker's while it waits and while you're on it
// (Sam's talk), the inviter's at the booth (quiet while you're on someone else's: 91, round one table
// every bubble stacks, and theirs is the one you're listening to: listening; quiet, not his next line:
// the tester, 1-1, Sunday's ask over Dmitri's letter), and the regulars' at
// their places while they're in the room
const AT_NIGHT_SAYS = NIGHT_JOBS.flatMap(J => [
    ...J.SMALL.map(k => ({ who: k.asker, when: game => !!smallWaiting(J, game, k.asker) && smallWaiting(J, game, k.asker).small === J.SMALL.indexOf(k),
                           line: game => waitingLine(J, k, smallWaiting(J, game, k.asker)) })),
    ...J.SMALL.filter(k => k.words.talks || k.words.running).map(k => ({ who: k.asker, when: game => !!smallSeen(J, game, k),
                           line: game => seenLine(J, game, k, smallSeen(J, game, k)) })),
    { who: J.MANAGER, when: game => !!nightHere(J, game), line: game => listening(J, game) ? null : boothLine(J, game, nightHere(J, game)) },
    ...(J.WORDS.meet ? [{ who: J.MANAGER, when: game => { const s = meetingNow(J, game); return !!s && shiftsOf(J, game.world, game.player.agent.name).some(x => x.day === s.day) && !toldShort(J, game, s.day); },
                          line: J.WORDS.meet.line }] : []),
    ...Object.keys(J.SEATS || {}).map(who => ({ who, when: game => !!nightHere(J, game) && inNightRoom(J, game, who),
                           line: game => seatLine(J, game, who, nightHere(J, game)) })),
]);

// (91) Whether you're on a small thing of J's someone other than its inviter asked (smallSeen)
function listening(J, game) { return J.SMALL.some(k => k.asker !== J.MANAGER && !!smallSeen(J, game, k)); }

// (90c) Told you're short of its fare that day (busStop): his meet line's done
function toldShort(J, game, day) { return game.world.happened(game.player.agent.name, `told:short:${J.ID}:${day}`) !== undefined; }

// (90c) A night you meet for (Seattle's bus): its slot while the inviter waits at its STATION, from
// WORDS.meet's `from` minutes before it till the bus has gone (PRESENCE.GRACE after it); else null
function meetingNow(J, game) {
    const W = game.world, s = nightOn(J, game, dayOfMinute(W.now));
    return s && W.now >= s.from + J.WORDS.meet.from && W.now < s.from + params.PRESENCE.GRACE ? s : null;
}

// Whether a window you hold keeps you from night `s` (a shift, a session: clashOf): that container
const heldFrom = (game, J, s) => clashOf(game, J, game.player.agent.name, s);

// His reply as a toast (the study group's form): "<line>" — Jordan Burman −1, or — Jordan, free
const replied = (J, line, by) => `"${line}" — ${by ? `${J.MANAGER} ${by > 0 ? '+' : ''}${by}` : firstName(J.MANAGER)}`;

// The answers, each its toast(s). A yes assigns the night; a no costs DECLINE_FAVOR (nothing when
// a window you hold is why); a take-back is the job's drop
function sayYes(J, game, s) {
    game.world.happen(game.player.agent.name, shiftKey(J, s.day));
    notify(game, fillIn(J.WORDS.booked, { row: `${J.WORDS.shift} — ${shiftText(s)}` }), 6);
    return replied(J, J.WORDS.said.yes, 0);
}
function sayNo(J, game, s) {
    const W = game.world, me = game.player.agent.name, held = !!heldFrom(game, J, s);
    W.happen(me, `declined:${J.ID}:${s.day}`);
    const by = W.shiftFavor(J.MANAGER, me, held ? 0 : J.DECLINE_FAVOR);
    return replied(J, held ? J.WORDS.said.held : drawnLine(J.WORDS.said.no, s.day, J.KEYS.no), by);
}
function takeBack(J, game, s) {
    const r = dropShift(J, game, game.player.agent.name, s.day);
    return r.ok ? replied(J, J.WORDS.said.takeBack, r.by) : r.why;
}

// What the player can answer an inviter (an entity) in their talk panel, in the café counter's
// form ({ key, name, desc, tag, off, act() → toast }): (91) a small thing of theirs with answers
// waiting on you, its answers, 1 to 3 (answerSmall); while their ask stands, yes (`off`, greyed
// and saying why, when a window you hold overlaps, or (90c) you've less than its FARE in hand) and
// no; else, after a yes, till they head out, a take-back of the soonest; else none
function nightActions(game, e) {
    const W = game.world, P = game.player, me = P.agent.name, tag = n => `${n > 0 ? '+' : ''}${n} favor`;
    const q = smallAsked(game, e);
    if (q) return q.k.words.answers.map((a, i) => ({ key: `${i + 1}`, name: a.name, act: () => answerSmall(game, q, a) }));
    const asked = NIGHT_JOBS.filter(J => e && e.agent && J.MANAGER === e.agent.name).map(J => ({ J, s: nightAsked(J, game) }))
        .filter(x => x.s).sort((a, b) => a.s.from - b.s.from);
    const open = asked.find(x => !nightAnswer(x.J, W, me, x.s.day)), kept = asked.find(x => nightAnswer(x.J, W, me, x.s.day) === 'yes');
    if (open) {
        const { J, s } = open, held = heldFrom(game, J, s), short = J.FARE && P.agent.money < J.FARE, words = { when: shiftText(s, true), fare: J.FARE };
        return [held ? { key: 'y', ...J.WORDS.yes, desc: fillIn(J.WORDS.refused, { what: held.label }), off: true }
                : short ? { key: 'y', ...J.WORDS.yes, desc: fillIn(J.WORDS.short, words), off: true }
                : { key: 'y', ...J.WORDS.yes, desc: fillIn(J.WORDS.yes.desc, words), act: () => sayYes(J, game, s) },
                { key: 'n', ...J.WORDS.no, tag: tag(held ? 0 : J.DECLINE_FAVOR), act: () => sayNo(J, game, s) }];
    }
    return kept ? [{ key: 'n', ...kept.J.WORDS.takeBack, tag: tag(kept.J.DROP_FAVOR), act: () => takeBack(kept.J, game, kept.s) }] : [];
}

// (91) A small thing of an asker's (an entity) with answers, waiting on you and not yet answered:
// { J, k, o }, or null
function smallAsked(game, e) {
    for (const J of NIGHT_JOBS) for (const k of J.SMALL.filter(k => k.words.answers && e && e.agent && k.asker === e.agent.name)) {
        const o = smallWaiting(J, game, k.asker);
        if (o && J.SMALL[o.small] === k && !game.world.held(o.holder, saidOf(o)).length) return { J, k, o };
    }
    return null;
}

// (91) Its answer `a` given: the order answered (saidOf), so it's heard out; its asker's reply, a toast
function answerSmall(game, { k, o }, a) {
    game.world.make(saidOf(o), o.holder, 0, { min: 0, target: 0 }, o.holder);
    return `"${a.reply}" — ${firstName(k.asker)}`;
}

// Talking to an inviter while their ask stands is being asked (NPCDialogueSystem)
function hearAsk(game, e) {
    for (const J of NIGHT_JOBS.filter(J => e && e.agent && J.MANAGER === e.agent.name)) {
        const s = askStanding(J, game);
        if (s) game.world.happen(game.player.agent.name, `asked:${J.ID}:${s.day}`);
    }
}

// Each frame (JobSystem), before the courses are rebuilt: each night's ask, heard by the player if
// the inviter's line over them is it (as a job's hiring line is: JobSystem.hear); an ask asked and
// unanswered once he's headed out, lapsed (any of the last week's: a skip or a sleep over it
// lapses it when it lands); and turning up
function nightInvites(game) {
    const W = game.world, P = game.player;
    if (!P || !game.quarter) return;
    const me = P.agent.name, today = dayOfMinute(W.now);
    for (const J of NIGHT_JOBS) {
        const s = askStanding(J, game), e = s && game.people.find(x => x.agent.name === J.MANAGER);
        if (e && e.npc && e.npc.showSpeech && !e.npcState.says && saysOf(game, e) === askLine(J, game, s)) W.happen(me, `asked:${J.ID}:${s.day}`);
        for (let d = today - 7; d <= today; d++) {
            const n = nightOn(J, game, d), ask = askWindow(J, game, n);
            if (!ask || W.now < ask.to || W.happened(me, `asked:${J.ID}:${d}`) === undefined || nightAnswer(J, W, me, d)) continue;
            W.happen(me, `lapsed:${J.ID}:${d}`);
            W.shiftFavor(J.MANAGER, me, heldFrom(game, J, n) ? 0 : J.DECLINE_FAVOR);
        }
        turnUp(J, game);
        greet(J, game);
        if (J.FARE) busStop(J, game);
    }
    meetByOrders(game);
    doneCalling(game);
}

// The inviter's line as you come in to a night (CONTENT §4), once: from LINE_EARLY before it till
// its end, the player and he both in its room, WORDS.came by whether you'd said yes, a `{ before,
// on }` one by whether it's begun (Friday's: "He's tuning" / "he's on"). Not to one a window of
// theirs keeps (91: a barista behind the café's counter). Seattle's, at the shelter, is busStop's
function greet(J, game) {
    const W = game.world, me = game.player.agent.name, s = nightOn(J, game, dayOfMinute(W.now)), room = buildingOf(game, J.STATION);
    if (!s || !room || W.now < s.from - J.LINE_EARLY || W.now >= s.to || W.happened(me, `told:opened:${J.ID}:${s.day}`) !== undefined) return;
    if (!inRoomNow(game, me, room.name) || !inRoomNow(game, J.MANAGER, room.name) || heldFrom(game, J, s)) return;
    const c = J.WORDS.came[saidYes(J, W, me, s) ? 'yes' : 'no'];
    W.happen(me, `told:opened:${J.ID}:${s.day}`);
    sayOver(game, J.MANAGER, typeof c === 'string' ? c : c[W.now < s.from ? 'before' : 'on'], 0, me);
}

// (90c) Seattle's bus (§4, CONTENT §4 "Seattle: the bus shelter"): in reach of its STATION while
// he waits there (meetingNow), holding its shift (his ask and your yes: no turning up, the lead 1-1;
// without, no bus, no fare and nothing judged). From the bus's minute till it goes, with FARE in
// hand, you board: the fare paid, the night worked whole (its `present:` item full, and `worked:`), and the evening skips
// to its end, its card the week's line; back, his line. Short, his word over him, once (and his
// meet line's done: the tester, 1-1, it went on under it till the bus had gone): after a yes it's
// judged missed at the close (JobSystem.settle); without one, nothing is
function busStop(J, game) {
    const W = game.world, P = game.player, me = P.agent.name, s = meetingNow(J, game), at = game.stationMap[J.STATION];
    if (!s || !at || !inReach(P, at) || game.skip || W.happened(me, `boarded:${J.ID}:${s.day}`) !== undefined) return;
    if (!shiftsOf(J, W, me).some(x => x.day === s.day) || W.now < s.from) return;
    if (P.agent.money < J.FARE) {
        if (W.happened(me, `told:short:${J.ID}:${s.day}`) === undefined) { W.happen(me, `told:short:${J.ID}:${s.day}`); sayOver(game, J.MANAGER, J.WORDS.short, 0, me); }
        return;
    }
    P.agent.money -= J.FARE;
    W.happen(me, `boarded:${J.ID}:${s.day}`);
    const key = `${J.ID}:${s.day}`, minutes = s.to - s.from;
    W.make(`present:${key}`, me, minutes, { min: minutes - params.PRESENCE.GRACE, target: minutes }, me, { at: s.to });
    W.happen(me, workedOf(J, s.day));
    syncCourses(game, true);
    // (a trip: no stopping it; back, his line over him, not a toast: the bubble you come home to)
    game.skip = { from: W.now, to: s.to, card: J.WORDS.card[weekOfDay(s.day)], trip: true,
                  done: g => { sayOver(g, J.MANAGER, drawnLine(J.WORDS.back, s.day, J.KEYS.back), 0, me); return null; } };
}

// A small thing's toast goes once you're on it (the tester, 12-31: "Sam wants to talk something
// through." over the first lines of his talk): it's done calling you
function doneCalling(game) {
    const me = game.player.agent.name, on = ordersIn(game.world).filter(o => o.small !== undefined && o.holder === me && seeing(game, o));
    for (const o of on) {
        const J = orderNight(game, o), k = J && J.SMALL[o.small], t = k && smallToast(k, o);
        if (t && game.notifications && game.notifications.some(n => n.message === t)) game.notifications = game.notifications.filter(n => n.message !== t);
    }
}

// Meeting by an order (§4): the first time you see someone's order, or they see yours (its
// server's run on it), you've met them, `met:<name>`: Finn's call to sing, a lab aide's asking Sam
// about the job. Light askers are nobody to meet
function meetByOrders(game) {
    const W = game.world, me = game.player.agent.name;
    for (const o of ordersIn(W)) {
        const other = o.holder === me ? o.maker : o.maker === me ? o.holder : null;
        if (other && !isLight(other) && W.happened(me, `met:${other}`) === undefined && seeing(game, o)) W.happen(me, `met:${other}`);
    }
}

// The regulars' judging at a night's close (§3; JobSystem.settle, after the inviter's): each of
// J.REGULARS who had met you by its end, at REGULAR_WEIGHT on the core's JUDGE, there all of it
// ON_TIME, part of it LATE; nothing on a night you didn't come to (`how`: 'missed'), since nobody
// but the inviter was expecting you. Its toast, one line naming those who judged
function judgeRegulars(game, J, c, how) {
    if (!J.REGULARS || how === 'missed') return;
    const W = game.world, me = game.player.agent.name, by = params.CORE.JUDGE[how === 'worked' ? 'ON_TIME' : 'LATE'] * J.REGULAR_WEIGHT;
    const met = J.REGULARS.filter(who => { const at = W.happened(me, `met:${who}`); return at !== undefined && at <= c.shift.to; });
    const made = met.map(who => `${who} ${by >= 0 ? '+' : ''}${W.shiftFavor(who, me, by)}`);   // (the change made: +0 at the ceiling)
    if (made.length) notify(game, fillIn(J.WORDS.regulars, { who: made.join(', ') }), 6);
}

// Turning up is a yes (§2): the player in the night's room during it, holding no live shift of
// it, is given it now: its `shift:` event, or after one taken back, `:came`. A rung's night he
// never asked you to (Friday's set below its favor: askWindow) only at his booth, in reach of its
// STATION (atBooth, where "Hang out with Jordan" shows), not for happening to be in the room (the
// lead, 1-1), nor for passing him on the way in from the door to the bar (the tester, 1-1: the door's
// lane runs within a bubble's reach of the booth). Nor while a window you hold
// keeps you from it (heldFrom): a barista behind the café's counter in the book club's room is at
// work, never at the club too (91; the lead, 1-1)
function turnUp(J, game) {
    const W = game.world, me = game.player.agent.name, s = nightHere(J, game);
    if (!s || shiftsOf(J, W, me).some(x => x.day === s.day) || heldFrom(game, J, s)) return;
    if (J.ASK.favor && !askWindow(J, game, s) && !atBooth(J, game)) return;
    W.happen(me, W.happened(me, shiftKey(J, s.day)) === undefined ? shiftKey(J, s.day) : `${shiftKey(J, s.day)}:came`);
    syncCourses(game, true);
}

// Whether the player's in reach of J's STATION, the inviter's booth (inReach: its prompt's reach)
function atBooth(J, game) {
    const at = game.stationMap[J.STATION];
    return !!at && inReach(game.player, at);
}

// ── The small things ──────────────────────────────────────────────────────────

// The night on at a world minute `m` whose post is `post` (its job's POST: karaoke and Finn's set,
// the Ballast's), or null
const nightAt = (game, post, m) => NIGHT_JOBS.find(J => { const s = J.POST === post && nightOn(J, game, dayOfMinute(m)); return s && m >= s.from && m < s.to; }) || null;

// When J's small thing `k` comes on night `s`: a world minute the clock draws (k.key) from k.from to
// k.to minutes into the night
const smallAt = (k, s) => s.from + k.from + clockDraw(k.key, s.day) % (k.to - k.from);

// A small thing's toast ({name}: an intro's newcomer)
const smallToast = (k, o) => fillIn(k.words.toast, { name: firstName(newcomerOf(k, o) || '') });

// Whether J's small thing `k` is for night `s` (§3-§4), for its server `who`: what its order
// carries then ({}), or null. The duet from their second night (`nights`: been to that many
// before); Sam's talk once they've met him (`met`); Dmitri's letter till they've heard all of it
// (`once`); (91) the book club's regulars' talks one a night, in turn by the nights they've been
// to (`turn`); an intro (its `at` by who it's for) while there's someone of its `at` they haven't
// met, the first of them (`meet`: their place in it)
function smallFor(J, game, k, s, who) {
    const W = game.world;
    if (k.nights && nightsBeen(J, W, who, s.day) < k.nights) return null;
    if (k.met && W.happened(who, `met:${k.asker}`) === undefined) return null;
    if (k.once && heardBefore(W, who, k, s.day) >= k.words.talks.length) return null;
    if (k.turn !== undefined && nightsBeen(J, W, who, s.day) % J.SMALL.filter(x => x.turn !== undefined).length !== k.turn) return null;
    if (typeof k.at === 'string') return {};
    const meet = Object.keys(k.at).findIndex(n => W.happened(who, `met:${n}`) === undefined);
    return meet >= 0 ? { meet } : null;
}

// A night's use for a minute while someone's on it (postUse: PostSystem): each small thing that's
// for tonight (smallFor), once (`called:`), from its minute (smallAt) on,
// asked by its asker at their station of whoever's on (serverNow: you), if they're there and you've
// no other small thing open, nor had one till ORDERS.BETWEEN ago (`freed:<job>:<day>:<n>`, the first
// minute you're free of the nth): it waits, its patience from then (the tester, 1-1: the duet asked
// in Sam's talk, then as it ended, its toast over his close); its toast. A minute the clock jumped over
// whose asker would have given up by now asks nothing (gaveUpBy)
function nightMinute(game, m, scale, post) {
    const W = game.world, J = nightAt(game, post, m), s = J && nightOn(J, game, dayOfMinute(m));
    if (!s || m < s.from || m >= s.to || gaveUpBy(W, m)) return;
    const server = serverNow(game, post);
    if (!server || ordersIn(W).some(o => o.small !== undefined && o.holder === server)) return;
    const n = W.eventsOf(server, 'called:').filter(([k]) => k.endsWith(`:${J.ID}:${s.day}`)).length, freed = `freed:${J.ID}:${s.day}:${n}`;
    if (n) { W.happen(server, freed); if (W.now - W.happened(server, freed) < params.ORDERS.BETWEEN) return; }
    J.SMALL.some((k, i) => {                                             // (the first that's due: one at a time)
        const at = game.stationMap[k.asks], asker = game.people.find(e => e.agent.name === k.asker), called = `called:${k.kind}:${J.ID}:${s.day}`;
        if (m < smallAt(k, s) || !at || !asker || W.happened(server, called) !== undefined || !inReach(asker, at)) return false;
        const extra = smallFor(J, game, k, s, server);
        if (!extra) return false;
        W.happen(server, called);
        W.make(`order:${at.id}`, server, 0, { min: 0, target: 0 }, k.asker, { asked: m, small: i, ...extra });
        syncCourses(game, true);
        if (playersOwn(game, server)) notify(game, smallToast(k, extra), 6);
        return true;
    });
}

// (91) A small thing with answers, answered (its asker's talk panel: nightActions): the server's
// item, used up with the order (endOrder); till then its steps aren't offered
const saidOf = o => `said:${o.id}`;

// A small thing's container (orderOf): its kind's plain steps (no skill, difficulty 0; `steps`,
// one if not said) at its own station (the mic: its asker waits at theirs, as a fault's owner at
// the tray; an intro's, the newcomer's), answered by its steps' success, `<kind>:<job>:<day>` the
// server's then; its asker judges it at ORDERS.WEIGHT, at its kind's terms, and lets it go in its
// own line (`gaveUp`: PostSystem). The duet's `atMic`, a toast as you start. At its end its asker's line (`sung`, the first time `first`;
// Sam's, his talk's close; Alex's question's `close`), then `then`'s; an intro's is meeting (meetAt).
// (91) One with `answers` (Alex's question) is heard out only once it's answered (saidOf). One done
// at someone's own place (their talk, an intro) is done standing: their seat is theirs (the book club's)
function smallOrderOf(game, o) {
    const J = orderNight(game, o), k = J && J.SMALL[o.small];
    const newcomer = k && newcomerOf(k, o), place = k && game.stationMap[newcomer ? k.at[newcomer] : k.at];
    if (!place) return null;
    const W = game.world, day = dayOfMinute(o.asked), first = !W.eventsOf(o.holder, `${k.kind}:${J.ID}:`).length, w = k.words;
    const thanks = w.talks ? talkOf(J, game, k, o).close : w.close ? w.close : first && w.first ? w.first : w.sung ? drawnLine(w.sung, o.id, J.KEYS.sung) : null;
    const words = { name: newcomer ? firstName(newcomer) : '', left: '{left}' };
    // (the duet's line at the mic, its asker's, a toast as you start: the booth is out of a bubble's reach of the mic)
    const says = w.atMic ? `"${drawnLine(w.atMic, o.id, J.KEYS.mic)}" — ${firstName(k.asker)}` : undefined;
    const c = answeredOrderOf(game, o, place, { name: k.kind, label: fillIn(w.label, words), row: fillIn(w.row, words), difficulty: 0,
        step: k.step, steps: k.steps || 1, handed: { thanks, then: w.then }, says, needs: w.answers ? [{ item: saidOf(o) }] : [],
        standing: !!newcomer || k.at === k.asks,
        done: world => { world.happen(o.holder, `${k.kind}:${J.ID}:${day}`); if (newcomer) meetAt(game, J, newcomer, o.holder, k.words.says[newcomer]); return []; } });
    c.gaveUp = w.gaveUp;
    return c;
}

// An intro answered (§4): `who` has met the newcomer, `met:<name>`, who gives them MEET_FAVOR to
// start; what they say back (`says`), a toast in the study group's form ("<line>" — Sam Park +2)
function meetAt(game, J, newcomer, who, says) {
    const W = game.world;
    W.happen(who, `met:${newcomer}`);
    const by = W.shiftFavor(newcomer, who, J.MEET_FAVOR);
    if (playersOwn(game, who)) notify(game, `"${says}" — ${newcomer} +${by}`, 6);
}

for (const J of NIGHT_JOBS.filter(J => J.POST)) POST_USES[J.POST] = { minute: nightMinute };
