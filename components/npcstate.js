// NPCState — an NPC's live state, saved (design/systems-core.md, "Game state, and saving it"):
// what they're doing ('idle' | 'going-work' | 'going-home' | 'at-work' | 'at-home', on the stand-in
// schedule; 'going-task' | 'at-task', on their brain's choice), the goal they arrived at (a "x,y"
// key, so a gig moves someone already at work), where they're headed (their route: its waypoints
// and how far along it, and the goal it was found for, so it isn't found again; saved, because a
// route found again from where they stand needn't be the one they were on, among equally short
// ones), an escort ({ x, y } px: walk there at the player's pace and wait, until cleared), what
// they say for now, over their definition's line (a scene's "Follow me"), and their brain's
// choice (DEVPLAN item 65: the task chosen, `{ id, container, at }`, its container and the map
// station it's worked at, by id, `stay` where it sits at a lecture's desk, and `errand` where its container
// is an order, walked at the player's pace: NPCSystem paceOf; the run there counts as
// theirs while it's chosen) and the world
// minute they last chose (they choose once a game minute, so a loaded game chooses when the saved
// one would have). Plain data only
class NPCState {
    static saved = true;

    constructor() {
        this.state      = 'idle';
        this.at         = null;
        this.goal       = null;    // the goal (a "x,y" key) the route was found for
        this.path       = [];      // waypoints ({ x, y } px) from findPath()
        this.pathIndex  = 0;
        this.escort     = null;
        this.says       = null;
        this.task       = null;    // the brain's choice: { id, container, at, stay?, errand? } (NPCSystem)
        this.thought    = null;    // the world minute it last chose
    }
}
