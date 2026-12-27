// Skills component — each skill is whole XP, in hundredths of a point (design/systems-core.md,
// "Learning" and "The skill scale"): its points are pointsOf(XP), on 0–1000 with no cap. The core's tasks read and add to `xp` directly (TaskRun, through the
// doer { id, xp }). Domain knowledge and method skills are its two lists, for the character sheet
class Skills {
    static saved = true;   // state: each skill's XP

    constructor() {
        this.xp = {};
        for (const k of [...Skills.DOMAIN, ...Skills.METHOD]) this.xp[k] = 0;
    }

    // A skill's XP, and its points
    get(skillName)    { return this.xp[skillName] || 0; }
    points(skillName) { return pointsOf(this.get(skillName)); }
}

// Domain knowledge (the field) and method skills (how the work is done)
Skills.DOMAIN = ['cs', 'bio', 'physics', 'chem', 'stats'];
Skills.METHOD = ['reading', 'writing', 'coding', 'calculating', 'wetLab', 'teaching'];
