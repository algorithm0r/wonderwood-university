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
//   pooled station's seats (the CS Lab's computers), or joins its queue. A station a post opens
//   works only while it's open (stationOpen: the lab while Sam's on, DEVPLAN item 88): closed,
//   nothing starts there, and a run going there when it closes ends, its work landing. A task
//   asked of someone (`asks`: office hours') works only while they're seeing you: E asks (an order,
//   entities/orders.js), the prompt says what you're waiting for, and its run's end uses the order
//   up; outside their hours the desk says when they are.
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

    // After a load: what the save names at a station the map no longer has is let go (the map
    // changes between saves: the lead, 12-31, after the café's table 1 went). An order asked there
    // ends with no miss to anyone, a coffee made for it poured out (endOrder), and a fault on it
    // goes; then a run under way there ends as a walk away ends it, its work so far landed
    // (finish), or, its task gone with its order, is dropped; and an NPC's chosen task there is
    // forgotten, so they choose again. The one place this is done: every use after reads a map
    // that has every station the state names
    afterLoad(game) {
        const W = game.world, gone = id => !placeOf(game, id);
        for (const o of ordersIn(W).filter(o => gone(o.kind.slice('order:'.length)))) endOrder(game, o);
        for (const f of faultsIn(W).filter(f => gone(f.holder))) W.useUp(f);
        syncCourses(game, true);
        for (const e of game.people) {
            if (e.runs) for (const rec of e.runs.list.filter(rec => gone(rec.station))) {
                const r = this.live(game, e, rec);
                if (r) this.finish(game, e, rec, r); else this.drop(game, e, rec);
            }
            if (e.npcState && e.npcState.task && gone(e.npcState.task.at)) e.npcState.task = null;
        }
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
                // the choice is a task, not a place in the list: the list re-sorts as deadlines move
                // (a coffee started takes SERVE's, and a fresh order goes above it), and the one
                // chosen, a run under way most of all, stays chosen (the tester, a197a6e)
                if (!game.stationMenu || game.stationMenu.stationId !== station.id) game.stationMenu = { stationId: station.id, choices: offers, selectedIdx: 0 };
                const menu = game.stationMenu, was = menu.choices[menu.selectedIdx], at = was ? offers.findIndex(o => o.task.id === was.task.id) : -1;
                menu.choices = offers;
                menu.selectedIdx = at >= 0 ? at : 0;
                if (tabTap) menu.selectedIdx = (menu.selectedIdx + 1) % offers.length;
                for (const d of digitTaps) if (d <= offers.length) menu.selectedIdx = d - 1;
            } else {
                game.stationMenu = null;
            }
            chosen = offers[game.stationMenu ? game.stationMenu.selectedIdx : 0];
            const core = chosen.core || game.coreStation[station.id];   // a carried task's own, else the station's
            pressed = aimed && (core.mode === 'active' ? eHeld : eTap);
            // a run starts on the press (passive: by being there), and an active one then steps
            // while E is held, so holding E past a finished run doesn't start another
            const wants = core.mode === 'passive' || (aimed && eTap), open = stationOpen(game, station, chosen.task);
            // a task asked of someone (office hours') works only while they're seeing you: E asks
            // (an order), and you wait for them (entities/orders.js)
            const asked = !chosen.task.asks || servedHere(game, P.agent.name, station);
            if (wants && open && !asked) askAt(game, P.agent.name, station, chosen.task.asksFor);
            if (wants && open && asked && !recordOf(P, chosen.task.id) && this.seatFor(game, P, station, core, chosen.task) !== 'taken') {
                const run = chosen.task.start(W, doerOf(P), core);
                if (run && chosen.container.order && chosen.task.says) notify(game, chosen.task.says, 5);   // (a help's line, yours as it starts)
                if (run) {
                    const rec = { task: chosen.task.id, container: chosen.container.id, station: station.id, core: core.id,
                                  inputs: run.inputs.map(i => i.id), work: run.work ? run.work.id : null, at: W.now };
                    sync(rec, run);
                    P.runs.list.push(rec);
                    this.cache.set(rec, { run, offer: chosen, courses: game.courses });
                }
            }
            const rec = recordOf(P, chosen.task.id);
            if (aimed) game.interactionPrompt = { offer: chosen, station, core, seat: this.seatFor(game, P, station, core, chosen.task),
                live: rec ? this.live(game, P, rec).run : null, x: groundPoint(P).x, headY: headTop(P), footY: groundPoint(P).y,
                closed: !open ? faultChip(game, station) || closedLine(game, openerOf(station.type)) : asked ? null : orderLine(game, P.agent.name, station) };
        } else {
            game.stationMenu = null;
            // a station asked at, outside its server's hours (nothing offered there): when they are;
            // not over someone to talk to (Marriott at his desk: his line points to his door)
            const at = P && !(game.interactTarget && game.interactTarget.kind === 'npc') && (this.faultAt(game, P) || this.askedAt(game, P));
            if (at) game.interactionPrompt = { offer: null, station: at.station, core: game.coreStation[at.station.id], seat: 'ok', live: null,
                x: groundPoint(P).x, headY: headTop(P), footY: groundPoint(P).y, closed: at.line };
        }

        // ── An NPC's chosen task: its run starts once it's at the station (NPCSystem's brain) ──
        for (const e of game.people) if (e.npc && e.runs && e.npcState.task) this.startChosen(game, e);

        // ── Every run: step while its mode counts the time, stop when something says to ──────
        for (const e of game.people) if (e.runs) e.workingAt = null;
        // (an asker for help is at their computer while they wait and are helped: askedHelpAt)
        for (const e of game.people) { const at = e.runs && askedHelpAt(game, e); if (at && inReach(e, at)) e.workingAt = at; }
        for (const e of game.people) if (e.runs) for (const rec of [...e.runs.list]) {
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
            // (a Debug whose bug is with the lab's server waits: its minutes don't count, bugWaits)
            const counts = core.counts({ present: present && (core.mode !== 'passive' || selected),
                                         holding: selected && (core.mode === 'active' ? held : true), started: true }) &&
                           !bugWaits(game, e.agent.name, r.run.task);
            // time past its window's end doesn't count (a frame, or a sleep, may carry the clock over it)
            const end = ended ? window.to : W.now;
            const minutes = Math.max(0, end - rec.at);
            rec.at = W.now;
            if (counts) for (const s of r.run.advance(minutes, game.dice)) this.stepped(game, r, s);
            sync(rec, r.run);
            // (91) a run done standing at someone else's seat (task.standing) isn't where you're drawn:
            // at a table reached across you stay where you sat (`satAt`: your seat at the book club,
            // its night's, while you hear Alex or Casey out), as long as it's in reach
            if (present && !r.run.task.standing) { e.workingAt = place; if (place.reach) e.satAt = place; }
            else if (present) e.workingAt = e.workingAt || (e.satAt && inReach(e, e.satAt) ? e.satAt : place);
            // letting E go on an active run lands its work so far, and the run stays, paused
            if (core.mode === 'active' && selected && !held && r.run.unlanded()) this.land(game, e, rec, r);
            // an NPC stops at the task's target where it's a stop (good enough belongs to a goal:
            // targetStops), else goes on to its max or the window's end; the player chooses (design "Stations")
            const stop = r.run.stopReasons(W, { windowEnd: window.from === undefined ? undefined : window.to,
                                                want: e === P || !targetStops(window) ? undefined : r.run.task.quality.target });
            // it ends when you walk off or choose another task there (a triggered run never), at
            // once for a submit, or at the task's max (an NPC's, its target) or the window's end:
            // its work lands, and the next run resumes it. Stopped by its window, it lands at the
            // window's end (a shift worked to its end was worked on time, whenever the frame after
            // it comes)
            const left = core.mode !== 'triggered' && (!present || !selected) || !stationOpen(game, place, r.offer.task) ||
                         (!!r.offer.task.asks && !servedHere(game, e.agent.name, place));
            if (stop.includes('window')) { const now = W.now; W.now = window.to; this.finish(game, e, rec, r); W.now = now; }
            else if (stop.includes('max') || stop.includes('wanted') || core.mode === 'submit' || left) this.finish(game, e, rec, r);
        }

        this.holdSeats(game);
    }

    // An NPC's chosen task ({ id, container, at }: NPCState.task) starts, as the player's does on
    // the press, once the NPC is in reach of the station it chose, while the task's window is open,
    // it's offered (workStatus: neither done nor locked) and nobody else works at that station: it takes one of a pooled station's seats, or joins
    // its queue (NetTask.start) and tries again each frame. Its run lands as it starts (a tap of
    // E): what's due at the start comes true then (a lecture's `taught:`, the examples' cue)
    startChosen(game, e) {
        const W = game.world, c = e.npcState.task, place = game.stationMap[c.at];
        if (!place || recordOf(e, c.id) || !inReach(e, place)) return;
        const offer = containersOf(game, e.agent.name).filter(x => x.id === c.container)
            .flatMap(x => x.offered(W.now)).find(o => o.task.id === c.id);
        if (!offer || (offer.task.at && offer.task.at !== place.id) || !stationOpen(game, place, offer.task)) return;
        if (offer.task.asks && !servedHere(game, e.agent.name, place)) return;
        // (only while it's offered as the player's would be, neither done nor locked: a run that
        // ends at once, a print, isn't started again each frame till the brain next chooses)
        const { status } = workStatus(W, doerOf(e), offer.task);
        if (status === 'complete' || status === 'locked') return;
        const core = game.coreStation[place.id];
        if (this.seatFor(game, e, place, core, offer.task) === 'taken') return;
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
        // (not at its max: the landing's "done" says it, and one toast covers less; the tester, 1-1)
        if (t.produces.some(p => p.resume) && step.quality > 0 && q >= t.quality.target && q - step.quality < t.quality.target && q < t.quality.max)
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
        // a task asked of someone: its order is used up (entities/orders.js), but a help's, which
        // ends with the help (design/lab-aide.md §2: judgeOrder)
        const place = placeOf(game, rec.station), o = r.offer.task.asks && place && orderAt(game.world, entity.agent.name, place);
        if (o && !isHelp(game, o)) endOrder(game, o);
    }

    // A station in reach that's asked at (one with a server side: the office desk), outside its
    // post's hours, and what it says then ("Office hours Tue and Thu, 2–4."): { station, line }, or null
    // A station in reach that a fault stops, with nothing for you to do at it (not on the fix):
    // its chip (faultChip), or null
    faultAt(game, entity) {
        for (const f of faultsIn(game.world)) for (const id of [f.holder, ...(faultKind(f).shows || [])]) {
            const station = game.stationMap[id], line = station && inReach(entity, station) && faultChip(game, station);
            if (line) return { station, line };
        }
        return null;
    }

    askedAt(game, entity) {
        for (const id of Object.keys(params.ORDERS.SIDE)) {
            const station = game.stationMap[id], post = station && inReach(entity, station) && orderPost(game, station);
            if (!post || presenceOf(game, keeperOf(game.world, post))) continue;
            const line = askHoursLine(game, station);
            if (line) return { station, line };
        }
        return null;
    }

    // What came of a run's landing, the player's: a hand-in, its work and how far along (`kept`
    // while it goes on), anything else it did, an attendance
    announce(game, r, out, kept = false) {
        if (!playersOwn(game, r.run.agent.id)) return;
        const { task } = r.run;
        const work = out.find(o => o.kind && task.produces.some(p => p.item === o.kind && p.resume));
        const attended = out.some(o => o.event && o.event.startsWith('attended:'));
        if (out.some(o => o.event && o.event.startsWith('submitted:'))) notify(game, `✓ Handed in: ${r.offer.container.label}`, 3.5);
        else if (work && !(task.handed && work.quality >= task.quality.max)) notify(game, `${task.label} — ${work.quality}/${work.target}${work.quality >= task.quality.max ? ', done' : kept ? ', kept' : ''}`, 3.5);
        else if (out.length && !attended && !kept && !task.handed) notify(game, `✓ ${task.label}`, 3.5);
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
    // { station, dist, offers: [{ task, window, container, core? }], taken }, or null. A task is offered
    // while its run is live, or while it's neither locked nor complete (workStatus). A carried
    // task (reading a book you hold) is offered at every seat, with its type's core Station (`core`).
    // An order's (someone waiting: entities/orders.js) comes first, so E there serves them, then a
    // fault's fix (a station with a fault on it works for nothing else: stationOpen)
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
        // a station's menu (the lead, 12-30): an order's work, then a fix, on top; then the entry
        // tracked, then the rest in the work list's order (workLists: deadline ahead, late, all
        // quarter), so E with nothing chosen starts what the list would; an ask for help right after
        // the homework it's about (a found bug's, its Debug's, first; Sam's, the first there)
        const lists = entity === game.player && entity.settings ? workLists(game) : [], tracked = lists.length ? trackedOf(game, lists) : null;
        const place = new Map(lists.map((l, i) => [l.c.id, l.c === tracked ? -1 : i]));
        const rankOf = id => place.has(id) ? place.get(id) : lists.length;
        const homeOf = new Map(containersOf(game, entity.agent.name).flatMap(c => c.windows.flatMap(w => w.tasks.map(t => [t.id, c.id]))));
        const consider = (station, all) => {
            const first = o => o.container.order ? 2 : o.task.fixes !== undefined ? 1 : 0;
            const each = oneEach(all), homework = each.filter(o => !o.task.asks && !first(o)).map(o => rankOf(o.container.id));
            const key = o => !o.task.asks ? rankOf(o.container.id)
                : homeOf.has(o.task.about) ? rankOf(homeOf.get(o.task.about)) + 0.25 : (homework.length ? Math.min(...homework) : lists.length) + 0.5;   // (a bug's before Sam's)
            const offers = each.map((o, i) => ({ o, i, k: key(o) })).sort((a, b) => first(b.o) - first(a.o) || a.k - b.k || a.i - b.i).map(x => x.o);
            if (!offers.length || !inReach(entity, station)) return;
            // (a station whose first offer is the shift's work, an order's or a fix, wins over a
            // nearer one: the jam's panel over the tray beside it, your printout there; the bar's
            // coffee over the counter's shop: interactTarget)
            const dist = getDistance(entityCentre(entity), station), work = first(offers[0]) > 0;
            if (!nearest || work !== nearest.work ? !nearest || work : dist < nearest.dist) nearest = { station, dist, offers, work };
        };
        for (const station of Object.values(game.stationMap))
            consider(station, [...(byType.get(station.type) || []).filter(o => !o.task.at || o.task.at === station.id),   // one pinned to a station there only
                               ...(game.readAt.has(station.id) ? carried : [])]);
        for (const seat of game.readSeats) consider(seat, carried);
        // (`taken`: its seat is someone else's, seatFor's verdict, so E there talks to them instead)
        if (nearest) nearest.taken = this.seatFor(game, entity, nearest.station, nearest.offers[0].core || game.coreStation[nearest.station.id], nearest.offers[0].task) === 'taken';
        return nearest;
    }

    // Whether `entity` can work at a map station now, as far as seats go: 'ok' (an open station
    // always is, but a seat someone else sits in is 'taken': sitterAt, one to a seat, the crowd's
    // read seats too; the tester and the lead, 12-28); at a pooled one, 'taken' (someone else works at this one, and another is free),
    // or where it holds no seat, 'queue' (none is free, so at any of them you join the line, or
    // someone is ahead of it in line). A task done standing (`standing`: a coffee's Bring, handed
    // over at a table whose chairs are full, its asker in one: the tester, a197a6e) needs no seat,
    // so it's always 'ok'. Read by the prompt (ProjectUISystem)
    seatFor(game, entity, station, core = game.coreStation[station.id], task = null) {
        if (task && task.standing) return 'ok';
        const who = entity.agent.name, W = game.world;
        const theirs = game.entities.some(e => e !== entity && e.position && workStation(e) === station);
        if (core.capacity === null) return sitterAt(game, station, entity) ? 'taken' : 'ok';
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
        const running = new Set(game.people.filter(e => e.runs).flatMap(e => e.runs.list.map(r => `${e.agent.name}|${r.core}`)));
        for (const e of game.people) {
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
