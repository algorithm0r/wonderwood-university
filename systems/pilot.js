// PilotSystem — the running parts of the CS 101 pilot week (entities/pilot.js; DEVPLAN item 66),
// each frame, for each pilot course (everyone's: yours and Jordan's; only yours announced):
// - a lecture you weren't counted at is announced at its end with why (lecture; its worked
//   examples go up from its instructor's Lecture run, their `taught:` event: entities/posts.js);
// - an exam's answers are collected when its clock ends (all work on it stops then:
//   TaskInteractionSystem, which runs before this, so a step on its last minute, and the work on a
//   question still open at the bell, has landed first; the lead, 12-28), once: the exam item it makes is the score, told once it's marked (or
//   its latest date has passed: entities/marking.js);
// - a practice exam you asked for at office hours is spawned (spawnChild; Wednesday's comes with
//   its lecture, CourseSystem), once a week, holding what's prepped by then; with nothing prepped,
//   he says he hasn't written one (DEVPLAN item 88: entities/prep.js);
// - a Monday whose lecture ended with no problem prepped: no assignment went out, and he says so;
// - an extension you were granted is announced (the assignment's deadline is built from it);
// - the one printer works its queue, first in first out, while its building is open: each job's
//   minutes left count down (the lab's own use's among them: params.LAB_USE), and a done job
//   becomes its sender's printout in the pickup tray (a light asker's, taken as it's done); each job printed, others' included, jams
//   it 1 in PRINTER.JAM (the game's dice), and jammed it prints nothing till the jam's cleared
//   (entities/faults.js: DEVPLAN item 73);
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
            for (const w of course.windows) if (w.kind === 'exam' && W.now >= w.to) {
                const what = `${courseCode(course.label)} ${w.final ? 'final' : 'exam'}`;
                if (!W.held(who, `exam:${w.key}`).length) {
                    collectExam(W, course, w);
                    syncCourses(game, true);                        // (its marking, from the collected exam)
                    if (playersOwn(game, who)) notify(game, `${what} over`);
                }
                const exam = W.held(who, `exam:${w.key}`)[0];       // its score, once it's marked (or its latest date has passed)
                if (playersOwn(game, who) && gradeShows(game, course.course.id, who, w.key))
                    tell(game, who, `scored:${w.key}`, `${what}: ${exam.quality} of ${exam.target} points`);
            }
            const C = course.course, L = C.rules.LINES, mine = playersOwn(game, who);
            for (const week of new Set(course.windows.map(w => w.week))) {
                const asked = W.happened(who, `practice:${C.id}:w${week}`);
                if (asked === undefined) continue;
                if (practiceReady(W, C, week, asked).length) spawnChild(game, who, practiceId(C, week));
                else if (mine) tell(game, who, `no-practice:${practiceId(C, week)}`, `${C.instructor}: "${L.noPractice}"`, 6);
            }
            if (mine) for (const w of course.windows) if (w.kind === 'class' && w.day === C.sessions[0].dayOfWeek && W.now >= w.to &&
                !assignmentReady(W, C, w.week).length) tell(game, who, `no-assignment:${assignmentId(C, w.week)}`, `${C.instructor}: "${L.noAssignment}"`, 6);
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
    // its line is up is noted (the `seated:` event); sat down too late to be counted at a lecture
    // (its line closed, not attended), you're told so as you sit, once (at a desk in time but never
    // in a seat, told that, as the miss will be), and while an example of it
    // is still to come that those still go in your notes (CONTENT §1, LATE); and at its end, a
    // lecture you weren't counted at is announced with why, once (missedBecause). Its examples go up once its instructor is at
    // the board, from the start or whenever they get there: their Lecture run's `taught:<key>`
    // (entities/posts.js), which pilotEnrol times the examples from
    lecture(game, course) {
        const W = game.world, who = course.holder, me = game.player;
        if (!playersOwn(game, who)) return;
        for (const w of course.windows) {
            if (w.kind !== 'attend') continue;
            const session = sessionOf(course, w), end = session.to;
            if (W.now >= w.from && W.now < end && atLectureDesk(game, me, course)) W.happen(who, `seated:${w.key}`);
            if (session.kind !== 'exam' && W.now >= w.to && W.now < end && W.happened(who, `seated:${w.key}`) !== undefined && W.happened(who, `attended:${w.key}`) === undefined) {
                // (at a desk in time but never in a seat, it says what the miss will: missedBecause)
                const L = params.COURSES.LATE, more = examplesLeft(course, w.key, W.now), stood = W.happened(who, `seated:${w.key}`) <= w.by;
                tell(game, who, `late:${w.key}`, `${courseCode(course.label)}: ${stood ? missedBecause(W, who, w) : L.toast}${more ? L.examples : ''}`);
            }
            const why = W.now >= end && missedBecause(W, who, w);
            if (why) tell(game, who, `missed:${w.key}`, `Missed ${courseCode(course.label)}${session.kind === 'exam' ? ' exam' : ''}: ${why}`);
        }
    }

    // The pilot's props show what's going on (setPropState): the print station printing while a
    // job is queued and holding a sheet while a printout waits in its tray, its fault light on
    // while it's jammed (setPropOverlay); the lecture board with
    // a worked example on it while one is up (in its course's BOARD_STATE, none a plain board); a book's shelf (the stacks prop at its station) with
    // a gap while a copy of that book is off it
    dress(game) {
        if (!game.props) return;
        const W = game.world, of = type => game.props.filter(p => p.propType === type);
        this.props = this.props || { printer: of('printStation'), board: of('lectureBoard'), shelf: of('stacksShelf') };
        const printing = W.items.some(i => i.holder === 'printer'), waiting = W.items.some(i => i.holder === params.PRINTER.ROOM);
        const pilots = game.courses.filter(c => c.course.pilot && !c.closedIn(W));
        // (the course whose example is up at a board: its own, by the board's station's type)
        const up = c => c.windows.some(w => w.kind === 'example' && W.now >= w.from && W.now < w.to);
        const showing = p => { const at = p.station && game.stationMap[p.station], c = pilots.find(c => (!at || c.course.board === at.type) && up(c));
                               return c ? c.course.rules.BOARD_STATE : null; };
        const out = type => pilots.some(c => c.course.rules.BOOKS.some(b => {
            if (b.shelf !== type) return false;
            const copies = W.items.filter(i => i.kind === bookOf(c.course, b.name));
            return copies.length > 0 && copies.some(i => i.holder !== 'library');
        }));
        const jammed = !!faultOn(W, params.PRINTER.PANEL);
        for (const p of this.props.printer) {
            setPropState(game, p, printing && !jammed ? 'printing' : waiting ? 'waiting' : null);
            setPropOverlay(p, jammed ? 'jammed' : null);
        }
        for (const p of this.props.board) setPropState(game, p, showing(p));
        for (const p of this.props.shelf) setPropState(game, p, p.station && out(game.stationMap[p.station].type) ? 'gap' : null);
    }

    // The printer: while its building is open and nothing's wrong with it (a fault at its panel),
    // the queue's head job counts down its minutes, a job of JOB_MIN at a time; each job printed
    // takes PAGES of its paper, and with fewer than that left it's out (a `paper` fault: entities/
    // faults.js), or it may jam (1 in JAM), and then it stops; the head job done becomes the
    // sender's printout in the tray
    print(game) {
        const W = game.world, P = params.PRINTER, minutes = this.at === null ? 0 : Math.max(0, W.now - this.at);
        this.at = W.now;
        const building = buildingOf(game, P.ROOM);
        if (!building || !buildingOpen(building, game.clock) || faultOn(W, P.PANEL)) return;
        let left = minutes;
        for (const job of W.items.filter(i => i.holder === 'printer').sort((a, b) => a.id - b.id)) {
            if (left <= 0) break;
            let jammed = false, out = false;
            while (left > 0 && job.left > 0 && !jammed && !out) {
                const one = job.left % P.JOB_MIN || P.JOB_MIN, spent = Math.min(left, one);
                job.left -= spent;
                left -= spent;
                if (spent !== one) continue;
                out = takePaper(W) < P.PAGES;                                            // a job printed: its sheets, the tray out?
                if (!out && P.JAM && game.dice() % P.JAM === 0) jammed = true;          // or it jammed
            }
            if (job.left === 0) {
                W.useUp(job);
                if (!isLight(job.maker)) W.make(job.kind.slice('job:'.length), P.ROOM, job.quality, job, job.maker, { bugs: job.bugs, ...(job.problem !== undefined ? { problem: job.problem } : {}) });
                if (job.maker === game.player.agent.name) notify(game, 'Your printout is in the tray');
            }
            if (out) { makeFault(game, 'paper', P.PANEL); return; }
            if (jammed) { makeFault(game, 'jam', P.PANEL); return; }
            if (job.left > 0) break;
        }
    }

    // Each morning, a borrower may take a copy of each of each pilot course's books (a seeded 1 in
    // BORROW_TRAFFIC.chance, by book) for BORROW_TRAFFIC.days, and copies due back are returned:
    // once a day (the library's `borrowers:<day>` event)
    borrowers(game) {
        const W = game.world, day = (game.clock.week - 1) * 7 + game.clock.day;
        if (W.happened('library', `borrowers:${day}`) !== undefined) return;
        W.happen('library', `borrowers:${day}`);
        // once for each pilot course, however many hold it (you and Jordan)
        for (const course of new Set(game.courses.filter(c => c.course.pilot).map(c => c.course))) {
            const T = course.rules.BORROW_TRAFFIC;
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

