// The CS 101 pilot week (DEVPLAN item 66; design/systems-core.md, "A week of CS 101, task by
// task" and "Make → check → fix"), built on the core like item 61's courses (entities/courses.js),
// with params.PILOT's defaults, and its quarter week by week (DEVPLAN item 75; CONTENT §1): each
// week's lectures cover its kinds (LECTURE_KINDS), and every source offers a spread of
// difficulties around the week's level (weekLevel, SPREAD: DEVPLAN item 80). CS 101's course container
// (pilotEnrol) holds:
// - each lecture's attending, its goal: being at a classroom desk by start + ATTEND_MISSABLE
//   (attendWindow; on the work list from ATTEND_EARLY before, so you can see where and by when);
//   each exam has the same line, so it's on the list and the pointer turns to it before it opens,
//   but no goal of its own (the exam's goal is its mark);
// - each lecture's window, with its worked examples as short windows inside it, up only once
//   the instructor is at the board (their `taught:` event, from PilotSystem): an example is a
//   passive task at the classroom desks, so sitting there while it's on the board works it, adding
//   to your notes on its kind (miss the window and it's gone), and gives you the handout if you
//   haven't got it;
// - each exam's window, its goal your answers, collected when the clock ends (collectExam); its
//   questions (examQuestions) are the kinds covered by then, so they're drawn as it's built; and
//   the final's, in finals week (pilotFinal), its questions dealt evenly over every kind lectured;
// - the textbook (textbookOf) and office hours (officeHoursOf), nested in it, and what its
//   lectures' ends and office hours spawned (pilotChild: each a `spawned:<id>` event).
// Like every container it's a definition, built from code and the world (`world`): pass the one
// the game runs, so it holds what happened (design/systems-core.md, "Game state, and saving it").
// Each task carries its `kind` (examples, questions, reading, tutoring) or an `icon` (ICONS: the
// code's floppy, the printout, the book, the practice exam, the extension slip) for the lists.
// Monday's lecture end spawns the programming assignment (assignmentOf), Wednesday's the practice
// exam (practiceOf); systems/pilot.js runs the printer, the library's other borrowers, and what
// the office-hours requests set off.

const PILOT_KIND = n => params.PILOT.KINDS[n - 1];
const notesOf = (course, kind) => `notes:${course.id}:${kind}`;
// Each chapter is its own book (a kind's), on its own shelf: the library's n-th stacks station, n
// its kind's place in KINDS
const bookOf = (course, kind) => `book:${course.id}:${kind}`;
const booksOf = course => params.PILOT.KINDS.map(kind => bookOf(course, kind));
function shelfOf(kind) { return `library-stacks-${params.PILOT.KINDS.indexOf(kind) + 1}`; }

// A seeded whole number in [lo, hi]
const drawIn = (rng, lo, hi) => lo + rng() % (hi - lo + 1);

// A week's level L, in points: a chunk a week (DEVPLAN item 80), so CS 101's four weeks climb its
// band. The sources offer difficulties around it (params.PILOT.SPREAD)
const weekLevel = week => params.CORE.CHUNK * week;

// The last week with lectures: finals week's tutoring is at its level
const lastTeachingWeek = () => params.PILOT.LECTURE_KINDS.length;

// The kinds a lecture covers (by its week and day), in the board's order
const lectureKinds = (week, day) => (byWeek(params.PILOT.LECTURE_KINDS, week)[day] || []).map(PILOT_KIND);

// A worked example's board title (by its week, day and number), else its kind
const exampleTitle = (week, day, i, kind) => (byWeek(params.PILOT.EXAMPLES, week)[day] || [])[i] || `Example: ${kind}`;

// The final: its window in the quarter's finals week (params.PILOT.FINAL), keyed like a session,
// or null in a quarter without one. Its instructor proctors it (entities/posts.js)
function pilotFinal(course, quarter) {
    const F = params.PILOT.FINAL, week = quarter.weekTypes.indexOf(F.weekType) + 1;
    if (!week) return null;
    const from = sessionStart(week, { dayOfWeek: F.day, startMinute: F.startMinute });
    return { week, day: F.day, key: sessionKey(course, week, F.day), from, to: from + F.minutes };
}

// Enrols `holder` in the pilot course: its container, with the windows of the active weeks
// (`weeks`) still to come after `now` and the `quarter`'s final, the textbook and office hours
// nested in it, as the world has it (`world`: when each lecture's instructor came to the board;
// none, headless)
function pilotEnrol(course, holder, now, weeks, world = null, quarter = null) {
    const P = params.PILOT, C = params.COURSES, windows = [];
    const level = P.INSTRUCTOR_LEVEL[course.instructor] || 0, open = P.EXAMPLE_WINDOW.base + P.EXAMPLE_WINDOW.perLevel * level;
    for (const week of weeks) for (const s of course.sessions) {
        const key = sessionKey(course, week, s.dayOfWeek), from = sessionStart(week, s);
        if (s.type === 'exam') {
            if (from + P.EXAM_MIN > now) {
                windows.push(attendWindow(course, week, s.dayOfWeek, key, from, false));
                windows.push({ kind: 'exam', week, day: s.dayOfWeek, key, from, to: from + P.EXAM_MIN, goals: [{ item: `exam:${key}` }], tasks: [] });
            }
            continue;
        }
        const to = from + s.duration;
        if (to <= now) continue;
        windows.push(attendWindow(course, week, s.dayOfWeek, key, from, true));
        windows.push({ kind: 'class', week, day: s.dayOfWeek, key, from, to, goals: [], tasks: [] });
        const kinds = lectureKinds(week, s.dayOfWeek), gap = Math.floor(s.duration / P.EXAMPLES_PER_LECTURE);
        for (let i = 0; i < P.EXAMPLES_PER_LECTURE; i++) {
            const kind = kinds[i % kinds.length];
            // up `after` minutes from when the instructor came to the board (taughtAt), for
            // `open`; not up at all until they did, nor past the lecture's end
            const after = i * gap + Math.floor((gap - open) / 2), came = taughtAt(world, course, key);
            const at = came === undefined ? to : Math.min(to, came + after);
            const win = { kind: 'example', week, day: s.dayOfWeek, lecture: key, of: kind, after, open, from: at, to: Math.min(to, at + open), goals: [] };
            const id = `${key}-ex${i + 1}`;
            // a run of it that gained something caught it (`caught:`: the indicator's caught state)
            win.tasks = [new NetTask({ id, label: exampleTitle(week, s.dayOfWeek, i, kind), station: course.location,
                skill: course.domainSkill, difficulty: weekLevel(week) + P.SPREAD.examples[i % P.SPREAD.examples.length], quality: { min: 0, ...notesMarks() },
                produces: [{ item: notesOf(course, kind), resume: true },
                           { effect: (w, run) => { if (run.hits > 0) w.happen(run.agent.id, `caught:${id}`);
                               return w.held(run.agent.id, `handout:${key}`).length ? []
                                   : [w.make(`handout:${key}`, run.agent.id, C.HANDOUT, { min: 0, target: C.HANDOUT }, course.instructor)]; } }] })];
            win.tasks[0].kind = kind;
            windows.push(win);
        }
    }
    const final = quarter && pilotFinal(course, quarter);
    if (final && final.to > now) {
        windows.push(attendWindow(course, final.week, final.day, final.key, final.from, false, 'final'));
        windows.push({ kind: 'exam', final: true, week: final.week, day: final.day, key: final.key, from: final.from, to: final.to,
                       goals: [{ item: `exam:${final.key}` }], tasks: [] });
    }
    const container = new Container({ id: course.id, label: course.label, holder, windows,
        stakeholders: [{ agent: course.instructor, weight: C.COURSE_WEIGHT }] });
    container.course = course;
    container.grade = W => courseGrade(W, container);
    for (const w of container.windows) if (w.kind === 'exam') w.tasks = examQuestions(course, w.key, kindsCovered(container, w.from),
        course.location, (kind, n) => [{ item: answerOf(w.key, n), resume: true }], w.week, w.final ? P.FINAL.questions : P.EXAM_QUESTIONS, !!w.final);
    container.add(textbookOf(course, holder));
    const finals = final ? [final.week] : [];
    container.add(officeHoursOf(course, holder, now, [...weeks, ...finals], finals));
    return container;
}

// When a lecture's instructor came to its board (their `taught:<key>` event), or undefined
const taughtAt = (world, course, key) => world ? world.happened(course.instructor, `taught:${key}`) : undefined;

// The pilot's children by id, each spawned at `at` (its `spawned:` event): a week's programming
// assignment (as the world has it: extended or not), or its practice exam; null for any other id
function pilotChild(container, id, at, world) {
    for (const week of new Set(container.windows.map(w => w.week))) {
        if (id === assignmentId(container.course, week)) return assignmentOf(container.course, week, container.holder, world);
        if (id === practiceId(container.course, week)) return practiceOf(container, week, container.holder, at);
    }
    return null;
}

// A lecture's attending: a passive task at the classroom desks that's done the moment you're at
// one (no steps: its max is 0), the lecture's attended event
const attendOf = (course, key, label) => new NetTask({ id: `${key}-attend`, label,
    station: course.location, difficulty: 0, quality: { min: 0, target: 0, max: 0 }, produces: [{ event: `attended:${key}` }] });

// A session's attending window: being at a desk by start + ATTEND_MISSABLE (`by`, the last minute
// that counts), on the work list from ATTEND_EARLY before. A lecture's is its goal (`counted`); an
// exam's (`what` it is: the exam, the final) has none, its goal being its mark, so it only puts
// the exam on the list and the pointer
function attendWindow(course, week, day, key, from, counted, what = 'exam') {
    const P = params.PILOT, by = from + params.COURSES.ATTEND_MISSABLE, code = courseCode(course.label);
    return { kind: 'attend', week, day, key, by, from: from - P.ATTEND_EARLY, to: by + 1,
             goals: counted ? [{ event: `attended:${key}` }] : [], tasks: [attendOf(course, key, counted ? `Attend ${code}` : `Sit the ${code} ${what}`)] };
}

// Why you weren't counted at a lecture (its attend window `w`), or null if you were: you never sat
// at a desk in it, or you sat down after start + ATTEND_MISSABLE (the `seated:` event, PilotSystem)
function missedBecause(world, who, w) {
    if (world.happened(who, `attended:${w.key}`) !== undefined) return null;
    const sat = world.happened(who, `seated:${w.key}`);
    return sat === undefined ? 'never sat down' : `arrived ${clockText(sat)}, after ${clockText(w.by)}`;
}

// The marks of notes on a kind (every producer of them uses these)
const notesMarks = () => ({ target: params.PILOT.NOTES.target, max: params.PILOT.NOTES.max });

// A question's marked answer, the item its runs make (`answer`, on each question): the exam's,
// collected when its clock ends, or the practice's, kept for its sheet
const answerOf = (key, n) => `answer:${key}:${n}`;

// The exam's or practice exam's `count` questions, drawn (seeded by `key`) from `kinds`, each
// kind at random or dealt `even`ly over them (the final's: each kind in turn, from a seeded first),
// and each a difficulty drawn evenly in its range: `week`'s level ± SPREAD.exam's, or the final's
// own (SPREAD.final). Each is a task with points (its max), helped by your notes on its kind, at
// `station`, a QUESTION_STEP step wherever it's worked, making `product(kind, n)` with quality up
// to its points, and with a stem for the sheet (STEMS, by its kind and week; the final's, the
// last). The same key draws the same questions
function examQuestions(course, key, kinds, station, product, week = 1, count = params.PILOT.EXAM_QUESTIONS, even = false) {
    const P = params.PILOT, rng = seededRng(nameHash(key)), out = [];
    const levels = even ? P.SPREAD.final : P.SPREAD.exam.map(o => Math.max(0, weekLevel(week) + o));
    const stemWeek = even ? lastTeachingWeek() : week;
    const first = even && kinds.length ? rng() % kinds.length : 0;
    for (let n = 1; n <= count && kinds.length; n++) {
        const kind = even ? kinds[(first + n - 1) % kinds.length] : kinds[rng() % kinds.length];
        const d = drawIn(rng, ...levels), points = drawIn(rng, ...P.QUESTION_POINTS);
        out.push(new NetTask({ id: `${key}-${station}-q${n}`, label: `Q${n} ${kind} — ${points} pts`, station,
            skill: course.domainSkill, difficulty: d, quality: { min: 0, target: points, max: points }, step: P.QUESTION_STEP,
            needs: [{ item: notesOf(course, kind), required: false }], produces: product(kind, n) }));
        Object.assign(out[out.length - 1], { kind, answer: answerOf(key, n), stem: stemOf(`${key}:${n}`, kind, stemWeek) });
    }
    return out;
}

// A question's stem: one of its kind's for its week (the last week's after them), seeded by `seed`
function stemOf(seed, kind, week) {
    const stems = byWeek(params.PILOT.STEMS[kind] || [[]], Math.max(1, week));
    return stems.length ? stems[nameHash(seed) % stems.length] : '';
}

// The kinds covered by `course`'s lectures that ended by `now`
const kindsCovered = (container, now) => [...new Set(container.windows
    .filter(w => w.kind === 'class' && w.to <= now).flatMap(w => lectureKinds(w.week, w.day)))];

// When the exam's clock ends: your answers, collected into the exam (its quality their sum, its
// target the points on offer), the goal its instructor judges
function collectExam(world, container, w) {
    const who = container.holder, points = w.tasks.reduce((sum, t) => sum + t.quality.max, 0);
    let total = 0;
    w.tasks.forEach((t, i) => {
        for (const a of world.held(who, answerOf(w.key, i + 1))) { total += a.quality; world.useUp(a); }
    });
    return world.make(`exam:${w.key}`, who, Math.min(total, points), { min: 0, target: points }, who);
}

// The practice exam: the exam's generator played early, on the kinds covered by `now`, worked
// at PRACTICE_AT without a clock. It teaches through the tent like any steps, and its marked
// sheet counts as notes: each question's run adds what it gained to your notes on its kind.
// Each question is worked once, so the notes can't be farmed: a run that scores (its min, a
// point) marks it practiced (an event, so it's done at either station) and keeps its marked
// answer for the sheet; a run that scores nothing leaves it to try again
const practiceId = (course, week) => `${course.id}-w${week}-practice`;
const practicedOf = (key, n) => `practiced:${key}:${n}`;
function practiceOf(container, week, holder, now) {
    const P = params.PILOT, course = container.course, key = practiceId(course, week);
    const tasks = P.PRACTICE_AT.flatMap(station => examQuestions(course, key, kindsCovered(container, now), station, (kind, n) => [
        { effect: (w, run, rng, piece) => addNotes(w, course, kind, run.agent.id, piece.quality) },
        { effect: (w, run) => [w.make(answerOf(key, n), run.agent.id, run.quality, run.task.quality, run.agent.id)], whole: true },
        { event: practicedOf(key, n) }], week));
    for (const t of tasks) t.quality = { ...t.quality, min: 1 };
    const practice = new Container({ id: key, label: `${courseCode(course.label)} — Wk${week} Practice Exam`, holder,
        deadline: container.windows.find(x => x.kind === 'exam' && x.week === week)?.from ?? now, tasks });
    practice.course = course;
    practice.line = P.LINES.practice;      // the instructor's, as it's handed out (spawnChild)
    return practice;
}

// Adds `gained` to `who`'s notes on a kind, up to their max: the notes made again (they're yours).
// It builds on `who`'s own notes, else on notes they hold that someone else began (margin notes)
function addNotes(world, course, kind, who, gained) {
    if (gained <= 0) return [];
    const kindKey = notesOf(course, kind), held = world.held(who, kindKey), old = held.filter(i => i.maker === who)[0] || held[0];
    if (old) world.useUp(old);
    const { min } = params.PILOT.NOTES, m = notesMarks();
    return [world.make(kindKey, who, Math.min(m.max, (old ? old.quality : 0) + gained), { min, target: m.target }, who)];
}

// The textbook, all quarter: each chapter a book on its own shelf. Look books up (terminal or card
// catalogue; knowing a book's shelf skips that next time), take them off their shelves (none when
// every copy is out), carry them out, and read each at any seat: a book is a station you carry
// (params.CORE.STATIONS.book), so its read needs only the book in hand. A loan is due back
// LOAN_DAYS after you take it, and a late return is recorded (checkIn). The textbook you own
// (OWNED_BOOK, bought at the bookstore) reads every chapter, and is never due; a used one may come
// with margin notes (marginNotes).
// Its goals: notes on every kind at their target, and every library book back (you hold none;
// your own book doesn't count). Met, it's done (Container.met), though its tasks stay at their
// stations: you can borrow a book again and read on, up to its chapter's max
function textbookOf(course, holder) {
    const P = params.PILOT, done = { min: 0, target: 0, max: 0 }, books = booksOf(course);
    const read = (id, kind, book) => new NetTask({ id, label: `Read: ${kind} → notes`, station: 'book',
        skill: 'reading', difficulty: P.READ_LEVEL, quality: { min: 0, ...notesMarks() },
        needs: [{ item: book }], produces: [{ item: notesOf(course, kind), resume: true }] });
    const tasks = P.KINDS.flatMap(kind => {
        const book = bookOf(course, kind), known = `shelf-known:${book}`;
        const look = station => new NetTask({ id: `${book}-lookup-${station}`, label: `Look Up: ${kind}`, station,
            skill: 'reading', difficulty: 0, quality: { min: 1, target: 1, max: 1 }, produces: [{ event: known }] });
        const loop = [look('library-terminal'), look('card-catalogue'),
            new NetTask({ id: `${book}-shelf`, label: `Take the Book: ${kind}`, station: shelfOf(kind), difficulty: 0, quality: done,
                needs: [{ event: known }, { item: book, from: 'library' }],
                produces: [{ take: book, from: 'library' }, { effect: (w, run) => lend(w, run.agent.id, book) }] }),
            read(`${book}-read`, kind, book),
            new NetTask({ id: `${book}-return`, label: `Return: ${kind}`, station: 'book-return', difficulty: 0, quality: done,
                needs: [{ item: book }], produces: [{ effect: (w, run) => checkIn(w, run.agent.id, book) }, { give: book, to: 'library' }] })];
        for (const t of loop) if (t.id.endsWith('-read')) t.kind = kind; else t.icon = 'it_library_book';
        loop[loop.length - 1].note = (w, who) => loanNote(w, who, book);
        const own = read(`${course.id}-own-read-${kind}`, kind, P.OWNED_BOOK);
        own.kind = kind;
        return [...loop, own];
    });
    const goals = [...P.KINDS.map(kind => ({ item: notesOf(course, kind), atLeast: P.NOTES.target })),
                   ...books.map(book => ({ item: book, absent: true }))];
    const c = new Container({ id: `${course.id}-textbook`, label: `${courseCode(course.label)} — Textbook`, holder, deadline: 0, goals, tasks });
    c.windows[0].to = Number.MAX_SAFE_INTEGER;   // open all quarter; the course closes it
    c.course = course;
    // what's left before it's done, for its line in the work list: the chapters short, by name
    c.progress = world => {
        const short = P.KINDS.filter(kind => !world.held(holder, notesOf(course, kind)).some(i => i.quality >= P.NOTES.target));
        if (short.length) return `chapters short of good enough: ${short.join(', ')}`;
        const out = P.KINDS.filter(kind => world.held(holder, bookOf(course, kind)).length);
        return out.length ? `every chapter good enough: return ${out.join(', ')} to finish` : 'done';
    };
    return c;
}

// A loan: `who`'s copy of `book`, just taken, is due back LOAN_DAYS from now
function lend(world, who, book) {
    for (const copy of world.held(who, book)) copy.due = world.now + params.PILOT.LOAN_DAYS * params.COURSES.DAY_MINUTES;
    return [];
}

// A return: past its due time, it's recorded (the event late-return:<book>); the loan ends
function checkIn(world, who, book) {
    const copy = world.held(who, book)[0];
    if (!copy) return [];
    // a stub: favor with the library and a fine come later (the fine with item 62, money)
    if (copy.due !== undefined && world.now > copy.due) world.happen(who, `late-return:${book}`);
    delete copy.due;
    return [];
}

// A used textbook just bought (`copy`, held by `who`): a seeded 1 in MARGIN_NOTES.chance, it
// carries a former owner's notes on some chapters, notes on their kinds made by MARGIN_NOTES.by.
// They count toward the goals like any notes, and reading builds on them (NetTask.resumes).
// Returns the kinds it has notes on
function marginNotes(world, course, who, copy) {
    const P = params.PILOT, M = P.MARGIN_NOTES, rng = seededRng(nameHash(`margins:${who}:${copy.id}`));
    if (rng() % M.chance !== 0) return [];
    const kinds = [...P.KINDS], n = Math.min(kinds.length, drawIn(rng, ...M.kinds)), out = [];
    for (let i = 0; i < n; i++) {
        const kind = kinds.splice(rng() % kinds.length, 1)[0];
        world.make(notesOf(course, kind), who, drawIn(rng, ...M.quality), { min: P.NOTES.min, target: P.NOTES.target }, M.by);
        out.push(kind);
    }
    return out;
}

// A loan's line: when it's due back, or that it's overdue; '' with no loan
function loanNote(world, who, book) {
    const copy = world.held(who, book)[0];
    if (!copy || copy.due === undefined) return '';
    return world.now > copy.due ? 'overdue' : `due ${whenText(copy.due)}`;
}

// The library's copies of each of the course's books, made once: COPIES of each, on its shelf
function stockLibrary(world, course) {
    for (const book of booksOf(course))
        for (let n = world.items.filter(i => i.kind === book).length; n < params.PILOT.COPIES; n++) world.make(book, 'library', 0, undefined, 'library');
}

// On enrolling: the instructor's favor starts at START_FAVOR (week one has no closed containers
// to have earned it), and the library holds its copies of the book
function pilotOnEnrol(world, course, who) {
    world.shiftFavor(course.instructor, who, params.PILOT.START_FAVOR);
    stockLibrary(world, course);
}

// What a lecture's end spawns, by id (pilotChild builds them): Monday's, the week's programming
// assignment; Wednesday's, the practice exam (if PRACTICE_FROM has it)
function pilotLectureEnd(container, w) {
    if (w.day === container.course.sessions[0].dayOfWeek) return [assignmentId(container.course, w.week)];
    return params.PILOT.PRACTICE_FROM.includes('wednesday') ? [practiceId(container.course, w.week)] : [];
}

// Office hours: Marriott at his desk in OFFICE_HOURS' windows of `weeks`, offering missed notes
// for each lecture of the week, tutoring on a kind (at the week's level and SPREAD.tutoring, finals
// week's at the last teaching week's; his line while
// it runs, LINES.tutor: entities/posts.js), a practice exam (if PRACTICE_FROM has it) and an
// extension of the week's assignment (spending favor: refused below EXTENSION_FAVOR). In a week
// with no lectures (of `quiet`: finals week) only the tutoring
function officeHoursOf(course, holder, now, weeks, quiet = []) {
    const P = params.PILOT, C = params.COURSES, D = C.DAY_MINUTES, who = course.instructor, windows = [];
    const press = { min: 0, target: 0, max: 0 };
    for (const week of weeks) for (const oh of P.OFFICE_HOURS) {
        const from = ((week - 1) * 7 + oh.day - 1) * D + oh.from, to = from + (oh.to - oh.from);
        if (to <= now) continue;
        const tasks = [], teaching = !quiet.includes(week);
        for (const s of course.sessions.filter(s => s.type === 'class' && teaching)) {
            const key = sessionKey(course, week, s.dayOfWeek);
            tasks.push(new NetTask({ id: `${key}-missed`, label: `Missed Notes: ${DAY_NAMES[s.dayOfWeek - 1]}`, station: 'office-desk',
                difficulty: 0, quality: press, produces: [{ item: `handout:${key}`, quality: C.HANDOUT, maker: who },
                    ...lectureKinds(week, s.dayOfWeek).map(kind => ({ item: notesOf(course, kind), quality: C.HANDOUT, maker: who })),
                    { event: `collected:${key}` }] }));
        }
        for (const kind of P.KINDS) tasks.push(new NetTask({ id: `${course.id}-w${week}-d${oh.day}-tutor-${kind}`, label: `Tutoring: ${kind}`,
            station: 'office-desk', skill: course.domainSkill, difficulty: weekLevel(Math.min(week, lastTeachingWeek())) + P.SPREAD.tutoring[0], quality: { min: 0, ...notesMarks() },
            produces: [{ item: notesOf(course, kind), resume: true }] }));
        if (teaching && P.PRACTICE_FROM.includes('office-hours')) tasks.push(new NetTask({ id: `${course.id}-w${week}-d${oh.day}-practice`,
            label: 'Ask for a Practice Exam', station: 'office-desk', difficulty: 0, quality: press,
            produces: [{ event: `practice:${course.id}:w${week}` }] }));
        if (teaching) tasks.push(new NetTask({ id: `${course.id}-w${week}-d${oh.day}-extension`, label: 'Ask for an Extension', station: 'office-desk',
            difficulty: 0, quality: press, needs: [{ favor: { of: who, min: P.EXTENSION_FAVOR } }],
            produces: [{ favor: { of: who, by: -P.EXTENSION_FAVOR } }, { event: `extended:${assignmentId(course, week)}` }] }));
        for (const t of tasks) {
            if (t.id.includes('-tutor-')) { t.kind = t.id.split('-tutor-')[1]; t.says = P.LINES.tutor[t.kind]; }
            else t.icon = t.id.endsWith('-missed') ? 'it_notebook' : t.id.endsWith('-practice') ? 'it_practice_exam' : 'it_extension_slip';
        }
        windows.push({ kind: 'office-hours', week, day: oh.day, from, to, goals: [], tasks });
    }
    const c = new Container({ id: `${course.id}-office-hours`, label: `Office Hours — ${who}`, holder,
        windows: windows.length ? windows : [{ from: 0, to: 0, goals: [], tasks: [] }] });
    c.course = course;
    return c;
}

const assignmentId = (course, week) => `pa-${course.id}-w${week}`;

// The week's programming assignment (HOMEWORK), a project due HW_DUE: three problems (easier,
// core, harder: PROBLEM_NAMES), each at the week's level plus its SPREAD.homework, its own title
// and prompt, and its own code, bugs and tests. You write whichever you choose and hand one in,
// judged against its own target: the harder teaches more, by the tent, and risks not reaching it.
// Each problem's work: write → test → debug, print, collect and drop it in the box. Write (at a
// lab computer, or the dorm desk's own PC) needs Monday's handout and is helped by your notes on
// its kinds; each run draws hidden bugs (drawBugs). Test (on the lab's machines, unless HOME_PC)
// finds one for each step that gains; debug fixes one for each, at a computer or, with a
// printout, on paper (PAPER_AT). A run that lands as it goes (letting E go) draws its bugs again
// on its quality each time, and finds and fixes what it gained since. Printing (at PRINT_FROM)
// queues a job at the one printer (systems/pilot.js), whose printout keeps the code's quality,
// less BUG_COST a hidden bug, and its bug count, as they were when sent; only you collect it from
// the tray. The box takes the printout (SUBMIT_NEEDS_PRINTOUT; else the code as it is). It's due
// HW_DUE, or EXTENSION_DAYS later once its extension was granted (`extended:<id>` in `world`)
function assignmentOf(course, week, holder, world = null) {
    const P = params.PILOT, id = assignmentId(course, week), out = `printout:${id}`;
    const press = { min: 0, target: 0, max: 0 };
    const mon = sessionKey(course, week, course.sessions[0].dayOfWeek);
    const writeMarks = { min: 1, target: 4, max: 6 };
    const handout = byWeek(P.HOMEWORK, week);
    const problems = P.PROBLEM_NAMES.map((name, i) => {
        const core = name === 'core', sfx = core ? '' : `:${name}`, tid = core ? id : `${id}-${name}`;
        const own = handout[name] || handout, d = Math.max(0, weekLevel(week) + P.SPREAD.homework[i]);
        const K = { code: `code:${id}${sfx}`, hidden: `bug:${id}${sfx}`, found: `found:${id}${sfx}`, tests: `tests:${id}${sfx}`, out };
        const tasks = [
            ...['computer-lab', 'dorm-desk'].map(station => new NetTask({ id: `${tid}-write-${station}`, label: `Write Code: ${own.title} (${name})`, station,
                skill: 'coding', difficulty: d, quality: writeMarks,
                needs: [{ item: `handout:${mon}` }, ...lectureKinds(week, course.sessions[0].dayOfWeek).map(k => ({ item: notesOf(course, k), required: false }))],
                produces: [{ item: K.code, resume: true }, { effect: (w, run, rng) => drawBugs(w, run, rng, K.hidden), whole: true }] })),
            ...(P.HOME_PC ? ['computer-lab', 'dorm-desk'] : ['computer-lab']).map(station => new NetTask({ id: `${tid}-test-${station}`,
                label: `Test Code (${name})`, station, skill: 'coding', difficulty: d, quality: { min: 0, target: 3, max: 8 },
                needs: [{ item: K.code }], produces: [{ item: K.tests, resume: true },
                    { effect: (w, run, rng, piece) => turn(w, run.agent.id, K.hidden, K.found, piece.hits) }] })),
            ...['computer-lab', 'dorm-desk', ...P.PAPER_AT].map(station => new NetTask({ id: `${tid}-debug-${station}`,
                label: `${P.PAPER_AT.includes(station) ? 'Debug on Paper' : 'Debug'} (${name})`, station, skill: 'coding', difficulty: d,
                quality: { min: 0, target: 1, max: 99 },
                needs: [{ item: P.PAPER_AT.includes(station) ? K.out : K.code }, { item: K.found }],
                produces: [{ effect: (w, run, rng, piece) => fix(w, run.agent.id, K.found, piece.hits) }] })),
            // (a print job yields the printout in the tray, pending while the job is queued: nextStations)
            ...P.PRINT_FROM.map(station => new NetTask({ id: `${tid}-print-${station}`, label: `Send to the Printer (${name})`, station,
                difficulty: 0, quality: press, needs: [{ item: K.code }],
                produces: [{ effect: (w, run, rng) => [queuePrint(w, run.agent.id, K, rng)], yields: K.out, pending: `job:${K.out}` }] })),
        ];
        for (const t of tasks) t.problem = name;
        return { name, difficulty: d, title: own.title, prompt: own.prompt, kinds: K, tasks };
    });
    const core = problems[P.PROBLEM_NAMES.indexOf('core')].kinds;
    const tasks = [
        ...problems.flatMap(p => p.tasks),
        new NetTask({ id: `${id}-collect`, label: 'Collect Printout', station: P.PRINT_ROOM, difficulty: 0, quality: press,
            needs: [{ item: out, from: P.PRINT_ROOM, mine: true }], produces: [{ take: out, from: P.PRINT_ROOM, mine: true }] }),
        new NetTask({ id: `${id}-submit`, label: 'Drop in the Box', station: 'hand-in-box', difficulty: 0, quality: press,
            needs: [{ item: P.SUBMIT_NEEDS_PRINTOUT ? out : core.code }],      // (without printouts, the core problem's code)
            produces: [...(P.SUBMIT_NEEDS_PRINTOUT ? [] : [{ effect: w => [fileCode(w, holder, core)] }]),
                       { give: out, to: course.instructor }, { event: `submitted:${id}` }] }),
    ];
    for (const t of tasks) t.icon = /-(write|test|debug)-/.test(t.id) && !P.PAPER_AT.includes(t.station) ? 'it_floppy' : 'it_printout';
    const extended = world && world.happened(holder, `extended:${id}`) !== undefined;
    const due = ((week - 1) * 7 + P.HW_DUE.day - 1) * params.COURSES.DAY_MINUTES + P.HW_DUE.minute
              + (extended ? P.EXTENSION_DAYS * params.COURSES.DAY_MINUTES : 0);
    const c = new Container({ id, label: `${courseCode(course.label)} — Wk${week}: ${handout.title}`, holder, deadline: due,
        goals: [{ item: out, holder: course.instructor, maker: holder }], tasks,
        stakeholders: [{ agent: course.instructor, weight: P.HW_WEIGHT }] });
    c.course = course;
    c.problems = problems;
    // what the handout says, under its name in the work list: the problem you've begun, else all three
    c.prompt = W => {
        const begun = problems.filter(p => W.held(holder, p.kinds.code).length);
        return begun.length ? begun.map(p => `${p.title} (${p.name}): ${p.prompt}`).join(' ')
                            : `Choose one to write: ${problems.map(p => `${p.title} (${p.name})`).join(', ')}.`;
    };
    c.handedIn = `submitted:${id}`;
    c.kinds = core;                 // the core problem's (and the printout every problem shares)
    c.writeMarks = writeMarks;
    return c;
}

// The course grade (DEVPLAN item 80), from item 61's marks: GRADE's shares of the homework (each
// week's printout in the instructor's hands, its quality over its target, at most 1; none, 0),
// the Friday exams and the final (each its answers' quality over its points, as collectExam made
// it; not sat, 0). { pct, letter, parts: { homework, exams, final } }, each part a fraction
function courseGrade(world, container) {
    const P = params.PILOT, G = P.GRADE, who = container.holder, course = container.course;
    const share = (q, t) => t > 0 ? Math.min(1, q / t) : 0;
    const mean = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
    const weeks = [...new Set(container.windows.filter(w => w.kind === 'class').map(w => w.week))];
    const homework = mean(weeks.map(week => {
        const out = world.held(course.instructor, `printout:${assignmentId(course, week)}`).filter(i => i.maker === who)[0];
        return out ? share(out.quality, out.target) : 0;
    }));
    const marked = w => { const e = world.held(who, `exam:${w.key}`)[0]; return e ? share(e.quality, e.target) : 0; };
    const exams = mean(container.windows.filter(w => w.kind === 'exam' && !w.final).map(marked));
    const fin = container.windows.find(w => w.kind === 'exam' && w.final);
    const final = fin ? marked(fin) : 0;
    const pct = (G.homework * homework + G.exams * exams + G.final * final) / (G.homework + G.exams + G.final);
    return { pct, letter: gradeFromPct(pct), parts: { homework, exams, final } };
}

// The mean hidden bugs a write run leaves, in tenths: BUGS.base, plus perChunk for each chunk the
// task is above you (its gap in points, scaled continuously and rounded down), less perQuality for
// each point of the writing's quality, at least floor
function bugMean(gapAbove, quality) {
    const B = params.PILOT.BUGS;
    return Math.max(B.floor, B.base + Math.floor(B.perChunk * Math.max(0, gapAbove) / params.CORE.CHUNK) - B.perQuality * quality);
}

// A whole count drawn around a mean in tenths (Poisson, from the run's seeded rolls)
function drawCount(mean10, rng) {
    const limit = Math.exp(-mean10 / 10);
    let n = 0, p = rng() / 2 ** 32;
    while (p > limit) { n++; p *= rng() / 2 ** 32; }
    return n;
}

// A write run's hidden bugs: drawn whole around bugMean, held by the writer
function drawBugs(world, run, rng, kind) {
    const n = drawCount(bugMean(run.task.difficulty - run.skill(), run.quality), rng || seededRng(run.quality + 1));
    const out = [];
    for (let i = 0; i < n; i++) out.push(world.make(kind, run.agent.id, 0, undefined, run.agent.id));
    return out;
}

// Up to `n` of `who`'s items of one kind become another (hidden bugs found): each used up, and
// one of the other kind made in its place
function turn(world, who, from, into, n) {
    return world.held(who, from).slice(0, n).map(i => { world.useUp(i); return world.make(into, who, i.quality, i, i.maker); });
}

// Up to `n` of `who`'s found bugs fixed (used up)
function fix(world, who, kind, n) {
    const items = world.held(who, kind).slice(0, n);
    for (const i of items) world.useUp(i);
    return items.map(i => ({ fixed: i.kind }));
}

// The code as it would be judged now: its quality less BUG_COST for each hidden or found bug
// still in it, and that bug count
function judgedCode(world, who, K) {
    const code = world.held(who, K.code)[0];
    const bugs = world.held(who, K.hidden).length + world.held(who, K.found).length;
    return { code, bugs, quality: code ? Math.max(0, code.quality - params.PILOT.BUG_COST * bugs) : 0 };
}

// A print job for `who`'s code, joining the one printer's queue behind PRINT_TRAFFIC's seeded
// other jobs: it carries the code's judged quality and bug count as they are now, and the
// minutes of printing left before it ("left")
function queuePrint(world, who, K, rng) {
    const P = params.PILOT, { code, bugs, quality } = judgedCode(world, who, K);
    const ahead = rng ? rng() % (P.PRINT_TRAFFIC.max + 1) : 0;
    return world.make(`job:${K.out}`, 'printer', quality, { min: 0, target: code.target }, who,
        { bugs, ahead, left: (ahead + 1) * P.PRINT_JOB_MIN });
}

// Without a printout, the box takes the code as it is: a printout of it made at the drop
function fileCode(world, who, K) {
    const { code, bugs, quality } = judgedCode(world, who, K);
    return world.make(K.out, who, quality, { min: 0, target: code.target }, who, { bugs });
}

// What you know about your code's bugs, graded by the combined quality of the writing and the
// testing against the writing's marks: below min '?'; up to target a range that always holds the
// true count (where in it is fixed for the count, so it gives nothing away); at or above it, the
// exact count
function bugReadout(world, who, K, marks) {
    const code = world.held(who, K.code)[0];
    if (!code) return null;
    const tests = world.held(who, K.tests)[0], seen = code.quality + (tests ? tests.quality : 0);
    const n = world.held(who, K.hidden).length + world.held(who, K.found).length;
    if (seen < marks.min) return '? bugs';
    if (seen < marks.target) { const below = nameHash(`${K.code}:${n}`) % 3, lo = Math.max(0, n - below); return `${lo}–${lo + 2} bugs`; }
    return `${n} bug${n === 1 ? '' : 's'}`;
}
