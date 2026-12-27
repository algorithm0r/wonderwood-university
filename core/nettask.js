// NetTask — a task of the systems core (design/systems-core.md, "Tasks"): a transition of the net,
// state → task → state. It has:
// - a label, for the player, and an id;
// - a station type, where it happens;
// - the skill it works and learns (none for a hand-in), and a whole-number difficulty in points;
// - its own step, in minutes, if it names one (a question's), else its station's (TaskRun.advance);
// - quality marks: `min` (what its products need before they count for the tasks after it),
//   `target` (the A grade) and `max` (the most a run of it gains);
// - needs, each a state test (WorldState.holds) that's `required` (by default) or optional, and
//   for an item `used` up when the task starts, or kept (by default). A met optional item need is
//   an input: its quality shifts the gap (TaskRun);
// - produces: items ({ item: kind, quality: 'run' | a number, maker, resume }, to the doer),
//   handings-on ({ give: kind, to }: the doer's best item of that kind goes to `to`, a
//   submission), takings ({ take: kind, from, mine }: the best one `from` holds, if `mine` one
//   the doer made, comes to the doer: a book off the shelf, your printout from the tray), a
//   course's own effects ({ effect(world, run, rng, piece) }: queueing a print job, finding bugs
//   for the hits gained since the last landing; `whole`, one that stands for the run, drawing
//   bugs on its quality, taken back and run again at each landing), events ({ event: key }),
//   favor ({ favor: { of, by } }: `of`'s favor toward the doer) and, by the step, XP. Products
//   land as a run goes (TaskRun.land: letting E go) and when it finishes: the run's own work
//   always, the rest once the run reached `min`. An item that `resume`s is work in progress:
//   a new run takes up the doer's own unfinished one (else one of its kind the doer holds that
//   someone else began) and carries on from its quality and the part-step it was stopped in.
// Several tasks may produce the same state, and any of them satisfies a need for it.
class NetTask {
    constructor({ id, label, station, skill = null, difficulty, quality, needs = [], produces = [], step = null }) {
        this.id         = id;
        this.label      = label || id;
        this.station    = station;
        this.skill      = skill;
        this.difficulty = whole(difficulty, `${id} difficulty`);
        const { min, target, max } = quality;
        this.quality    = { min: whole(min, `${id} min`), target: whole(target, `${id} target`), max: whole(max, `${id} max`) };
        if (!(min <= target && target <= max)) throw new Error(`${id}: its marks must run min ≤ target ≤ max`);
        this.needs      = needs.map(n => ({ required: true, used: false, ...n }));
        this.produces   = produces;
        if (step !== null) this.step = whole(step, `${id} step`);
    }

    // The required needs `agent` doesn't meet (empty: it can start)
    missing(world, agent) {
        return this.needs.filter(n => n.required && !world.holds(n, agent.id, agent.xp));
    }

    // The optional inputs `agent` would work with now: for each optional item need, the first of
    // that kind they hold (none, if they hold none). A run takes them at its start (start), and the
    // zone tag reads them (skillFor)
    inputsFor(world, agent) {
        return this.needs.filter(n => n.item && !n.required).map(n => world.held(agent.id, n.item)[0]).filter(Boolean);
    }

    // The unfinished work this task resumes, if any: the doer's own (the best of it), else the best
    // of its kind the doer holds that someone else began (a used book's margin notes, notes from
    // office hours), which the run carries on as the doer's own
    resumes(world, agent) {
        const p = this.produces.find(p => p.item && p.resume);
        if (!p) return null;
        const held = world.held(agent.id, p.item);
        return held.filter(i => i.maker === agent.id)[0] || held[0] || null;
    }

    // Starts a run for `agent` at `station` (one of this task's station type; none, headless), if it
    // can: it takes one of the station's seats, its used-up inputs are taken out of the world now,
    // its optional inputs are held for the run, and work it resumes is carried on from (it stays in
    // the world, as it was, until the run finishes and replaces it: TaskRun.finish). Otherwise
    // null: missing() says what's lacking, or the station had no seat free and the agent is in its
    // queue
    start(world, agent, station = null) {
        if (station && station.type !== this.station) throw new Error(`${this.id} is worked at a ${this.station}, not a ${station.type}`);
        if (this.missing(world, agent).length) return null;
        if (station && !station.take(world, agent.id)) return null;
        const inputs = this.inputsFor(world, agent);
        for (const n of this.needs) {
            const item = n.item && n.used && world.held(agent.id, n.item)[0];
            if (item) world.useUp(item);
        }
        const work = this.resumes(world, agent);
        const run = new TaskRun(this, agent, inputs, station, work ? work.quality : 0, work && work.elapsed || 0);
        run.work = work;
        return run;
    }
}
