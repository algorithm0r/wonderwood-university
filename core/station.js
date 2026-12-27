// Station — where tasks are worked (design/systems-core.md, "Stations"). It owns the step:
// - its length in game minutes, by station type (params.CORE.STATIONS): a desk's 10 minutes; 0 for
//   a submit, one press;
// - how it plays (its mode, params.CORE.MODES): active (hold E), triggered (start it, walk away,
//   come back), passive (be present), submit (one press);
// - its capacity, as states: `capacity` seat items of kind `seat:<id>`, held by the station while
//   free. A running task takes one (NetTask.start) and gives it back when it ends (TaskRun.finish).
//   Queues and crowding come from this alone: with no seat free, an agent joins the queue, and a
//   seat that comes free goes to the queue's head, so nobody behind can take it first. The queue
//   is states too: a `queue:<id>` item held by each agent waiting, first in line first (by item
//   id, the order they joined). A station with no capacity (null) is open: it has no seats, and
//   anyone may work at it. A Station holds no fact of its own: its seats and queue are the world's.
// - whether it's `carried` (by type): an item its holder carries (a book) is the station, so it
//   has no place of its own. The core needs nothing more: its tasks need the item held, so they're
//   open only to whoever holds one. Where it's worked is the map's business: at any seat
//   (TaskInteractionSystem).
class Station {
    constructor({ id, type, capacity = null, step, mode }) {
        const kind = params.CORE.STATIONS[type] || {};
        this.id       = id;
        this.type     = type;
        this.capacity = capacity === null ? null : whole(capacity, `${id} capacity`);
        this.step     = whole(step === undefined ? kind.step : step, `${id} step`);
        this.mode     = mode || kind.mode;
        this.carried  = !!kind.carried;
        if (!params.CORE.MODES.includes(this.mode)) throw new Error(`${id}: no mode (${this.mode})`);
    }

    // The agents waiting for a seat, first in line first
    queue(world) {
        return world.items.filter(i => i.kind === `queue:${this.id}`).sort((a, b) => a.id - b.id).map(i => i.holder);
    }

    // Its seats in `world` (made the first time it's asked; none if it's open)
    seats(world) {
        const kind = `seat:${this.id}`;
        if (this.capacity !== null && !world.items.some(i => i.kind === kind))
            for (let n = 0; n < this.capacity; n++) world.make(kind, this.id, 0);
        return world.items.filter(i => i.kind === kind);
    }

    // How many seats are free, and whether `agent` holds one
    free(world) { return this.seats(world).filter(i => i.holder === this.id).length; }
    holds(world, agent) { return this.seats(world).some(i => i.holder === agent); }

    // `agent` takes a seat, if one is free and nobody is ahead of it in the queue (true), else it
    // joins the queue, once (false). Holding one already, it keeps it (true); an open station
    // needs none (true)
    take(world, agent) {
        if (this.capacity === null || this.holds(world, agent)) return true;
        const seat = this.seats(world).find(i => i.holder === this.id), queue = this.queue(world);
        const ahead = queue.length && queue[0] !== agent;
        if (!seat || ahead) {
            if (!queue.includes(agent)) world.make(`queue:${this.id}`, agent, 0);
            return false;
        }
        this.leave(world, agent);
        world.give(seat, agent);
        return true;
    }

    // `agent` gives its seat back (if it holds one), and leaves the queue (if it's in it)
    release(world, agent) {
        const seat = this.seats(world).find(i => i.holder === agent);
        if (seat) world.give(seat, this.id);
        this.leave(world, agent);
    }

    // `agent` stops waiting
    leave(world, agent) {
        for (const i of world.items.filter(i => i.kind === `queue:${this.id}` && i.holder === agent)) world.useUp(i);
    }

    // Whether game time counts toward this station's steps for someone at it: active, while
    // present and holding E; passive, while present; triggered, once started, present or not;
    // submit, on the press
    counts({ present = false, holding = false, started = false } = {}) {
        switch (this.mode) {
            case 'active':    return present && holding;
            case 'passive':   return present;
            case 'triggered': return started;
            case 'submit':    return holding;
        }
        return false;
    }
}
