// Marking (DEVPLAN item 88; design/job-shape.md §3; params.MARK): a course's work is marked by
// whoever holds `grades:<course>` (CS 101's is Sam: main.js). Nothing here names him.
// - The grader's marking of a course (markingOf) has a child for each piece of work handed in: a
//   homework in the instructor's hands (its `submitted:`), an exam collected at its clock's end
//   (its `exam:` item). Each is a project, kind `job`: a task "Mark <student>'s <work>" at the aide's
//   desk or a library reading table (deskWork), its steps the work's size, making `marks:` and,
//   once whole, the grader's `marked:<student>:<id>`; due at its latest date (latestOf); judged by
//   the instructor at MARK.WEIGHT (Container.close: marked in time, or missed at the latest date).
// - An exam nobody sat (collectExam's `unsat`) isn't marked: its 0 shows as it's collected.
// - A grade shows once its marking has closed (gradeShows): marked, or its latest date past. So a
//   homework closes then, not when it's handed in, and an exam's score is told then
//   (systems/courses.js, systems/pilot.js). Its judgement doesn't change: on time or late is by
//   when it was handed in. A course nobody grades shows its grades as they're handed in.

// The latest a piece of work due (or handed in, if later) at `from` is marked by: MARK.AT on the
// MARK.DAYS-th weekday after: a Friday's by Tuesday, a Monday's (an extension's, the final's) by
// Wednesday
function latestOf(from) {
    const M = params.MARK;
    let day = dayOfMinute(from);
    for (let n = 0; n < M.DAYS;) { day++; const weekday = (day - 1) % 7 + 1; if (weekday >= 2 && weekday <= 6) n++; }
    return dayStart(day) + M.AT;
}

// The work of a student's course handed in so far: [{ id, what, size, in (when it was handed in),
// latest }], its homework (`handedIn`) and its exams (collected: the `exam:` item), but not one
// nobody sat (collectExam's `unsat`)
function handedInOf(world, c) {
    const M = params.MARK, who = c.holder, out = [];
    for (const hw of c.children) {
        const at = hw.handedIn ? world.happened(who, hw.handedIn) : undefined;
        if (at !== undefined)
            out.push({ id: hw.id, what: `${hw.label.split(' — ').pop().split(':')[0]} homework`, size: M.HOMEWORK, in: at, latest: latestOf(Math.max(at, hw.windows[0].to)) });
    }
    for (const w of c.windows) {
        const exam = w.kind === 'exam' && world.held(who, `exam:${w.key}`)[0];
        if (exam && !exam.unsat) out.push({ id: w.key, what: w.final ? 'final' : `Wk${w.week} exam`, size: w.final ? M.FINAL : M.EXAM, in: exam.since,
                             latest: latestOf(Math.max(exam.since, w.to)), exam: w });
    }
    return out;
}

// A piece's marking, the grader's: its task at each of their desks (the course's DESKS), due at its
// latest date, judged by the instructor
function markOf(course, grader, student, piece) {
    const key = `${student}:${piece.id}`, label = `Mark ${student}'s ${piece.what}`;
    const c = new Container({ id: `mark-${student}-${piece.id}`, label, holder: grader, deadline: piece.latest,
        goals: [{ event: `marked:${key}` }], stakeholders: [{ agent: course.instructor, weight: params.MARK.WEIGHT }],
        tasks: deskWork(`mark-${student}-${piece.id}`, label, piece.size, course.rules.DESKS[grader], `marks:${key}`, `marked:${key}`) });
    c.kind = 'job';
    c.student = student;
    c.piece = piece;
    return c;
}

// A grader's marking of a course: a child for each piece of its students' work handed in
function markingOf(game, grader, course) {
    const W = game.world, c = new Container({ id: `marking-${course.id}`, label: `Marking: ${courseCode(course.label)}`, holder: grader,
        windows: [{ to: Number.MAX_SAFE_INTEGER, goals: [], tasks: [] }] });
    c.kind = 'job';
    c.course = course;
    for (const student of game.courses.filter(x => x.course.id === course.id))
        for (const piece of handedInOf(W, student)) c.add(markOf(course, grader, student.holder, piece));
    return c;
}

// Everyone's marking, rebuilt from the world's `grades:` events (after the courses: syncCourses)
function markingFrom(game) {
    return holdersOf(game.world, 'grades:').map(h => ({ grader: h.who, course: COURSE_CATALOG.find(c => c.id === h.id) }))
        .filter(h => h.course).map(h => markingOf(game, h.grader, h.course));
}

// A piece of `who`'s work's marking (by its id: a homework's, an exam's key), or null: not handed
// in yet, or nobody grades its course
function markingFor(game, courseId, who, id) {
    const m = (game.marking || []).find(x => x.course.id === courseId);
    return m ? m.children.find(c => c.student === who && c.piece.id === id) || null : null;
}

// Whether a piece of `who`'s work has its grade showing: its marking closed (marked, or its latest
// date past), or nobody grades its course; an exam nobody sat (no marking) at once
function gradeShows(game, courseId, who, id) {
    if (!(game.marking || []).some(x => x.course.id === courseId)) return true;
    const c = markingFor(game, courseId, who, id);
    if (c) return c.closedIn(game.world);
    const exam = game.world.held(who, `exam:${id}`)[0];
    return !!exam && !!exam.unsat;
}

// The dim line a piece waiting on its mark shows in the work list (MARK.WORDS), with its grader's
// first name and, for a homework, the day it's marked by
function pendingLine(game, courseId, who, id, what) {
    const c = markingFor(game, courseId, who, id);
    if (!c) return null;
    const by = minuteParts(c.piece.latest);
    return fillIn(params.MARK.WORDS[what], { grader: c.holder.split(' ')[0], day: DAY_NAMES[by.day - 1].slice(0, 3) });
}

// A work-list entry's lines waiting on a mark (the dim rows: MARK.WORDS): a handed-in homework's,
// or a course's sat exams'; [] for anything else
function waitingOn(game, c) {
    const W = game.world, who = c.holder, id = c.course && c.course.id;
    if (!id || c.kind === 'job') return [];
    if (c.handedIn) return W.happened(who, c.handedIn) !== undefined && !gradeShows(game, id, who, c.id)
        ? [pendingLine(game, id, who, c.id, 'homework')].filter(Boolean) : [];
    return c.windows.filter(w => w.kind === 'exam' && W.held(who, `exam:${w.key}`).length && !gradeShows(game, id, who, w.key))
        .map(w => pendingLine(game, id, who, w.key, 'exam')).filter(Boolean);
}
