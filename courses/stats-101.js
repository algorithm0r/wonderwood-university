// Stats 101 — Intro to Statistics, as data (design/other-courses.md §2, §7; DEVPLAN item 77). CS 101
// renamed (courses/cs-101.js): MWF, a Friday exam, the week's analysis due Friday 17:00, and a check
// step on the CS Lab's computers. Its words are CONTENT §1's ("Stats 101", 6bbd588); the ones marked
// (stand-in) have none there yet. Every value is a default, not a settled number. Kinds
// are numbered from 1 into KINDS. Times are game minutes; a day's minute counts from 6:00
addCourse({
    id:           'stats-101',
    label:        'Stats 101 — Intro to Statistics',
    instructor:   'Dr. Nair',
    cost:         100,
    scheduleText: 'MWF 1–2pm',
    rewardText:   'Stats, Calculating',
    domainSkill:  'stats',
    location:     'classroom-desk',
    board:        'classroom-board',
    sessions: [
        { type: 'class', dayOfWeek: 2, startMinute: 7 * 60, duration: 50 },
        { type: 'class', dayOfWeek: 4, startMinute: 7 * 60, duration: 50 },
        { type: 'exam',  dayOfWeek: 6, startMinute: 7 * 60 },
    ],
    // on the pilot's way, as CS 101 is (entities/pilot.js)
    pilot:      true,
    enrol:      (course, holder, now, weeks, world, quarter) => pilotEnrol(course, holder, now, weeks, world, quarter),
    onEnrol:    (world, course, who) => pilotOnEnrol(world, course, who),
    lectureEnd: (container, w, world) => pilotLectureEnd(container, w, world),
    childOf:    (container, id, at, world) => pilotChild(container, id, at, world),

    rules: {
        KINDS: ['summaries', 'probability', 'sampling', 'inference'],
        // by week, then lecture day (Mon, Wed): CONTENT's quarter at a glance
        LECTURE_KINDS: [{ 2: [1], 4: [1, 2] }, { 2: [2], 4: [2, 3] }, { 2: [3], 4: [3, 2] }, { 2: [4], 4: [1, 2, 3, 4] }],
        EXAMPLES_PER_LECTURE: 4,
        EXAMPLE_WINDOW: { base: 3, perLevel: 1 },
        INSTRUCTOR_LEVEL: { 'Dr. Nair': 2 },
        SPREAD: { examples: [-15, -5, 5, 15], tutoring: [0], homework: [-15, 0, 15], exam: [-25, 25], final: [50, 100] },
        ATTEND_EARLY: 60,
        NOTES: { min: 1, target: 3, max: 24 },
        EXAM_QUESTIONS: 6,
        EXAM_MIN: 50,
        QUESTION_STEP: 5,
        // the final: Wednesday 13:00–15:00 of finals week (the lead, 12-29)
        FINAL: { weekType: 'finals', day: 4, startMinute: 7 * 60, minutes: 120, questions: 12 },
        QUESTION_POINTS: [1, 2],
        PRACTICE_FROM: ['wednesday', 'office-hours'],
        PRACTICE_AT: ['dorm-desk', 'reading-table'],
        READ_LEVEL: 0,
        BUGS: { base: 15, perChunk: 10, perQuality: 2, floor: 3 },   // its hidden mistakes, as CS 101's bugs
        // The week's analysis, make → check → fix (CONTENT: Calculate, Check, Correct): Calculate and
        // Correct at a CS Lab computer, the dorm desk, or by hand at any seat (`by-hand`); Check, doing
        // it again from the raw data, only on the CS Lab's computers (the lead, 12-29). No printing,
        // so no correcting on paper
        STAGES: {
            write: { label: 'Calculate', skill: 'calculating', at: ['computer-lab', 'dorm-desk', 'by-hand'] },
            test:  { label: 'Check',     skill: 'stats',       at: ['computer-lab'] },
            debug: { label: 'Correct', paper: 'Correct on Paper', skill: 'calculating', at: ['computer-lab', 'dorm-desk', 'by-hand'] },
        },
        // Nair's side of her seminar table is the server's (params.ORDERS.SIDE); the student's across
        // it, her tray, and the lectern for her exams
        OFFICE_AT: 'stats-office-desk',
        HAND_IN_AT: 'stats-hand-in-box',
        PROCTOR_AT: 'lectern',
        // Nair preps at her table or the lectern proctoring; Travis marks at the library's reading tables
        DESKS: { 'Dr. Nair': ['stats-faculty-desk', 'lectern'], 'Travis Whitfield': ['reading-table'] },
        PAPER_AT: [],
        PRINT_FROM: [],
        // its one book, Nair's course packet, on the library's reserves shelf, covering every kind
        BOOKS: [{ name: 'readings', kinds: [1, 2, 3, 4], shelf: 'library-reserves' }],
        COPIES: 2,
        LOAN_DAYS: 1,
        MARGIN_NOTES: { chance: 2, kinds: [1, 2], quality: [1, 2], by: 'a former student' },
        OWNED_BOOK: 'stats-readings',                   // (none sold yet: the bookstore's packet is for later)
        BORROW_TRAFFIC: { chance: 3, days: 1 },
        SUBMIT_NEEDS_PRINTOUT: false,                   // the work itself goes in her tray, handwritten or printed
        BUG_COST: 1,
        // its words for the week's work: a hidden flaw is a mistake; a plain board while an example is
        // up (no picture of hers yet); the printout's sheet in the work list (a stand-in)
        FLAW: { one: 'mistake', many: 'mistakes' },
        BOARD_STATE: null,
        WORK_ICON: 'it_printout',
        CHOOSE: 'Choose one to calculate',
        HW_DUE: { day: 6, minute: 11 * 60 },            // Friday 17:00, in her tray (the lead, 12-29)
        HW_WEIGHT: 3,
        OFFICE_HOURS: [{ day: 2, from: 10 * 60, to: 12 * 60 }, { day: 4, from: 10 * 60, to: 12 * 60 }],   // Mon, Wed 16:00–18:00: her walk from the Lecture Hall is about 95 minutes (the lead, 12-29); her work day ends at 18:00
        EXTENSION_FAVOR: 2,
        EXTENSION_DAYS: 3,
        START_FAVOR: 2,

        // The worked examples' board titles, CONTENT §1 ("Nair at the board")
        EXAMPLES: [
            { 2: ['2, 3, 3, 5, 12: the mean is 5, the median 3. Why do they differ?', 'take the 12 away: the mean drops to 3.25, and the median doesn\'t move',
                  'the spread: the range, then the standard deviation, one square at a time', 'a histogram of the class\'s heights: one hump or two?'],
              4: ['the mean of a week\'s café receipts, and the one day that skews it', 'one coin: heads is 1 in 2. Two coins: list HH, HT, TH, TT',
                  'when to report the median: house prices', 'one die: more than 4 is 2 in 6'] },
            { 2: ['at least one six in four rolls: 1 − (5/6)⁴, a little over a half', 'two aces in a row, without putting the first back: 4/52 × 3/51',
                  '"it\'s due": why the coin doesn\'t remember', 'a rare disease and a good test: count it out of 10,000 people'],
              4: ['two people: the chance they share a birthday is 1 in 365', 'a survey at the café: who does it miss?',
                  'the chance a sample of 10 is all from one dorm', 'random means everyone had the same chance'] },
            { 2: ['ten samples of 10: their means, side by side', 'ten samples of 40: closer together. How much closer?',
                  'the standard error: the SD over the square root of n', 'four times the sample for half the error'],
              4: ['the mean of 1 die, of 2, of 10, as histograms', 'why the middle fills up: more ways to land there',
                  'the bell, and why it shows up everywhere', '95 percent of the bell is within two standard errors'] },
            { 2: ['a 95% interval: the estimate, give or take two standard errors', 'what "95%" is about: the method, not this one interval',
                  'the null hypothesis: coffee does nothing', 'p = 0.03: what it means, and what it doesn\'t'],
              4: ['two groups, their rates of getting sick', 'how often chance alone gives a gap this big',
                  'who was in the trial, and who wasn\'t', 'the interval for the difference, and whether it crosses zero'] },
        ],
        GRADE: { homework: 40, exams: 20, final: 40 },
        // The week's analysis (CONTENT §1, "The week's analysis"): three problems, one to calculate and hand in
        PROBLEM_NAMES: ['easier', 'core', 'harder'],
        HOMEWORK: [
            { title: 'Flu Season', prompt: 'Weekly flu cases at a county clinic, one winter: 3, 4, 4, 6, 8, 12, 31, 14, 9, 5. Give the mean, the median and the standard deviation. Which would you report to the county, and why?',
              easier: { title: 'The Tip Jar', prompt: 'Seven days of tips in the café jar: $12, $15, $11, $14, $13, $40, $12. Give the mean and the median. Which tells you what a normal day is like?' },
              harder: { title: 'The Bad Week', prompt: 'The clinic\'s ten weeks again: 3, 4, 4, 6, 8, 12, 31, 14, 9, 5. Give the mean, the median and the standard deviation with the 31 and without it. Which moved most? Was the 31 a mistake, or the peak?' } },
            { title: 'The Birthday Problem', prompt: 'How many people do you need in a room for a better-than-even chance that two share a birthday? Work it out. Then say what it means for a class of 30.',
              easier: { title: 'Two Dice', prompt: 'Roll two dice. List all 36 ways they can land. What\'s the chance the total is 7? What\'s the chance it\'s 12?' },
              harder: { title: 'Your Birthday', prompt: 'How many people do you need for a better-than-even chance that one of them shares your birthday? Why is it so many more than 23?' } },
            { title: 'How Much Do We Sleep?', prompt: 'Here are 400 students\' hours of sleep from last year\'s campus survey. Draw ten samples of 10 and ten samples of 40. Compare their means. Explain the difference in one paragraph.',
              easier: { title: 'Bigger Samples', prompt: 'Hours of sleep have a standard deviation of 1.5. Give the standard error of the mean for samples of 9, 36 and 100. How big a sample brings it down to 0.1 hours?' },
              harder: { title: 'The Café Line', prompt: 'Same survey, but take your ten samples of 40 from the first 40 people in the café line each morning at 8. Compare their means with last week\'s random samples. Which way are they off, and does taking more samples fix it?' } },
            { title: 'Does Coffee Help?', prompt: 'Exam scores for students who had coffee beforehand and students who didn\'t. Give a 95% interval for the difference. Then give one reason the difference might not be the coffee.',
              easier: { title: 'One Interval', prompt: '25 students sleep 6.8 hours on average, with a standard deviation of 1.5. Give a 95% interval for all students\' average, and say what it means in one sentence.' },
              harder: { title: 'Twenty Tests', prompt: 'A survey asks whether coffee changes twenty things: sleep, grades, mood, and so on. You test each at the 5% level, and three come out significant. If coffee does nothing at all, how many would you expect by chance? What\'s the chance of at least one? What would you tell the student paper?' } },
        ],
        // A question's stem, by kind and level (CONTENT §1, "The exam"): two a level, levels 1–3 as
        // CS 101's weeks are (the last holds after, and the final's is the last)
        STEMS: {
            summaries: [['Find the mean and median of 2, 3, 3, 5, 12.', 'Which is bigger here, the mean or the median, and why?'],
                        ['Find the standard deviation of 2, 4, 4, 4, 5, 5, 7, 9, dividing by n.', 'One week had 90 flu cases. What does it do to the mean, and to the median?'],
                        ['Two classes have the same mean and different spreads. Sketch both.', 'Would you report the mean or the median household income? Why?']],
            probability: [['What\'s the chance of two heads in two flips?', 'One die: what\'s the chance of rolling more than 4?'],
                          ['What\'s the chance of at least one six in four rolls?', 'Two cards, the first not put back: what\'s the chance both are aces?'],
                          ['Set up the chance that two of 30 people share a birthday.', 'A test catches 95% of cases and clears 95% of healthy people, and 1 in 100 people has the disease. You test positive. What\'s the chance you have it?']],
            sampling: [['Is a survey of the people in the café a random sample of students? Why not?', 'Which vary more: the means of samples of 10, or of 40?'],
                       ['The SD is 2 hours and n = 25. What\'s the standard error?', 'How big a sample halves the standard error of a sample of 25?'],
                       ['Sketch the distribution of the mean of 40 dice rolls.', 'A poll of 400 says 55%. Roughly how far off could it be?']],
            inference: [['A 95% interval is 6.1 to 7.3 hours. Say what it means in one sentence.', 'State the null hypothesis for \'Does coffee change exam scores?\''],
                        ['The mean is 7 and the standard error 0.4. Give a 95% interval.', 'p = 0.03. At the 5% level, what do you conclude?'],
                        ['Coffee drinkers scored higher. Name a reason that isn\'t the coffee.', 'Twenty tests at the 5% level, and no real effects. How many come out \'significant\'?']],
        },
        // Nair's lines (CONTENT §1): the exam's and the final's as they open, the practice exam's
        // as she hands it out, when prep ran short, and while you're tutored on a kind
        LINES: {
            exam: 'Fifty minutes. Breathe first. Then start with what you can do.',
            final: 'Last one. Two hours. You know more than you think you do. Show me.',
            practice: "A practice exam. It doesn't count, so get things wrong here instead of on Friday. Whatever you get right goes into your notes.",
            noAssignment: "No analysis this week. The dataset wasn't ready, and I won't hand you one I haven't checked.",
            noPractice: "I didn't get a practice exam written this week, I'm sorry. Sit down and we'll do a problem together.",
            tutor: {
                summaries: 'Before you calculate anything, look at the numbers. Is one of them way off? Start there.',
                probability: "Write out every way it could happen. All of them. It's slow, and it's never wrong.",
                sampling: "Who got left out of your sample? That's usually the whole answer.",
                inference: 'An interval is an honest guess with its error bars on. Report both, always.',
            },
        },
    },

    // Nair's office hours, presence at her side of the seminar table (params.ORDERS.SIDE), in
    // OFFICE_HOURS, none on the final's Wednesday (`officeHours`: addCourse); its words CONTENT §1's ("What the player sees at her table")
    posts: {
        'stats-office': { label: 'Office hours', place: 'Stats & Soc Sci', employer: 'Statistics department', desk: 'stats-faculty-desk', besides: true, officeHours: true,
                          words: { hours: 'Office hours {days}, {span}. There are usually snacks.', notIn: 'Back soon. Snacks are in the tin. — P.N.',
                                   busy: "One minute, I'm with {who}. You're next.", unseen: "{server} hasn't got to you yet. Stay, and your question keeps." } },
    },

    // Nair lectures it and holds its office hours; Travis marks it; Kevin and Heather take it too, its
    // seats for the first pass (design/other-courses.md §4, the lead 12-29)
    cast: {
        'Dr. Nair':         ['teaches:stats-101', 'staffs:stats-office'],
        'Travis Whitfield': ['grades:stats-101'],
        'Kevin Tran':       ['enrolled:stats-101'],
        'Heather Doyle':    ['enrolled:stats-101'],
    },
});
