// Characters listed in CHARACTER_SHEETS draw their sheets; the rest keep their colour box
function attachSheet(entity, key) {
    const paths = CHARACTER_SHEETS[key];
    if (!paths) return;
    const images = set => Object.fromEntries(Object.keys(params.CHAR_STATES).filter(s => set[s]).map(s => [s, ASSET_MANAGER.getAsset(set[s])]));
    const sheets = images(paths);
    const looks  = Object.fromEntries(Object.entries(paths.looks || {}).map(([key, set]) => [key, images(set)]));
    entity.sprite   = new Sprite(sheets.walk, 0, 0, params.CHAR_CELL, params.CHAR_CELL, params.CHAR_FOOT_Y);
    entity.animator = new Animator(sheets, nameHash(key), looks, gestureImages(paths.gestures));
    if (paths.umbrella) entity.umbrella = ASSET_MANAGER.getAsset(paths.umbrella);   // up in the rain (Rain)
}
// An entry's gestures as images ({ every, play: { gesture: image } }), or null
const gestureImages = g => g ? { every: g.every, near: g.near || [], play: Object.fromEntries(Object.entries(g.play).map(([n, path]) => [n, ASSET_MANAGER.getAsset(path)])) } : null;

// The player's sheets, a cache of their Outfit (design/character-creator.md §0): the wardrobe's walk
// and idle; sit, type and write seen from behind at a desk (the idle's north frame 0, outfitSeated,
// and its typing, outfitTyping), drawn in the seat as every sitter is; talk falls back to idle
// (params.CHAR_STATES). What isn't the look comes from CHARACTER_SHEETS.player: the umbrella, and
// gestures if it lists any. Dressed at creation and after a load (AnimationSystem.afterLoad)
function dressStudent(entity) {
    const dressed = outfitSheets(entity.outfit), typing = outfitTyping(dressed), extra = CHARACTER_SHEETS.player;
    const sheets = { walk: dressed.walk, idle: dressed.idle, sit: outfitSeated(dressed), type: typing, write: typing };
    entity.sprite   = new Sprite(sheets.walk, 0, 0, params.CHAR_CELL, params.CHAR_CELL, params.CHAR_FOOT_Y);
    entity.animator = new Animator(sheets, nameHash('player'), {}, gestureImages(extra.gestures));
    entity.umbrella = ASSET_MANAGER.getAsset(extra.umbrella);   // up in the rain (Rain)
}

// Student entity factory - creates the player character, dressed in `outfit` (the character creator's)
function createStudent(game, name, x, y, outfit = params.PLAYER_OUTFIT) {
    const entity = {
        removeFromWorld: false,

        color: '#f5c842',
        drawWidth: 48,
        drawHeight: 48,

        position:        new Position(x, y),
        velocity:        new Velocity(0, 0),
        facing:          new Facing('down'),
        collider:        feetCollider(),
        playercontrolled: new PlayerControlled(params.PLAYER_SPEED),

        agent:    new Agent(name, 'undergraduate'),
        skills:   new Skills(),
        runs:     new Runs(),       // runs in progress (TaskInteractionSystem)
        settings: new Settings(),   // the alarm and the tracked container
        outfit:   new Outfit(outfit),   // what they wear (dressStudent)
    };

    // Half a level of reading and writing from school; the rest starts at none
    entity.skills.xp.reading = entity.skills.xp.writing = Math.floor(params.CORE.CHUNK / 2) * params.CORE.XP_PER_POINT;

    entity.agent.money     = 500;
    entity.agent.wellbeing = 80;

    dressStudent(entity);
    game.addEntity(entity);
    return entity;
}

// NPC academic entity factory
// npcData (optional): { home, work, workHours, speechText, lectureText, dialogueLines, workPose, gigs, commitments }
//   workPose:    the state it works in where its work cell has no station (charState)
//   gigs:        [{ day, from, to, at, pose, lights? }]: on that day (clock.day, Sun = 1) between
//                those minutes it works at `at` in `pose` instead (NPCSystem sets npc.gig); a show's
//                `lights` are 'down' (Lighting: the house lights down, a spot on its stage)
//   home / work: { x, y } pixel top-left of the target tile (col*64, row*64)
//   workHours:   { arrive, depart } in game-minutes since 6am
//   commitments: events it holds as the world starts (`teaches:<course>`, `staffs:<post>`: entities/
//                posts.js), the state the game starts in (DEVPLAN item 65): its containers are
//                built from them, and its brain works them (NPCSystem)
function createAcademic(game, name, stage, color, npcData = {}) {
    const entity = {
        removeFromWorld: false,

        color,
        drawWidth: 48,
        drawHeight: 48,

        position: new Position(0, 0),   // NPCSystem places it each day (placeOnSchedule)
        velocity: new Velocity(0, 0),
        facing:   new Facing('down'),
        collider: feetCollider(),

        npc:      new NPC(80),       // definition and caches
        npcState: new NPCState(),    // what they're doing (saved)
        agent:    new Agent(name, stage),
        skills:   new Skills(),
        runs:     new Runs(),
    };

    if (npcData.home)          entity.npc.home          = npcData.home;
    if (npcData.work)          entity.npc.work          = npcData.work;
    if (npcData.work)          entity.npc.workStation   = Object.values(game.stationMap).find(s =>
        Math.floor(s.x / 64) === npcData.work.x / 64 && Math.floor(s.y / 64) === npcData.work.y / 64) || null;
    if (npcData.workHours)     entity.npc.workHours     = npcData.workHours;
    if (npcData.workPose)      entity.npc.workPose      = npcData.workPose;
    if (npcData.gigs)          entity.npc.gigs          = npcData.gigs;
    if (npcData.speechText)    entity.npc.speechText    = npcData.speechText;
    if (npcData.lectureText)   entity.npc.lectureText   = npcData.lectureText;
    if (npcData.dialogueLines) entity.npc.dialogueLines = npcData.dialogueLines;
    for (const c of npcData.commitments || []) game.world.happen(name, c);

    attachSheet(entity, name);
    game.addEntity(entity);
    return entity;
}
