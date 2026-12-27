// StudyGroupSystem — Jordan's study group's running parts (entities/studygroup.js; DEVPLAN items
// 72 and 65), each frame, after the stations have worked (TaskInteractionSystem lands a session's
// steps when it ends): a session ended is judged (each member's child container closes: by Jordan,
// at the core's JUDGE × GROUP.WEIGHT, no floor; nobody judges his own), and if its holder came for
// a step, the members who came pool their notes (poolNotes), once. The player's is settled first,
// so their toast says what they copied. Its toasts read top to bottom as the judgement, the pooling
// and Jordan's parting word (CONTENT §4): notifications stack newest on top, so they're posted in
// reverse. It holds no fact: every one is an event, an item or the world's favor.
class StudyGroupSystem {
    update(deltaTime, game) {
        if (!game.world || !game.clock || !game.quarter || !game.courses) return;
        const W = game.world;
        W.now = clockMinute(game.clock);
        syncCourses(game);
        const groups = [...(game.groups || [])].sort((a, b) => playersOwn(game, b.holder) - playersOwn(game, a.holder));
        for (const g of groups) for (const c of g.children)
            if (!c.closedIn(W) && W.now >= c.session.to) this.settle(game, c);
    }

    // A session that's ended: judged, then its notes pooled if its holder came
    settle(game, c) {
        const W = game.world, G = params.GROUP, who = c.holder, s = c.session;
        const before = W.favorOf(G.LEADER, who), judged = c.close(W);
        if (!judged) return;
        const studied = W.held(who, studiedOf(s.day))[0], came = studied ? studied.quality : 0;
        const pooled = came > 0 ? poolNotes(game, c) : null;
        if (!playersOwn(game, who)) return;
        const by = W.favorOf(G.LEADER, who) - before, how = came >= s.steps - G.GRACE_STEPS ? 'attended' : came ? 'cut short' : 'missed';
        if (came > 0) notify(game, partingWord(s.week), 8);
        if (pooled) notify(game, pooledText(pooled), 8);
        notify(game, `${c.label}: ${how} — ${G.LEADER} ${by >= 0 ? '+' : ''}${by}`, 8);
    }
}
