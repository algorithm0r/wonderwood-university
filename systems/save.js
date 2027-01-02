// Saving and loading the game (design/systems-core.md, "Game state, and saving it"; DEVPLAN item
// 68). The game's state is the world, each agent's saved components (a class with `static saved =
// true`), the clock and the step dice; everything else is a definition or a cache, which buildGame
// makes again. A save is one plain JSON object:
//   { version, player: the player's name, clock: { week, day, gameMinute, accumulator }, dice: the dice's state,
//     world: { now, nextId, items, favor: [[key, n]], events: [[key, when]] },
//     agents: { <name>: { <saved component's class>: { its own data } } } }
// A save is refused unless its state is plain data (saveOf throws, naming what isn't: no entity,
// function or class instance, ever). Loading builds a fresh game on the engine from code and data
// (keeping the engine's music, a preference: its volume and mute), then lays the state over it, and
// tells each system that keeps a counter or memo (afterLoad), so the NPC system doesn't re-place
// anyone loaded where they were. A save from another version (params.SAVE.VERSION, bumped whenever
// a saved shape changes) is refused: no converters before release. Saves go to local storage as
// named saves, as many as you like, each listed with when in the game it is and when it was saved,
// and each loadable, overwritable, renamable and deletable (writeSave, readSave, renameSave,
// deleteSave, listSaves); and to
// and from a file (exportSave, importSave). Both work from file://.

// The game's state, as a save
function saveOf(game) {
    const clock = game.systems.find(s => s instanceof ClockSystem), W = game.world, agents = {};
    for (const e of game.entities) if (e.agent) {
        const saved = {};
        for (const c of Object.values(e)) if (c && c.constructor && c.constructor.saved === true) {
            const name = c.constructor.name, bad = notPlain({ ...c }, `${e.agent.name}.${name}`);
            if (bad) throw new Error(`not saved: ${bad} isn't plain data`);
            saved[name] = JSON.parse(JSON.stringify(c));
        }
        agents[e.agent.name] = saved;
    }
    const world = { now: W.now, nextId: W.nextId, items: W.items, favor: [...W.favor], events: [...W.events] };
    const bad = notPlain(world, 'world');
    if (bad) throw new Error(`not saved: ${bad} isn't plain data`);
    return JSON.parse(JSON.stringify({ version: params.SAVE.VERSION, player: game.player.agent.name,
        clock: { week: clock.week, day: clock.day, gameMinute: clock.gameMinute, accumulator: clock.accumulator },
        dice: game.dice.state, world, agents }));
}

// The path of the first thing in `v` that isn't plain data (numbers, strings, booleans, null, and
// plain objects and arrays of them), or null
function notPlain(v, path, seen = new Set()) {
    if (v === null || typeof v === 'string' || typeof v === 'boolean') return null;
    if (typeof v === 'number') return Number.isFinite(v) ? null : `${path} (${v})`;
    if (typeof v !== 'object') return `${path} (a ${typeof v})`;
    if (seen.has(v)) return `${path} (held twice)`;
    seen.add(v);
    const proto = Object.getPrototypeOf(v);
    if (proto !== Object.prototype && proto !== Array.prototype) return `${path} (a ${(v.constructor && v.constructor.name) || 'class'} instance)`;
    for (const [k, x] of Object.entries(v)) { const bad = notPlain(x, `${path}.${k}`, seen); if (bad) return bad; }
    return null;
}

// Loads a save into the engine: a fresh game from code and data (buildGame, for its player), with
// the save's state laid over it. Throws on another version's save
function loadInto(game, save) {
    if (!save || save.version !== params.SAVE.VERSION)
        throw new Error(`can't load a save of version ${save && save.version}: this game saves version ${params.SAVE.VERSION}`);
    const music = game.music;
    game.entities = [];
    game.systems  = [];
    buildGame(game, save.player);
    if (music) { game.systems[game.systems.indexOf(game.music)] = music; game.music = music; }

    const clock = game.systems.find(s => s instanceof ClockSystem);
    Object.assign(clock, save.clock);
    game.clock = clock;
    game.dice.state = save.dice;
    const W = game.world, copy = v => JSON.parse(JSON.stringify(v));
    Object.assign(W, { now: save.world.now, nextId: save.world.nextId, items: copy(save.world.items),
                       favor: new Map(save.world.favor), events: new Map(save.world.events) });
    for (const e of game.entities) if (e.agent && save.agents[e.agent.name]) {
        const saved = save.agents[e.agent.name];
        for (const c of Object.values(e)) if (c && c.constructor && c.constructor.saved === true && saved[c.constructor.name]) {
            for (const k of Object.keys(c)) delete c[k];
            Object.assign(c, copy(saved[c.constructor.name]));
        }
    }
    syncCourses(game, true);
    seeKeys(game);                                                          // (a key held through the load isn't a press)
    for (const s of game.systems) if (s.afterLoad) s.afterLoad(game);
    return game;
}

// The named saves in local storage (params.SAVE.KEY): { <name>: { savedAt (an ISO time), save } }
function savesStored() {
    const text = localStorage.getItem(params.SAVE.KEY);
    return text ? JSON.parse(text) : {};
}
const keepSaves = all => localStorage.setItem(params.SAVE.KEY, JSON.stringify(all));

// A save under a name: a new one, or over the one of that name
function writeSave(name, save) {
    const all = savesStored();
    all[name] = { savedAt: new Date().toISOString(), save };
    keepSaves(all);
}

// The save of that name, or null; deleting it; and giving it another name (it keeps when it was saved)
function readSave(name) { const e = savesStored()[name]; return e ? e.save : null; }
function deleteSave(name) { const all = savesStored(); delete all[name]; keepSaves(all); }
function renameSave(name, to) {
    const all = savesStored();
    if (!all[name] || name === to) return;
    all[to] = all[name];
    delete all[name];
    keepSaves(all);
}

// The named saves, newest first: { name, savedAt, when: when in the game it is }
function listSaves() {
    return Object.entries(savesStored()).map(([name, e]) => ({ name, savedAt: e.savedAt, when: saveWhen(e.save) }))
        .sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

// When in the game a save is: "Mon week 1, 9:16 AM"
const saveWhen = save => `${DAY_NAMES[save.clock.day - 1]} week ${save.clock.week}, ${timeOfDay(DAY_START_HOUR + Math.floor(save.clock.gameMinute) / 60)}`;

// A save to a file the browser downloads (works from file://), named by `name` or for when in the
// game it is
function exportSave(save, name = null) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(save)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name || `professor-life-sim-w${save.clock.week}-${DAY_NAMES[save.clock.day - 1].toLowerCase()}-${Math.floor(save.clock.gameMinute)}`}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// A save from a file the player picks, handed to `then` with the file's name (less .json): a file
// that isn't JSON throws there
function importSave(then) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = () => {
        const file = input.files[0];
        if (file) file.text().then(text => then(JSON.parse(text), file.name.replace(/\.json$/i, '')));
    };
    input.click();
}
