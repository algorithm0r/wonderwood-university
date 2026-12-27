// Animator — a character's sheets by state and where it is in the current one
class Animator {
    constructor(sheets, phase = 0, looks = {}, gestures = null) {
        this.sheets = sheets;  // { state: image }, the states this character has
        this.looks = looks;    // { look key: { state: image } }: what it wears outdoors in a look (winter)
        this.gestures = gestures;   // { every, play: { gesture: image } }, or null: what it plays while idle (GestureSystem)
        this.gesture = null;        // the gesture playing: { image, time }, or null
        this.gestureWait = {};      // s before the next, by what it plays over ('idle', 'work'), once drawn
        this.gestureLast = null;    // the one played last, not played twice running
        this.cue = null;            // a small scene's cue to play (SmallSceneSystem: a gesture, a talk or a wait), or null
        this.scene = null;          // the small scene it's in, by name, or null: no idle gesture comes meanwhile
        this.phase = phase;    // the frame a looping state (not walk) starts on, so a room doesn't breathe in step
        this.state = 'walk';
        this.row = 0;          // facing row (dirIndex8); kept while standing still
        this.frame = 0;
        this.frameTimer = 0;
    }
}
