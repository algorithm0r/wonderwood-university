// PostSystem — presence: standing jobs' shifts and proctoring (entities/posts.js, presenceWindows; DEVPLAN
// items 65 (c) and 88; design/job-shape.md §1.1), each frame, after the stations have worked:
// - a shift's minutes count while its holder stands in its room inside its window: the holder's
//   item `present:<shift>`, made the first minute they're in, its quality the minutes in and `at`
//   the minute counted up to (so time away doesn't count); once all but GRACE are in, the holder's
//   `worked:<shift>`;
// - a shift that has ended closes, judged by its post's employer into favor (Container.close),
//   unseen for now (a job's shift is JobSystem's to close: judged, and paid);
// - CALL minutes before a shift of a post that `opens` stations ends, the player at one of them
//   hears the last call (a toast), unless another shift of it starts as it ends (Sam's before
//   the aide's: a handover);
// - faults (entities/faults.js): someone one stops asks whoever's on (askAboutFaults);
// - help (entities/labuse.js): a student stuck at one of the lab's computers asks whoever's on (askForHelp);
// - the professors' coffee (entities/cafe.js): each, seated for it, orders of whoever's on (askForCoffee);
// - a post's own use (entities/labuse.js): the lab's prints and questions over the minutes since it
//   last looked, while it's open (postUse);
// - orders (entities/orders.js): one whose asker has walked away ends (a fault's asker is wherever
//   they are: theirs ends when the fault's fixed); one unseen at its deadline is missed (a fault's
//   NPC asker gives up on it, a help's asks no more that shift, and you're told if you were the server), and one still unseen when
//   its post's shift ends ends then (judgeOrder), passed to whoever's on, or its asker gone (passOrder).
// It holds no fact: the minutes are the holder's item, the judgement their grade item, and the
// favor the world's. Its one cache, the minute it last looked, is for the last call and the lab's
// use (a loaded game's starts from its minute).
class PostSystem {
    update(deltaTime, game) {
        if (!game.world || !game.posts) return;
        const W = game.world, was = this.at === undefined || this.at > W.now ? W.now : this.at;
        this.at = W.now;
        const shifts = presenceWindows(game);
        for (const shift of shifts) {
            if (shift.closedIn(W)) continue;
            countPresence(game, shift.holder, shift.shift);
            if (W.now >= shift.shift.to && !shift.shift.job) shift.close(W);      // (a job's, JobSystem: judged and paid)
            const s = shift.shift, call = s.to - params.PRESENCE.CALL, P = game.player, post = params.POSTS[s.post];
            const handover = shifts.some(x => x.shift.post === s.post && x.shift.from === s.to);   // the next on takes over (CONTENT §3)
            if (post && post.opens && !handover && was < call && W.now >= call && P && P.workingAt &&
                post.opens.includes(P.workingAt.type) && postOpen(game, s.post))
                notify(game, params.PRESENCE.LAST_CALL, 5);
        }
        askAboutFaults(game);
        askForHelp(game);
        askForCoffee(game);
        for (const post of Object.keys(POST_USES)) postUse(game, post, was, W.now);
        for (const o of ordersIn(W)) judgeOrder(game, o);
    }
}

// An order, now: its asker gone from the station, its fault gone or its question answered, or
// seen SERVE minutes, it ends (a light asker waits where they asked: they never walk); unseen when its
// post's shift ends (orderShift), it ends then, with no toast: missed if its patience had run out
// or the server isn't in at the end (never came, or gone); unseen at its deadline, it's missed, and then the player, still there,
// keeps waiting (its patience runs again, and a toast says so: the post's `unseen`), anyone else
// gives up. A light asker who goes doesn't ask again about that fault
function judgeOrder(game, o) {
    const W = game.world, station = orderStation(game, o), light = isLight(o.maker), asker = light ? null : game.people.find(e => e.agent.name === o.maker);
    if (seeing(game, o)) W.happen(o.holder, `served:${o.id}`);      // (seen from its run's start, so SERVE counts from there: a run held on never lands)
    const served = W.happened(o.holder, `served:${o.id}`), late = W.now >= o.asked + params.ORDERS.PATIENCE, fault = o.fault !== undefined;
    if (!station || !(light || asker) || (fault ? !faultById(W, o.fault) : !light && !inReach(asker, station)) ||
        W.happened(o.holder, `answered:${o.id}`) !== undefined) { endOrder(game, o); return; }
    if (served !== undefined && W.now >= served + params.ORDERS.SERVE) {             // (not known: at no cost)
        if (isHelp(game, o)) serverSays(game, o.holder, params.LAB_USE.BUG.stuck);
        if (o.hand !== undefined && playersOwn(game, o.holder)) notify(game, fillIn(params.LAB_USE.HANDS.unknown, { asker: firstName(o.maker) }), 6);
        if (W.held(o.holder, `made:${o.id}`).length && playersOwn(game, o.holder)) notify(game, fillIn(params.CAFE.WORDS.poured, { asker: firstName(o.maker) }), 6);
        endOrder(game, o);
        return;
    }
    if (served !== undefined || seeing(game, o)) return;          // (being seen: the server's run on it, not yet landed)
    const shift = orderShift(game, o);
    if (!shift || W.now >= shift.to) {
        // (missed if its patience ran out before the shift's end, not at it: asked at 7:40, it passes at 8)
        const missed = !shift || o.asked + params.ORDERS.PATIENCE < shift.to || !inRoomNow(game, o.holder, shift.room);
        if (missed) missOrder(game, o);
        if (light && fault) W.happen(o.maker, `gave-up:${o.fault}`);
        endOrder(game, o);
        if (!missed && !fault && shift) passOrder(game, o, shift);
        return;
    }
    if (!late) return;
    missOrder(game, o);
    if (asker !== game.player) {
        if (fault) W.happen(o.maker, `gave-up:${o.fault}`);
        if (isHelp(game, o)) W.happen(o.maker, `gave-up:help:${shift.key}`);       // (they ask no more this shift: askForHelp)
        const c = (game.orders || []).find(x => x.order === o);        // (its own let-go, a night's small thing's: smallOrderOf)
        if (playersOwn(game, o.holder)) notify(game, fillIn((c && c.gaveUp) || params.POSTS[shift.post].gaveUp || params.ORDERS.GAVE_UP, { asker: firstName(o.maker) }), 5);
        endOrder(game, o);
        return;
    }
    o.asked = W.now;
    syncCourses(game, true);
    const post = orderPost(game, station), words = post && params.POSTS[post].words;
    if (words && words.unseen) notify(game, fillIn(words.unseen, { server: o.holder }), 5);
}

// An order unseen at its shift's end, its server there and its patience not yet out (71b, design/
// lab-aide.md §6.3): asked again of whoever's on now (serverNow), keeping its `asked`, so its
// patience runs on: a new order of theirs, not a move (nothing of the last server's was under way),
// told (the post's `passed`) if it's come to you. With nobody on, its asker leaves, the post's
// `leaving` told if it was yours (CONTENT §3). Never judged. A
// fault's order isn't passed: it's made again at the next shift (askAboutFaults)
function passOrder(game, o, shift) {
    const W = game.world, next = serverNow(game, shift.post), P = params.POSTS[shift.post] || {};
    const { id, kind, holder, quality, min, target, maker, since, ...extra } = o;
    if (next) {
        W.make(kind, next, 0, { min: 0, target: 0 }, maker, extra);
        syncCourses(game, true);
        if (P.passed && playersOwn(game, next) && !playersOwn(game, holder)) notify(game, fillIn(P.passed, { from: firstName(holder), asker: firstName(maker) }), 5);
        return;
    }
    if (P.leaving && playersOwn(game, holder)) notify(game, fillIn(P.leaving, { asker: firstName(maker) }), 5);
}

// An order missed: each stakeholder's favor toward the server falls by its kind's cost
// (ORDERS.KINDS, its container's `orderKind`: the lab's JUDGE.MISSED, a coffee's less, a night's
// small thing nothing) × their weight (unseen for now)
function missOrder(game, o) {
    const c = (game.orders || []).find(x => x.order === o), miss = c ? params.ORDERS.KINDS[c.orderKind].missed : 0;
    for (const s of c ? c.stakeholders : []) game.world.shiftFavor(s.agent, o.holder, miss * s.weight);
}

// A shift's minutes, counted up to now (or its end): added to its holder's `present:` item while
// they're in its room, the item made the first minute they are; `worked:` once all but GRACE are in
function countPresence(game, who, s) {
    const W = game.world, kind = `present:${s.key}`, item = W.held(who, kind)[0], upTo = Math.min(W.now, s.to);
    const inside = inRoomNow(game, who, s.room);
    if (!item) {
        if (inside && W.now >= s.from && W.now < s.to)
            W.make(kind, who, 0, { min: Math.max(0, s.minutes - params.PRESENCE.GRACE), target: s.minutes }, who, { at: W.now });
        return;
    }
    if (upTo <= item.at) return;
    if (inside) item.quality += upTo - Math.max(item.at, s.from);
    item.at = upTo;
    if (item.quality >= item.min) W.happen(who, `worked:${s.key}`);
}
