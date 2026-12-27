// RegistrationSystem
// Handles the Registration Office interaction:
//   - Proximity prompt at registration-desk station
//   - Course selection panel (↑↓ navigate, E enroll, Esc close)
//   - On enroll: deducts the tuition and adds the course's container (entities/courses.js, enrolIn)
//
// Active during registration window (week 1, or break week per Quarter).
// Sets game.activePanel = 'registration' while panel is visible.

class RegistrationSystem {
    constructor() {
        this.open          = false;
        this.selectedIndex = 0;
        this.keys          = new KeyEdge();
    }

    update(deltaTime, game) {
        if (!game.ctx) return;
        if (game.paused) return;
        if (game.activePanel === 'scene') return;

        const player = game.player;
        if (!player) return;

        const desk = game.stationMap && game.stationMap['registration-terminal'];
        if (!desk) return;

        // ── Key state ────────────────────────────────────────────────────────
        const eTap   = this.keys.tap('e',         game.keys);
        const escTap = this.keys.tap('Escape',     game.keys);
        const upTap  = this.keys.tap('ArrowUp',   game.keys) || this.keys.tap('w', game.keys);
        const dwnTap = this.keys.tap('ArrowDown',  game.keys) || this.keys.tap('s', game.keys);

        // ── Reach: E opens the desk while it is E's target (interactTarget); an open panel
        // stays until the player walks off (LEAVE_RADIUS) ──────────────────────
        const cx = player.position.x + player.drawWidth / 2, cy = player.position.y + player.drawHeight / 2;
        const near = this.open ? getDistance({ x: cx, y: cy }, desk) < params.LEAVE_RADIUS
                               : !!game.interactTarget && game.interactTarget.station === desk;

        // ── Registration window ──────────────────────────────────────────────
        const inWindow = !game.clock || !game.quarter ||
                         game.quarter.isRegistrationOpen(game.clock.week);

        const courses = game.availableCourses || [];

        // ── Panel open ───────────────────────────────────────────────────────
        if (this.open) {
            // Close if player walks away, presses Esc, or week has passed
            if (!near || escTap || !inWindow) {
                this._close(game);
            } else {
                if (upTap)  this.selectedIndex = (this.selectedIndex - 1 + courses.length) % Math.max(1, courses.length);
                if (dwnTap) this.selectedIndex = (this.selectedIndex + 1) % Math.max(1, courses.length);
                if (eTap)   this._tryEnroll(game, player, courses[this.selectedIndex]);
            }

            game.activePanel = 'registration';
            this._drawPanel(game, player, courses);
            return;
        }

        // ── Panel closed ─────────────────────────────────────────────────────
        // Only clear activePanel if we own it — don't clobber other panels.
        if (game.activePanel === 'registration') game.activePanel = null;
        if (game.activePanel) return;

        if (near && inWindow) {
            if (eTap) {
                this.open          = true;
                this.selectedIndex = 0;
                game.activePanel = 'registration';
            } else {
                this._drawPrompt(game, desk, inWindow);
            }
        }
    }

    // ── Enrollment ───────────────────────────────────────────────────────────

    _tryEnroll(game, player, course) {
        if (!course) return;
        const who = player.agent.name;

        if (this._enrolled(game, who, course)) {
            game.notifications.unshift({ message: `Already enrolled: ${course.label}`, timer: 3 });
            return;
        }

        const agent = player.agent;
        if (agent.money < course.cost) {
            game.notifications.unshift({ message: `Not enough funds (need $${course.cost})`, timer: 3 });
            return;
        }

        const container = this._courseFor(game, who, course);
        if (!container.windows.length) {
            game.notifications.unshift({ message: `${course.label} has no sessions left this quarter`, timer: 4 });
            return;
        }
        const clash = this._clash(game, who, container);
        if (clash) {
            game.notifications.unshift({ message: `Conflict: ${course.label} overlaps ${clash.label}`, timer: 4 });
            return;
        }

        agent.money -= course.cost;     // tuition, the course's fee
        enrolWith(game.world, who, course);                // your first course, Jordan takes too (DEVPLAN item 72)
        game.world.happen(who, `enrolled:${course.id}`);   // holding it: the courses are rebuilt from this
        if (course.onEnrol) course.onEnrol(game.world, course, who);
        syncCourses(game, true);
        game.notifications.unshift({ message: `Enrolled in ${course.label}`, timer: 5 });
    }

    // Whether `who` is enrolled in a course
    _enrolled(game, who, course) {
        return game.courses.some(c => c.course === course && c.holder === who);
    }

    // The course's container for `who`, as if enrolling now (courseOf)
    _courseFor(game, who, course) {
        return courseOf(game, who, course, game.world.now);
    }

    // An enrolled course of `who`'s whose sessions overlap the container's, or null
    _clash(game, who, container) {
        const overlap = (a, b) => a.from < b.to && b.from < a.to;
        return game.courses.find(c => c.holder === who && !c.closedIn(game.world) &&
            c.windows.some(a => container.windows.some(b => overlap(a, b)))) || null;
    }

    _hasConflict(game, course) {
        const who = game.player.agent.name;
        return !!this._clash(game, who, this._courseFor(game, who, course));
    }

    _close(game) {
        this.open        = false;
        game.activePanel = null;
        game.world.happen(game.player.agent.name, 'registration-exited');
    }

    // ── Drawing ──────────────────────────────────────────────────────────────

    // Open in the plank's ink, closed in its dim
    _drawPrompt(game, desk, inWindow) {
        drawPromptSign(game, inWindow ? 'E: Registration Office' : 'Registration Closed',
                       inWindow ? PANEL_LOOKS.sign.ink.text : PANEL_LOOKS.sign.ink.dim);
    }

    _drawPanel(game, player, courses) {
        const ctx = game.ctx;
        const cw  = ctx.canvas.width;
        const ch  = ctx.canvas.height;

        const panelW  = 560;
        const rowH    = 3 * TEXT_LINE + 20;   // name, instructor and times, rewards
        const headerH = 64;
        const footerH = 44;
        const panelH  = headerH + courses.length * rowH + footerH;
        const px      = Math.round((cw - panelW) / 2);
        const py      = Math.round((ch - panelH) / 2);

        ctx.save();

        drawPanel(ctx, 'window', px, py, panelW, panelH);
        const ink = PANEL_LOOKS.window.ink;

        // Header
        ctx.fillStyle    = onPaper('#f5c842');
        ctx.textAlign    = 'center';
        ctx.textBaseline = 'middle';
        drawText(ctx, 'Registration Office', px + panelW / 2, py + 22, 'title');

        ctx.fillStyle = ink.dim;
        drawText(ctx, `Available funds: $${player.agent.money}`, px + panelW / 2, py + 46, 'text');

        // Divider
        ctx.strokeStyle = ink.rule;
        ctx.lineWidth   = 1;
        ctx.beginPath();
        ctx.moveTo(px + 16, py + headerH);
        ctx.lineTo(px + panelW - 16, py + headerH);
        ctx.stroke();

        // Course rows
        for (let i = 0; i < courses.length; i++) {
            const course   = courses[i];
            const rowY     = py + headerH + i * rowH;
            const selected = i === this.selectedIndex;
            const enrolled = this._enrolled(game, player.agent.name, course);
            const canAfford = player.agent.money >= course.cost;

            if (selected) drawRowWash(ctx, px + 6, rowY + 4, panelW - 12, rowH - 8);

            // The department's icon, then the course name
            const textX = px + 16 + ICON_SIZE + 12;
            if (SKILL_ICONS[course.domainSkill]) drawIcon(ctx, SKILL_ICONS[course.domainSkill], px + 16, rowY + 10);
            ctx.textAlign    = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillStyle    = enrolled ? onPaper('#81c784') : (selected ? onPaper('#f5c842') : ink.text);
            drawText(ctx, course.label, textX, rowY + 20, 'largeBold');

            // Schedule + rewards
            ctx.fillStyle = ink.faint;
            const instrLabel = course.instructor ? `${course.instructor}  \u00b7  ` : '';
            drawText(ctx, `${instrLabel}${course.scheduleText}`, textX, rowY + 20 + TEXT_LINE, 'body');
            ctx.fillStyle = ink.hint;
            drawText(ctx, course.rewardText, textX, rowY + 20 + 2 * TEXT_LINE, 'body');

            // Cost / status / conflict (right side)
            const hasConflict = !enrolled && this._hasConflict(game, course);
            ctx.textAlign = 'right';
            if (enrolled) {
                ctx.fillStyle = onPaper('#81c784');
                drawText(ctx, '✓ Enrolled', px + panelW - 20, rowY + 20, 'largeBold');
            } else if (hasConflict) {
                ctx.fillStyle = onPaper('#e05555');
                drawText(ctx, '⚠ Conflict', px + panelW - 20, rowY + 20, 'largeBold');
            } else {
                ctx.fillStyle = onPaper(canAfford ? '#f5c842' : '#c0392b');
                drawText(ctx, `$${course.cost}`, px + panelW - 20, rowY + 20, 'largeBold');
            }
        }

        if (courses.length === 0) {
            ctx.textAlign    = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle    = ink.hint;
            drawText(ctx, 'No courses available', px + panelW / 2, py + headerH + 30, 'large');
        }

        // Footer
        const footerY = py + headerH + courses.length * rowH;
        ctx.strokeStyle = ink.rule;
        ctx.lineWidth   = 1;
        ctx.beginPath();
        ctx.moveTo(px + 16, footerY + 6);
        ctx.lineTo(px + panelW - 16, footerY + 6);
        ctx.stroke();

        ctx.textAlign    = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle    = ink.hint;
        drawText(ctx, '↑↓ select   E enroll   F calendar   Esc close', px + panelW / 2, footerY + 26, 'body');

        ctx.restore();
    }

}
