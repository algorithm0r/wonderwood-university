// GestureSystem — now and then, someone standing plays one of their gestures once and carries on
// (the visual pass, Stage 16; CHARACTER_SHEETS' gestures: which, and every how many seconds of
// idle on average). Standing idle, one comes about every `every` s; at work done standing (a
// counter, a bench, the board), far more rarely (params.GESTURE.work) and only between two of the
// work's cycles, as one ends, so the work starts its next from frame 0 after it (AnimationSystem
// holds a character's frame while a gesture plays). A gesture is drawn facing south, so whoever
// plays one turns to face us for it, and keeps facing us after. It draws over the frame
// AnimationSystem chose, so it runs after it; anything else (a step, a word said or heard, a seat)
// cuts a gesture off, and so does a coat (a look's sheets: the gestures have none, and the coat
// never flickers off). A gesture aimed at someone (`near`: Jordan's beckon) plays only with the
// player within params.GESTURE.near. A small scene's cue (animator.cue, from SmallSceneSystem) plays by the same
// path in place of any idle gesture, and while its scene runs (animator.scene) none comes of
// itself (playCue). It only draws: the work's progress, timing and events are not its to
// touch, time skips leave it out, its randomness is its own (never game.dice), and nothing of it
// is saved
class GestureSystem {
    static view = true;   // it draws, or keeps a view: skipping time leaves it out (stepGame)

    constructor(seed = 1) {
        this.rng = seededRng(seed);
    }

    update(deltaTime, game) {
        const rng = () => this.rng() / 2 ** 32, look = lookOf(game);   // in [0, 1)
        const [least, most] = params.GESTURE.work;
        const wait = (set, mode) => mode === 'work' ? least + (most - least) * rng() : set.every * (0.5 + rng());
        for (const entity of game.entities) {
            const { animator, sprite } = entity, set = animator && animator.gestures;
            if (!set) continue;
            const mode = gestureMode(entity, game, look);
            if (!mode) {
                animator.gesture = null;
                continue;
            }
            if (animator.cue) { playCue(entity, animator.cue, mode, deltaTime); continue; }
            if (animator.gesture && animator.gesture.cue) animator.gesture = null;   // its scene ended
            if (animator.scene) continue;   // between a scene's steps
            if (!animator.gesture) {
                if (animator.gestureWait[mode] === undefined) animator.gestureWait[mode] = wait(set, mode);
                if ((animator.gestureWait[mode] -= deltaTime) > 0) continue;
                if (mode === 'work' && animator.frame !== 0) continue;   // the cycle not yet done
                const near = entity !== game.player && nearPlayer(game, groundPoint(entity), params.GESTURE.near);
                const names = Object.keys(set.play).filter(n => near || !set.near.includes(n));
                if (!names.length) { animator.gestureWait[mode] = wait(set, mode); continue; }   // only aimed ones, and no one near
                const fresh = names.length > 1 ? names.filter(n => n !== animator.gestureLast) : names;
                animator.gestureLast = fresh[Math.floor(rng() * fresh.length)];
                animator.gesture = { image: set.play[animator.gestureLast], time: 0, mode };
                animator.row = 0;   // facing us (dirIndex8's south)
            }
            const playing = animator.gesture, frame = Math.floor(playing.time * params.GESTURE.fps);
            if (playing.mode !== mode) { animator.gesture = null; continue; }
            if (frame >= playing.image.width / sprite.frameWidth) {
                animator.gesture = null;
                animator.gestureWait[mode] = wait(set, mode);
                continue;
            }
            playing.time += deltaTime;
            sprite.image  = playing.image;
            sprite.frameX = frame * sprite.frameWidth;
            sprite.frameY = 0;
        }
    }
}

// A small scene's cue (SmallSceneSystem), played in place of any idle gesture: a gesture of the
// character's by name (at work only as a cycle ends, as any gesture), ['talk', s] its talk loop
// facing the step's other talker (cue.to), or a wait, the frame left as AnimationSystem drew it.
// cue.done once played; cut off (the mode changed), it plays again from its start
function playCue(entity, cue, mode, dt) {
    const { animator, sprite } = entity;
    if (cue.wait !== undefined) {
        animator.gesture = null;
        if ((cue.time = (cue.time || 0) + dt) >= cue.wait) cue.done = true;
        return;
    }
    let playing = animator.gesture;
    if (playing && (playing.cue !== cue || playing.mode !== mode)) playing = animator.gesture = null;
    if (cue.done) return;
    if (!playing) {
        if (mode === 'work' && animator.frame !== 0) return;   // the cycle not yet done
        const talk = cue.talk !== undefined, to = talk && cue.to && groundPoint(cue.to), at = groundPoint(entity);
        playing = animator.gesture = talk
            ? { image: animator.sheets.talk, time: 0, mode, cue, fmt: params.CHAR_STATES.talk, row: to ? dirIndex8(to.x - at.x, to.y - at.y) : 0 }
            : { image: animator.gestures.play[cue.gesture], time: 0, mode, cue };
        animator.row = playing.row || 0;   // a gesture faces us (dirIndex8's south)
    }
    const fps = playing.fmt ? playing.fmt.fps : params.GESTURE.fps, frame = Math.floor(playing.time * fps);
    const over = playing.fmt ? playing.time >= cue.talk : frame >= playing.image.width / sprite.frameWidth;
    if (over) { cue.done = true; animator.gesture = null; return; }
    playing.time += dt;
    sprite.image  = playing.image;
    sprite.frameX = (playing.fmt ? frame % playing.fmt.frames : frame) * sprite.frameWidth;
    sprite.frameY = (playing.row || 0) * sprite.frameHeight;
}

// What a gesture may play over now: 'idle', standing idle; 'work', at work done standing, in its
// own sheet; else null: walking, talking or talked to, seated, or dressed for the look (a coat)
function gestureMode(entity, game, look) {
    const { animator } = entity;
    if (charSheets(entity, look, game) !== animator.sheets) return null;
    const wanted = charState(entity, game);
    if (wanted === 'idle' && animator.state === 'idle') return 'idle';
    if (wanted === 'work' && animator.state === 'work' && !animator.seat) return 'work';
    return null;
}
