// CourseSystem — the courses on the core (entities/courses.js; DEVPLAN item 61), everyone's (the
// player's and Jordan's: item 65), only the player's announced. Each frame, after the runs have
// stepped and landed (TaskInteractionSystem), so a step on a window's last minute is in what's
// judged at its end (the lead, 12-28; the world's `now` is the clock's: ClockSystem):
// - the containers (game.courses, and the rest: syncCourses) are rebuilt from the world whenever
//   its events or the day have changed: a container is a definition, and everything that happens
//   to one is an event or an item (design/systems-core.md, "Game state, and saving it");
// - a lecture or exam opening is announced, once (tell);
// - a lecture's end spawns what its course says (lectureEnd: its homework), once, whether you
//   attended or not (spawnChild: a `spawned:<id>` event): without the handout it can't start,
//   which is what missing class costs;
// - a container nobody judges is done once its goals are met (said once: the textbook), and one
//   with no goals closes at its end (a practice exam, at its exam);
// - a homework closes once its grade shows: when it's marked or its latest date has passed (its
//   marking, entities/marking.js), or as it's handed in where nobody grades its course; each
//   course, its open homework with it, when the quarter's finals are over (course.closesAt); each judgement is announced, with the
//   instructor's change of favor (Container.close: its score × their weight; its grade an item).
class CourseSystem {
    update(deltaTime, game) {
        if (!game.clock || !game.world || !game.courses) return;
        const W = game.world;
        syncCourses(game);
        // a piece's marking closes once it's marked, or at its latest date unmarked (judged by the
        // instructor: entities/marking.js); its grade shows from then
        for (const m of game.marking || []) for (const c of m.children)
            if (!c.closedIn(W) && (c.met(W) || W.now >= c.windows[0].to)) c.close(W);

        for (const course of game.courses) {
            if (course.closedIn(W)) continue;
            const code = courseCode(course.label), who = course.holder, mine = playersOwn(game, who);
            for (const w of course.windows) {
                if (mine && (w.kind === 'class' || w.kind === 'exam') && W.now >= w.from && W.now < w.to)
                    tell(game, who, `opened:${course.id}@${w.from}`, `${code} — ${w.final ? 'final' : w.kind === 'exam' ? 'exam' : 'class'} starting`, 4);
                if (w.kind === 'class' && W.now >= w.to)
                    for (const id of (course.course.lectureEnd || homeworkIds)(course, w, W)) spawnChild(game, who, id);
            }
            for (const hw of course.children)
                if (hw.handedIn && !hw.closedIn(W) && W.happened(hw.holder, hw.handedIn) !== undefined && gradeShows(game, course.course.id, who, hw.id)) this.judge(game, hw);
            // nobody judges these: one with goals is done once they're met (said once; it stays
            // open, its tasks at their stations), one without (a practice exam) closes at its end
            for (const c of course.children) {
                if (c.closedIn(W) || c.stakeholders.length) continue;
                if (mine && c.met(W)) tell(game, who, `done:${c.id}`, `✓ ${c.label}: done`, 5);
                const w = c.windows[0];
                if (c.windows.length === 1 && w.from === undefined && !w.goals.length && W.now >= w.to) c.close(W);
            }
            if (W.now >= course.closesAt) {
                for (const hw of course.children) if (!hw.closedIn(W)) this.judge(game, hw);
                this.judge(game, course);
            }
        }
    }

    // Closes a container and announces its judgement, with each stakeholder's change of favor: a
    // homework on time, late or missed, and its work's grade against its target; a course, how
    // many of its sessions' goals were met, and its grade if it has one (CS 101's: courseGrade)
    judge(game, c) {
        const W = game.world;
        const before = c.stakeholders.map(s => W.favorOf(s.agent, c.holder));
        const judged = c.close(W);
        if (!judged || !c.stakeholders.length) return;     // closed already, or nobody judges it
        let what;
        if (c.handedIn) {
            const r = judged.goals[0].reached;
            const grade = r ? gradeFromPct(r.item.quality / r.item.target) : '';
            what = r ? `${r.at <= c.windows[0].to ? 'on time' : 'late'}, ${grade}` : 'missed';
            if (r && game.dayStats && playersOwn(game, c.holder)) game.dayStats.projectsCompleted.push(`${c.label} (${grade})`);
        } else {
            what = `${judged.goals.filter(g => g.reached).length} of ${judged.goals.length} sessions`;
            if (c.gradeOf) { const g = c.gradeOf(W); what += `, ${g.letter} (${Math.round(100 * g.pct)}%)`; }
        }
        const moved = c.stakeholders.map((s, i) => {
            const by = W.favorOf(s.agent, c.holder) - before[i];
            return `${s.agent} ${by >= 0 ? '+' : ''}${by}`;
        }).join(', ');
        if (playersOwn(game, c.holder)) notify(game, `${c.label}: ${what} — ${moved}`, 6);
    }
}

// Everyone's containers, rebuilt from the world (coursesFrom, jobsFrom, groupsFrom; postsFrom and
// teachingFrom, entities/posts.js; ordersFrom, prepFrom, markingFrom) when its events or items have
// changed since they were last built (an item made or used up: a found bug offers its ask, and a
// fixed one takes it away), when the day has (a post builds the shifts of the days around today),
// or when `force`d. `game.coursesAt` (the counts of events and items, the next item's id and the
// day they were built from) is only a cache's key: they hold no fact
function syncCourses(game, force = false) {
    const W = game.world, key = `${W.events.size}@${W.items.length}@${W.nextId}@${dayOfMinute(W.now)}`;
    if (!force && game.coursesAt === key) return;
    game.courses   = coursesFrom(game);
    game.jobs      = jobsFrom(game);
    game.groups    = groupsFrom(game);
    game.posts     = postsFrom(game);
    game.teaching  = teachingFrom(game);
    game.orders    = ordersFrom(game);
    game.faults    = faultsFrom(game);      // (after the posts, jobs and orders: whose shifts, and who's asked)
    game.prep      = prepFrom(game);
    game.marking   = markingFrom(game);     // (after the courses: their work handed in)
    game.coursesAt = key;
}

// A container spawned for `who`, once (its `spawned:<id>` event; courseOf builds it from that),
// the courses rebuilt to hold it, and it's announced, with its instructor's line handing it out
// if it has one (`line`: a practice exam's)
function spawnChild(game, who, id) {
    const W = game.world;
    if (W.happened(who, `spawned:${id}`) !== undefined) return;
    W.happen(who, `spawned:${id}`);
    syncCourses(game, true);
    const child = game.courses.flatMap(c => c.children).find(c => c.id === id && c.holder === who);
    if (child && playersOwn(game, who)) {
        notify(game, `New: "${child.label}"`, 5);
        if (child.line && child.course) notify(game, `${child.course.instructor}: "${child.line}"`, 6);
    }
}
