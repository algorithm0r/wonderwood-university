// NPCDialogueSystem — E-press interaction with named NPCs, and reading a notice board
// Runs after TaskInteractionSystem so game.interactionPrompt reflects current frame.
// Sets game.nearbyNpc (for E-hint rendering) and game.npcDialogue (for UI panel). What the world
// has someone say comes up when you talk to them (saysOf: the café's manager, hiring; Jordan's
// offer), and a board shows what's pinned to it (noticeLines); hearing either that the café's
// hiring, or reading its help-wanted notice, is the player's `heard:cafe-hiring`. A board with
// something to sign (the study group's sheet: sheetAction) takes Y while it's open, and shows the
// sheet as it then stands.

class NPCDialogueSystem {
    constructor() {
        this.keys = new KeyEdge();
    }

    update(deltaTime, game) {
        if (game.paused) return;

        const eJustPressed = this.keys.tap('e', game.keys), yTap = this.keys.tap('y', game.keys);

        // Advance or close open dialogue; it closes too once the player walks off (LEAVE_RADIUS)
        if (game.npcDialogue) {
            const who = game.npcDialogue.entity, player = game.player;
            const at = who ? { x: who.position.x + who.drawWidth / 2, y: who.position.y + who.drawHeight / 2 } : game.npcDialogue.at;
            const gone = at && player && getDistance(at,
                { x: player.position.x + player.drawWidth / 2, y: player.position.y + player.drawHeight / 2 }) > params.LEAVE_RADIUS;
            if (gone) {
                game.npcDialogue = null;
            } else if (yTap && game.npcDialogue.board && game.npcDialogue.action) {
                const told = game.npcDialogue.action.act();
                if (told) notify(game, told, 6);
                syncCourses(game, true);
                game.npcDialogue = this.reading(game, game.npcDialogue.board, game.npcDialogue.lineIndex);
            } else if (eJustPressed) {
                if (game.npcDialogue.lineIndex < game.npcDialogue.lines.length - 1) {
                    game.npcDialogue.lineIndex++;
                } else {
                    game.npcDialogue = null;
                }
            } else if (game.keys['Escape']) {
                game.npcDialogue = null;
            }
            return;
        }

        // Someone to talk to only while they are E's target (interactTarget) and no panel is open
        const target  = game.interactTarget;
        const nearest = !game.activePanel && target && target.kind === 'npc' ? target.entity : null;
        game.nearbyNpc = nearest;

        // A notice board: E reads it
        const board = !game.activePanel && target && target.kind === 'notice' ? target.station : null;
        if (board && eJustPressed) {
            game.npcDialogue = this.reading(game, board, 0);
            if (game.npcDialogue.lines === params.JOB.NOTICE) game.world.happen(game.player.agent.name, HEARD_HIRING);
            return;
        }

        if (nearest && eJustPressed) {
            const own = (nearest.npc.dialogueLines && nearest.npc.dialogueLines.length > 0)
                ? nearest.npc.dialogueLines
                : ['...'];
            const says = saysOf(game, nearest), lines = says ? [own[0], says, ...own.slice(1)] : own;
            if (says === params.JOB.HOOK_LINE) game.world.happen(game.player.agent.name, HEARD_HIRING);
            game.npcDialogue = {
                entity:    nearest,
                name:      nearest.agent.name,
                color:     nearest.color || '#8888aa',
                lines,
                lineIndex: 0,
            };
        }
    }

    // A board's notice open at page `page`, and what it lets you do there (sheetAction): its
    // choice, Y, in the dialogue's footer beside the hint, so its name and its cost only
    reading(game, board, page) {
        const lines = noticeLines(game, board), action = sheetAction(game, board, game.player.agent.name);
        const label = action && `${action.name}${action.tag ? ` (${action.tag})` : ''}`;
        return { entity: null, at: board, board, name: board.name, color: '#c8a165', lines, lineIndex: Math.min(page, lines.length - 1),
                 action, choices: action ? [{ key: 'y', label }] : null };
    }
}
