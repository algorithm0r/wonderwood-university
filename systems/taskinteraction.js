// TaskInteractionSystem — work at stations, on the core (design/systems-core.md, "Tasks" and
// "Stations"; DEVPLAN items 60, 61 and 65): the player's, and every NPC's. An NPC's run is the
// player's, but for what's chosen: its brain's choice (NPCState.task, NPCSystem) is the task chosen
// at its station, starting there once it's in reach (startChosen) and held while it's chosen (an
// active one as if E were held), and it stops at the task's target. Only the player's runs are
// announced (DEVPLAN item 65 (h)).
// - What a station offers: the tasks of the player's open containers (containersOf) that are open
//   now (Container.offered) and worked at its type, not locked or complete (workStatus); Tab and
//   1-9 choose among several. A carried station's tasks (a book's: params.CORE.STATIONS) are
//   offered at any seat (game.readAt, game.readSeats), each worked at its type's own core Station.
// - How it plays is the station's mode (core/station.js): active, a run starts and steps while E
//   is held; passive, the chosen task starts and steps while you're there (sitting a lecture's
//   example, or the exam's question you chose); submit, one press is one step; and
//   triggered, a press starts it and it steps on while you're away. Starting takes one of a
//   pooled station's seats (the CS Lab's computers), or joins its queue.
// - Each run steps by its station's step (TaskRun.advance, in whole game minutes of world.now),
//   and stops when the task gives no more, when its window ends, when you walk off or choose
//   another task there, or at once (a submit). Letting E go lands an active run's work so far
//   (TaskRun.land: the code, with its bugs; a read's notes), so the station's menu offers what it
//   unlocks; the run stays, paused, keeping the step under way (a step is the station's whole
//   length: a desk's 10 game minutes), and holding E again carries on. Stopping is finishing: its
//   products land (unfinished work is kept, and resumes next time), XP goes to the day's summary,
//   and a level gained is announced.
// - A run in progress is state: a plain record in its doer's Runs (saved), naming its task,
//   container, station and items by id, with its numbers. The TaskRun that steps it is only a
//   cache, rebuilt from the record whenever the courses are (a container is a definition), and
//   its numbers are written back each frame (sync). Every roll is the game's step dice
//   (game.dice: seededRng, its state saved), so a loaded game rolls what the saved one would have.
class TaskInteractionSystem {
    constructor() {
        this.keys       = new KeyEdge();
        this.prevDigits = new Set();
        this.cache      = new WeakMap();   // a run's record → { run, offer, courses }: rebuilt (live) when the courses are
    }

    update(deltaTime, game) {
        if (!game.world || !game.courses || game.paused) return;
        const W = game.world, P = game.player;

        // the dev panel, while open, has the keys (its E renames a save)
        const keys = game.activePanel === 'dev' ? {} : game.keys;
        const eTap = this.keys.tap('e', keys), eHeld = this.keys.held('e', keys);
        const tabTap = this.keys.tap('Tab', keys);
        const digits = new Set([...'123456789'].filter(d => keys[d]).map(Number));
        const digitTaps = [...digits].filter(d => !this.prevDigits.has(d));
        this.prevDigits = digits;

        game.interactionPrompt = null;
        const near = P ? this.stationsInReach(game, P) : null;
        game.interactTarget = interactTarget(game, near);

        // ── The station in reach: its menu, the prompt, and starting a run ───────────────────
        let chosen = null, pressed = false;
        if (near) {
            const { station, offers } = near;
            const aimed = !!game.interactTarget && game.interactTarget.station === station;
            if (offers.length > 1 && aimed) {
                if (!game.stationMenu || game.stationMenu.stationId !== station.id) game.stationMenu = { stationId: station.id, choices: offers, selectedIdx: 0 };
                game.stationMenu.choices = offers;
                if (game.stationMenu.selectedIdx >= offers.length) game.stationMenu.selectedIdx = 0;
                if (tabTap) game.stationMenu.selectedIdx = (game.stationMenu.selectedIdx + 1) % offers.length;
                for (const d of digitTaps) if (d <= offers.length) game.stationMenu.selectedIdx = d - 1;
            } else {
                game.stationMenu = null;
            }
            chosen = offers[game.stationMenu ? game.stationMenu.selectedIdx : 0];
            const core = chosen.core || game.coreStation[station.id];   // a carried task's own, else the station's
            pressed = aimed && (core.mode === 'active' ? eHeld : eTap);
            // a run starts on the press (passive: by being there), and an active one then steps
            // while E is held, so holding E past a finished run doesn't start another
            const wants = core.mode === 'passive' || (aimed && eTap);
            if (wants && !recordOf(P, chosen.task.id) && this.seatFor(game, P, station, core) !== 'taken') {
                const run = chosen.task.start(W, doerOf(P), core);
                if (run) {
                    const rec = { task: chosen.task.id, container: chosen.container.id, station: station.id, core: core.id,
                                  inputs: run.inputs.map(i => i.id), work: run.work ? run.work.id : null, at: W.now };
                    sync(rec, run);
                    P.runs.list.push(rec);
                    this.cache.set(rec, { run, offer: chosen, courses: game.courses });
                }
            }
            const rec = recordOf(P, chosen.task.id);
            if (aimed) game.interactionPrompt = { offer: chosen, station, core, seat: this.seatFor(game, P, station, core),
                live: rec ? this.live(game, P, rec).run : null, x: groundPoint(P).x, headY: headTop(P) };
        } else {
            game.stationMenu = null;
        }

        // ── An NPC's chosen task: its run starts once it's at the station (NPCSystem's brain) ──
        for (const e of game.entities) if (e.npc && e.runs && e.npcState.task) this.startChosen(game, e);

        // ── Every run: step while its mode counts the time, stop when something says to ──────
        for (const e of game.entities) if (e.runs) e.workingAt = null;
        for (const e of game.entities) if (e.runs) for (const rec of [...e.runs.list]) {
            const r = this.live(game, e, rec);
            if (!r) { this.drop(game, e, rec); continue; }     // its task is gone (its container closed)
            const core = r.run.station, place = placeOf(game, rec.station), present = inReach(e, place);
            const window = r.offer.window, ended = window.from !== undefined && W.now >= window.to;
            // the chosen one: chosen at the station now (an NPC's, by its brain: NPCState.task), or,
            // its window just ended (so it's offered no more), the one that was chosen up to its end
            // (another chosen would have ended it)
            const chosenNow = e === P ? near && near.station === place && chosen && chosen.task.id === rec.task
                                      : !!e.npcState && !!e.npcState.task && e.npcState.task.id === rec.task;
            const selected = ended ? present : chosenNow;
            // a passive station works the task chosen there (an exam's question), an active one
            // while E is held on it (an NPC holds it while it's chosen); a triggered one runs on
            // regardless
            const held = e === P ? pressed : true;
            const counts = core.counts({ present: present && (core.mode !== 'passive' || selected),
                                         holding: selected && (core.mode === 'active' ? held : true), started: true });
            // time past its window's end doesn't count (a frame, or a sleep, may carry the clock over it)
            const end = ended ? window.to : W.now;
            const minutes = Math.max(0, end - rec.at);
            rec.at = W.now;
            if (counts) for (const s of r.run.advance(minutes, game.dice)) this.stepped(game, r, s);
            sync(rec, r.run);
            if (present) e.workingAt = place;
            // letting E go on an active run lands its work so far, and the run stays, paused
            if (core.mode === 'active' && selected && !held && r.run.unlanded()) this.land(game, e, rec, r);
            // an NPC stops at the task's target (good enough: the doer chooses, design "Stations")
            const stop = r.run.stopReasons(W, { windowEnd: window.from === undefined ? undefined : window.to,
                                                want: e === P ? undefined : r.run.task.quality.target });
            // it ends when you walk off or choose another task there (a triggered run never), at
            // once for a submit, or at the task's max (an NPC's, its target) or the window's end:
            // its work lands, and the next run resumes it. Stopped by its window, it lands at the
            // window's end (a shift worked to its end was worked on time, whenever the frame after
            // it comes)
            const left = core.mode !== 'triggered' && (!present || !selected);
            if (stop.includes('window')) { const now = W.now; W.now = window.to; this.finish(game, e, rec, r); W.now = now; }
            else if (stop.includes('max') || stop.includes('wanted') || core.mode === 'submit' || left) this.finish(game, e, rec, r);
        }

        this.holdSeats(game);
    }

    // An NPC's chosen task ({ id, container, at }: NPCState.task) starts, as the player's does on
    // the press, once the NPC is in reach of the station it chose, while the task's window is open
    // and nobody else works at that station: it takes one of a pooled station's seats, or joins
    // its queue (NetTask.start) and tries again each frame. Its run lands as it starts (a tap of
    // E): what's due at the start comes true then (a lecture's `taught:`, the examples' cue)
    startChosen(game, e) {
        const W = game.world, c = e.npcState.task, place = game.stationMap[c.at];
        if (!place || recordOf(e, c.id) || !inReach(e, place)) return;
        const offer = containersOf(game, e.agent.name).filter(x => x.id === c.container)
            .flatMap(x => x.offered(W.now)).find(o => o.task.id === c.id);
        if (!offer || (offer.task.at && offer.task.at !== place.id)) return;
        const core = game.coreStation[place.id];
        if (this.seatFor(game, e, place, core) === 'taken') return;
        const run = offer.task.start(W, doerOf(e), core);
        if (!run) return;
        const rec = { task: offer.task.id, container: offer.container.id, station: place.id, core: core.id,
                      inputs: run.inputs.map(i => i.id), work: run.work ? run.work.id : null, at: W.now };
        sync(rec, run);
        e.runs.list.push(rec);
        const r = { run, offer, courses: game.courses };
        this.cache.set(rec, r);
        this.land(game, e, rec, r);
    }

    // A run's TaskRun and offer, from the cache while the courses it was built from are current,
    // else rebuilt from its record (its task found by id in its container, its items by id): null
    // when its task is no longer offered anywhere (its container closed)
    live(game, entity, rec) {
        const hit = this.cache.get(rec);
        if (hit && hit.courses === game.courses) return hit;
        const container = containersOf(game, entity.agent.name).find(c => c.id === rec.container);
        const window = container && container.windows.find(w => w.tasks.some(t => t.id === rec.task));
        if (!window) return null;
        const task = window.tasks.find(t => t.id === rec.task), W = game.world, item = id => W.items.find(i => i.id === id);
        const core = game.carriedStation[rec.core] || Object.values(game.coreStation).find(c => c.id === rec.core);
        const run = new TaskRun(task, doerOf(entity), rec.inputs.map(item).filter(Boolean), core, rec.quality, rec.elapsed);
        Object.assign(run, { steps: rec.steps, hits: rec.hits, xp: rec.xp, shift: rec.shift, work: rec.work === null ? null : item(rec.work) || null,
                             landed: rec.landed || run.landed });
        const offer = { task, window, container, ...(game.carriedStation[rec.core] ? { core } : {}) };
        const r = { run, offer, courses: game.courses };
        this.cache.set(rec, r);
        return r;
    }

    // A step's XP to the day's summary, and a chunk crossed announced with the new points: the
    // player's (an NPC's XP is its own, TaskRun.step)
    stepped(game, r, step) {
        if (!playersOwn(game, r.run.agent.id)) return;
        const t = r.run.task, q = r.run.quality;
        if (t.produces.some(p => p.resume) && step.quality > 0 && q >= t.quality.target && q - step.quality < t.quality.target)
            notify(game, `${t.label}: ${q}/${t.quality.target}, good enough${q < t.quality.max ? ` (more counts, up to ${t.quality.max})` : ''}`, 3.5);
        const skill = r.run.task.skill;
        if (!skill || !step.xp) return;
        if (game.dayStats) game.dayStats.skillsGained[skill] = (game.dayStats.skillsGained[skill] || 0) + step.xp;
        const xp = r.run.agent.xp[skill], chunkOf = x => Math.floor(pointsOf(x) / params.CORE.CHUNK);
        if (chunkOf(xp) > chunkOf(xp - step.xp)) notify(game, `${skillLabel(skill)} — ${pointsOf(xp)}`, 3.5);
    }

    // Lands a run's work so far (letting E go): it stays, paused, and what landed is announced
    land(game, entity, rec, r) {
        const out = r.run.land(game.world, game.dice);
        sync(rec, r.run);
        this.announce(game, r, out, true);
    }

    // Ends a run: its record goes, its products land, and what came of it is announced
    finish(game, entity, rec, r) {
        entity.runs.list = entity.runs.list.filter(x => x !== rec);
        this.announce(game, r, r.run.finish(game.world, game.dice));
    }

    // What came of a run's landing, the player's: a hand-in, its work and how far along (`kept`
    // while it goes on), anything else it did, an attendance
    announce(game, r, out, kept = false) {
        if (!playersOwn(game, r.run.agent.id)) return;
        const { task } = r.run;
        const work = out.find(o => o.kind && task.produces.some(p => p.item === o.kind && p.resume));
        const attended = out.some(o => o.event && o.event.startsWith('attended:'));
        if (out.some(o => o.event && o.event.startsWith('submitted:'))) notify(game, `✓ Handed in: ${r.offer.container.label}`, 3.5);
        else if (work) notify(game, `${task.label} — ${work.quality}/${work.target}${work.quality >= task.quality.max ? ', done' : kept ? ', kept' : ''}`, 3.5);
        else if (out.length && !attended && !kept) notify(game, `✓ ${task.label}`, 3.5);
        if (attended) notify(game, `Attended ${courseCode(r.offer.container.label)}`, 3.5);
    }

    // Finishes the player's run now (the dev panel's cheat): the prompt's run, else their first. It
    // takes its steps one after another to its max, with the game's dice, as play would, only no
    // time passes; then it finishes as any run does. False with no run
    finishNow(game) {
        const P = game.player, prompt = game.interactionPrompt;
        const rec = (prompt && recordOf(P, prompt.offer.task.id)) || P.runs.list[0];
        const r = rec && this.live(game, P, rec);
        if (!r) return false;
        for (let n = 0; n < 1000 && r.run.quality < r.run.task.quality.max; n++) this.stepped(game, r, r.run.step(game.dice()));
        sync(rec, r.run);
        this.finish(game, P, rec, r);
        return true;
    }

    // Ends an entity's runs on the containers `test` passes, as walking off would: their work so far
    // lands (a member leaving the study group mid-session: leaveGroup, before the session goes)
    finishWhere(game, entity, test) {
        const all = containersOf(game, entity.agent.name);
        for (const rec of [...entity.runs.list]) {
            const c = all.find(x => x.id === rec.container), r = c && test(c) && this.live(game, entity, rec);
            if (r) this.finish(game, entity, rec, r);
        }
    }

    // A run whose task can't be found: its record goes, and its seat (if any) goes back
    drop(game, entity, rec) {
        entity.runs.list = entity.runs.list.filter(x => x !== rec);
        const core = game.carriedStation[rec.core] || Object.values(game.coreStation).find(c => c.id === rec.core);
        if (core) core.release(game.world, entity.agent.name);
    }

    // The nearest station or seat in an entity's reach with something to offer it, and what:
    // { station, dist, offers: [{ task, window, container, core? }] }, or null. A task is offered
    // while its run is live, or while it's neither locked nor complete (workStatus). A carried
    // task (reading a book you hold) is offered at every seat, with its type's core Station (`core`)
    stationsInReach(game, entity) {
        const W = game.world, doer = doerOf(entity), byType = new Map();
        for (const c of containersOf(game, entity.agent.name)) for (const o of c.offered(W.now)) {
            const live = !!recordOf(entity, o.task.id);
            const { status } = workStatus(W, doer, o.task);
            if (!live && (status === 'locked' || status === 'complete')) continue;
            if (!byType.has(o.task.station)) byType.set(o.task.station, []);
            byType.get(o.task.station).push(o);
        }
        const carried = Object.keys(game.carriedStation).flatMap(type => (byType.get(type) || []).map(o => ({ ...o, core: game.carriedStation[type] })));
        let nearest = null;
        // tasks of one label at one place are one choice, as in the work list (a chapter read from a
        // library book or your own textbook): the one with a live run, else the first
        const oneEach = offers => offers.filter((o, i) => {
            const same = offers.filter(x => x.task.label === o.task.label);
            return o === (same.find(x => recordOf(entity, x.task.id)) || same[0]);
        });
        const consider = (station, all) => {
            const offers = oneEach(all);
            if (!offers.length || !inReach(entity, station)) return;
            const dist = getDistance(entityCentre(entity), station);
            if (!nearest || dist < nearest.dist) nearest = { station, dist, offers };
        };
        for (const station of Object.values(game.stationMap))
            consider(station, [...(byType.get(station.type) || []).filter(o => !o.task.at || o.task.at === station.id),   // one pinned to a station there only
                               ...(game.readAt.has(station.id) ? carried : [])]);
        for (const seat of game.readSeats) consider(seat, carried);
        return nearest;
    }

    // Whether `entity` can work at a map station now, as far as seats go: 'ok' (an open station
    // always is); at a pooled one, 'taken' (someone else works at this one, and another is free),
    // or where it holds no seat, 'queue' (none is free, so at any of them you join the line, or
    // someone is ahead of it in line). Read by the prompt (ProjectUISystem)
    seatFor(game, entity, station, core = game.coreStation[station.id]) {
        const who = entity.agent.name, W = game.world;
        if (core.capacity === null) return 'ok';
        const theirs = game.entities.some(e => e !== entity && e.position && workStation(e) === station);
        if (theirs && (core.free(W) || core.holds(W, who))) return 'taken';
        if (core.holds(W, who)) return 'ok';
        const queue = core.queue(W);
        return core.free(W) && (!queue.length || queue[0] === who) ? 'ok' : 'queue';
    }

    // Who holds the pooled stations' seats (core/station.js), each frame: anyone, through a run
    // there (NetTask.start takes it, TaskRun.finish gives it back). Waiting, the player keeps
    // their place in the queue while in reach of one of the pool's stations, and an NPC while its
    // chosen task is at one; otherwise, with no run there, it leaves the queue
    holdSeats(game) {
        const pools = new Set(Object.values(game.coreStation).filter(c => c.capacity !== null));
        const running = new Set(game.entities.filter(e => e.runs).flatMap(e => e.runs.list.map(r => `${e.agent.name}|${r.core}`)));
        for (const e of game.entities) {
            if (!e.agent || !e.position) continue;
            const who = e.agent.name, chosen = e.npc && e.npcState.task;
            for (const core of pools) {
                const waits = e.npc ? !!chosen && game.coreStation[chosen.at] === core
                                    : Object.values(game.stationMap).some(s => game.coreStation[s.id] === core && inReach(e, s));
                if (!waits && !running.has(`${who}|${core.id}`)) core.release(game.world, who);
            }
        }
    }

}

// An agent's run of a task (by id) in progress: its record in their Runs, or undefined
const recordOf = (entity, taskId) => entity.runs && entity.runs.list.find(r => r.task === taskId);

// A run's numbers, from its TaskRun into its record (the record is the state; the TaskRun a cache)
function sync(rec, run) {
    Object.assign(rec, { quality: run.quality, elapsed: run.elapsed, steps: run.steps, hits: run.hits, xp: run.xp, shift: run.shift,
                         work: run.work ? run.work.id : null, landed: run.landed });
}

// A place work is done at, by id: a map station, or a seat of its own (game.readSeats)
const placeOf = (game, id) => game.stationMap[id] || game.readSeats.find(s => s.id === id);
