// PilotSystem — the running parts of the CS 101 pilot week (entities/pilot.js; DEVPLAN item 66),
// each frame, for each pilot course (everyone's: yours and Jordan's; only yours announced):
// - a lecture you weren't counted at is announced at its end with why (lecture; its worked
//   examples go up from its instructor's Lecture run, their `taught:` event: entities/posts.js);
// - an exam's answers are collected when its clock ends (all work on it stops then:
//   TaskInteractionSystem), once: the exam item it makes is the mark;
// - a practice exam you asked for at office hours is spawned (spawnChild; Wednesday's comes with
//   its lecture, CourseSystem), once a week;
// - an extension you were granted is announced (the assignment's deadline is built from it);
// - the one printer works its queue, first in first out, while its building is open: each job's
//   minutes left (its own and PRINT_TRAFFIC's seeded others' ahead of it) count down, and a done
//   job becomes its sender's printout in the pickup tray;
// - each morning, the library's other borrowers (BORROW_TRAFFIC, until the people they stand for
//   are brought in) may take a copy of each chapter's book for a few days (due back as a loan is:
//   `due`, a game minute), once for each course, and bring back those that are due;
// - the print station, the lecture board and each book's shelf show what's going on (dress).
// It holds no fact: the printer's last-seen minute is only an elapsed-time counter, null (so 0
// minutes) in a fresh system, as after a load.
class PilotSystem {
    constructor() {
        this.at = null;         // the world minute last seen (the printer counts minutes from it)
    }

    // A loaded game's printer counts from now
    afterLoad(game) { this.at = game.world.now; }

    update(deltaTime, game) {
        if (!game.world || !game.courses || !game.clock) return;
        const W = game.world;
        for (const course of game.courses) {
            if (!course.course.pilot || course.closedIn(W)) continue;
            const who = course.holder;
            this.lecture(game, course);
            for (const w of course.windows) if (w.kind === 'exam' && W.now >= w.to && !W.held(who, `exam:${w.key}`).length) {
                const exam = collectExam(W, course, w);
                if (playersOwn(game, who)) notify(game, `${courseCode(course.label)} ${w.final ? 'final' : 'exam'} over: ${exam.quality} of ${exam.target} points`);
            }
            for (const week of new Set(course.windows.map(w => w.week)))
                if (W.happened(who, `practice:${course.course.id}:w${week}`) !== undefined) spawnChild(game, who, practiceId(course.course, week));
            if (playersOwn(game, who)) for (const a of course.children) if (a.handedIn && W.happened(who, `extended:${a.id}`) !== undefined) {
                const due = minuteParts(a.windows[0].to);
                tell(game, who, `extended:${a.id}`, `Extension: ${a.label} now due ${DAY_NAMES[due.day - 1]} week ${due.week}`);
            }
        }
        this.print(game);
        this.borrowers(game);
        this.dress(game);
    }

    // A lecture's running parts, for the player's course: the first minute you're at a desk once
    // its line is up is noted (the `seated:` event); and at its end, a lecture you weren't counted
    // at is announced with why, once (missedBecause). Its examples go up once its instructor is at
    // the board, from the start or whenever they get there: their Lecture run's `taught:<key>`
    // (entities/posts.js), which pilotEnrol times the examples from
    lecture(game, course) {
        const W = game.world, who = course.holder, me = game.player;
        if (!playersOwn(game, who)) return;
        for (const w of course.windows) {
            if (w.kind !== 'attend') continue;
            const session = sessionOf(course, w), end = session.to;
            if (W.now >= w.from && W.now < end &&
                Object.values(game.stationMap).some(s => s.type === course.course.location && inReach(me, s))) W.happen(who, `seated:${w.key}`);
            const why = W.now >= end && missedBecause(W, who, w);
            if (why) tell(game, who, `missed:${w.key}`, `Missed ${courseCode(course.label)}${session.kind === 'exam' ? ' exam' : ''}: ${why}`);
        }
    }

    // The pilot's props show what's going on (setPropState): the print station printing while a
    // job is queued and holding a sheet while a printout waits in its tray; the lecture board with
    // a worked example on it while one is up; a book's shelf (the stacks prop at its station) with
    // a gap while a copy of that book is off it
    dress(game) {
        if (!game.props) return;
        const W = game.world, P = params.PILOT, of = type => game.props.filter(p => p.propType === type);
        this.props = this.props || { printer: of('printStation'), board: of('lectureBoard'), shelf: of('stacksShelf') };
        const printing = W.items.some(i => i.holder === 'printer'), waiting = W.items.some(i => i.holder === P.PRINT_ROOM);
        const pilots = game.courses.filter(c => c.course.pilot && !c.closedIn(W));
        const example = pilots.some(c => c.windows.some(w => w.kind === 'example' && W.now >= w.from && W.now < w.to));
        const out = type => pilots.some(c => P.KINDS.some(kind => {
            if (shelfOf(kind) !== type) return false;
            const copies = W.items.filter(i => i.kind === bookOf(c.course, kind));
            return copies.length > 0 && copies.some(i => i.holder !== 'library');
        }));
        for (const p of this.props.printer) setPropState(game, p, printing ? 'printing' : waiting ? 'waiting' : null);
        for (const p of this.props.board) setPropState(game, p, example ? 'code' : null);
        for (const p of this.props.shelf) setPropState(game, p, p.station && out(game.stationMap[p.station].type) ? 'gap' : null);
    }

    // The printer: while its building is open, the queue's head job counts down its minutes; done,
    // it becomes the sender's printout in the tray
    print(game) {
        const W = game.world, P = params.PILOT, minutes = this.at === null ? 0 : Math.max(0, W.now - this.at);
        this.at = W.now;
        const building = buildingOf(game, P.PRINT_ROOM);
        if (!building || !buildingOpen(building, game.clock)) return;
        let left = minutes;
        for (const job of W.items.filter(i => i.holder === 'printer').sort((a, b) => a.id - b.id)) {
            if (left <= 0) break;
            const spent = Math.min(left, job.left);
            job.left -= spent;
            left -= spent;
            if (job.left > 0) break;
            W.useUp(job);
            W.make(job.kind.slice('job:'.length), P.PRINT_ROOM, job.quality, job, job.maker, { bugs: job.bugs });
            if (job.maker === game.player.agent.name) notify(game, 'Your printout is in the tray');
        }
    }

    // Each morning, a borrower may take a copy of each of each pilot course's books (a seeded 1 in
    // BORROW_TRAFFIC.chance, by book) for BORROW_TRAFFIC.days, and copies due back are returned:
    // once a day (the library's `borrowers:<day>` event)
    borrowers(game) {
        const W = game.world, T = params.PILOT.BORROW_TRAFFIC, day = (game.clock.week - 1) * 7 + game.clock.day;
        if (W.happened('library', `borrowers:${day}`) !== undefined) return;
        W.happen('library', `borrowers:${day}`);
        // once for each pilot course, however many hold it (you and Jordan)
        for (const course of new Set(game.courses.filter(c => c.course.pilot).map(c => c.course))) {
            stockLibrary(W, course);
            for (const book of booksOf(course)) {
                for (const copy of W.held('borrower', book)) if (copy.due <= W.now) { W.give(copy, 'library'); delete copy.due; }
                const shelf = W.held('library', book);
                if (shelf.length && nameHash(`${book}:${day}`) % T.chance === 0) {
                    W.give(shelf[0], 'borrower');
                    shelf[0].due = W.now + T.days * params.COURSES.DAY_MINUTES;
                }
            }
        }
    }

}

