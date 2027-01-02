// DevPanelSystem — dev tools, for testing (design/systems-core.md, "Game state, and saving it";
// DEVPLAN item 69). Only in a game with params.DEV.ON (buildGame adds it; a published build has it
// off, so no panel). Its key (params.DEV.KEY, `) opens a panel with:
// - the named saves (systems/save.js), newest first: each name, with when in the game it is beside
//   it when the name isn't that, and when it was saved. S saves the game as a new one under a name
//   you type (left blank, or cancelled, the game time); ↑↓ choose one, Enter loads it, O saves over
//   it, E renames it, X exports it to a file, Delete deletes it (pressed twice); I imports a file
//   as a named save;
// - cheats, each through the same transitions as play:
//   H skips to the next hour and N to the alarm (nextAlarm): the game's own loop runs the skip a slice
//     a frame (game.skip; setup.js, skipFrame), the printer, the borrowers and everyone moving as
//     they would have and the clock advancing itself, with the world drawn behind the skip's
//     progress (where it's going, where it is now, a bar). Keys do nothing while it runs but Esc,
//     which stops it where it is;
//   G goes to the target: the player stands at the nearest of the pointer's stations (goToTarget);
//   R finishes the run: its steps one after another to its max, at once (finishNow);
//   K puts the tracked container's notes at their target, made by the player (notesToTarget).
// While it's open it holds the active panel (over a scene too: the scene waits), so nothing else
// takes the keys. A load runs between frames, not inside one, and a skip is the loop's own frames,
// so the loop is never stepped from within itself. It's a view (`static view = true`): skipping
// time leaves it out, and a skip's frames draw it.
class DevPanelSystem {
    static view = true;

    constructor() {
        this.keys     = new KeyEdge();
        this.open     = false;
        this.selected = 0;        // the chosen save's row
        this.deleting = null;     // the save Delete was pressed on once, awaiting the second press
    }

    update(deltaTime, game) {
        if (game.skip) {                                  // a skip under way: its progress, and Esc stops it (not a trip's: you're on the bus)
            if (!game.skip.trip && this.keys.tap('Escape', game.keys)) {
                game.skip = null;
                notify(game, `Skip stopped at ${dayTimeText(clockMinute(game.clock))}`);
            } else return this.drawSkip(game, game.skip);
        }
        if (this.keys.tap(params.DEV.KEY, game.keys)) {
            this.open = !this.open;
            if (!this.open && game.activePanel === 'dev') game.activePanel = null;
        }
        if (!this.open) return;
        game.activePanel = 'dev';
        const tap = k => this.keys.tap(k, game.keys), saves = listSaves();
        this.selected = Math.min(this.selected, Math.max(0, saves.length - 1));
        const chosen = saves[this.selected];
        const later = (message, act) => { notify(game, message, 2); setTimeout(act, 0); };   // between frames

        if (tap('Escape')) { this.open = false; game.activePanel = null; return; }
        if (tap('ArrowUp'))   this.selected = Math.max(0, this.selected - 1);
        if (tap('ArrowDown')) this.selected = Math.min(saves.length - 1, this.selected + 1);
        if (tap('s')) {
            const save = saveOf(game);
            later('Name the save…', () => {
                const name = freeName(askName(game, 'Name this save (blank: the game time)', '') || saveWhen(save));
                writeSave(name, save);
                notify(game, `Saved: ${name}`);
            });
        }
        if (chosen && tap('e')) later('Rename the save…', () => {
            const to = askName(game, `Rename "${chosen.name}"`, chosen.name);
            if (!to || to === chosen.name) return;
            const name = freeName(to);
            renameSave(chosen.name, name);
            notify(game, `Renamed: ${name}`);
        });
        // (a save of another version is refused before anything changes: its reason, a toast)
        if (chosen && tap('Enter')) later(`Loading ${chosen.name}…`, () => {
            try { loadInto(game, readSave(chosen.name)); notify(game, `Loaded: ${chosen.name}`); } catch (e) { notify(game, e.message, 6); }
        });
        if (chosen && tap('o')) { writeSave(chosen.name, saveOf(game)); notify(game, `Saved over: ${chosen.name}`); }
        if (chosen && tap('x')) exportSave(readSave(chosen.name), chosen.name);
        if (chosen && (tap('Delete') || tap('Backspace'))) {
            if (this.deleting === chosen.name) { deleteSave(chosen.name); notify(game, `Deleted: ${chosen.name}`); this.deleting = null; }
            else { this.deleting = chosen.name; notify(game, `Delete ${chosen.name}? Press Delete again`); }
        }
        if (tap('i')) importSave((save, name) => { writeSave(freeName(name), save); notify(game, `Imported: ${name}`); });
        const skip = to => { game.skip = { from: clockMinute(game.clock), to, done: g => `Skipped to ${dayTimeText(clockMinute(g.clock))}` }; };
        if (tap('h')) skip(nextHour(game));
        if (tap('n')) skip(nextAlarm(game));
        if (tap('g')) { const s = goToTarget(game); notify(game, s ? `At ${s.name}` : 'No target to go to'); }
        if (tap('r')) { const ti = game.systems.find(x => x instanceof TaskInteractionSystem); if (!ti.finishNow(game)) notify(game, 'No run to finish'); }
        if (tap('k')) { const kinds = notesToTarget(game); notify(game, kinds.length ? `Notes at target: ${kinds.join(', ')}` : 'No notes below target'); }

        this.draw(game, saves);
    }

    // A skip's progress, over the world going by: where it's going, where it is, a bar
    drawSkip(game, s) {
        const ctx = game.ctx, W = ctx.canvas.width, ink = PANEL_LOOKS.sheet.ink, line = TEXT_LINE + 6;
        const now = clockMinute(game.clock), done = Math.min(1, Math.max(0, (now - s.from) / Math.max(1, s.to - s.from)));
        // (90c) what the skip is, if it says (`card`: Seattle's bus), in the card under its bar
        const card = s.card ? wrapText(s.card, Math.min(420, W - 40) - 48, 'note') : [];
        const pw = Math.min(420, W - 40), ph = 4 * line + 28 + (card.length ? card.length * TEXT_LINE + 10 : 0), px = Math.floor((W - pw) / 2), py = 96;
        drawPanel(ctx, 'sheet', px, py, pw, ph);
        ctx.textAlign = 'center';
        drawText(ctx, `Skipping to ${dayTimeText(s.to)}`, px + pw / 2, py + 28, 'headingBold', ink.title);
        drawText(ctx, `now ${dayTimeText(now)}`, px + pw / 2, py + 28 + line, 'body', ink.text);
        const bx = px + 24, by = py + 28 + line + 14, bw = pw - 48, bh = 10;
        ctx.fillStyle = ink.rule; ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = ink.title; ctx.fillRect(bx, by, Math.round(bw * done), bh);
        card.forEach((l, i) => drawText(ctx, l, px + pw / 2, by + bh + 24 + i * TEXT_LINE, 'note', ink.text));
        if (!s.trip) drawText(ctx, 'Esc stop', px + pw / 2, py + ph - 14, 'note', ink.hint);
        ctx.textAlign = 'left';
    }

    draw(game, saves) {
        const ctx = game.ctx, W = ctx.canvas.width, H = ctx.canvas.height, ink = PANEL_LOOKS.sheet.ink;
        const rows = Math.max(1, saves.length), line = TEXT_LINE + 6;
        const pw = Math.min(540, W - 40), ph = Math.min(H - 40, 150 + rows * line + 8 * line);
        const px = Math.floor((W - pw) / 2), py = Math.floor((H - ph) / 2);
        drawPanel(ctx, 'sheet', px, py, pw, ph);
        let y = py + 28;
        ctx.textAlign = 'center';
        drawText(ctx, 'Dev tools', px + pw / 2, y, 'headingBold', ink.title);
        ctx.textAlign = 'left';
        y += line + 6;
        drawText(ctx, 'SAVES   S save new   I import a file   ↑↓ choose', px + 16, y, 'note', ink.dim);
        y += line;
        drawText(ctx, 'Enter load   O over   E rename   X export   Del delete', px + 16, y, 'note', ink.faint);
        y += line;
        if (!saves.length) { drawText(ctx, 'No saves yet.', px + 16, y, 'body', ink.faint); y += line; }
        saves.forEach((s, i) => {
            const at = new Date(s.savedAt), mark = i === this.selected ? '▶ ' : '  ';
            const saved = `saved ${at.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} ${at.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`;
            const label = s.name === s.when ? s.name : `${s.name}  ·  ${s.when}`;
            drawText(ctx, fitText(`${mark}${label}`, pw - 200, 'body'), px + 16, y, 'body', i === this.selected ? ink.title : ink.text);
            ctx.textAlign = 'right';
            drawText(ctx, saved, px + pw - 16, y, 'note', ink.faint);
            ctx.textAlign = 'left';
            y += line;
        });
        y += 8;
        drawText(ctx, 'CHEATS', px + 16, y, 'note', ink.dim);
        y += line;
        for (const [key, what] of [['H', 'Skip to the next hour'], ['N', `Skip to the alarm (${dayTimeText(nextAlarm(game))})`],
                                   ['G', 'Go to the target'], ['R', 'Finish the run'], ['K', 'Notes to target']]) {
            drawText(ctx, `${key}  ${what}`, px + 16, y, 'body', ink.text);
            y += line;
        }
        ctx.textAlign = 'center';
        drawText(ctx, `${params.DEV.KEY} or Esc close`, px + pw / 2, py + ph - 14, 'note', ink.hint);
        ctx.textAlign = 'left';
    }
}

// A name the player types (window.prompt: a dev tool, and it works from file://), trimmed, or ''
// when they leave it blank or cancel. The keys held as the prompt opened are let go, since the
// page misses their release while it's up
function askName(game, question, given) {
    const typed = window.prompt(question, given);
    for (const k of Object.keys(game.keys)) game.keys[k] = false;
    return (typed || '').trim();
}

// A save name not taken yet: `name`, else `name (2)`, `name (3)`…
function freeName(name) {
    const taken = new Set(listSaves().map(s => s.name));
    if (!taken.has(name)) return name;
    let n = 2;
    while (taken.has(`${name} (${n})`)) n++;
    return `${name} (${n})`;
}

// Puts the player at the nearest of the pointer's stations (nextStations, for the tracked
// container): a station of each type it lights, or for a carried one (a book), any seat. Returns
// the station, or null with nothing lit
function goToTarget(game) {
    const c = trackedOf(game), P = game.player;
    if (!c) return null;
    const at = entityCentre(P), places = [];
    for (const type of nextStations(game.world, doerOf(P), c)) {
        if ((params.CORE.STATIONS[type] || {}).carried)
            places.push(...Object.values(game.stationMap).filter(s => game.readAt.has(s.id)), ...game.readSeats);
        else places.push(...Object.values(game.stationMap).filter(s => s.type === type));
    }
    const s = places.sort((a, b) => getDistance(at, a) - getDistance(at, b))[0];
    if (!s) return null;
    P.position.x = s.x - P.drawWidth / 2;
    P.position.y = s.y - P.drawHeight / 2;
    return s;
}

// Puts the tracked container's notes at their target, made by the player: each kind of notes its
// tasks work on (work that resumes, `notes:`), where the best the player holds is below the
// target, is the player's at the target, with the marks its tasks give. Returns the kinds raised
function notesToTarget(game) {
    const c = trackedOf(game), W = game.world, who = game.player.agent.name, raised = [];
    if (!c) return raised;
    const marks = new Map();
    for (const w of c.windows) for (const t of w.tasks) for (const p of t.produces)
        if (p.item && p.resume && p.item.startsWith('notes:')) marks.set(p.item, t.quality);
    for (const [kind, q] of marks) {
        const held = W.held(who, kind);
        if (held.length && held[0].quality >= q.target) continue;
        for (const i of held) W.useUp(i);
        W.make(kind, who, q.target, { min: q.min, target: q.target }, who);
        raised.push(kind.split(':').pop());
    }
    return raised;
}
