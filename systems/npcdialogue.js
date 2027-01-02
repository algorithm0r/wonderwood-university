// NPCDialogueSystem — E-press interaction with named NPCs, and reading a notice board
// Runs after TaskInteractionSystem so game.interactionPrompt reflects current frame.
// Sets game.nearbyNpc (for E-hint rendering) and game.npcDialogue (for UI panel). What the world
// has someone say comes up when you talk to them (saysOf: the café's manager, hiring; Jordan's
// offer), and a board shows what's pinned to it (noticeLines); hearing either that the café's
// hiring, or reading its help-wanted notice, is the player's `heard:cafe-hiring`. What's open can
// have answers, each on its key while it's open (`actions`: { key, name, desc, tag, off, act() →
// a toast }): a board with something to sign (the study group's sheet: sheetAction) takes Y; an
// inviter, their ask's yes and no, or a take-back (nightActions, 90a; talking to them while it
// stands is being asked: hearAsk); (91) a small thing's asker, its answers, 1 to 3. While an ask stands, the panel says it, with its answers under it,
// after their greeting as a page of its own if you're meeting them (meetInviter; the lead, 12-31), and
// nothing else; its answers work from its page on (`answersFrom`). An
// answer shows what's open as it then stands; one `off` is greyed and does nothing.

// The keys an answer can be on: yes and no, and (91) a talk's numbered answers (Alex's question)
const ANSWER_KEYS = ['y', 'n', '1', '2', '3'];

class NPCDialogueSystem {
    constructor() {
        this.keys = new KeyEdge();
    }

    update(deltaTime, game) {
        if (game.paused) return;

        const eJustPressed = this.keys.tap('e', game.keys), taps = Object.fromEntries(ANSWER_KEYS.map(k => [k, this.keys.tap(k, game.keys)]));

        // Advance or close open dialogue; it closes too once the player walks off (LEAVE_RADIUS)
        if (game.npcDialogue) {
            const who = game.npcDialogue.entity, player = game.player;
            const at = who ? { x: who.position.x + who.drawWidth / 2, y: who.position.y + who.drawHeight / 2 } : game.npcDialogue.at;
            const gone = at && player && getDistance(at,
                { x: player.position.x + player.drawWidth / 2, y: player.position.y + player.drawHeight / 2 }) > params.LEAVE_RADIUS * reachOf(who && seatStation(game, who)) / params.INTERACT_RADIUS;
            const answer = game.npcDialogue.lineIndex >= (game.npcDialogue.answersFrom || 0) && (game.npcDialogue.actions || []).find(a => taps[a.key] && !a.off);
            if (gone) {
                game.npcDialogue = null;
            } else if (answer) {
                const told = answer.act(), d = game.npcDialogue;
                if (told) notify(game, told, 6);
                syncCourses(game, true);
                // (91) a night's question answered: done, its reply the toast (the tester, 1-1: the panel
                // stayed on their first line)
                game.npcDialogue = d.question ? null : d.board ? this.reading(game, d.board, d.lineIndex) : this.talking(game, d.entity, d.lineIndex);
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
            for (const J of postedOn(game, board)) game.world.happen(game.player.agent.name, heardOf(J));
            return;
        }

        if (nearest && eJustPressed) {
            const hook = hookOf(saysOf(game, nearest));
            if (hook) game.world.happen(game.player.agent.name, heardOf(hook));
            const first = meetInviter(game, nearest);
            hearAsk(game, nearest);
            game.npcDialogue = this.talking(game, nearest, 0, first);
        }
    }

    // Talking to someone, at line `page`: their first own line, what the world has them say
    // (saysOf), their other own lines; and what you can answer them (nightActions). While they stand
    // asking you something (askNow), or wait on your answer to a night's question (smallAsked: Alex's
    // at the book club, the tester, 1-1), the ask alone, after their first line if it's your `first`
    // meeting; an answer to the question closes it, its reply a toast (`question`: update)
    talking(game, e, page, first) {
        const own = (e.npc.dialogueLines && e.npc.dialogueLines.length > 0) ? e.npc.dialogueLines : ['...'];
        const says = saysOf(game, e), q = smallAsked(game, e), ask = askNow(game, e) || (q ? waitingLine(q.J, q.k, q.o) : null);
        const lines = ask ? [...(first ? [own[0]] : []), ask] : says ? [own[0], ...[].concat(says), ...own.slice(1)] : own;
        return { entity: e, name: e.agent.name, color: e.color || '#8888aa', lines, lineIndex: Math.min(page, lines.length - 1),
                 answersFrom: ask ? lines.length - 1 : 0, question: !!q, ...answers(nightActions(game, e)) };
    }

    // A board's notice open at page `page`, and what it lets you do there (sheetAction): Y
    reading(game, board, page) {
        const lines = noticeLines(game, board), action = sheetAction(game, board, game.player.agent.name);
        return { entity: null, at: board, board, name: board.name, color: '#c8a165', lines, lineIndex: Math.min(page, lines.length - 1),
                 ...answers(action ? [{ key: 'y', ...action }] : []) };
    }
}

// What's open's answers, and their choices in the dialogue's footer beside the hint: each its key,
// its name and its cost (its `tag`; one with none, what it is: its `desc`) only, greyed if it's `off`
const answers = actions => ({ actions, choices: actions.length ? actions.map(a => {
    const more = a.tag !== undefined ? a.tag : a.desc;
    return { key: a.key, off: !!a.off, label: `${a.name}${more ? ` (${more})` : ''}` };
}) : null });
