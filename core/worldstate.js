// WorldState — the states of the systems core (design/systems-core.md, "States"): the facts a
// task needs and produces, and a container's goal states are made of. Three kinds:
// - items: held by someone, given or used up, each with a quality set by whoever made it, and the
//   marks of the task that made it ({ min, target }, for judging it when a container closes);
// - connections: one agent's favor toward another, graded, moving up and down;
// - events: permanent once true, for an agent, with the time they came true.
// States don't test the clock; `now` (game minutes) only stamps what happens. Every number is
// whole. Agents are named by id; an agent's own numbers (its skills' XP) live on the agent.
// The world's items by kind, and its events by what they start with, each kept with the list it was
// read from (never saved, and read again when that list changes: items only ever join the end of
// theirs or leave a new one, events only ever join), so a lookup needn't walk a whole quarter's
// items or events again
const ITEMS_BY_KIND = new WeakMap(), EVENTS_FOUND = new WeakMap();
function itemsOfKind(items, kind) {
    let m = ITEMS_BY_KIND.get(items);
    if (!m || m.n > items.length) ITEMS_BY_KIND.set(items, m = { n: 0, by: new Map() });
    for (; m.n < items.length; m.n++) { const i = items[m.n], l = m.by.get(i.kind); if (l) l.push(i); else m.by.set(i.kind, [i]); }
    return m.by.get(kind) || [];
}
function eventsFound(events, what, find) {
    let m = EVENTS_FOUND.get(events);
    if (!m || m.n !== events.size) EVENTS_FOUND.set(events, m = { n: events.size, found: new Map() });
    if (!m.found.has(what)) m.found.set(what, find());
    return m.found.get(what);
}

class WorldState {
    constructor() {
        this.items  = [];          // { id, kind, holder, quality, min, target, maker, since }
        this.favor  = new Map();   // 'from>to' → favor of `from` toward `to`
        this.events = new Map();   // 'agent|key' → the time it came true
        this.now    = 0;           // game minutes
        this.nextId = 1;
    }

    // A new item of `kind` held by `holder`: its quality, the marks of the task that made it
    // ({ min, target }), its maker, and any whole facts it carries
    make(kind, holder, quality, marks = { min: 0, target: 0 }, maker = holder, extra = {}) {
        const item = { id: this.nextId++, kind, holder, quality: whole(quality, `${kind} quality`),
                       min: whole(marks.min, `${kind} min`), target: whole(marks.target, `${kind} target`),
                       maker, since: whole(this.now, 'now') };
        for (const [k, v] of Object.entries(extra)) item[k] = whole(v, `${kind} ${k}`);   // whole facts it carries (a printout's bugs)
        this.items.push(item);
        return item;
    }

    // Hands an item to another agent
    give(item, to) {
        item.holder = to;
        item.since  = this.now;
    }

    // Takes an item out of the world (paper fed to the printer, a meal eaten)
    useUp(item) {
        this.items = this.items.filter(i => i !== item);
    }

    // The items of `kind` an agent holds, best first
    held(agent, kind) {
        return itemsOfKind(this.items, kind).filter(i => i.holder === agent)
                                            .sort((a, b) => b.quality - a.quality);
    }

    // `from`'s favor toward `to` (0 if they've no history), and moving it, within ±FAVOR_BOUND
    // (params.CORE: the ceiling, design/friendship.md §1): the change made, which a toast shows
    favorOf(from, to) { return this.favor.get(`${from}>${to}`) || 0; }
    shiftFavor(from, to, by) {
        const B = params.CORE.FAVOR_BOUND, was = this.favorOf(from, to), now = Math.max(-B, Math.min(B, was + whole(by, 'favor change')));
        this.favor.set(`${from}>${to}`, now);
        return now - was;
    }

    // An event comes true for an agent, now; it stays true (a second time changes nothing)
    happen(agent, key) {
        const k = `${agent}|${key}`;
        if (!this.events.has(k)) this.events.set(k, this.now);
    }

    // When an event came true for an agent, or undefined
    happened(agent, key) { return this.events.get(`${agent}|${key}`); }

    // An agent's events whose keys start with `prefix`, in the order they came true: [[the rest of
    // the key, when]]
    eventsOf(agent, prefix) {
        const head = `${agent}|${prefix}`;
        return eventsFound(this.events, head, () => [...this.events].filter(([k]) => k.startsWith(head)).map(([k, at]) => [k.slice(head.length), at])).map(e => [...e]);
    }

    // Whether a state test holds for `agent` (with `xp`, its skills' XP): { item: kind } (it holds
    // one at or above its min: below it, unfinished work counts for nothing), { item, from }
    // (`from` holds one, and with `mine` one the agent made: a copy on the library's shelf, your
    // printout in the tray), { event: key } (it happened to the agent), { favor: { of, min } } (`of`'s
    // favor toward the agent is at least min), { skill, min } (its points in the skill are at least
    // `min`)
    holds(test, agent, xp = {}) {
        if (test.from)  return this.held(test.from, test.item).some(i => !test.mine || i.maker === agent);
        if (test.item)  return this.held(agent, test.item).some(i => i.quality >= i.min);
        if (test.event) return this.happened(agent, test.event) !== undefined;
        if (test.favor) return this.favorOf(test.favor.of, agent) >= test.favor.min;
        if (test.skill) return pointsOf(xp[test.skill] || 0) >= test.min;
        throw new Error(`a state test of no kind: ${JSON.stringify(test)}`);
    }
}
