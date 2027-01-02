// SmallSceneSystem — the small scenes (Stage 16; CONTENT.md §5, "Small scenes"; params.SCENES): two
// or more of the cast sharing gestures at a place and hour. Where everyone is stays the core's: a
// scene's schedule brings whomever it `comes` for (their gigs: sceneGigs), and this only cues.
//
// Once a day, inside its window with LEFT minutes of it still to come (its cast goes at the end:
// one cut off as it begins would look broken), a scene begins when its whole cast stands still
// within NEAR px of its place, the place is on screen and open to view (seenInto), none of them is
// in another scene (Dani plays one at a time), and the player isn't talking, in a menu or at a task. Then it cues its steps one at a time onto
// the cast's Animators (animator.cue; animator.scene while it runs), each step done when all its
// cues are, and GestureSystem plays each by the path idle gestures take: over work only as a cycle
// ends, so nobody stops working or serving. It ends at once if the player talks to one of its cast,
// if one of them walks off, or after MAX s. A view: time skips leave it out, it rolls no dice, and
// nothing of it is saved (a reload may play today's scene again)
class SmallSceneSystem {
    static view = true;   // it draws, or keeps a view: skipping time leaves it out (stepGame)

    constructor() {
        this.runs = [];      // the scenes running: { scene, place, cast: Map name → entity, step, time, cues }
        this.played = {};    // by scene name, the day it last began
    }

    update(dt, game) {
        game.smallScenes = this.runs;   // the scenes running, for the crowd's buffer round them (crowdClear)
        if (!game.clock || game.paused) return;
        const S = params.SCENES, day = game.clock.week * 7 + game.clock.day;
        const away = (e, place) => e.velocity.dx || e.velocity.dy || Math.hypot(groundPoint(e).x - place.x, groundPoint(e).y - place.y) > S.NEAR;

        for (const run of this.runs) {
            run.time += dt;
            const talkedTo = game.npcDialogue && run.cast.has(game.npcDialogue.name);
            if (talkedTo || [...run.cast.values()].some(e => away(e, run.place)) || run.time > S.MAX) { endScene(run); continue; }
            if (!run.cues) run.cues = cueStep(run.scene.steps[run.step], run.cast);
            if (run.cues.every(c => c.done)) { run.cues = null; if (++run.step >= run.scene.steps.length) endScene(run); }
        }
        game.smallScenes = this.runs = this.runs.filter(r => !r.over);

        if (game.npcDialogue || game.activeScene || game.activePanel || (game.player && game.player.workingAt)) return;
        const view = viewBox(game), busy = new Set(this.runs.flatMap(r => [...r.cast.keys()]));
        for (const scene of S.LIST) {
            if (this.played[scene.name] === day || !sceneOpen(scene, game.clock) || scene.to - game.clock.gameMinute < S.LEFT) continue;
            const place = game.stationMap[scene.at];
            if (!place || !inBox(place, view) || !seenInto(game, place)) continue;
            const cast = new Map(sceneCast(scene).map(n => [n, game.people.find(e => e.agent.name === n)]));
            // (nor while one of them holds an order's made drink: it would wait the whole scene, 71b)
            if ([...cast].some(([n, e]) => !e || busy.has(n) || away(e, place) || game.world.items.some(i => i.holder === n && i.kind.startsWith('made:')))) continue;
            this.played[scene.name] = day;
            for (const [n, e] of cast) { e.animator.scene = scene.name; busy.add(n); }
            this.runs.push({ scene, place, cast, step: 0, time: 0, cues: null });
        }
    }
}

// A step's cues, set on its cast's Animators: a gesture by name, ['talk', s] facing the step's other
// talker, or ['wait', s]
function cueStep(step, cast) {
    const talkers = Object.keys(step).filter(n => Array.isArray(step[n]) && step[n][0] === 'talk');
    return Object.entries(step).map(([name, act]) => {
        const cue = typeof act === 'string' ? { gesture: act }
                  : act[0] === 'talk' ? { talk: act[1], to: cast.get(talkers.find(t => t !== name)) }
                  : { wait: act[1] };
        cast.get(name).animator.cue = cue;
        return cue;
    });
}

// A scene over: its cast's cues and scene cleared (GestureSystem drops a cue's gesture mid-play)
function endScene(run) {
    for (const e of run.cast.values()) { e.animator.cue = null; e.animator.scene = null; }
    run.over = true;
}
