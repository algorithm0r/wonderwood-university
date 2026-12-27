// Courses on the core (design/systems-core.md, "Containers"; DEVPLAN item 61): the catalogue, and
// the builders that make a course a commitment container and each lecture's homework a project.
// Day numbering: Sun=1, Mon=2, Tue=3, Wed=4, Thu=5, Fri=6, Sat=7
// MWF = days 2, 4, 6  |  TR = days 3, 5
//
// A course (enrolIn) is a container held by the student, with the instructor as stakeholder and a
// window for each lecture and exam of the quarter's active weeks:
// - a lecture's task is attending, passive at a classroom desk: a step for each step's length you
//   sit there, so its quality is your presence. It produces your notes on that lecture (their
//   quality the run's), the handout (its quality the instructor's teaching, params.COURSES.HANDOUT)
//   and, once you sat all but ATTEND_MISSABLE steps, the event that you attended, its goal;
// - an exam's task is sitting it, passive at a classroom desk in the course's subject: your
//   answers, its goal, judged by their quality when the course closes.
// A course can bring its own way (CS 101's pilot week, entities/pilot.js): `enrol` builds its
// container, `onEnrol` sets its world up, `lectureEnd` says what a lecture's end spawns (by id),
// and `childOf` builds a spawned child from its id.
// Otherwise each lecture's end spawns its homework (homeworkOf), a project due HW_DUE_DAYS later: the
// course's work for that lecture, which needs the lecture's handout and is helped by its notes,
// then a hand-in at the office desk that gives the work to the instructor. Work resumes: walking
// off keeps it, unfinished, and coming back carries on.

const COURSE_CATALOG = [

    // ── Computer Science ──────────────────────────────────────────────────────
    {
        id:           'cs-101',
        label:        'CS 101 — Intro to Programming',
        instructor:   'Dr. Marriott',
        cost:         100,
        scheduleText: 'MWF 9–10am',
        rewardText:   'CS, Coding, Reading, Writing',
        domainSkill:  'cs',
        location:     'classroom-desk',
        sessions: [
            { type: 'class', dayOfWeek: 2, startMinute: 3 * 60, duration: 50 },
            { type: 'class', dayOfWeek: 4, startMinute: 3 * 60, duration: 50 },
            { type: 'exam',  dayOfWeek: 6, startMinute: 3 * 60 },
        ],
        // The pilot week's way, every week (entities/pilot.js; DEVPLAN item 66)
        pilot:      true,
        enrol:      (course, holder, now, weeks, world, quarter) => pilotEnrol(course, holder, now, weeks, world, quarter),
        onEnrol:    (world, course, who) => pilotOnEnrol(world, course, who),
        lectureEnd: (container, w) => pilotLectureEnd(container, w),
        childOf:    (container, id, at, world) => pilotChild(container, id, at, world),
    },

    // ── Biology ───────────────────────────────────────────────────────────────
    {
        id:           'bio-101',
        label:        'Bio 101 — Intro to Biology',
        instructor:   'Dr. Chebib',
        cost:         100,
        scheduleText: 'MWF 10–11am',
        rewardText:   'Bio, Wet Lab',
        domainSkill:  'bio',
        location:     'classroom-desk',
        sessions: [
            { type: 'class', dayOfWeek: 2, startMinute: 4 * 60, duration: 50 },
            { type: 'class', dayOfWeek: 4, startMinute: 4 * 60, duration: 50 },
            { type: 'exam',  dayOfWeek: 6, startMinute: 4 * 60 },
        ],
        homework: (week, day) => exerciseHomework(week, day, 'lab-bench', 'wetLab'),
    },

    // ── Physics ───────────────────────────────────────────────────────────────
    {
        id:           'phys-101',
        label:        'Phys 101 — Intro to Physics',
        instructor:   'Dr. Webb',
        cost:         100,
        scheduleText: 'MWF 11am–12pm',
        rewardText:   'Physics, Calculating',
        domainSkill:  'physics',
        location:     'classroom-desk',
        sessions: [
            { type: 'class', dayOfWeek: 2, startMinute: 5 * 60, duration: 50 },
            { type: 'class', dayOfWeek: 4, startMinute: 5 * 60, duration: 50 },
            { type: 'exam',  dayOfWeek: 6, startMinute: 5 * 60 },
        ],
        homework: (week, day) => exerciseHomework(week, day, 'computer-lab', 'calculating'),
    },

    // ── Statistics ────────────────────────────────────────────────────────────
    {
        id:           'stats-101',
        label:        'Stats 101 — Intro to Statistics',
        instructor:   'Dr. Nair',
        cost:         100,
        scheduleText: 'MWF 1–2pm',
        rewardText:   'Stats, Calculating',
        domainSkill:  'stats',
        location:     'classroom-desk',
        sessions: [
            { type: 'class', dayOfWeek: 2, startMinute: 7 * 60, duration: 50 },
            { type: 'class', dayOfWeek: 4, startMinute: 7 * 60, duration: 50 },
            { type: 'exam',  dayOfWeek: 6, startMinute: 7 * 60 },
        ],
        homework: (week, day) => exerciseHomework(week, day, 'computer-lab', 'calculating'),
    },

    // ── Writing ───────────────────────────────────────────────────────────────
    // TR course — competes with lab time and job shifts
    {
        id:           'writ-101',
        label:        'Writ 101 — Academic Writing',
        instructor:   'Alex Okafor',
        cost:         100,
        scheduleText: 'TR 10–11am',
        rewardText:   'Writing, Reading',
        domainSkill:  'writing',
        location:     'classroom-desk',
        sessions: [
            { type: 'class', dayOfWeek: 3, startMinute: 4 * 60, duration: 50 },
            { type: 'class', dayOfWeek: 5, startMinute: 4 * 60, duration: 50 },
            { type: 'exam',  dayOfWeek: 1, startMinute: 7 * 60 },  // Sunday take-home
        ],
        homework: (week, day) => exerciseHomework(week, day, 'dorm-desk', 'writing'),
    },

];

// ── Homework content: { title, work: [{ label, station, skill, difficulty, target, makes }] } ──
// Each piece of work needs the one before's product (the first, the lecture's handout); its
// marks are min 1, its target, max target + 1

// A week's value from a by-week list (the last holds after it)
const byWeek = (list, week) => list[Math.min(week, list.length) - 1];

// A course's exercise for a lecture, at its station in its method skill
function exerciseHomework(week, day, station, skill, difficulty = byWeek(params.COURSES.HW_LEVEL, week)) {
    return { title: 'Exercise', work: [
        { label: `${DAY_NAMES[day - 1]} Exercise`, station, skill, difficulty, target: week <= 2 ? 2 : 3, makes: 'exercise' }] };
}

// ── Builders ──────────────────────────────────────────────────────────────────

// A course's container for `who`, as enrolled at `at` (their `enrolled:<course>` event), built from
// code and the world: its windows (course.enrol, else enrolIn) of the quarter's active weeks still
// to come then, closing when its break week begins, and the children it has spawned (each a
// `spawned:<id>` event of theirs, built by course.childOf, else homeworkChild). A container holds no
// fact, so this is all there is to rebuild it (design/systems-core.md, "Game state, and saving it").
// The course and what's handed in for it (its homework, a programming assignment) are an NPC
// brain's `course` kind (params.NPC.WEIGHT); the rest it nests (the textbook, office hours, a
// practice exam) waits for the needs that would drive an NPC to them (DEVPLAN item 65)
function courseOf(game, who, course, at) {
    const Q = game.quarter, W = game.world;
    const c = (course.enrol || enrolIn)(course, who, at, activeWeeks(Q), W, Q);
    c.closesAt = Q.weekTypes.indexOf('break') * 7 * params.COURSES.DAY_MINUTES;
    for (const [id, when] of W.eventsOf(who, 'spawned:')) {
        const child = (course.childOf || homeworkChild)(c, id, when, W);
        if (child) c.add(child);
    }
    c.kind = 'course';
    for (const child of c.children) if (child.handedIn) child.kind = 'course';
    return c;
}

// The courses everyone holds (the player, Jordan), rebuilt from the world's `enrolled:` events,
// in the order they enrolled
function coursesFrom(game) {
    return holdersOf(game.world, 'enrolled:').map(h => ({ ...h, course: COURSE_CATALOG.find(c => c.id === h.id) }))
        .filter(h => h.course).map(h => courseOf(game, h.who, h.course, h.at));
}

// What a lecture's end spawns, by id: its homework
const homeworkIds = (container, w) => [`hw-${sessionKey(container.course, w.week, w.day)}`];

// A course's homework by id (`hw-<session key>`), due HW_DUE_DAYS after its lecture's end; null
// for any other id
function homeworkChild(container, id) {
    const w = container.windows.find(x => x.kind === 'class' && id === `hw-${sessionKey(container.course, x.week, x.day)}`);
    return w ? homeworkOf(container.course, w.week, w.day, container.holder, w.to) : null;
}

// A lecture's or exam's key within its course: 'cs-101-w1-d2'
const sessionKey = (course, week, day) => `${course.id}-w${week}-d${day}`;

// The absolute game minute a session of `week` starts (clockMinute's scale)
const sessionStart = (week, s) => ((week - 1) * 7 + s.dayOfWeek - 1) * params.COURSES.DAY_MINUTES + s.startMinute;

// Enrols `holder` in a course: its container, with the windows of the active weeks (`weeks`)
// still to come after `now`
function enrolIn(course, holder, now, weeks) {
    const C = params.COURSES, code = courseCode(course.label), windows = [];
    for (const week of weeks) for (const s of course.sessions) {
        const key = sessionKey(course, week, s.dayOfWeek), from = sessionStart(week, s);
        if (s.type === 'class') {
            const step = params.CORE.STATIONS[course.location].step, to = from + s.duration, steps = Math.floor(s.duration / step);
            windows.push({ kind: 'class', week, day: s.dayOfWeek, from, to,
                goals: [{ event: `attended:${key}` }],
                tasks: [new NetTask({ id: `${key}-attend`, label: `Attend ${code}`, station: course.location,
                    skill: course.domainSkill, difficulty: 0,
                    quality: { min: Math.max(0, steps - Math.floor(C.ATTEND_MISSABLE / step)), target: steps, max: steps },
                    produces: [{ item: `notes:${key}`, resume: true },
                               { item: `handout:${key}`, quality: C.HANDOUT, maker: course.instructor },
                               { event: `attended:${key}` }] })] });
        } else {
            const exam = `exam:${key}`, steps = Math.floor(C.EXAM_MINUTES / params.CORE.STATIONS['classroom-desk'].step);
            windows.push({ kind: 'exam', week, day: s.dayOfWeek, from, to: from + C.EXAM_MINUTES,
                goals: [{ item: exam }],
                tasks: [new NetTask({ id: `${key}-exam`, label: `${code} Exam`, station: 'classroom-desk',
                    skill: course.domainSkill, difficulty: byWeek(C.EXAM_LEVEL, week),
                    quality: { min: 0, target: Math.floor(steps * 3 / 5), max: steps },
                    produces: [{ item: exam, resume: true }] })] });
        }
    }
    const container = new Container({ id: course.id, label: course.label, holder, windows,
        stakeholders: [{ agent: course.instructor, weight: C.COURSE_WEIGHT }] });
    container.course = course;
    return container;
}

// The homework of a course's lecture (`week`, `day`), for `holder`: a project due HW_DUE_DAYS
// after `endedAt`, the lecture's end
function homeworkOf(course, week, day, holder, endedAt) {
    const C = params.COURSES, key = sessionKey(course, week, day), { title, work } = course.homework(week, day);
    const id = `hw-${key}`, tasks = [];
    work.forEach((w, i) => tasks.push(new NetTask({ id: `${id}-${i + 1}`, label: w.label, station: w.station,
        skill: w.skill, difficulty: w.difficulty, quality: { min: 1, target: w.target, max: w.target + 1 },
        needs: i === 0 ? [{ item: `handout:${key}` }, { item: `notes:${key}`, required: false }]
                       : [{ item: `${work[i - 1].makes}:${id}` }],
        produces: [{ item: `${w.makes}:${id}`, resume: true }] })));
    const made = `${work[work.length - 1].makes}:${id}`;
    tasks.push(new NetTask({ id: `${id}-submit`, label: 'Hand In', station: 'office-desk',
        difficulty: 0, quality: { min: 0, target: 0, max: 0 }, needs: [{ item: made }],
        produces: [{ give: made, to: course.instructor }, { event: `submitted:${id}` }] }));
    const container = new Container({ id, holder, deadline: endedAt + C.HW_DUE_DAYS * C.DAY_MINUTES,
        label: `${courseCode(course.label)} — Wk${week} ${DAY_NAMES[day - 1]}: ${title}`,
        goals: [{ item: made, holder: course.instructor, maker: holder }], tasks,
        stakeholders: [{ agent: course.instructor, weight: C.HW_WEIGHT }] });
    container.course = course;
    container.handedIn = `submitted:${id}`;
    return container;
}
