// JobSystem — the café job's running parts (entities/job.js; DEVPLAN item 62a), each frame, after
// the stations have worked (TaskInteractionSystem lands a shift's steps when it ends):
// - hearing the café's hiring: from the hook, the manager's bubble over her line shown to you
//   makes `heard:cafe-hiring` (talking to her, or reading the café's board, does too:
//   NPCDialogueSystem);
// - the weekly draw: once the week's Sunday DRAW_AT has come, the manager deals the coming
//   period's shifts (assignShifts, with the game's dice), once (her `drawn:cafe:<week>` event), and
//   each worker's schedule is posted. A skip or a night's sleep over it draws it when it lands;
// - a shift ended: it's judged by the manager (its child container closes: favor by the core's
//   JUDGE × SHIFT_WEIGHT) and paid, JOB.PAY × steps worked ÷ steps, rounded down, once;
// - a worker below the manager's FLOOR loses the job (`lost:cafe:<day>`): their shifts left are
//   dropped, and the draws skip them.
// It holds no fact: every one is an event or the world's favor and money (Agent).
class JobSystem {
    update(deltaTime, game) {
        if (!game.world || !game.clock || !game.quarter || !game.courses) return;
        const W = game.world, J = params.JOB;
        W.now = clockMinute(game.clock);
        this.hear(game);
        this.draw(game);
        syncCourses(game);
        for (const job of game.jobs || []) for (const c of job.children)
            if (!c.closedIn(W) && W.now >= c.shift.to) this.settle(game, c);
        this.floor(game);
    }

    // A worker whose manager's favor fell below the floor loses the job
    floor(game) {
        const W = game.world, J = params.JOB;
        for (const who of cafeWorkers(W)) if (W.favorOf(J.MANAGER, who) < J.FLOOR) {
            W.happen(who, `lost:${J.ID}:${dayOfMinute(W.now)}`);
            if (game.player && who === game.player.agent.name) notify(game, `${J.MANAGER.split(' ')[0]} has let you go from the café`, 6);
        }
    }

    // The manager's hiring line, shown to the player over her (its bubble), is heard
    hear(game) {
        const me = game.player, dani = game.entities.find(e => e.agent && e.agent.name === params.JOB.MANAGER);
        if (me && dani && dani.npc && dani.npc.showSpeech && !dani.npcState.says && saysOf(game, dani) === params.JOB.HOOK_LINE) game.world.happen(me.agent.name, HEARD_HIRING);
    }

    // The week's draw, once its time has come
    draw(game) {
        const W = game.world, J = params.JOB, week = minuteParts(W.now).week, at = drawAt(week);
        if (W.now < at || W.happened(J.MANAGER, `drawn:${J.ID}:${week}`) !== undefined) return;
        W.happen(J.MANAGER, `drawn:${J.ID}:${week}`);
        const dealt = assignShifts(W, game.dice, at, at + 7 * params.COURSES.DAY_MINUTES, game.quarter);
        const me = game.player && game.player.agent.name;
        if (me in dealt && slotsIn(game.quarter, at, at + 7 * params.COURSES.DAY_MINUTES).length) notify(game, scheduleNotice(dealt[me]), 8);
    }

    // A shift that's ended: judged, and paid for its steps worked
    settle(game, c) {
        const W = game.world, J = params.JOB, who = c.holder, s = c.shift;
        const before = W.favorOf(J.MANAGER, who), judged = c.close(W);
        if (!judged) return;
        const hours = W.held(who, hoursOf(s.day))[0], worked = hours ? hours.quality : 0;
        const pay = shiftPay(worked, s.steps);
        const agent = game.entities.find(e => e.agent && e.agent.name === who);
        if (agent) agent.agent.money += pay;
        if (game.player && who === game.player.agent.name) {
            const by = W.favorOf(J.MANAGER, who) - before, how = worked >= s.steps - J.GRACE_STEPS ? 'worked' : worked ? 'cut short' : 'missed';
            notify(game, `${c.label}: ${how}, $${pay} — ${J.MANAGER} ${by >= 0 ? '+' : ''}${by}`, 6);
        }
    }
}
