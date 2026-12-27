// Outfit — what the player wears, saved (the character creator, DEVPLAN item 86;
// design/character-creator.md §4): the outfit as the wardrobe writes it, plain data ({ skin, top,
// bottoms, shoes, and hair, head, beard, face and back when worn }, each slot { piece, colour }).
// The player's sheets are a cache of it (dressStudent), dressed at creation and after a load. A save
// from before it has none, and loads in the default, params.PLAYER_OUTFIT
class Outfit {
    static saved = true;

    constructor(outfit = params.PLAYER_OUTFIT) {
        Object.assign(this, JSON.parse(JSON.stringify(outfit)));
    }
}
