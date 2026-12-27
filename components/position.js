class Position {
    static saved = true;   // state: where they are now, saved as it is (design/systems-core.md, "Game state")

    constructor(x = 0, y = 0) {
        this.x = x;
        this.y = y;
    }
}
