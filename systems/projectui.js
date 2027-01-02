// ProjectUISystem
// World-space: station names, the interaction prompt + task selection menu
// Screen-space: the work list (open containers and their tasks), notification stack

// A row's status (workStatus), and 'target': work under way that has reached its target, good
// enough (an A; notes that give their bonus), though more is still possible up to its max
const STATUS_COLORS = {
    'complete':    '#4caf50',
    'target':      '#9ccc65',
    'running':     '#29b6f6',
    'in-progress': '#ffc107',
    'available':   '#ffffff',
    'locked':      '#444466',
    'ahead':       '#7f8aa8',     // a window still to come (a shift assigned)
    'closed':      '#5a5a72',     // only at stations a post keeps closed now (the dark lab)
};

const STATUS_ICONS = {
    'complete':    '✓',
    'target':      '✓',
    'running':     '▶',
    'in-progress': '▷',
    'available':   '!',
    'locked':      '○',
    'ahead':       '○',
    'closed':      '○',
};

class ProjectUISystem {
    static view = true;   // it draws, or keeps a view: skipping time leaves it out (stepGame)

    update(deltaTime, game) {
        const ctx = game.ctx;
        const cam = game.camera || { x: 0, y: 0 };
        const W   = ctx.canvas.width;
        const H   = ctx.canvas.height;

        // Tick notifications
        if (game.notifications) {
            game.notifications.forEach(n => n.timer -= deltaTime);
            game.notifications = game.notifications.filter(n => n.timer > 0);
        }

        // ── World-space elements (camera-transformed) ────────────────────────
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, UI_HEIGHT, W, H - UI_HEIGHT);
        ctx.clip();
        ctx.translate(-cam.x, UI_HEIGHT - cam.y);

        const next = this.nextOnMap(game);
        this.drawNext(ctx, game, next);
        this.drawStations(ctx, game);
        this.drawInteractionPrompt(ctx, game);

        ctx.restore();

        // ── Screen-space elements (fixed to canvas) ──────────────────────────
        ctx.save();
        ctx.translate(0, UI_HEIGHT);

        this.drawNextArrow(ctx, game, next);
        this.drawProjectPanel(ctx, game);
        this.drawPilotSheet(ctx, game);
        this.drawNotifications(ctx, game);

        ctx.restore();
    }

    // ── World-space ───────────────────────────────────────────────────────────

    // The tracked container's next stations on the map (nextStations, by type: every map station of
    // each type), [] with none
    nextOnMap(game) {
        if (!game.courses || !game.player || !game.stationMap) return [];
        const c = trackedOf(game);
        if (!c) return [];
        const types = nextStations(game.world, doerOf(game.player), c), pinned = c.windows.flatMap(w => w.tasks).filter(t => t.at);
        // never a dark lab or a broken computer; a task pinned to its station (`at`: a fault's fix, a
        // help beside its computer) lights that one alone, of its type
        return Object.values(game.stationMap).filter(s => types.includes(s.type) &&
            (pinned.some(t => t.station === s.type) ? pinned.some(t => t.at === s.id) : stationOpen(game, s)));
    }

    // Each next station's props outlined in soft pulsing gold (the menu's selection colour), drawn
    // from their sprites' own shapes; a station with no prop of its own, whoever sits in its seat, else its floor cell. A station in
    // a shut building stands in at that building's door nearest the player, seen from outside (a
    // front door's face, a back door's hood: outsideDoors), outlined once for all its stations
    // (design/buildings-outside.md §3.1)
    drawNext(ctx, game, stations) {
        if (!stations.length) return;
        const P = params.POINTER, gold = P.COLOR, k = params.ART_SCALE;
        ctx.globalAlpha = P.ALPHA[0] + (P.ALPHA[1] - P.ALPHA[0]) * (0.5 + 0.5 * Math.sin(game.animTime * 2 * Math.PI / P.PULSE));
        const doors = new Set();
        for (const s of stations) {
            const door = markAt(game, s);
            if (door !== undefined) {
                if (!door || doors.has(`${door.x},${door.y}`)) continue;
                doors.add(`${door.x},${door.y}`);
                for (const [colour, width] of [[P.RIM, 3 * k], [gold, k]]) {   // gold inside a dark rim, as the outlines are
                    ctx.strokeStyle = colour;
                    ctx.lineWidth = width;
                    ctx.strokeRect(door.x - k, door.y - k, door.w + 2 * k, door.h + 2 * k);
                }
                continue;
            }
            const props = game.props.filter(p => p.station === s.id && p.sprite && p.sprite.image);
            for (const p of props) {
                const b = spriteBox(p), ring = outlineOf(p.sprite, b.h / k, gold, P.RIM);
                ctx.drawImage(ring, b.x - OUTLINE_PAD * k, b.y - OUTLINE_PAD * k, ring.width * k, ring.height * k);
            }
            if (props.length) continue;
            // (91) a seat's station someone else sits in (Casey's, across the book club's table): them,
            // outlined as a prop is, not its floor cell, where nobody is (the lead, 1-1: the box framed Alex's head)
            const sitter = sitterAt(game, s, game.player);
            if (sitter && sitter.sprite && sitter.sprite.image && !sitter.flip) {
                const b = spriteBox(sitter), ring = outlineOf(sitter.sprite, b.h / k, gold, P.RIM);
                ctx.drawImage(ring, b.x - OUTLINE_PAD * k, b.y - OUTLINE_PAD * k, ring.width * k, ring.height * k);
                continue;
            }
            const ts = game.currentLevel.tileSize;
            ctx.strokeStyle = gold;
            ctx.lineWidth = k;
            ctx.strokeRect(Math.floor(s.x / ts) * ts + k, Math.floor(s.y / ts) * ts + k, ts - 2 * k, ts - 2 * k);
        }
        ctx.globalAlpha = 1;
    }

    // A station shows itself only while the player can use it: its name, over the floor marker
    // RenderSystem draws (design/ui-assets.md row 21); never a staff station (Marriott's side of
    // his desk, the lectern: params.CORE.STATIONS' `staff`), which isn't the player's; nor while the
    // player stands on its cell (the office desk's, a floor cell), where it would print over them
    drawStations(ctx, game) {
        if (!game.stationMap) return;
        const ts = game.currentLevel.tileSize, me = entityCentre(game.player), cell = p => `${Math.floor(p.x / ts)},${Math.floor(p.y / ts)}`;
        for (const station of Object.values(game.stationMap)) {
            const core = params.CORE.STATIONS[station.type];
            if (!nearPlayer(game, station, params.INTERACT_RADIUS) || (core && core.staff) || cell(station) === cell(me) || seenAt(game, station) < 1) continue;
            ctx.fillStyle = station.color;
            ctx.textAlign = 'center';
            drawText(ctx, station.name, station.x, station.y + 24, 'note');
            ctx.textAlign = 'left';
        }
        this.drawExample(ctx, game);
    }

    // The worked-example indicator over the lecture board (a pilot lecture's, entities/pilot.js):
    // while an example is up, the open bubble with its kind's glyph and the ring draining as its
    // window closes, and its board title over it; after it, until the next one, caught (you worked
    // it and gained) or missed
    drawExample(ctx, game) {
        if (!game.courses || !game.player) return;
        const now = game.world.now, k = params.ART_SCALE;
        for (const c of containersOf(game, game.player.agent.name)) {
            const lecture = c.windows.find(w => w.kind === 'class' && now >= w.from && now < w.to), board = c.course && game.stationMap[c.course.board];
            if (!lecture || !board) continue;
            const shown = c.windows.filter(w => w.kind === 'example' && w.from >= lecture.from && w.from <= now).pop();
            if (!shown) continue;
            const open = now < shown.to, caught = game.world.happened(game.player.agent.name, `caught:${shown.tasks[0].id}`) !== undefined;
            const piece = open ? 'ind_open' : caught ? 'ind_caught' : 'ind_missed';
            const x = board.x - UI_FRAMES[piece].w * k / 2, y = board.y - 210, [gx, gy] = UI_FRAMES[piece].glyph;   // clear above the board
            drawFramePiece(ctx, piece, x, y);
            drawIcon(ctx, `kind_${shown.of}`, x + gx * k, y + gy * k, 0, 1);
            if (open) drawFramePiece(ctx, 'ind_ring', x, y,
                Math.min(8, Math.floor((now - shown.from) / (shown.to - shown.from) * 9)));
            if (open) {
                // to the bubble's left (above it is the top of the room)
                // and its zone against you, in its band's colour, after the title
                const tag = zoneTag(game.world, doerOf(game.player), shown.tasks[0]), tagW = textWidth(zoneText(tag), 'noteBold');
                const title = fitText(shown.tasks[0].label, 420, 'noteBold'), tw = textWidth(title, 'noteBold') + tagW + 16;
                const cy = y + UI_FRAMES[piece].h * k / 2 - (TEXT_LINE + 4) / 2;
                drawPanel(ctx, 'chip', x - tw - 6, cy, tw, TEXT_LINE + 4);
                drawText(ctx, title, x - 14 - tagW, cy + TEXT_LINE - 2, 'noteBold', PANEL_LOOKS.chip.ink.text, 'right');
                drawZoneTag(ctx, tag, x - 14 - tagW, cy + TEXT_LINE - 2, false, 'noteBold');
                ctx.textAlign = 'left';
            }
        }
    }

    // What it draws, it keeps as game.promptBox (in the world's coordinates, or null), so the labels
    // over people rise clear of it (RenderSystem.drawLabels): a bubble of whoever you sit across from
    drawInteractionPrompt(ctx, game) {
        game.promptBox = null;
        if (!game.interactionPrompt) return;
        const p    = game.interactionPrompt;
        const menu = game.stationMenu;
        const mode = p.core.mode;

        // A station a post keeps closed now (the dark lab: closedLine)
        if (p.closed && !p.live) {
            game.promptBox = this.drawPromptChip(ctx, p, mode, p.closed, STATUS_COLORS.ahead);
            return;
        }

        // A pooled station the player can't work at now (TaskInteractionSystem.seatFor): someone
        // else is at this one, or every seat is taken and the player waits in line for one
        if (p.seat !== 'ok' && !p.live) {
            const core = p.core, place = core.queue(game.world).indexOf(game.player.agent.name);
            const many = `${p.station.name.toLowerCase()}s`;
            const label = p.seat === 'taken' ? `Taken: another ${p.station.name.toLowerCase()} may be free`
                        : place < 0 ? `All ${core.capacity} ${many} taken. E: wait in line`
                        : `In line: ${['next', '2nd', '3rd'][place] || `${place + 1}th`} for one of ${core.capacity} ${many}`;
            game.promptBox = this.drawPromptChip(ctx, p, mode, label, '#f5c842');
            return;
        }

        // ── Multi-choice menu mode ──────────────────────────────────────────
        if (menu && menu.choices.length > 1) {
            const choices = menu.choices;
            const lineH   = TEXT_LINE + 4;
            const padX    = 10;
            const padTop  = 2 * TEXT_LINE + 12;   // title and hint
            // As wide as its hint, or its widest row: a number, the task, and its container's name
            // where two tasks share a name
            const dup = c => choices.filter(o => o.task.label === c.task.label).length > 1;
            const doer = doerOf(game.player), tags = choices.map(c => zoneTag(game.world, doer, c.task));   // each task's zone
            const rowW = (c, i) => 28 + textWidth(c.task.label, 'bodyBold') + textWidth(zoneText(tags[i]), 'note')
                                 + (dup(c) ? 16 + textWidth(c.container.label, 'small') : 0);
            const panelW  = Math.min(600, Math.max(textWidth('Tab / 1\u20139 select   E (hold) work', 'note') + 24,
                                                   ...choices.map((c, i) => padX * 2 + rowW(c, i) + 56)));
            const panelH  = padTop + choices.length * lineH + 6;

            // over the player's head, but never above the top of the view (the final's twelve rows);
            // at a table reached across, under their feet (promptUnder)
            const bx = p.x - panelW / 2;
            const by = promptUnder(p) ? p.footY + 4 : Math.max(p.headY - panelH - 4, (game.camera ? game.camera.y : 0) + 4);

            drawPanel(ctx, 'menu', bx, by, panelW, panelH);
            game.promptBox = { x: bx, y: by, w: panelW, h: panelH };
            const ink = PANEL_LOOKS.menu.ink;

            ctx.textAlign = 'center';
            drawText(ctx, 'Choose a task', bx + panelW / 2, by + 18, 'bodyBold', ink.title);
            drawText(ctx, 'Tab / 1\u20139 select   E (hold) work', bx + panelW / 2, by + 18 + TEXT_LINE, 'note', ink.dim);

            ctx.strokeStyle = ink.rule;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(bx + 4, by + padTop - 4);
            ctx.lineTo(bx + panelW - 4, by + padTop - 4);
            ctx.stroke();

            // Choice rows: number, task, its zone against you, and as much of its container's name
            // as fits; at the right its progress toward its target (✓ once there), and under the
            // one being worked, a bar filling toward its next step
            choices.forEach((c, i) => {
                const ty = by + padTop + i * lineH, base = ty + lineH - 7, isSelected = i === menu.selectedIdx;
                if (isSelected) {
                    ctx.fillStyle = 'rgba(245,200,66,0.12)';
                    ctx.fillRect(bx + 2, ty, panelW - 4, lineH);
                }
                const live = p.live && p.live.task === c.task ? p.live : null, target = c.task.quality.target;
                if (target > 0) {
                    const q = live ? live.quality : workStatus(game.world, doer, c.task).quality;
                    ctx.fillStyle = q >= target ? '#9ccc65' : isSelected ? ink.title : ink.dim;
                    drawText(ctx, `${q}/${target}${q >= target ? ' ✓' : ''}`, bx + panelW - padX, base, 'noteBold', undefined, 'right');
                }
                if (live && live.stepLength() > 0) {
                    ctx.fillStyle = '#333';
                    ctx.fillRect(bx + padX + 28, ty + lineH - 3, panelW - 2 * padX - 28, 2);
                    ctx.fillStyle = '#f5c842';
                    ctx.fillRect(bx + padX + 28, ty + lineH - 3, Math.round((panelW - 2 * padX - 28) * Math.min(1, live.elapsed / live.stepLength())), 2);
                }
                ctx.fillStyle = isSelected ? ink.title : ink.hint;
                ctx.textAlign = 'left';
                drawText(ctx, `${i + 1}.`, bx + padX, base, 'noteBold');
                const labelX = bx + padX + 28;
                ctx.fillStyle = isSelected ? ink.title : ink.text;
                drawText(ctx, c.task.label, labelX, base, (isSelected ? 'bodyBold' : 'body'));
                const tagW = drawZoneTag(ctx, tags[i], labelX + textWidth(c.task.label, 'body'), base);
                if (dup(c)) {
                    const room = bx + panelW - padX - (labelX + textWidth(c.task.label, 'body') + tagW + 16);
                    ctx.fillStyle = isSelected ? '#f5c84299' : ink.faint;
                    ctx.textAlign = 'right';
                    drawText(ctx, fitText(c.container.label, room, 'small'), bx + panelW - padX, base, 'small');
                }
            });

            ctx.textAlign = 'left';
            return;
        }

        // ── Single-task prompt: by the station's mode, with the work's quality and grade ──────
        const { task, container } = p.offer;
        const { status, quality } = workStatus(game.world, doerOf(game.player), task);
        const q = p.live ? p.live.quality : quality, target = task.quality.target;
        const progress = `${q}/${target}${q > 0 && target > 0 ? ` ${gradeFromPct(q / target)}` : ''}`;
        const waiting = p.live && p.live.station.queue(game.world).length ? ' · someone waits' : '';
        const label = mode === 'submit'    ? (handsIn(task, container) ? `E: Hand in — ${container.label}` : `E: ${task.label}`)
                    : mode === 'passive'   ? (task.quality.max ? `${task.label} — ${q}/${task.quality.max}` : task.label)   // (nothing to count: hanging out with Jordan)
                    : mode === 'triggered' ? (p.live ? `${task.label} — running… ${progress}` : `E: Start — ${task.label}`)
                    : p.live               ? `${task.label} — ${progress}${waiting}`
                    : status === 'in-progress' ? `E: Continue — ${task.label} [${progress}]`
                    : `E: Start — ${task.label}`;
        game.promptBox = this.drawPromptChip(ctx, p, mode, label,
            mode === 'submit' ? '#a78bfa' : mode === 'triggered' ? '#29b6f6' : '#f5c842',
            p.live && p.live.stepLength() > 0 ? p.live.elapsed / p.live.stepLength() : null,
            zoneTag(game.world, doerOf(game.player), task));
    }

    // The prompt's chip, above the head so the figure (seated or standing) stays in view, or at a
    // table reached across, under the feet (promptUnder): the
    // mode's icon, the label and, with `tag`, the task's zone against you (zoneTag); with `step`
    // (0..1), a bar along its foot filling toward the next step while a run is live, so holding E
    // never looks dead
    drawPromptChip(ctx, p, mode, label, color, step = null, tag = null) {
        const tw = ICON_SIZE + 4 + textWidth(label, 'textBold') + textWidth(zoneText(tag), 'textBold') + 12;
        const cx = p.x - tw / 2, cy = promptUnder(p) ? p.footY + 4 : p.headY - 4 - ICON_SIZE;
        drawPanel(ctx, 'chip', cx, cy, tw, ICON_SIZE);
        if (step !== null) {
            ctx.fillStyle = '#333';
            ctx.fillRect(cx + 4, cy + ICON_SIZE - 5, tw - 8, 3);
            ctx.fillStyle = color;
            ctx.fillRect(cx + 4, cy + ICON_SIZE - 5, Math.round((tw - 8) * Math.min(1, step)), 3);
        }
        drawIcon(ctx, `mode_${mode}`, cx, cy);
        ctx.fillStyle = color;
        ctx.textAlign = 'left';
        drawText(ctx, label, cx + ICON_SIZE + 4, cy + 23, 'textBold');
        drawZoneTag(ctx, tag, cx + ICON_SIZE + 4 + textWidth(label, 'textBold'), cy + 23, false, 'textBold');
        return { x: cx, y: cy, w: tw, h: ICON_SIZE };
    }

    // ── Screen-space ──────────────────────────────────────────────────────────

    // When the nearest next station is off screen, a gold arrow at the view's edge pointing at it,
    // on the line from the view's centre
    drawNextArrow(ctx, game, stations) {
        if (!stations.length) return;
        const P = params.POINTER, cam = game.camera || { x: 0, y: 0 }, me = entityCentre(game.player);
        const s = stations.reduce((a, b) => getDistance(me, a) <= getDistance(me, b) ? a : b);
        const W = ctx.canvas.width, H = ctx.canvas.height - UI_HEIGHT, x = s.x - cam.x, y = s.y - cam.y;
        if (x >= 0 && x < W && y >= 0 && y < H) return;
        const cx = W / 2, cy = H / 2, dx = x - cx, dy = y - cy, m = P.EDGE;
        const t = Math.min((cx - m) / Math.abs(dx || 1e-9), (cy - m) / Math.abs(dy || 1e-9));
        const ax = cx + dx * t, ay = cy + dy * t, a = Math.atan2(dy, dx), n = P.ARROW;
        ctx.save();
        ctx.translate(Math.round(ax), Math.round(ay));
        ctx.fillStyle = 'rgba(16, 16, 36, 0.8)';                  // a dark disc under it, to stand off any ground
        ctx.beginPath();
        ctx.arc(0, 0, n * 1.05, 0, Math.PI * 2);
        ctx.fill();
        ctx.rotate(a);
        ctx.fillStyle = P.COLOR;
        ctx.strokeStyle = '#1a1a2e';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(n * 0.85, 0);                                // a block arrow: head, then shaft
        ctx.lineTo(0, -n * 0.65);
        ctx.lineTo(0, -n * 0.25);
        ctx.lineTo(-n * 0.75, -n * 0.25);
        ctx.lineTo(-n * 0.75, n * 0.25);
        ctx.lineTo(0, n * 0.25);
        ctx.lineTo(0, n * 0.65);
        ctx.closePath();
        ctx.stroke();
        ctx.fill();
        ctx.restore();
    }

    // The work list, top right: each open container with something open now (a homework, or a
    // course in a session's window), its name and when it's due, then a line per task: its
    // status, name, progress toward its target and grade. A hand-in shows once it can be done
    drawProjectPanel(ctx, game) {
        if (!game.courses || !game.player) return;
        const W = game.world;
        // a container that's done (its goals met) leaves the list; its tasks stay at their stations
        const all = workLists(game);
        if (!all.length) return;
        const tracked = trackedOf(game, all);
        // (an overdue homework's one line, its name and "late", till it's tracked: byDeadline; and a
        // shift not begun, its name and time, till its line is up, an hour before, or it's tracked)
        const ahead = l => !!l.c.shift && l.c.windows.every(w => W.now < w.from);
        const lists = shownOrder(all, tracked, game.player.settings.tracked).map(l => (l.late || ahead(l)) && l.c !== tracked ? { ...l, rows: [], pending: [], folded: true } : l);

        const panelW  = game.projectListCollapsed ? 260 : 340;   // narrower collapsed (P): titles only
        const margin  = 10;
        const lineH   = TEXT_LINE + 2;       // a task's line
        const headH   = 2 * TEXT_LINE + 4;   // a container's name and when it's due
        const pad     = 10;
        const collapsed = !!game.projectListCollapsed;
        const actionable = l => l.rows.some(r => r.status === 'available' || r.status === 'in-progress');

        let totalH = margin;
        // a container's prompt (what a programming assignment's handout says) and progress (what's
        // left before it's done: the textbook's chapters short), on lines of their own under its name
        // (a homework only waiting on its mark shows that, not its prompt or its code's lines)
        for (const l of lists) l.progress = (l.rows.length ? [l.c.prompt && l.c.prompt(W), l.c.progress && l.c.progress(W)] : []).filter(Boolean)
            .flatMap(text => wrapText(text, panelW - 16, 'note'));
        // (each wrapped to the panel, its icon on its first line: "Needs the handout: Dr. Marriott's
        // office hours" is wider than a row)
        for (const l of lists) l.code = (l.rows.length ? this.codeRows(game, l.c) : [])
            .flatMap(r => wrapText(r.text, panelW - 40, 'note').map((text, i) => ({ icon: i ? null : r.icon, text })));
        // (a homework needing its handout: its rows folded away, all locked till it's in hand)
        for (const l of lists) if (handoutNeeded(W, l.c)) l.rows = [];
        // an order (entities/orders.js), or a fault nobody's asked about, is one line, its row: what,
        // its patience left (an order's) and where
        const single = l => !!(l.c.order || l.c.fault);
        for (const l of lists) totalH += collapsed || l.folded ? lineH + (collapsed ? 0 : pad) : (single(l) ? 0 : headH) + l.progress.length * TEXT_LINE + (l.rows.length + l.code.length + l.pending.length) * lineH + pad;
        totalH += collapsed ? margin : lineH;   // expanded, the hint line at its foot
        // The tracked entry's name, starred in the pointer's gold (its stations lit: drawNext)
        const title = (l, w) => {
            const star = l.c === tracked ? '\u2605 ' : '', late = l.late ? ' \u00b7 late' : '';
            ctx.fillStyle = star ? '#f5c842' : l.c.handedIn ? ink.title : '#a0c4ff';
            drawText(ctx, fitText(star + l.c.label, w - textWidth(late, 'textBold'), 'textBold') + late, px + 8, curY + 14, 'textBold');
        };

        const canvasW = ctx.canvas.width;
        const canvasH = ctx.canvas.height - UI_HEIGHT;
        const px = canvasW - panelW - margin;
        const py = margin;
        const panelH = Math.min(totalH, canvasH - margin * 2);

        drawPanel(ctx, 'list', px, py, panelW, panelH);
        const ink = PANEL_LOOKS.list.ink;

        ctx.save();
        ctx.beginPath();
        ctx.rect(px, py, panelW, panelH);
        ctx.clip();

        let curY = py + margin;
        if (collapsed) {
            for (const l of lists) {
                title(l, panelW - 36);
                if (actionable(l)) {
                    ctx.fillStyle = '#f5c842';
                    ctx.beginPath();
                    ctx.arc(px + panelW - 14, curY + 9, 5, 0, Math.PI * 2);
                    ctx.fill();
                }
                curY += lineH;
            }
            ctx.restore();
            return;
        }
        // The right of a task's line: its progress bar, then its grade
        const gradeX = px + panelW - 8, barW = 44, barX = gradeX - 32 - barW;   // room for "5/3" or a grade

        // Its second line, by what it is: a homework's due date; office hours' end; a lecture's or
        // exam's building and, while you can still attend it, the time to be at a desk by, then
        // its start or its end; open all quarter (the textbook); open until a time (a practice
        // exam, until the exam); and its hint, if it has one
        const header = c => {
            if (c.header) return c.header(W);                  // its own (a shift's)
            const o = c.offered(W.now)[0], w = o && o.window, hint = c.hint ? ` · ${c.hint}` : '';
            const open = kinds => c.windows.find(x => kinds.includes(x.kind) && W.now >= x.from && W.now < x.to);
            const attend = open(['attend']), session = open(['class', 'exam']);
            if (c.handedIn) return `due ${whenText(c.windows[0].to)}, week ${minuteParts(c.windows[0].to).week}${hint}`;
            if (!w) return c.hint || '';                       // (nothing open: only waiting on a mark)
            if (w.kind === 'office-hours') return `office hours, until ${clockText(w.to)}${hint}`;
            if (attend && W.happened(c.holder, `attended:${attend.key}`) === undefined) return `${sessionPlace(game, c, attend)}, sit by ${clockText(attend.by)}${hint}`;
            if (session) return `${sessionPlace(game, c, session)}, until ${clockText(session.to)}${hint}`;
            if (attend) return `${sessionPlace(game, c, attend)}, starts ${clockText(sessionOf(c, attend).from)}${hint}`;
            if (w.from !== undefined) return `in session until ${clockText(w.to)}${hint}`;
            if (w.to >= Number.MAX_SAFE_INTEGER) return `open all quarter${hint}`;
            return `open until ${whenText(w.to)}${hint}`;
        };

        lists.forEach((l, i) => {
            const isClass = !l.c.handedIn, one = single(l);
            if (l.folded) {
                title(l, panelW - 16);
                curY += lineH;
            } else if (!one) {
                title(l, panelW - 16);
                ctx.fillStyle = isClass ? '#5a7aaa' : '#7986cb';
                drawText(ctx, fitText(header(l.c), panelW - 16, 'note'), px + 8, curY + 14 + TEXT_LINE, 'note');
                curY += headH;
            }
            for (const line of l.progress) {
                drawText(ctx, line, px + 8, curY + 10, 'note');
                curY += TEXT_LINE;
            }
            for (const row of l.code) {
                if (row.icon) drawIcon(ctx, row.icon, px + 8, curY + 1, 0, 1);
                ctx.fillStyle = ink.text;
                drawText(ctx, row.text, px + 28, curY + 14, 'note');
                curY += lineH;
            }

            for (const r of l.rows) {
                const base = curY + 14, { task, where } = r, target = task.quality.target;
                const live = game.interactionPrompt && game.interactionPrompt.live;
                const quality = live && live.task.label === task.label ? live.quality : r.quality;   // as it's worked
                const going = r.status === 'in-progress' || (r.status === 'available' && quality > 0);
                const status = going && target > 0 && quality >= target ? 'target' : going ? 'in-progress' : r.status;
                if (task.produces.some(p => p.event && p.event.startsWith('submitted:'))) {
                    ctx.fillStyle = '#a78bfa';
                    drawText(ctx, fitText(`! ${task.label} · ${where}`, panelW - 16, 'note'), px + 8, base, 'note');
                    curY += lineH;
                    continue;
                }
                const graded = quality > 0 && target > 0, barred = status === 'in-progress' || status === 'target';
                // what's drawn at the right: a handed-in work's grade, else how far toward its target;
                // the name ends short of it, whatever its width ("A+++")
                const mark = !graded ? null : l.c.handedIn ? { text: gradeFromPct(quality / target), font: 'bodyBold' } : { text: `${quality}/${target}`, font: 'noteBold' };
                const nameEnd = barred ? barX - 8 : mark ? gradeX - textWidth(mark.text, mark.font) - 2 : one ? px + panelW : gradeX;   // (an order has no grade: its line runs on)
                ctx.fillStyle = one && l.c === tracked ? '#f5c842' : STATUS_COLORS[status] || '#888';   // (an order's star in its status's place)
                drawText(ctx, one && l.c === tracked ? '\u2605' : STATUS_ICONS[status], px + 8, base, 'body');
                const glyph = task.kind ? `kind_${task.kind}` : task.icon, nameX = px + 26 + (glyph ? 20 : 0);
                if (glyph) drawIcon(ctx, glyph, px + 24, curY + 1, 0, 1);
                // its zone against you after its name (rowTag), the name cut short to leave it room; a
                // handed-in step's grade takes its place (done, its zone says nothing)
                const tag = one || (graded && l.c.handedIn) ? null : rowTag(W, doerOf(game.player), r), tagW = textWidth(zoneText(tag), 'note');
                const name = fitText(task.label, nameEnd - 8 - nameX - tagW, 'body');
                drawText(ctx, name, nameX, base, 'body');
                const at = nameX + textWidth(name, 'body') + drawZoneTag(ctx, tag, nameX + textWidth(name, 'body'), base) + 6;
                if (name === task.label && at < nameEnd - 24) {             // where, in the room left
                    ctx.fillStyle = '#7f8aa8';
                    drawText(ctx, fitText(`· ${where}`, nameEnd - 8 - at, 'note'), at, base, 'note');
                }
                // a handed-in work's grade; anything else (notes, a practice) how far toward its target
                if (mark) {
                    const grade = mark.text;
                    ctx.fillStyle = !l.c.handedIn ? (quality >= target ? '#9ccc65' : '#c0c0d0')
                                  : grade.startsWith('A') ? '#f5c842' : grade === 'B' ? '#81c784'
                                  : grade === 'C' ? '#ffc107' : grade === 'D' ? '#ff9800' : '#ef5350';
                    drawText(ctx, grade, gradeX, base, mark.font, undefined, 'right');
                    ctx.textAlign = 'left';
                }
                if (barred) {
                    ctx.fillStyle = '#333';
                    ctx.fillRect(barX, base - 9, barW, 8);
                    ctx.fillStyle = STATUS_COLORS[status];
                    ctx.fillRect(barX, base - 9, barW * Math.min(1, quality / Math.max(1, target)), 8);
                }
                curY += lineH;
            }
            // work handed in, waiting on its mark: dim, no pointer (entities/marking.js)
            for (const line of l.pending) {
                ctx.fillStyle = ink.dim;
                drawText(ctx, fitText(line, panelW - 16, 'note'), px + 8, curY + 14, 'note');
                curY += lineH;
            }

            curY += pad;
            if (i < lists.length - 1) {
                ctx.strokeStyle = ink.rule;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(px + 4, curY - pad / 2);
                ctx.lineTo(px + panelW - 4, curY - pad / 2);
                ctx.stroke();
            }
        });
        // the hint line: what the star means while something's lit, and the key that moves it
        ctx.fillStyle = ink.dim;
        drawText(ctx, fitText(workListHint(this.nextOnMap(game).length, lists.length), panelW - 16, 'note'), px + 8, curY + 10, 'note');

        ctx.restore();
    }

    // A programming assignment's lines under its name in the work list (entities/pilot.js): what you
    // know of its code's bugs (bugReadout: unknown, a range, found, or none), and where its
    // printout is: "job 3 of 5" in the one queue (its own and the others' ahead), in the tray, or in
    // hand with the bugs it carries; and first, while you've not got the handout its work needs
    // (late or not there: Write Code's), where it's to be had (COURSES.LATE). [{ icon, text }], none
    // for anything else
    codeRows(game, c) {
        if (!c.kinds) return [];
        const W = game.world, who = c.holder, K = c.kinds, rows = [], L = params.COURSES.LATE;
        if (handoutNeeded(W, c)) rows.push({ icon: 'it_printout', text: `${L.needs}: ${c.course.instructor}'s ${L.at}` });
        // each problem you've begun (a homework has three: easier, core, harder), named if more than one
        const begun = (c.problems || [{ kinds: K }]).filter(p => W.held(who, p.kinds.code).length);
        for (const p of begun) {
            const readout = bugReadout(W, who, p.kinds, c.writeMarks, c.course.rules.FLAW);
            if (readout) rows.push({ text: begun.length > 1 ? `${p.name}: ${readout}` : readout,
                                     icon: readout.startsWith('?') ? 'bug_unknown' : readout.includes('–') ? 'bug_range'
                                         : readout.startsWith('0 ') ? 'bug_fixed' : 'bug_found' });
        }
        const jobs = W.items.filter(i => i.holder === 'printer').sort((a, b) => a.id - b.id);
        const mine = jobs.findIndex(j => j.kind === `job:${K.out}` && j.maker === who);
        const count = list => list.reduce((n, j) => n + j.ahead + 1, 0);
        if (mine >= 0) rows.push({ icon: 'it_printout', text: `printing: job ${count(jobs.slice(0, mine + 1))} of ${count(jobs)}` });
        if (W.holds({ item: K.out, from: params.PRINTER.ROOM, mine: true }, who)) rows.push({ icon: 'it_printout', text: 'printout in the tray' });
        else if (W.held(who, K.out).length) rows.push({ icon: 'it_printout', text: `printout in hand, ${W.held(who, K.out)[0].bugs} ${c.course.rules.FLAW.many} in it` });
        return rows;
    }

    // The notebook or the exam sheet, top left, while you're at a pilot station that uses them:
    // the exam sheet for an exam's or practice exam's question (its band: the course, your name,
    // the clock or PRACTICE; a row per question: its kind's glyph, number, points, its zone against
    // you (zoneTag), difficulty pips (a chunk each) and progress; under them the chosen question's stem), else the notebook for anything that adds to your notes (a row per kind: its
    // glyph, name, and quality bar with the min and target ticks)
    drawPilotSheet(ctx, game) {
        const p = game.interactionPrompt;
        if (!p || !p.offer || !game.player) return;
        const { task, window: w, container } = p.offer, course = container.course;
        if (!course || !course.pilot) return;
        const W = game.world, who = game.player.agent.name, k = params.ART_SCALE, x = 10, y = 10;
        const question = /-q\d+$/.test(task.id), practice = container.label.includes('Practice');
        if (question) {
            const qs = (practice ? w.tasks.filter(t => t.station === task.station) : w.tasks);
            const rowH = 7 * k * 2, width = 380, stem = task.stem ? wrapText(task.stem, width - 16, 'note') : [];
            const height = 20 * k + qs.length * rowH + (stem.length ? stem.length * TEXT_LINE + 10 : 0);
            drawPanel(ctx, 'exam', x, y, width, height);
            const ink = PANEL_LOOKS.exam.ink;
            drawText(ctx, courseCode(container.label), x + 6, y + 9 * k, 'noteBold', '#f0e4c8');
            drawText(ctx, who, x + width / 2, y + 9 * k, 'note', '#f0e4c8', 'center');
            if (practice) drawFramePiece(ctx, 'stamp_practice', x + width - 53 * k - 4, y + 2);
            else drawText(ctx, `${Math.max(0, w.to - W.now)} min`, x + width - 6, y + 9 * k, 'noteBold', '#f0e4c8', 'right');
            ctx.textAlign = 'left';
            qs.forEach((q, i) => {
                const ry = y + 20 * k + i * rowH, n = q.id.split('-q')[1];
                const answer = W.held(who, q.answer)[0];
                const live = p.live && p.live.task === q ? p.live.quality : null;
                const got = live !== null ? live : answer ? answer.quality : 0;
                if (q === task) { ctx.fillStyle = 'rgba(245,200,66,0.18)'; ctx.fillRect(x, ry - 2, width, rowH); }
                drawIcon(ctx, `kind_${q.kind}`, x + 4, ry + 4, 0, 1);
                const pts = `Q${n}  ${q.quality.max} pts`;
                drawText(ctx, pts, x + 26, ry + 17, 'note', ink.text);
                drawZoneTag(ctx, zoneTag(W, doerOf(game.player), q), x + 26 + textWidth(pts, 'note'), ry + 17, true);
                // its difficulty, a pip a chunk (to the nearest), so a sheet shows its spread: drawn
                // filled or hollow here, since the sheet's pip_on and pip_off read alike
                const chunks = Math.round(q.difficulty / params.CORE.CHUNK);
                for (let d = 0; d < 4; d++) {
                    const px = x + width - 140 + d * 20, py = ry + 7;
                    ctx.fillStyle = ink.text;
                    if (d < chunks) ctx.fillRect(px, py, 12, 12);
                    else { ctx.fillRect(px, py, 12, 2); ctx.fillRect(px, py + 10, 12, 2); ctx.fillRect(px, py, 2, 12); ctx.fillRect(px + 10, py, 2, 12); }
                }
                drawText(ctx, `${got}/${q.quality.max}`, x + width - 8, ry + 17, 'note', ink.text, 'right');
                ctx.textAlign = 'left';
            });
            stem.forEach((line, i) => drawText(ctx, line, x + 8, y + 20 * k + qs.length * rowH + 4 + (i + 1) * TEXT_LINE - 4, 'note', ink.text));
            return;
        }
        if (!task.kind && !task.produces.some(pr => pr.item && pr.item.startsWith('notes:'))) return;
        const N = course.rules.NOTES, kinds = course.rules.KINDS, rowH = 6 * k * 2, width = 260, height = 6 * k + (kinds.length + 1) * rowH;
        drawPanel(ctx, 'notebook', x, y, width, height);
        const ink = PANEL_LOOKS.notebook.ink;
        drawText(ctx, `Notes — ${courseCode(course.label)}`, x + 14 * k, y + 6 * k + 16, 'noteBold', ink.title);
        kinds.forEach((kind, i) => {
            // the notes as they are, or while a run is adding to them, as it goes
            const liveNotes = p.live && p.live.task.produces.some(pr => pr.item === notesOf(course, kind) && pr.resume);
            const ry = y + 6 * k + (i + 1) * rowH, q = liveNotes ? p.live.quality : (W.held(who, notesOf(course, kind))[0] || { quality: 0 }).quality;
            const bx = x + 14 * k + 120, bw = width - (bx - x) - 12, at = v => bx + bw * v / N.max;
            drawIcon(ctx, `kind_${kind}`, x + 14 * k, ry + 3, 0, 1);
            drawText(ctx, kind, x + 14 * k + 20, ry + 16, 'note', kind === task.kind ? ink.title : ink.text);
            ctx.fillStyle = ink.rule;
            ctx.fillRect(bx, ry + 8, bw, 6);
            ctx.fillStyle = q >= N.target ? '#4caf50' : q >= N.min ? '#ffc107' : '#c0583e';
            ctx.fillRect(bx, ry + 8, bw * Math.min(1, q / N.max), 6);
            drawIcon(ctx, 'mark_min', at(N.min) - 8, ry + 3, 0, 1);
            drawIcon(ctx, 'mark_target', at(N.target) - 8, ry + 3, 0, 1);
        });
    }

    drawNotifications(ctx, game) {
        for (const { n, x, y, w, h } of topChips(game, ctx.canvas.width).filter(c => c.n)) {
            ctx.globalAlpha = Math.min(n.timer, 1.0);
            drawPanel(ctx, 'chip', x, y, w, h);
            ctx.fillStyle = PANEL_LOOKS.chip.ink.text;
            drawText(ctx, n.message, x + 10, y + 18, 'large');
            ctx.globalAlpha = 1;
        }
    }
}

// (91) Whether the prompt goes under the player's feet, not over their head: at a station reached
// across a table (its `reach`: the book club's), where who's talking and what they hold up sit
// above you (the lead, 1-1: "Read Casey's notes" covered Casey and her notebook)
const promptUnder = p => !!p.station && !!p.station.reach;
