// Settings — the player's settings in play, saved (design/systems-core.md, "Game state, and saving
// it"): the hour the bed's alarm is set to (one of ALARM_HOURS; SleepSystem), and the container
// they're tracking (its id; T: PlayerInputSystem, trackedOf), or null
class Settings {
    static saved = true;

    constructor() {
        this.alarm   = params.ALARM_DEFAULT;
        this.tracked = null;
    }
}
