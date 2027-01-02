// CS 101 — Intro to Programming, as data (design/other-courses.md §3; DEVPLAN item 89, slice 0).
// The CS 101 pilot week (DEVPLAN item 66; design/systems-core.md, "A week of CS 101" and "Make →
// check → fix"; entities/pilot.js, systems/pilot.js). CS 101 runs this way every week of the
// quarter; the other courses keep item 61's. Every value is a default, not a settled number.
// Kinds are numbered from 1 into KINDS. Times are game minutes; a day's minute counts from 6:00
addCourse({
    id:           'cs-101',
    label:        'CS 101 — Intro to Programming',
    instructor:   'Dr. Marriott',
    cost:         100,
    scheduleText: 'MWF 9–10am',
    rewardText:   'CS, Coding, Reading, Writing',
    domainSkill:  'cs',
    location:     'classroom-desk',
    board:        'classroom-board',                // the lecture's board: its examples run while the instructor is at it
    sessions: [
        { type: 'class', dayOfWeek: 2, startMinute: 3 * 60, duration: 50 },
        { type: 'class', dayOfWeek: 4, startMinute: 3 * 60, duration: 50 },
        { type: 'exam',  dayOfWeek: 6, startMinute: 3 * 60 },
    ],
    // The pilot week's way, every week (entities/pilot.js; DEVPLAN item 66)
    pilot:      true,
    enrol:      (course, holder, now, weeks, world, quarter) => pilotEnrol(course, holder, now, weeks, world, quarter),
    onEnrol:    (world, course, who) => pilotOnEnrol(world, course, who),
    lectureEnd: (container, w, world) => pilotLectureEnd(container, w, world),
    childOf:    (container, id, at, world) => pilotChild(container, id, at, world),

    // Its own settings and words (entities/pilot.js and its readers: course.rules)
    rules: {
        KINDS: ['variables', 'conditionals', 'loops', 'functions'],
        // by week (week 1 first; the last holds after), then lecture day (Mon, Wed): the kinds it
        // covers, one new kind a week (DEVPLAN item 75; CONTENT §1). Example i of a lecture is on
        // kinds[i % kinds.length], so the order is the board's
        LECTURE_KINDS: [{ 2: [1], 4: [1, 2] }, { 2: [2], 4: [2, 3] }, { 2: [3], 4: [3, 2] }, { 2: [4], 4: [1, 2, 3, 4] }],
        EXAMPLES_PER_LECTURE: 4,
        EXAMPLE_WINDOW: { base: 3, perLevel: 1 },       // an example's minutes up: base + per level of the instructor's teaching
        INSTRUCTOR_LEVEL: { 'Dr. Marriott': 2 },        // teaching levels, until NPCs carry XP (item 65)
        // Every source offers difficulties around its week's level, L = CHUNK × the week (DEVPLAN
        // item 80, "Spread"), in points: offsets from L, in order (the examples in board order; the
        // homework's easier, core and harder problems), or a range drawn from evenly (the Friday
        // exam's and the practice exam's questions), or the final's own range. Defaults, tentative
        SPREAD: { examples: [-15, -5, 5, 15], tutoring: [0], homework: [-15, 0, 15], exam: [-25, 25], final: [50, 100] },
        ATTEND_EARLY: 60,                               // minutes before a lecture its line (sit at a desk by start + ATTEND_MISSABLE) is on the work list
        NOTES: { min: 1, target: 3, max: 24 },          // the marks of your notes on a kind: they keep growing all quarter
        EXAM_QUESTIONS: 6,
        EXAM_MIN: 50,
        QUESTION_STEP: 5,                               // a question's step, in minutes, wherever it's worked (its own, not the desk's)
        // The final: in the quarter's finals week, on `day` from `startMinute` for `minutes`, its
        // `questions` dealt evenly over every kind lectured (item 61's judging decides what it counts
        // for). That week has no lectures, homework or practice exam; office hours offer tutoring
        FINAL: { weekType: 'finals', day: 2, startMinute: 3 * 60, minutes: 120, questions: 12 },
        QUESTION_POINTS: [1, 2],                        // a question's points (its max quality), drawn in this range
        PRACTICE_FROM: ['wednesday', 'office-hours'],   // where the practice exam comes from
        PRACTICE_AT: ['dorm-desk', 'reading-table'],    // where it's worked
        READ_LEVEL: 0,                                  // a textbook chapter's difficulty: the first task met, at your level
        BUGS: { base: 15, perChunk: 10, perQuality: 2, floor: 3 },   // in tenths of a bug: the mean is base + perChunk × chunks above you (continuous, rounded down) − perQuality × the writing's quality, at least floor
        // The week's work, make → check → fix (assignmentOf): each stage's name, skill and stations
        // (station types). Testing is on the lab's machines only
        STAGES: {
            write: { label: 'Write Code', skill: 'coding', at: ['computer-lab', 'dorm-desk'] },
            test:  { label: 'Test Code',  skill: 'coding', at: ['computer-lab'] },
            debug: { label: 'Debug', paper: 'Debug on Paper', skill: 'coding', at: ['computer-lab', 'dorm-desk'] },
        },
        // Its other stations (types): the student's side of office hours (its server's side is
        // params.ORDERS.SIDE's), the hand-in, and the desk its exams are proctored from (null: none)
        OFFICE_AT: 'office-desk',
        HAND_IN_AT: 'hand-in-box',
        PROCTOR_AT: 'lectern',
        // Where each of its people works at its prep and marking (entities/prep.js, marking.js), their
        // own desk first: Marriott at his side of the office desk, or the lectern proctoring; Sam at
        // the lab aide's desk on shift, or a library reading table
        DESKS: { 'Dr. Marriott': ['faculty-desk', 'lectern'], 'Sam Park': ['aide-desk', 'reading-table'] },
        PAPER_AT: ['reading-table'],                    // debugging on paper, with a printout
        PRINT_FROM: ['computer-lab', 'library-terminal'],
        // The textbook's books (textbookOf), each on its shelf (a library station) and covering its
        // kinds (numbered into KINDS): here a chapter a book, each on its own stacks shelf
        BOOKS: [{ name: 'variables', kinds: [1], shelf: 'library-stacks-1' }, { name: 'conditionals', kinds: [2], shelf: 'library-stacks-2' },
                { name: 'loops', kinds: [3], shelf: 'library-stacks-3' }, { name: 'functions', kinds: [4], shelf: 'library-stacks-4' }],
        COPIES: 2,                                      // the library's copies of each book
        LOAN_DAYS: 1,                                   // a library loan is due back this many days after you take it
        // a used textbook (shop 'textbook-used'): a 1-in-`chance` (seeded by the copy) it carries a
        // former owner's margin notes on a `kinds` range of chapters, each of `quality` in range
        MARGIN_NOTES: { chance: 2, kinds: [1, 2], quality: [1, 2], by: 'a former student' },
        OWNED_BOOK: 'textbook',                         // the textbook you buy (used or new): reads every chapter, never due
        BORROW_TRAFFIC: { chance: 3, days: 1 },         // each morning, a 1-in-chance a borrower takes a copy, for days
        SUBMIT_NEEDS_PRINTOUT: true,
        BUG_COST: 1,                                    // judged quality lost per hidden bug
        // Its words for the week's work: what a hidden flaw is called (the readout, "? bugs"), the
        // lecture board's picture while an example is up (a lectureBoard state; null, a plain board),
        // the work list's icon for making, checking and fixing it, and the handout's line choosing a problem
        FLAW: { one: 'bug', many: 'bugs' },
        BOARD_STATE: 'code',
        WORK_ICON: 'it_floppy',
        CHOOSE: 'Choose one to write',
        HW_DUE: { day: 6, minute: 11 * 60 },            // Friday 17:00
        HW_WEIGHT: 3,                                   // Marriott's weight judging the assignment
        OFFICE_HOURS: [{ day: 3, from: 8 * 60, to: 10 * 60 }, { day: 5, from: 8 * 60, to: 10 * 60 }],   // Tue, Thu 14:00–16:00
        EXTENSION_FAVOR: 2,
        EXTENSION_DAYS: 3,                              // to Monday 17:00, so there's lab time in it (the lead, 12-27)
        START_FAVOR: 2,

        // The words, CONTENT §1 (4c1abda). Each worked example's board title, by week (the last
        // holds after), lecture day, and example number
        EXAMPLES: [
            { 2: ['cups = 2 — a box called cups, with a 2 in it', 'cups = cups + 1 — take what\'s in cups, add one, put it back',
                  'a = 3; b = a; a = 5 — so what\'s in b?', 'Swap two cups of coffee: t = a; a = b; b = t — you need a third cup'],
              4: ['hour = 14 — the clock is a variable too', 'if (hour >= 7 && hour < 20) — is the café open?',
                  'price = 2; paid = 5; change = paid - price', 'if (paid >= price) — can you buy the coffee?'] },
            { 2: ['if (year % 4 == 0) — every four years…', '…except centuries: year % 100 != 0',
                  '…except every four hundred: so 2000 is a leap year', 'else if: score → A, B, C'],
              4: ['if (temp < 68) heat = ON', 'while (temp < 68) temp = temp + 1 — the heater, a degree at a time',
                  'and if it overshoots? if (temp > 72) heat = OFF', 'count down: for (n = 10; n > 0; n--)'] },
            { 2: ['for (i = 1; i <= 100; i++) total = total + i', 'Check it another way: 100 × 101 / 2 = 5050, same as the loop?',
                  'a ball dropped from 10 feet bounces back half as high: while (h > 1) — how many bounces?',
                  'while (i < 10) with no i++ — the loop that never stops'],
              4: ['the light, forever: while (1)', 'if (color == GREEN) … else if (color == YELLOW) …',
                  'run it for an hour, one tick a second: for (t = 0; t < 3600; t++)', 'count the reds: if (color == RED) reds++'] },
            { 2: ['max(a, b) — the bigger of two', 'isLeapYear(year) — week 2\'s ifs, with a name on them',
                  'square(square(2)) — calls inside calls', 'x inside f() stays in f()'],
              4: ['a cell is a variable: alive or dead', 'the rules: live + 2 or 3 neighbors → lives; dead + 3 → born; else dead',
                  'generation after generation', 'neighbors(row, col)'] },
        ],
        // The course grade (item 80): the shares of the homework (each one's quality over its target,
        // at most 1; one not handed in, 0), the Friday exams and the final, in percent (Chris 12-09)
        GRADE: { homework: 40, exams: 20, final: 40 },
        // The week's programming assignment (by week): three problems, one to write and hand in
        // (SPREAD.homework, in PROBLEM_NAMES' order), each its title and the handout's prompt (CONTENT
        // §1, 11685dc). The core's is the week's own; one with none of its own shows the core's
        PROBLEM_NAMES: ['easier', 'core', 'harder'],
        HOMEWORK: [
            { title: 'Making Change', prompt: 'Given a price and what the customer paid, print the change in quarters, dimes, nickels and pennies. Use / and %. 87 cents back from a dollar is 3 quarters, 1 dime, 0 nickels and 2 pennies.',
              easier: { title: 'Fahrenheit to Celsius', prompt: 'Read a temperature in Fahrenheit and print it in whole degrees Celsius: C = (F − 32) × 5 / 9. 50 is 10, and 100 is 37, because / drops the fraction.' },
              harder: { title: 'The Register', prompt: 'Read three prices in cents, add 8% tax to the total, rounded to the nearest cent, and print the change from a twenty in tens, fives, ones, quarters, dimes, nickels and pennies. $2.49, $3.75 and $1.10 come to $7.93, and the change is a ten, two ones, a nickel and two pennies.' } },
            { title: 'Leap Years', prompt: "Read a year, and print whether it's a leap year. Test it on 1900, 1996, 1999 and 2000. Get 2000 right.",
              easier: { title: 'Letter Grades', prompt: 'Read a score out of 100 and print its letter: A for 90 and up, B for 80, C for 70, D for 60, F below that. Test it on 89, 90 and 59.' },
              harder: { title: 'Is It a Date?', prompt: "Read a month, a day and a year, and print whether it's a real date. February 29 was one in 1996 and wasn't in 1900. Month 13 and April 31 never are." } },
            { title: 'Doubling Your Debt', prompt: 'You owe $500 on a credit card at 1.5% a month, and pay nothing. Print what you owe each month until it reaches $1,000. How many months does it take?',
              easier: { title: 'The Rent Jar', prompt: "Put $25 in a jar every week. Print what's in it each week until it reaches $400. How many weeks does it take?" },
              harder: { title: 'Paying It Off', prompt: "You owe $500 on a credit card at 1.5% a month, and you pay $20 a month. Print what you owe after each payment until it's paid. How many months, and how much did you pay in all?" } },
            { title: 'A Month on One Page', prompt: 'Write isLeapYear(year) and daysInMonth(month, year), and use them to print a month as a calendar, given the weekday it starts on.',
              easier: { title: 'Making Change, Again', prompt: 'Write coins(cents, size), which returns how many coins of that size fit, and use it to redo Making Change. The remainder is still yours to work out.' },
              harder: { title: 'Any Month, Any Year', prompt: "Write dayOfWeek(month, day, year) by counting days from January 1, 1901, a Tuesday. Use it with isLeapYear and daysInMonth to print any month from 1901 on, laid out as the core's is. September 1996 starts on a Sunday." } },
        ],
        // A question's stem, by kind and the week it's drawn for (week 1 first; the last holds after,
        // and the final's is the last): two a week, one drawn with the question (seeded by it)
        STEMS: {
            variables: [["x = 4; y = x + 2; x = 10. What's y?", 'Swap a and b. You may use one more variable.'],
                        ['a = 7; b = 2. What are a / b and a % b?', "n = 5; n = n * 2; n = n - 3; n = n % 4. What's n?"],
                        ['Swap a and b without a third variable.', "x = 7; x = x / 2 * 2. What's x, and why isn't it 7?"]],
            conditionals: [["Print 'ok' if age is 21 or over.", 'x = 0. Which branch runs: if (x > 0) … else if (x < 0) … else …?'],
                           ['Is 1900 a leap year? Write the test.', 'Rewrite these two nested ifs as one condition.'],
                           ['Write the whole leap-year test as one condition.', 'if (x > 5 || x < 10) is always true. Fix what the writer meant.']],
            loops: [['How many times does for (i = 0; i < 10; i++) run?', 'Print the numbers 1 to 20.'],
                    ['Add up the even numbers from 2 to 100.', 'This loop never stops. Fix it.'],
                    ['How many times does for (i = 1; i < 100; i = i * 2) run?', 'Print the times table from 1 × 1 to 9 × 9.']],
            functions: [['Write a function that returns the larger of two numbers.', 'What does square(square(2)) return?'],
                        ['Write daysInMonth(month, year).', 'x = 1, then f() sets its own x = 5. What does printing x show afterward?'],
                        ['Write isPrime(n), and use it to print the primes under 50.', "f(0) returns 0, and f(n) returns n + f(n - 1). What's f(4)?"]],
        },
        // The instructor's lines: at the board through an exam and the final (ambient, while they
        // proctor it), handing out the practice exam (a toast), and while you're tutored on a kind
        LINES: {
            exam: "All right, you have fifty minutes. You don't have to go in order. Do what you know first, so you're not stuck at the end.",
            final: "All right, last one. Two hours. It's everything, so if you skipped a week, you'll probably find out which one.",
            practice: "All right, so this is a practice exam. It doesn't count, and what you get right goes into your notes.",
            // when prep ran short (design/job-shape.md §2; CONTENT §3, accepted for now, Chris
            // 12-27): no assignment went out (a toast at Monday's lecture end); no practice exam,
            // asked at office hours (the refusal)
            noAssignment: "No assignment this week. That one's on me, not you.",
            noPractice: "I haven't written one this week, I'm afraid. But we can work a problem together, if you like.",
            tutor: {
                variables: "So a variable holds one thing. Put a new thing in, and the old one's gone. Okay? Let's try one.",
                conditionals: "Let's say the café opens at 7. So at 6:59 it's closed, and at 7:00 it's open. Where does the line go? Well, right at 7, so it's >=. That's probably where your bug is.",
                loops: 'So every loop needs sort of three things. Where it starts, when it stops, and how it gets from one to the next. Forget the third one and it never stops.',
                functions: 'So a function is sort of a few lines with a name on them. The second time you need them, you just say the name.',
            },
        },
    },

    // Its posts (params.POSTS: entities/posts.js). Marriott's office hours (§4.2), presence at his side
    // of the office desk, where he sees the students who ask (params.ORDERS), in OFFICE_HOURS
    // (`officeHours`: addCourse gives it those hours, and none on the day of the final). Its
    // words are CONTENT §3's (fillIn): `hours` at the desk outside them, {days} and {span}; `notIn`
    // while he isn't in, `busy` while he's with {who}, `unseen` (a toast) when your patience ran out
    posts: {
        office:    { label: 'Office hours', place: 'the Faculty Offices', employer: 'CS department', desk: 'faculty-desk', besides: true, officeHours: true,
                     words: { hours: 'Office hours {days}, {span}.', notIn: "He's not in yet. You're first when he is.",
                              busy: "He's with {who}. You're next.", unseen: "{server} hasn't got to you yet. Stay, and your question keeps." } },
    },

    // Who holds what of it as the world starts (createAcademic, after their own commitments): Marriott
    // lectures it (at the Lecture Hall's board) and holds its office hours; Sam marks it (entities/
    // marking.js); two students, whoever they are (design/job-shape.md §4.4), are in it from the start
    cast: {
        'Dr. Marriott':  ['teaches:cs-101', 'staffs:office'],
        'Sam Park':      ['grades:cs-101'],
        'Kevin Tran':    ['enrolled:cs-101'],
        'Heather Doyle': ['enrolled:cs-101'],
    },
});
