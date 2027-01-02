const gameEngine = new GameEngine({ debugging: false });
window.gameEngine = gameEngine;

const ASSET_MANAGER = new AssetManager();
queueGameArt(ASSET_MANAGER);   // setup.js

let creatorScreen = null;   // the character creator, up until the game begins (creator.js)

ASSET_MANAGER.downloadAll(() => {
    const canvas = document.getElementById('gameWorld');
    const ctx = canvas.getContext('2d');

    function resizeCanvas() {
        canvas.width  = window.innerWidth;
        canvas.height = window.innerHeight;
        ctx.imageSmoothingEnabled = false;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    gameEngine.init(ctx);

    // The character creator first, on the canvas; its Begin starts the game
    document.getElementById('controls').style.display = 'none';
    creatorScreen = new CreatorScreen(ctx, startGame);
    creatorScreen.start();
});

// Begins the game, once: from the creator's Begin, or with no screen at all (startGame() in the
// console begins as params.PLAYER_NAME in params.PLAYER_OUTFIT), closing the screen if it's up
function startGame(name = params.PLAYER_NAME, outfit = params.PLAYER_OUTFIT) {
    if (gameEngine.running) return;
    if (creatorScreen) { creatorScreen.close(outfitKey(outfit)); creatorScreen = null; }
    document.getElementById('controls').style.display = '';
    buildGame(gameEngine, name, outfit);
    gameEngine.music.start();   // inside Begin's key or click: browsers open audio only on a gesture
    gameEngine.start();
    gameEngine.ctx.canvas.focus();
}

// The game, built on an engine from code and data: its systems in order, the campus, the player
// and everyone else, and the game state's starting values. It draws through the engine's ctx but
// opens no audio and doesn't start the loop (startGame does both), so a check can build a game of
// its own, headless, and step it (tools/*_check.js). The player wears `outfit` (the creator's)
function buildGame(gameEngine, playerName, outfit = params.PLAYER_OUTFIT) {

    // Systems — order matters
    gameEngine.addSystem(new ClockSystem());            // 1.  Advance game time
    gameEngine.addSystem(new SeasonSystem());           //     Dress the campus for the season and weather
    gameEngine.addSystem(new PlayerInputSystem());      // 2.  Read player input
    gameEngine.addSystem(new NPCSystem());              // 3.  NPC movement decisions
    gameEngine.addSystem(new TaskInteractionSystem());  // 4.  Work at stations: runs on the core
    // (what judges a window at its end comes after the runs, so their last step lands first)
    gameEngine.addSystem(new CourseSystem());           // 5.  Homework spawned, courses judged
    gameEngine.addSystem(new PilotSystem());            //     CS 101's exams, printer, library borrowers, office-hours requests
    gameEngine.addSystem(new JobSystem());              //     The café job: the hook, the weekly draw, shifts judged and paid
    gameEngine.addSystem(new StudyGroupSystem());       //     Jordan's study group: sessions judged, notes pooled
    gameEngine.addSystem(new PostSystem());             //     Standing jobs: each shift judged at its end
    gameEngine.addSystem(new NPCDialogueSystem());      // 6.  NPC E-press dialogue (after task system)
    gameEngine.addSystem(new MovementSystem());         // 7.  Move all entities
    gameEngine.addSystem(new CrowdSystem());            //     The background crowd: passers-by, scenery only
    gameEngine.addSystem(new CritterSystem());          //     The animals: spawn, flee, come back
    gameEngine.addSystem(new CameraSystem());           // 8.  Follow player with camera
    gameEngine.addSystem(new AnimationSystem());        // 9.  Update sprite frames
    gameEngine.addSystem(new SmallSceneSystem());       //     The small scenes: the cast's gestures cued at a place and hour
    gameEngine.addSystem(new GestureSystem());          //     Now and then, an idle character's gesture over its idle frame
    gameEngine.addSystem(new RenderSystem());           // 10. Draw world + entities
    gameEngine.addSystem(new ProjectUISystem());        // 11. Draw station + project overlays
    gameEngine.addSystem(new UISystem());               // 12. Draw HUD on top
    gameEngine.addSystem(new RegistrationSystem());     // 13. Registration panel (above HUD)
    gameEngine.addSystem(new ShopSystem());             // 14. Shop panel (above HUD)
    gameEngine.addSystem(new CalendarSystem());         // 15. Calendar overlay (above HUD)
    gameEngine.addSystem(new SceneSystem());            // 16. Scene panels (above HUD)
    gameEngine.addSystem(new SleepSystem());            // 17. Sleep/alarm UI (topmost)
    gameEngine.music = new MusicSystem();               // 18. The theme, following the state above (draws nothing)
    gameEngine.addSystem(gameEngine.music);
    if (params.DEV.ON) gameEngine.addSystem(new DevPanelSystem());   // 19. Dev tools: saves and cheats (off in a published build)

    setUpLevel(gameEngine, CAMPUS);   // the campus's tiles, buildings, props and lookups (setup.js)

    // ── Player ───────────────────────────────────────────────────────────────
    const start = CAMPUS.startPosition;
    gameEngine.player = createStudent(gameEngine, playerName, start.x, start.y, outfit);

    // ── Helper: tile pixel top-left ───────────────────────────────────────────
    const T = (col, row) => ({ x: col * 64, y: row * 64 });

    // ── Faculty ───────────────────────────────────────────────────────────────
    // Work hours: 8am (120) → 6pm (720)

    createAcademic(gameEngine, 'Dr. Marriott', 'faculty', '#5c9ed6', {
        home:         T(5, 7),    // House 1
        work:         T(10, 67),  // Faculty Offices
        workHours:    { arrive: 120, depart: 720 },
        // (his teaching and office hours: CS 101's file, courses/cs-101.js)
        speechText:   'Office hours posted on my door.',
        lectureText:  "All right, so let's take a look.",
        dialogueLines: [
            "I'm Chris Marriott — CS department.",
            'My courses focus on the fundamentals.',
            'Come to office hours if you need help.',
        ],
    });

    createAcademic(gameEngine, 'Dr. Chebib', 'faculty', '#7dcea0', {
        home:         T(42, 6),   // House 4
        work:         T(45, 43),  // Bio Lab
        workHours:    { arrive: 120, depart: 720 },
        commitments:  ['teaches:bio-101'],
        speechText:   'Bio lab is open most mornings.',
        lectureText:  'Life: trying very hard not to die.',
        dialogueLines: [
            'Jobran Chebib — biology.',
            'The lab is the best classroom we have.',
            "Come find me if you want research experience.",
        ],
    });

    createAcademic(gameEngine, 'Dr. Nair', 'faculty', '#f0a87a', {
        workPose: 'write',
        home:         T(6, 19),   // Condo 1
        work:         T(12, 59),  // Stats & Soc Sci: the seminar table's west front chair, facing it
        workHours:    { arrive: 120, depart: 720 },
        // (her teaching and office hours: Stats 101's file, courses/stats-101.js)
        speechText:   'Stats — more useful than you think.',
        lectureText:  'Your instincts are wrong. Good.',
        dialogueLines: [
            'Priya Nair. I teach statistics.',
            'Stats opens up every other field. Trust me.',
            "Come find me if the numbers get confusing.",
        ],
    });

    createAcademic(gameEngine, 'Alex Okafor', 'faculty', '#c8a2c8', {
        workPose: 'write',
        home:         T(16, 21),  // Condo 2
        work:         T(21, 46),  // Writing Center: a front chair of her table, facing it
        workHours:    { arrive: 120, depart: 720 },
        commitments:  ['teaches:writ-101'],
        speechText:   'Writing center is open to everyone.',
        lectureText:  'If you read it, say where.',
        dialogueLines: [
            'Alex Okafor — I run the writing center.',
            'Good writing is a skill, not a talent.',
            "Drop by any time. Door's always open.",
        ],
    });

    createAcademic(gameEngine, 'Dr. Webb', 'senior', '#a67db8', {
        workPose: 'work',
        home:         T(17, 8),   // House 2
        work:         T(8, 46),  // Physics Lab: the south side of the west bench, facing it
        workHours:    { arrive: 120, depart: 720 },
        commitments:  ['teaches:phys-101'],
        speechText:   'Physics is worth the effort.',
        lectureText:  'Say exactly what happens.',
        dialogueLines: [
            'Yolanda Webb. Physics.',
            'I chose this school on purpose. It matters.',
            'Come ready to work if you take my class.',
        ],
    });

    // ── Shopkeepers ───────────────────────────────────────────────────────────

    createAcademic(gameEngine, 'Dani Reyes', 'staff', '#f1948a', {
        workPose: 'work',
        home:         T(28, 20),  // Condo 3
        work:         T(23, 67),  // Campus Café, behind the counter
        workHours:    { arrive: 60, depart: 840 },   // 7am–8pm
        commitments:  ['staffs:cafe'],     // her post: the counter, her hours (params.POSTS)
        speechText:   "Coffee's on. Come in any time.",
        dialogueLines: [
            'Dani Reyes — I own this place.',
            'Been here twelve years. Best decision I made.',
            'Come back when you need a break from studying.',
        ],
    });

    createAcademic(gameEngine, 'Ruth George', 'staff', '#d2b48c', {
        workPose: 'work',
        home:         T(28, 6),   // House 3
        work:         T(9, 82),   // Bookstore, behind the register
        workHours:    { arrive: 180, depart: 660 },  // 9am–5pm
        commitments:  ['staffs:bookstore'],
        speechText:   'Used textbooks are in the back.',
        dialogueLines: [
            "Ruth George. I've run this bookstore a long time.",
            'I know where everything is.',
            'Ask if you need a specific text.',
        ],
    });

    createAcademic(gameEngine, 'Finn Larsen', 'staff', '#8d6e63', {
        workPose: 'work',
        home:         T(28, 30),  // Behind the bar at The Ballast
        work:         T(28, 30),  // Same building
        workHours:    { arrive: 660, depart: 1200 }, // 5pm–2am
        // Friday nights he plays (CONTENT.md, venues): on the stage, 8–11pm; nobody covers the bar
        gigs:         [{ day: 6, from: 840, to: 1020, at: T(27, 33), pose: 'perform', lights: 'down' }],
        speechText:   'Pub opens at five. Food too.',
        dialogueLines: [
            "Finn Larsen — the pub's mine.",
            'I was in a band in the nineties. Almost made it.',
            'Come by tonight if you want to hear the story.',
        ],
    });

    createAcademic(gameEngine, 'Owen Marsh', 'staff', '#82e0aa', {
        workPose: 'work',
        home:         T(53, 8),   // House 5
        work:         T(47, 82),  // Sandwich Shop, behind the counter
        workHours:    { arrive: 240, depart: 600 },  // 10am–4pm
        commitments:  ['staffs:sandwich'],
        speechText:   'Good sandwiches. Nothing fancy.',
        dialogueLines: [
            'Owen Marsh.',
            'Sandwich shop. Simple food, done right.',
            "I close early when the weather's good.",
        ],
    });

    // ── Graduate Students ─────────────────────────────────────────────────────
    // Work hours: 9am (180) → 5pm (660)

    createAcademic(gameEngine, 'Sam Park', 'graduate', '#e88c5a', {
        home:         T(40, 21),  // Apt A
        work:         T(47, 61),  // CS Lab: the aide's desk, the front row beside the door's lane
        workHours:    { arrive: 180, depart: 660 },
        commitments:  ['staffs:cs-lab', 'staffs:cs-ra'],   // keeping the lab open (his shifts) and his RA hours (params.POSTS); CS 101's marking is its file's
        skills:       { coding: 400 },   // (73e) a grad student's, past the quarter's hardest hand-up: a stand-in for Chris (job-shape §12)
        speechText:   "CS lab's open while I'm on shift.",
        dialogueLines: [
            'Sam Park — CS grad student.',
            'I run the lab open hours.',
            'Good place to get work done.',
        ],
    });

    createAcademic(gameEngine, 'Maria Vásquez', 'graduate', '#5dade2', {
        workPose: 'work',
        home:         T(52, 19),  // Apt B
        work:         T(48, 46),  // Bio Lab: the south side of the east bench, facing it
        workHours:    { arrive: 180, depart: 660 },
        speechText:   'The bio lab has good equipment.',
        dialogueLines: [
            'Maria Vásquez. Biology PhD.',
            'The Puget Sound ecosystem is remarkable.',
            'Find me if you want lab experience.',
        ],
    });

    createAcademic(gameEngine, 'Travis Whitfield', 'graduate', '#f7dc6f', {
        home:         T(44, 21),  // Apt A
        work:         T(24, 56),  // Library
        workHours:    { arrive: 180, depart: 660 },
        commitments:  ['staffs:thesis'],   // his thesis: the library terminal; the lab Tue and Thu afternoons
        speechText:   "Library's quiet in the evenings.",
        dialogueLines: [
            'Travis Whitfield. Stats PhD.',
            "I've been here longer than I planned.",
            'Good problems will do that to you.',
        ],
    });

    createAcademic(gameEngine, 'Casey Drummond', 'graduate', '#aed6f1', {
        workPose: 'write',
        home:         T(56, 19),  // Apt B
        work:         T(26, 45),  // Writing Center: a front chair of her table, facing it
        workHours:    { arrive: 180, depart: 660 },
        speechText:   'Writing center has private rooms.',
        dialogueLines: [
            'Casey Drummond. Writing MA.',
            "I'm here to write a book, not become a professor.",
            'The writing center is the good part of this campus.',
        ],
    });

    createAcademic(gameEngine, 'Dmitri Volkov', 'graduate', '#95a5a6', {
        workPose: 'work',
        home:         T(64, 20),  // Apt C
        work:         T(13, 46),  // Physics Lab
        workHours:    { arrive: 180, depart: 660 },
        speechText:   'Physics lab — north wing, level one.',
        dialogueLines: [
            'Dmitri Volkov — physics.',
            'I came from Moscow. The coffee here is unfortunate.',
            'But the research is interesting.',
        ],
    });

    // ── Undergraduates ────────────────────────────────────────────────────────

    createAcademic(gameEngine, 'Jordan Burman', 'undergraduate', '#a8d8a8', {
        home:         T(51, 32),  // Dorm
        work:         T(47, 31),  // Dorm lobby, beside the desk: the student guide
        workHours:    { arrive: 180, depart: 600 },  // 9am–4pm
        skills:       { writing: 50, reading: 50, stats: 25 },   // his aptitude (job-shape §4.5): the designer's stand-ins until Chris sets them (§12)
        speechText:   'Hey! You new here too?',
        dialogueLines: [
            'Jordan Burman. You just arrive?',
            "I'm still figuring out what I'm studying.",
            "Tacoma's going somewhere. I want to know where.",   // CONTENT §4
        ],
    });

    // Two CS 101 students, whoever they are (design/job-shape.md §4.4; names CONTENT's): CS 101 from
    // the start (its file's `cast`), whatever the player takes; dressed from the wardrobe (npcOutfit), no portrait, no
    // story. Nothing in their logic depends on who they are. Their stand-in: the library's reading
    // room, 9am–4pm
    for (const [name, color, home, work] of [['Kevin Tran', '#9fc5e8', T(46, 32), T(19, 60)],
                                             ['Heather Doyle', '#f4b6c2', T(48, 33), T(21, 61)]])
        createAcademic(gameEngine, name, 'undergraduate', color, {
            home, work,                      // a dorm room; the reading room
            workHours:   { arrive: 180, depart: 600 },
        });

    // Where each building shows its name as the player nears its door (a ruin carries none). A Larch
    // Hill home's plate names who lives there, from the homes assigned above
    gameEngine.people = gameEngine.entities.filter(e => e.agent);   // everyone with an agent, as built (addEntity keeps it after, the loop drops the removed)
    const homes = gameEngine.people.filter(e => e.npc && e.npc.home);
    const everyone = gameEngine.people.map(e => e.agent.name);
    const plate = b => !LARCH_HILL.some(lot => lot.col === b.col && lot.row === b.row) ? b.name
        : homePlate(homes.filter(e => livesIn(e, b)).map(e => e.agent.name), everyone);
    gameEngine.buildingSigns = CAMPUS.buildings.filter(b => !b.ruin).map(b => buildingSign(CAMPUS, b, plate(b))).filter(Boolean);

    // ── Game state ────────────────────────────────────────────────────────────
    gameEngine.courses          = [];   // the courses enrolled in, each a container, rebuilt from the world (syncCourses)
    gameEngine.availableCourses = COURSE_CATALOG;

    gameEngine.notifications    = [];
    gameEngine.dayStats         = { skillsGained: {}, projectsCompleted: [] };
    gameEngine.quarter       = new Quarter(1);
    gameEngine.paused        = false;
    gameEngine.activePanel   = null;
    gameEngine.activeScene   = null;
    gameEngine.dice          = seededRng(randomInt(2 ** 31));   // the step dice (TaskInteractionSystem), saved with the state

    return gameEngine;
}
