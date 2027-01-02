// Characters with PixelLab sheets, by agent name. Everyone else draws as a colour box, and the
// player as what they wear (their Outfit, from the wardrobe: dressStudent); 'player' keeps what
// isn't the look, whatever name they type: their umbrella. One sheet per state (params.CHAR_STATES
// gives each state's frames and rows, in CHAR_CELL px cells), at sprites/<id>_<state>.png; every character
// has walk, and gains the others as they're approved. `portrait` is the dialogue bust at
// sprites/portraits/<id>.png: a strip of 64 px faces, frame 0 neutral. One who carries an umbrella
// in the rain has `umbrella`: its canopy's image (design/rain.md §4; Rain). See ART.md.
function characterSheets(id, states) {
    const sheets = { walk: `sprites/${id}_walk.png`, portrait: `sprites/portraits/${id}.png` };
    for (const state of states.split(' ').filter(Boolean)) sheets[state] = `sprites/${id}_${state}.png`;
    return sheets;
}

const CHARACTER_SHEETS = {
    // Alex Chen's own sheets (sprites/alex_chen_*) stay in the folder, read by nothing, until Chris
    // has seen the dressed player (the lead, 12-26)
    'player':           {},
    'Dr. Marriott':     characterSheets('marriott', 'idle talk type sit work'),     // work: writing on the lecture board
    'Dr. Chebib':       characterSheets('jobran', 'idle talk sit work'),      // Dr. Jobran Chebib
    'Dr. Nair':         characterSheets('nair', 'idle talk sit write'),
    'Dr. Webb':         characterSheets('webb', 'idle talk work'),
    'Alex Okafor':      characterSheets('okafor', 'idle talk sit write'),
    'Dani Reyes':       characterSheets('dani', 'idle talk work'),
    'Ruth George':      characterSheets('ruth', 'idle talk work'),
    'Finn Larsen':      characterSheets('finn', 'idle talk work perform'),
    'Owen Marsh':       characterSheets('owen', 'idle talk work'),
    'Sam Park':         characterSheets('sam', 'idle talk type sit'),
    'Maria Vásquez':    characterSheets('maria', 'idle talk work'),
    'Travis Whitfield': characterSheets('travis', 'idle talk type sit'),
    'Casey Drummond':   characterSheets('casey', 'idle talk sit write'),
    'Dmitri Volkov':    characterSheets('dmitri', 'idle talk work'),
    'Jordan Burman':    characterSheets('jordan', 'idle talk lap'),   // lap: seated side on in the Ballast's booth (90a)
};
// Who carries an umbrella in the rain, and which (design/rain.md §4): the newcomer, the formal, the
// practical and the goth; Tacoma's locals don't bother
const UMBRELLAS = {
    'player': 'blue', 'Dr. Webb': 'black', 'Dr. Nair': 'navy', 'Dr. Chebib': 'golf',
    'Dmitri Volkov': 'black', 'Ruth George': 'red', 'Jordan Burman': 'black',
};
for (const [name, colour] of Object.entries(UMBRELLAS)) CHARACTER_SHEETS[name].umbrella = `sprites/umbrella_${colour}.png`;

// Who wears a coat outdoors in winter, and in which states (design/winter-clothes.md): everyone
// who walks outdoors gets a winter walk (the player wears what they chose all year: among the tops
// are coats). Each is `looks.winter`, a set of sheets by state: the base file with the key
// before .png (ruth_walk.png → ruth_walk_winter.png). A state the set lacks falls back inside it
// (AnimationSystem), so an NPC standing outdoors in winter stands in the winter walk's frame 0
const WINTER_COATS = {
    'Ruth George': 'walk', 'Owen Marsh': 'walk', 'Dmitri Volkov': 'walk',
    'Dr. Marriott': 'walk', 'Casey Drummond': 'walk', 'Dani Reyes': 'walk', 'Dr. Webb': 'walk',
    'Maria Vásquez': 'walk', 'Travis Whitfield': 'walk', 'Alex Okafor': 'walk', 'Dr. Chebib': 'walk',
    'Sam Park': 'walk', 'Dr. Nair': 'walk',
};
for (const [name, states] of Object.entries(WINTER_COATS)) {
    const sheets = CHARACTER_SHEETS[name];
    sheets.looks = { winter: Object.fromEntries(states.split(' ').map(s => [s, sheets[s].replace(/\.png$/, '_winter.png')])) };
}

// Gestures (the visual pass, Stage 16; CONTENT.md §5, "Gestures and small habits"): which a
// character plays now and then while standing idle, and every how many seconds of idle, on
// average, it plays one (GestureSystem). Each is a strip of one row at sprites/<id>_<gesture>.png:
// 72 px cells facing south, 4 to 8 of them, frame 0 close to the idle's south frame 0
// (design/visual-pass/PLAN.md). A gesture goes in once its strip is approved, as
// 'Jordan Burman': { every: 30, play: 'hair bob' }. A gesture aimed at someone is `near`: played
// only with the player close by (params.GESTURE.near; Jordan's beckon). Casey's `flag` is left out
// on purpose: she plays it only to catch someone's eye, never as an idle habit (CONTENT §5), so it
// waits for the scenes
const GESTURES = {
    'Dr. Marriott':     { every: 30, play: 'coffee box glasses' },
    'Dr. Chebib':       { every: 30, play: 'wave menu peer' },
    'Dr. Nair':         { every: 30, play: 'tote snack palm' },
    'Alex Okafor':      { every: 30, play: 'strike bag chest' },
    'Dr. Webb':         { every: 30, play: 'chain time behind' },
    'Sam Park':         { every: 30, play: 'floppy thumb rub' },
    'Maria Vásquez':    { every: 30, play: 'jot boots braid' },
    'Travis Whitfield': { every: 30, play: 'cap snap pencil' },
    'Casey Drummond':   { every: 30, play: 'bun note' },
    'Dmitri Volkov':    { every: 30, play: 'verdict lapels shrug' },
    'Jordan Burman':    { every: 20, play: 'hair bob beckon', near: 'beckon' },   // "anywhere, often"; beckoning the player over
    'Dani Reyes':       { every: 30, play: 'point towel apron' },
    'Ruth George':      { every: 30, play: 'cover specs fold' },
    'Finn Larsen':      { every: 30, play: 'chord glass beard' },
    'Owen Marsh':       { every: 30, play: 'sky calf beanie' },
};
// An entry's gestures: { every, play: { gesture: its strip's path }, near: [the gestures aimed at
// the player] }, the strips beside its walk
const gestureSheets = (walk, { every, play, near = '' }) =>
    ({ every, play: Object.fromEntries(play.split(' ').map(g => [g, walk.replace(/_walk\.png$/, `_${g}.png`)])), near: near.split(' ').filter(Boolean) });
for (const [name, gestures] of Object.entries(GESTURES)) CHARACTER_SHEETS[name].gestures = gestureSheets(CHARACTER_SHEETS[name].walk, gestures);

// Every image a character's entry draws: its sheets, portrait and umbrella, each look's sheets,
// and its gestures' strips
const characterImages = sheets => [...Object.values(sheets).filter(v => typeof v === 'string'),
                                   ...Object.values(sheets.looks || {}).flatMap(Object.values),
                                   ...Object.values(sheets.gestures ? sheets.gestures.play : {})];
