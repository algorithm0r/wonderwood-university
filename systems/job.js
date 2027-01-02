// JobSystem — the jobs' running parts (entities/job.js; DEVPLAN items 62a and 73), for each job in
// params.JOBS, each frame, after the stations have worked:
// - hearing a job's hiring: its manager's bubble over their hiring line shown to you makes
//   `heard:<job>-hiring` (talking to them, or reading the job's board, does too: NPCDialogueSystem);
// - the weekly draw: once the week's Sunday DRAW_AT has come, each job's manager deals the coming
//   period's shifts (assignShifts, with the game's dice), once (their `drawn:<job>:<week>` event),
//   and each worker's schedule is posted. The job you were hired into first draws first, so it
//   keeps the slots it gets (design/lab-aide.md §1). A skip or a night's sleep over it draws it
//   when it lands;
// - a shift ended: it's judged by the manager (its child container closes: favor by the core's
//   JUDGE × SHIFT_WEIGHT) and paid, J.PAY × the part worked (its minutes in the room), rounded
//   down, once;
// - arriving for a shift, you're told the post is yours: taken over from whoever's still in it
//   (Sam, Dani), or switched on (CONTENT §3, "Opening"), once;
// - a worker below the manager's FLOOR loses the job (`lost:<job>:<day>`), decided only at a
//   shift's end, once it's judged (the lead, 12-30: a rush's misses don't end it halfway): their
//   shifts left are dropped, and the draws skip them;
// - (90a) a night of friends' invitations (entities/nights.js, nightInvites): its ask heard, an
//   ask unanswered when its inviter heads out lapsed, and the player turning up to a night with
//   no yes given the night, before the courses are rebuilt. A night has no draw (no DRAW_AT).
// It holds no fact: every one is an event or the world's favor and money (Agent).
class JobSystem {
    update(deltaTime, game) {
        if (!game.world || !game.clock || !game.quarter || !game.courses) return;
        const W = game.world;
        this.hear(game);
        this.draw(game);
        nightInvites(game);
        syncCourses(game);
        for (const job of game.jobs || []) for (const c of job.children)
            if (!c.closedIn(W) && W.now >= c.shift.to) this.settle(game, c);
        this.arrive(game);
    }

    // A worker whose manager's favor has fallen below the floor loses the job (at a shift's end:
    // settle)
    floor(game, J, who) {
        const W = game.world;
        if (W.favorOf(J.MANAGER, who) >= J.FLOOR || !workersOf(J, W).includes(who)) return;
        W.happen(who, `lost:${J.ID}:${dayOfMinute(W.now)}`);
        if (game.player && who === game.player.agent.name) notify(game, fillIn(J.WORDS.letGo, { boss: firstName(J.MANAGER) }), 6);
    }

    // A manager's hiring line, shown to the player over them (its bubble), is heard (of the jobs
    // that hire: a night of friends has none)
    hear(game) {
        const me = game.player;
        if (!me) return;
        for (const J of hiringJobs()) {
            const boss = game.people.find(e => e.agent.name === J.MANAGER);
            if (boss && boss.npc && boss.npc.showSpeech && !boss.npcState.says && hookOf(saysOf(game, boss)) === J) game.world.happen(me.agent.name, heardOf(J));
        }
    }

    // Each job's draw for the week, once its time has come: the one its workers were hired into
    // first, first (with the courses rebuilt after each, so the next sees the shifts it dealt)
    draw(game) {
        const W = game.world, week = minuteParts(W.now).week, me = game.player && game.player.agent.name, D = params.COURSES.DAY_MINUTES;
        const hiredAt = J => Math.min(...workersOf(J, W).map(w => Math.max(...hiresOf(J, W, w))));
        for (const J of allJobs().sort((a, b) => hiredAt(a) - hiredAt(b))) {
            if (!J.DRAW_AT) continue;                   // (a night's shifts come by a yes: entities/nights.js)
            const at = drawAt(J, week);
            if (W.now < at || W.happened(J.MANAGER, `drawn:${J.ID}:${week}`) !== undefined) continue;
            W.happen(J.MANAGER, `drawn:${J.ID}:${week}`);
            const dealt = assignShifts(J, game, at, at + 7 * D);
            syncCourses(game);
            if (me in dealt && slotsIn(J, game.quarter, at, at + 7 * D).length) notify(game, scheduleNotice(J, dealt[me]), 8);
        }
    }

    // A shift that's ended: judged, and paid for the part worked (a presence shift's minutes
    // counted up to its end first: PostSystem may not have come to its last); then the floor. Its
    // toast says how in the job's words (`how`: a night's "there"), and its pay if it pays
    settle(game, c) {
        const W = game.world, J = params.JOBS[c.shift.job], who = c.holder, s = c.shift;
        countPresence(game, who, s);
        const before = W.favorOf(J.MANAGER, who), judged = c.close(W);
        if (!judged) return;
        const made = W.held(who, `present:${s.key}`)[0], worked = made ? made.quality : 0;
        const of = s.minutes, grace = params.PRESENCE.GRACE;
        const pay = shiftPay(J, worked, of);
        const agent = game.people.find(e => e.agent.name === who);
        if (agent) agent.agent.money += pay;
        if (game.player && who === game.player.agent.name) {
            const by = W.favorOf(J.MANAGER, who) - before, how = worked >= of - grace ? 'worked' : worked ? 'cutShort' : 'missed';
            const said = (J.WORDS.how || { worked: 'worked', cutShort: 'cut short', missed: 'missed' })[how];
            notify(game, `${c.label}: ${said}${J.PAY ? `, $${pay}` : ''} — ${J.MANAGER} ${by >= 0 ? '+' : ''}${by}`, 6);
            judgeRegulars(game, J, c, how);        // (90b) a night's regulars after its inviter (entities/nights.js)
        }
        this.floor(game, J, who);
    }

    // The player's first minute in the room on a presence shift (its `present:` item made): the
    // lab taken over from whoever else is in it (Sam, his shift just ended), or switched on; on
    // the first few, the manager's word at the handover (`handover`, in turn)
    arrive(game) {
        const me = game.player && game.player.agent.name, W = game.world;
        if (!me) return;
        for (const s of presenceWindows(game, me).map(c => c.shift).filter(s => s.job && W.now >= s.from && W.now < s.to)) {
            if (!W.held(me, `present:${s.key}`).length) continue;
            const J = params.JOBS[s.job], others = presenceWindows(game).some(x => x.holder !== me && x.shift.post === s.post && inRoomNow(game, x.holder, s.room));
            if (W.happened(me, `told:opened:${s.key}`) !== undefined) continue;
            if (J.ASK) continue;   // (90a) a night's greeting is its inviter's, from before it begins (entities/nights.js greet)
            tell(game, me, `opened:${s.key}`, fillIn(others ? J.WORDS.takeOver : J.WORDS.switchOn, { to: clockText(s.to) }), 5);
            // the manager's word on your first shifts (CONTENT §3): said if he's in the room, else a note
            const word = (J.WORDS.handover || [])[W.eventsOf(me, `told:opened:${J.ID}:`).length - 1];
            const boss = inRoomNow(game, J.MANAGER, s.room);
            if (word) notify(game, fillIn(boss ? J.WORDS.said : J.WORDS.note, { word, boss: firstName(J.MANAGER) }), 8);
        }
    }
}
