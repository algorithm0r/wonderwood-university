// SceneSystem — manages scripted scene panels and narrative tutorial sequences.
//
// game.activeScene = { nodes, index, onDone? } | null
// game.activePanel = 'scene' while a scene is active.
//
// Node formats:
//   { speaker, color, line }
//   { speaker, color, line, choices: [{ label, key, action(game) }] }
//
// Narrative sequences are driven by PhaseRunner instances (see util.js), their place in them the
// world's events (`tutorial:<phase>`). A phase's one-time change to the world is its begin (Jordan
// stepping off his schedule to meet you); each phase opens a scene via onEnter (again after a
// load); the scene's choice completes the phase (an event), or its condition does, polled each
// frame. Esc skips a scene: its onSkip, else its onDone. The tutorial has one ending, however it
// comes (_finish): Jordan let go, the room key yours; a save stuck at the room-key offer ends it as it
// loads (afterLoad).

class SceneSystem {
    constructor() {
        this.keys   = new KeyEdge();
        this.jordan = null;   // PhaseRunner — built on first tick
    }

    // A save waiting at the room-key offer, whatever the day, is one a skip left stuck before 12-31
    // (registered, Jordan held at Registration, no key): no save holds a scene up, and the offer opens
    // the frame its wait begins. It ends as the tutorial ends (the lead, 12-31). Walking to Registration
    // or to the dorm desk goes on as it was
    afterLoad(game) {
        if (!this.jordan) this.jordan = this._buildJordan(game);
        const phase = this.jordan.phase(game.world);
        if (phase && phase.id === 'dorm_prompt') this._finish(game);
        if (phase && (phase.id === 'to_dorm' || phase.id === 'key_handoff')) this._deskCasey(game);   // (a save from before she was put there)
    }

    // Casey on the dorm desk for your key (params.TUTORIAL.CASEY_AT), facing the way you come in, and
    // held there (an escort at its end) until the tutorial ends (_finish). Put there as you say yes to
    // Jordan's room-key offer, with you at Registration far out of sight, or on a load on the way to
    // the desk without her; one already held stays where she is (the lead, 12-31)
    _deskCasey(game) {
        const casey = _findNpc(game, 'Casey Drummond'), [c, r] = params.TUTORIAL.CASEY_AT, at = { x: c * 64 + 32, y: r * 64 + 32 };
        if (!casey || casey.npcState.escort) return;
        casey.position.x = at.x - 24;
        casey.position.y = at.y - 24;
        Object.assign(casey.npcState, { state: 'idle', path: [], goal: null, escort: at });
        if (casey.animator) casey.animator.row = 6;   // facing west
    }

    // The tutorial's one ending, however it comes: the key handed over, a No, any of its scenes skipped
    // (Esc), a yes and no Registration by noon (update), or a save stuck at the room-key offer (afterLoad). Jordan and Casey let go (no escort, nor his line), the
    // room key yours if it isn't yet, and the tutorial done
    _finish(game) {
        const jordan = _findNpc(game, 'Jordan Burman'), casey = _findNpc(game, 'Casey Drummond'), me = game.player.agent.name;
        if (jordan) { jordan.npcState.escort = null; jordan.npcState.says = null; }
        if (casey) casey.npcState.escort = null;   // back to her own day
        if (!game.world.held(me, 'dorm-key').length) {
            game.world.make('dorm-key', me, 0, undefined, 'Casey Drummond');
            game.notifications.push({ message: 'Received: Dorm Key', timer: 4 });
        }
        this.jordan.end(game.world);
    }

    update(deltaTime, game) {
        if (!game.clock) return;

        // Build Jordan tutorial on first tick (entities are ready by then)
        if (!this.jordan) this.jordan = this._buildJordan(game);

        // Advance tutorial state — may open a new scene or set NPC escort
        this.jordan.update(game);
        // a yes and no Registration by noon that day: Jordan stops waiting, as the tutorial ends
        const W = game.world, phase = this.jordan.phase(W), begun = W.happened(game.player.agent.name, 'tutorial:greeting:begun');
        if (phase && phase.id === 'to_registration' && begun !== undefined &&
            clockMinute(game.clock) >= dayStart(dayOfMinute(begun)) + params.TUTORIAL.WAIT_UNTIL) this._finish(game);

        if (!game.activeScene) return;
        if (game.activePanel === 'dev') return;   // the dev panel has the keys: the scene waits

        const escTap = this.keys.tap('Escape', game.keys);
        const eTap   = this.keys.tap('e',      game.keys);
        const yTap   = this.keys.tap('y',      game.keys);
        const nTap   = this.keys.tap('n',      game.keys);

        const scene = game.activeScene;
        const node  = scene.nodes[scene.index];

        game.activePanel = 'scene';

        // Esc skips the current scene: its onSkip, else its onDone (a tutorial scene's ends the tutorial)
        if (escTap) {
            const end = scene.onSkip || scene.onDone;
            if (end) end(game);
            game.activeScene = null;
            game.activePanel = null;
            return;
        }

        if (node.choices) {
            for (const choice of node.choices) {
                const k       = choice.key.toLowerCase();
                const pressed = (k === 'y' && yTap) || (k === 'n' && nTap) || (k === 'e' && eTap);
                if (pressed) {
                    if (choice.action) choice.action(game);
                    this._advance(game);
                    break;
                }
            }
        } else {
            if (eTap) this._advance(game);
        }

        this._draw(game);
    }

    _advance(game) {
        const scene = game.activeScene;
        if (!scene) return;
        scene.index++;
        if (scene.index >= scene.nodes.length) {
            if (scene.onDone) scene.onDone(game);
            game.activeScene = null;
            game.activePanel = null;
        }
    }

    // ── Jordan arrival tutorial ────────────────────────────────────────────

    _buildJordan(game) {
        const self      = this;
        const REG_TERM  = { x: 58 * 64 + 32, y: 56 * 64 + 32 };
        const DORM_DESK = { x: 48 * 64 + 32, y: 30 * 64 + 32 };
        const MEET      = { x: 47 * 64,      y: 26 * 64 };       // Jordan's spot beside the player's start
        // Jordan's escorts hold him at their target until the tutorial ends (_finish)
        const finish = game => self._finish(game);

        return new PhaseRunner('tutorial', game.player.agent.name, [

            // 0 — greeting: Jordan asks about registration
            {
                id: 'greeting',
                // Jordan steps off the schedule to meet the player, and walks on from there: once
                // (a loaded game has him wherever he'd got to)
                begin(game) {
                    const jordan = _findNpc(game, 'Jordan Burman');
                    if (!jordan) return;
                    jordan.position.x = MEET.x;
                    jordan.position.y = MEET.y;
                    Object.assign(jordan.npcState, { state: 'idle', path: [] });
                    jordan.npcState.goal = null;
                },
                onEnter(game) {
                    const jordan = _findNpc(game, 'Jordan Burman');
                    game.world.happen(game.player.agent.name, 'met:Jordan Burman');   // (his greeting: you've met him, so his ask's panel needn't greet you again)
                    game.activeScene = {
                        nodes: [{
                            speaker: 'Jordan Burman',
                            color:   '#a8d8a8',
                            line:    "Hey! You here for the new intake? I\u2019m heading to register \u2014 want to come?",
                            choices: [
                                {
                                    label: 'Yes', key: 'y',
                                    action(game) {
                                        if (jordan) {
                                            jordan.npcState.escort = { ...REG_TERM };
                                            jordan.npcState.says   = "Follow me \u2014 registration\u2019s this way.";
                                        }
                                        game.notifications.push({ message: 'Follow Jordan to Registration \u2192', timer: 8 });
                                        self.jordan.complete(game.world, 'greeting');
                                    },
                                },
                                {
                                    label: 'No', key: 'n',
                                    action(game) {
                                        game.notifications.push({ message: 'Registration terminal is in the east academic wing.', timer: 6 });
                                        finish(game);
                                    },
                                },
                            ],
                        }],
                        index: 0,
                        onSkip: finish,
                    };
                },
            },

            // 1 — wait for player to visit and exit registration
            {
                id: 'to_registration',
                condition(game) { return game.world.happened(game.player.agent.name, 'registration-exited') !== undefined; },
            },

            // 2 — dorm prompt: Jordan asks about room key
            {
                id: 'dorm_prompt',
                onEnter(game) {
                    const jordan = _findNpc(game, 'Jordan Burman');
                    game.activeScene = {
                        nodes: [{
                            speaker: 'Jordan Burman',
                            color:   '#a8d8a8',
                            line:    "Nice \u2014 got your courses? I can show you where to pick up your room key if you want.",
                            choices: [
                                {
                                    label: 'Yes', key: 'y',
                                    action(game) {
                                        if (jordan) {
                                            jordan.npcState.escort = { ...DORM_DESK };
                                            jordan.npcState.says   = "Dorm desk’s back up the stairs.";
                                        }
                                        self._deskCasey(game);
                                        game.notifications.push({ message: 'Follow Jordan to the dorm desk \u2192', timer: 8 });
                                        self.jordan.complete(game.world, 'dorm_prompt');
                                    },
                                },
                                {
                                    label: 'No', key: 'n',
                                    action(game) {
                                        finish(game);
                                    },
                                },
                            ],
                        }],
                        index: 0,
                        onSkip: finish,
                    };
                },
            },

            // 3 — wait for player to reach the dorm desk
            {
                id: 'to_dorm',
                condition(game) {
                    if (!game.player) return false;
                    const p  = game.player;
                    const dx = (p.position.x + 24) - DORM_DESK.x;
                    const dy = (p.position.y + 24) - DORM_DESK.y;
                    return dx * dx + dy * dy < 80 * 80;
                },
            },

            // 4 — Casey hands over the room key. She's Deaf: her two lines are written, in the notebook
            // she holds up (`note`: writing; GDD §2.25), CONTENT §5 "Casey Drummond at the dorm desk"
            {
                id: 'key_handoff',
                onEnter(game) {
                    game.activeScene = {
                        nodes: [
                            {
                                speaker: 'Casey Drummond',
                                color:   '#aed6f1',
                                line:    "Hi. I\u2019m Casey. I\u2019m on the desk today.",
                                note:    true,
                            },
                            {
                                speaker: 'Casey Drummond',
                                color:   '#aed6f1',
                                line:    "Your key. Second floor, east hall. I\u2019m at the Writing Center weekday mornings. Come by.",
                                note:    true,
                            },
                        ],
                        index: 0,
                        onDone: finish,
                    };
                },
            },

        ]);
    }

    // ── Drawing ────────────────────────────────────────────────────────────

    // Open item: merges with the NPC dialogue box (UISystem.drawNpcDialogue) into one drawDialogue
    // when the portraits land
    _draw(game) {
        if (!game.activeScene) return;
        const scene = game.activeScene;
        if (scene.index >= scene.nodes.length) return;
        const ctx  = game.ctx;
        const node = scene.nodes[scene.index];
        ctx.save();
        drawDialogue(ctx, ctx.canvas.width, ctx.canvas.height,
            { name: node.speaker, color: node.color, text: node.line, choices: node.choices,
              hint: node.choices ? 'Esc \u2014 skip' : 'E \u2014 continue', more: !node.choices }, game.animTime);
        ctx.restore();
    }
}

// Shared helper — find a named NPC entity
function _findNpc(game, name) {
    return game.people.find(e => e.agent.name === name) || null;
}
