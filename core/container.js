// Container — the one container type of the systems core (design/systems-core.md, "Containers"):
// goal states, the windows they're due in, child containers, and stakeholders. "Commitment" and
// "project" only describe the windows: a commitment's goals fall due in fixed windows (attended
// Monday 9:00–9:50), a project's by one deadline (the essay submitted). Containers nest both ways
// (a course spawns homework projects; a research project holds a weekly meeting).
// Each window also holds the tasks that reach its goals: a commitment's are open only inside its
// window, a project's until it closes (offered). A window may carry more (a `kind` for the
// calendar). A goal is a state test for its holder: { event: key }, or { item: kind } with `holder` (who
// must hold it; the container's holder by default) and `maker` (whose it must be, if anyone's).
// When it closes (its period ends, or it's submitted) it closes its open children first, then
// scores itself: each goal ON_TIME, LATE or MISSED (params.CORE.JUDGE), and an item goal also by
// its quality against its maker task's marks (TARGET, MIN or BELOW). A goal not reached but met in
// part (its `partly`, a goal of its own: some of a shift worked) scores LATE. Each stakeholder's favor
// toward the holder moves by that score × the stakeholder's weight. Whole numbers throughout.
// A container is a definition: it holds no fact, so it can be rebuilt from code and the world at
// any time (design/systems-core.md, "Game state, and saving it"). Its judgement is an item, a
// grade (`grade:<id>`, its quality the score) held by its holder: a transcript is those items.
class Container {
    constructor({ id, label, holder, windows, deadline, goals = [], tasks = [], stakeholders = [], children = [] }) {
        this.id       = id;
        this.label    = label || id;
        this.holder   = holder;
        // a project is one window, open from the start, closing at its deadline
        this.windows  = (windows || [{ to: deadline, goals, tasks }]).map(w => ({ tasks: [], ...w,
            from: w.from === undefined ? undefined : whole(w.from, `${id} window from`),
            to: whole(w.to, `${id} window to`) }));
        this.stakeholders = stakeholders.map(s => ({ agent: s.agent, weight: whole(s.weight, `${id} weight`) }));
        this.children = [...children];
    }

    // Its grade's kind, and whether it's closed (its holder holds its grade)
    get grade() { return `grade:${this.id}`; }
    closedIn(world) { return world.held(this.holder, this.grade).length > 0; }

    // Nests a child container (a course's homework, a project's weekly meeting)
    add(child) { this.children.push(child); return child; }

    // The tasks open at `now`, each with its window: a commitment's inside their window, a
    // project's until it closes (a closed one is left out by whoever lists it: containersOf)
    offered(now) {
        return this.windows.flatMap(w => w.from === undefined || (now >= w.from && now < w.to)
            ? w.tasks.map(task => ({ task, window: w, container: this })) : []);
    }

    // When a goal came true and, for an item goal, the item that meets it: { at, item } or null
    // An item goal may ask `atLeast` a quality (notes good enough), or that the holder have none
    // (`absent`: the book given back)
    reached(world, goal) {
        if (goal.event) {
            const at = world.happened(this.holder, goal.event);
            return at === undefined ? null : { at };
        }
        const holder = goal.holder || this.holder;
        const items = world.held(holder, goal.item).filter(i => (!goal.maker || i.maker === goal.maker) &&
                                                              (goal.atLeast === undefined || i.quality >= goal.atLeast));
        if (goal.absent) return items.length ? null : { at: world.now };
        return items[0] ? { at: items[0].since, item: items[0] } : null;
    }

    // Whether it's done: it has goals, and every one is reached now (a container with none is
    // never done; it ends only by closing)
    met(world) {
        const goals = this.windows.flatMap(w => w.goals);
        return goals.length > 0 && goals.every(g => this.reached(world, g));
    }

    // Its judgement now, changing nothing: each goal's score, and their sum ({ score, goals })
    judgement(world) {
        const J = params.CORE.JUDGE, goals = [];
        let score = 0;
        for (const w of this.windows) for (const goal of w.goals) {
            const r = this.reached(world, goal), part = !r && goal.partly && this.reached(world, goal.partly);
            let s = !r ? (part ? J.LATE : J.MISSED) : r.at <= w.to ? J.ON_TIME : J.LATE;
            if (r && r.item) s += r.item.quality >= r.item.target ? J.TARGET : r.item.quality >= r.item.min ? J.MIN : J.BELOW;
            goals.push({ goal, reached: r, score: s });
            score += s;
        }
        return { score: whole(score, `${this.id} score`), goals };
    }

    // Closes it (and first its open children), once: moves each stakeholder's favor by its
    // judgement's score × their weight, and its holder gets its grade. Returns the judgement, or
    // null if it was closed already
    close(world) {
        if (this.closedIn(world)) return null;
        for (const child of this.children) child.close(world);
        const judged = this.judgement(world);
        for (const { agent, weight } of this.stakeholders) world.shiftFavor(agent, this.holder, judged.score * weight);
        world.make(this.grade, this.holder, judged.score, { min: 0, target: 0 }, this.holder);
        return judged;
    }
}
