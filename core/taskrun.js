// TaskRun — one agent's run at a NetTask (design/systems-core.md, "Rate" and "Learning"), from its
// start to when the agent stops. Each step:
// - s is the agent's points in the task's skill, plus a chunk (params.CORE.CHUNK) for each optional
//   input at or above its own target (none below it);
// - the step gains stepQuality(s, d) quality, up to the task's max;
// - and the agent learns: XP (hundredths of a point) = the quality gained × tentXp(s − d), whole.
//   A task with no skill (a hand-in) works at s = 0 and teaches nothing.
// So time isn't a property of the task: it falls out of who does it. The step's length is the
// task's own if it names one (a question's), else its station's (advance); the station owns the
// seat it holds; the doer chooses when to stop
// (stopReasons). land() lands what it has done so far and keeps it going; finish() lands it and
// gives the seat back. A run that resumes the doer's unfinished work (NetTask.start) begins at
// that work's quality and its part-step (the minutes toward the next step it was stopped in), so
// no stop loses work done.
class TaskRun {
    constructor(task, agent, inputs, station = null, from = 0, elapsed = 0) {
        this.task    = task;
        this.agent   = agent;          // { id, xp: { skill: XP } }
        this.inputs  = inputs;         // the optional items it works with (kept, or already used up)
        this.station = station;        // where it's worked, holding one of its seats; null headless
        this.shift   = inputShift(inputs);
        this.quality = whole(from, 'resumed quality');
        this.steps   = 0;
        this.hits    = 0;              // steps that gained quality (a test step that finds a bug)
        this.xp      = 0;              // learned over the run
        this.elapsed = whole(elapsed, 'resumed minutes');   // game minutes worked toward the next step (advance)
        this.done    = false;          // finished: its products landed and its seat given back
        this.work    = null;           // the work it resumes (NetTask.start), in the world until a landing replaces it
        this.landed  = { quality: this.quality, hits: 0, once: false, items: {}, at: [this.quality, 0] };   // what it last landed (land)
    }

    // Works `minutes` of game time that count under the station's mode (Station.counts), taking a
    // step each time a whole step's length is worked (the task's own, else the station's); a step
    // of no length (a submit) is one step, taken at once. Returns the steps taken
    advance(minutes, rng) {
        const length = this.stepLength(), taken = [];
        if (length === 0) return this.steps ? taken : [this.step(rng())];
        this.elapsed += whole(minutes, 'minutes');
        while (this.elapsed >= length) { this.elapsed -= length; taken.push(this.step(rng())); }
        return taken;
    }

    // What says to stop now (the doer chooses; design "Stations"): 'max' (the task gives no more),
    // 'wanted' (the quality the doer wanted, if given), 'window' (its window ended, if given),
    // 'queue' (someone waits for this station's seat)
    stopReasons(world, { want, windowEnd } = {}) {
        const why = [];
        if (this.quality >= this.task.quality.max) why.push('max');
        if (want !== undefined && this.quality >= want) why.push('wanted');
        if (windowEnd !== undefined && world.now >= windowEnd) why.push('window');
        if (this.station && this.station.queue(world).length) why.push('queue');
        return why;
    }

    // A step's length in minutes: the task's own, else its station's
    stepLength() {
        return this.task.step !== undefined ? this.task.step : this.station.step;
    }

    // The skill it works at now, in points: the agent's plus its inputs' shift
    skill() {
        return (this.task.skill ? pointsOf(this.agent.xp[this.task.skill] || 0) : 0) + this.shift;
    }

    // One step: the quality gained and the XP learned ({ quality, xp, gap }), `roll` from seededRng
    step(roll) {
        const t = this.task, s = this.skill(), g = s - t.difficulty;
        const quality = Math.min(whole(stepQuality(s, t.difficulty, roll), 'step quality'), t.quality.max - this.quality);
        const xp = t.skill ? whole(quality * tentXp(g), 'step xp') : 0;
        this.quality += quality;
        this.steps   += 1;
        if (quality > 0) this.hits += 1;
        this.xp      += xp;
        if (t.skill) this.agent.xp[t.skill] = (this.agent.xp[t.skill] || 0) + xp;
        return { quality, xp, gap: g };
    }

    // Ends the run: its seat goes back to the station, and its last landing (land) is made and
    // returned
    finish(world, rng = null) {
        if (this.done) return [];
        this.done = true;
        if (this.station) this.station.release(world, this.agent.id);
        return this.land(world, rng);
    }

    // Whether it has done anything since it last landed (its quality or hits moved)
    unlanded() {
        return this.quality !== this.landed.at[0] || this.hits !== this.landed.at[1];
    }

    // Lands what the run has done so far and keeps it going (letting E go: the work is there to
    // use, and the station offers what it unlocks), returning what landed. Landing as often as
    // you like lands what one landing at the end would; finish() is the last one.
    // - The work itself (an item of 'run' quality, with the task's marks, carrying the part-step
    //   it's in as `elapsed`) lands once there's any (a run that did nothing, resuming nothing,
    //   leaves nothing), in place of the work it resumed or last landed, so unfinished work is
    //   kept, though below its min it satisfies no need (WorldState.holds).
    // - Everything else comes true only once the run reached the task's min, and once: an item of
    //   a fixed quality (the maker's own: a professor's teaching in a handout), items handed on,
    //   items taken from where they're held, events, favor changes. A course's own effects (rng
    //   for those that draw) get the piece done since the last landing (`piece`: the quality and
    //   hits gained: a test's found bugs, the notes a practice question adds); one that stands
    //   for the whole run (`whole`: the write's bugs, drawn on its quality) has what it made at
    //   the last landing taken back and is run again, if the quality moved.
    // `landed` is plain data (in the run's record): the quality and hits last landed for, whether
    // the once-only products have, and the items the work and the whole effects last made
    land(world, rng = null) {
        const t = this.task, who = this.agent.id, out = [], L = this.landed;
        const reached = this.quality >= t.quality.min;
        const piece = { quality: this.quality - L.quality, hits: this.hits - L.hits }, moved = piece.quality > 0 || piece.hits > 0;
        const byId = id => world.items.find(i => i.id === id && world.items.includes(i));
        L.at = [this.quality, this.hits];
        t.produces.forEach((p, n) => {
            if (p.item && (p.quality === undefined || p.quality === 'run')) {
                if (!(this.quality > 0 || this.elapsed > 0)) return;      // no work, nothing kept
                const last = L.items[n] !== undefined ? byId(L.items[n]) : this.work && this.work.kind === p.item && world.items.includes(this.work) ? this.work : null;
                if (last && L.items[n] !== undefined && last.quality === this.quality && last.elapsed === this.elapsed) { out.push(last); return; }
                if (last) world.useUp(last);
                const made = world.make(p.item, who, this.quality, t.quality, p.maker || who, { elapsed: this.elapsed });
                L.items[n] = made.id;
                if (p.resume) this.work = made;
                out.push(made);
            } else if (!reached) {
                return;
            } else if (p.effect && p.whole) {
                if (!(piece.quality > 0)) return;
                for (const id of L.items[n] || []) { const i = byId(id); if (i) world.useUp(i); }
                const made = p.effect(world, this, rng, piece) || [];
                L.items[n] = made.filter(i => i && i.id !== undefined).map(i => i.id);
                out.push(...made);
            } else if (p.effect) {
                if (L.once && !moved) return;
                out.push(...(p.effect(world, this, rng, piece) || []));
            } else if (L.once) {
                return;
            } else if (p.item) {
                out.push(world.make(p.item, who, p.quality, { min: 0, target: p.quality }, p.maker || who));
            } else if (p.give) {
                const item = world.held(who, p.give)[0];
                if (item) { world.give(item, p.to); out.push({ give: item, to: p.to }); }
            } else if (p.take) {
                const item = world.held(p.from, p.take).filter(i => !p.mine || i.maker === who)[0];
                if (item) { world.give(item, who); out.push({ take: item, from: p.from }); }
            } else if (p.event) {
                world.happen(who, p.event);
                out.push({ event: p.event });
            } else if (p.favor) {
                world.shiftFavor(p.favor.of, who, p.favor.by);
                out.push({ favor: p.favor });
            }
        });
        if (reached) Object.assign(L, { quality: this.quality, hits: this.hits, once: true });
        return out;
    }
}
