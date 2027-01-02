// Prep (DEVPLAN item 88; design/job-shape.md §2; params.PREP): every assignment and exam of a pilot
// course is prepped by its instructor, by time at his desk. The content stays as scripted: prep
// decides only how much of it goes out.
// - A piece is a homework problem (core, easier, harder: PREP.ORDER) or a question of the Friday
//   exam, the practice exam or the final. Each is its own project for the instructor (prepOf): a
//   task "Prep: <piece>" at each of his desks (his course's DESKS: his side of the office desk,
//   the lectern while proctoring), its steps its size, making `prep:<piece id>` (resumed). It's open
//   from LEAD before it goes out, and counts once whole: its run's landing at full size makes
//   `prepped:<piece id>`, so when it was done is the world's. One that would have opened before his
//   teaching began (week 1's) counts from then: the state the game starts in.
// - What goes out is what's ready (pilot.js): an assignment holds the problems prepped by Monday's
//   lecture end, an exam the questions prepped by its start, the practice exam those prepped by
//   when it's handed out, the final those prepped by its start. At zero, nothing goes out.
// - The checks that play the course as it was before prep make every piece at the start
//   (prepAll: quarter_check's games, job_shape_check's extension); a bare world with nobody
//   teaching (balance_check's, pilot_check's) has no prep at all.

// A week's assignment's pieces: its problems, in the order he preps them; out at Monday's lecture end
function assignmentPieces(course, week) {
    const R = params.PREP, mon = course.sessions[0], to = sessionStart(week, mon) + mon.duration, id = assignmentId(course, week);
    return R.ORDER.map(name => ({ id: `${id}-${name}`, label: `${courseCode(course.label)} Wk${week} problem (${name})`, size: R.PROBLEM,
        from: to - R.LEAD, to, of: 'assignment', week, name }));
}

// An exam's (or the practice exam's, or the final's) pieces, `count` questions out at `to`, keyed
// like its questions (`key`)
function questionPieces(key, label, to, of, week, count) {
    const R = params.PREP, out = [];
    for (let n = 1; n <= count; n++) out.push({ id: `${key}-q${n}`, label: `${label} Q${n}`, size: R.QUESTION, from: to - R.LEAD, to, of, week, n });
    return out;
}

// A week's practice exam's pieces, out at Wednesday's lecture end, or [] in a course without one
function practicePieces(course, week) {
    const wed = course.sessions.find((s, i) => i > 0 && s.type === 'class');
    if (!wed || !course.rules.PRACTICE_FROM.length) return [];
    return questionPieces(practiceId(course, week), `${courseCode(course.label)} Wk${week} practice`, sessionStart(week, wed) + wed.duration,
        'practice', week, course.rules.EXAM_QUESTIONS);
}

// An exam window's pieces (a Friday exam's, or the final's), out at its start
const examPieces = (course, w) => questionPieces(w.key, `${courseCode(course.label)} ${w.final ? 'final' : `Wk${w.week} exam`}`, w.from,
    w.final ? 'final' : 'exam', w.week, w.final ? course.rules.FINAL.questions : course.rules.EXAM_QUESTIONS);

// Every piece of a pilot course's quarter, each release's in the order he preps them
function prepPieces(course, quarter) {
    if (!course.pilot) return [];
    const out = [], exam = course.sessions.find(s => s.type === 'exam');
    for (const week of activeWeeks(quarter)) {
        out.push(...assignmentPieces(course, week), ...practicePieces(course, week));
        if (exam) out.push(...examPieces(course, { key: sessionKey(course, week, exam.dayOfWeek), from: sessionStart(week, exam), week }));
    }
    const final = pilotFinal(course, quarter);
    if (final) out.push(...examPieces(course, { ...final, final: true }));
    return out;
}

// When a piece was prepped (its `prepped:` event, the instructor's), or when his teaching began for
// one that would have opened before then; undefined if it isn't yet. In a world where nobody
// teaches the course (no `teaches:` event: a bare world a check builds), there's no prep, and it
// goes out as scripted: always prepped
function preppedAt(world, course, piece) {
    const began = world.happened(course.instructor, `teaches:${course.id}`);
    if (began === undefined) return -Infinity;
    if (piece.from <= began) return began;
    return world.happened(course.instructor, `prepped:${piece.id}`);
}

// The pieces prepped by `t` (all, with no world: a headless build)
const preppedBy = (world, course, pieces, t) => pieces.filter(p => { if (!world) return true; const at = preppedAt(world, course, p); return at !== undefined && at <= t; });

// A piece's project, the instructor's: a task at each of his desks (deskWork, his desk first), open
// from its opening to when it goes out, making the piece (resumed) and, once whole, `prepped:`
function prepOf(course, who, piece) {
    const c = new Container({ id: `prep-${piece.id}`, label: `Prep: ${piece.label}`, holder: who,
        windows: [{ kind: 'prep', from: piece.from, to: piece.to, goals: [],
                    tasks: deskWork(`prep-${piece.id}`, `Prep: ${piece.label}`, piece.size, course.rules.DESKS[who], `prep:${piece.id}`, `prepped:${piece.id}`, true) }] });
    c.kind = 'job';
    c.course = course;
    c.piece = piece;
    return c;
}

// Everyone's prep, rebuilt from the world: for each pilot course taught (`teaches:`), the pieces not
// yet prepped that haven't gone out and open by tomorrow
function prepFrom(game) {
    if (!game.quarter) return [];
    const W = game.world, soon = W.now + params.COURSES.DAY_MINUTES;
    return holdersOf(W, 'teaches:').map(h => ({ who: h.who, course: COURSE_CATALOG.find(c => c.id === h.id) }))
        .filter(h => h.course && h.course.pilot)
        .flatMap(h => prepPieces(h.course, game.quarter).filter(p => p.to > W.now && p.from <= soon && preppedAt(W, h.course, p) === undefined)
            .map(p => prepOf(h.course, h.who, p)));
}

// Every piece of every pilot course taught, prepped now (for a check that plays the course as it
// was before prep), the courses rebuilt to hold them
function prepAll(game) {
    const W = game.world;
    for (const h of holdersOf(W, 'teaches:')) {
        const course = COURSE_CATALOG.find(c => c.id === h.id);
        if (!course || !course.pilot) continue;
        for (const p of prepPieces(course, game.quarter)) {
            if (!W.held(h.who, `prep:${p.id}`).length) W.make(`prep:${p.id}`, h.who, p.size, { min: 0, target: p.size }, h.who);
            W.happen(h.who, `prepped:${p.id}`);
        }
    }
    syncCourses(game, true);
}
