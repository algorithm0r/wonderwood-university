// Runs — an agent's runs in progress, saved (design/systems-core.md, "Game state, and saving it"):
// each the plain record of one TaskRun (TaskInteractionSystem keeps the TaskRun itself only as a
// cache, rebuilt from its record), naming everything by id:
//   { task, container, station, core: ids (the map station or seat it's worked at, and its core
//     Station's id); inputs: the item ids it holds for the run; work: the id of the work it
//     resumes, or null; quality, elapsed, steps, hits, xp, shift: its numbers; at: the world minute
//     it was last counted to }
class Runs {
    static saved = true;

    constructor() {
        this.list = [];
    }
}
