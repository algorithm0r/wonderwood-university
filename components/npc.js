// NPC — an NPC's definition, and the caches its movement recomputes (not saved: design/
// systems-core.md, "Game state, and saving it"). The definition is rebuilt from data: where they
// live and work, their hours, gigs and lines, their speed. The caches are recomputed from where they
// are and the clock: the commute's length, the gig on now, the speech bubble's flag, the wander
// timer. What they're doing, where they've arrived, their route and the goal it was found for, and
// an escort are their live state, saved apart (NPCState).
class NPC {
    constructor(speed = params.NPC.SPEED) {
        this.speed = speed;

        // Definition
        this.home          = null;   // { x, y } pixel top-left of home tile
        this.work          = null;   // { x, y } pixel top-left of work tile
        this.workHours     = { arrive: 120, depart: 660 };  // game-minutes since 6am
        this.speechText    = null;   // one-line ambient text shown on proximity (NPCState.says overrides)
        this.lectureText   = null;   // its line instead while it lectures (TEACH_SAYS)
        this.dialogueLines = [];     // lines for interactive dialogue panel

        // Caches
        this.wanderTimer = 0;        // s until a wanderer (no home or work) picks a direction
        this.commute     = null;     // game-minutes home → work; NPCSystem sets it on first use
        this.gig         = null;     // the gig on now (gigOf), each frame
        this.desk        = null;     // the station it waits at on shift, there now (NPCSystem.waitAtDesk), each frame
        this.showSpeech  = false;    // set each frame by NPCSystem
    }
}
