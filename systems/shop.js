// ShopSystem
// Handles the café counter, bookstore register and sandwich counter:
//   Proximity → E opens shop panel → ↑↓ navigate → E buy → Esc close
//
// Goods kept (a notebook, a textbook) become world items held by the buyer. Consumables apply wellbeing effect immediately
// (consumed on the spot — 90s campus, no takeout bags). A shop serves while its keeper is in it
// on shift (DEVPLAN items 65 (i) and 88; params.POSTS, entities/posts.js: postOpen), so there are no
// hours to keep apart. Closed, its prompt says when
// it opens and who opens it, E does nothing, and an open panel closes.
// Sets game.activePanel = 'shop' while panel is visible (blocks NPC dialogue).
// A job's counter (params.JOBS, its COUNTER) is where you deal with the job (DEVPLAN items 62a and
// 73; entities/job.js): under its goods (the café's), "Ask about shifts" (its words) once you've
// heard it's hiring, and while you hold the job "Block off a shift", "Drop a shift" (each a list of
// its own) and "Quit the job"; the panel says why one is refused. A job ASKED of its manager (the
// aide's, at Sam's desk: design/lab-aide.md §1) is dealt with while they see you: E asks (an
// order, entities/orders.js), and the panel opens once they're seeing you, only while they're the
// one on; it closes, and the order ends, when you're done. Until you've heard of the job, it's
// him you talk to there.

// Wellbeing a purchase restores: a small boost (coffee, a side), a meal, a good meal
const WELLBEING_SMALL = 10, WELLBEING_MEAL = 20, WELLBEING_GOOD_MEAL = 30;

const SHOP_CATALOGS = {
    'cafe-counter': {
        name: 'Campus Café',
        accent: '#f9a825',
        icon: 'shop_cafe',
        items: [
            { id: 'coffee',     name: 'Coffee',     type: 'consumable',
              cost:  2, effect: { stat: 'wellbeing', amount: WELLBEING_SMALL },
              desc: 'Short wellbeing boost.' },
            { id: 'meal-basic', name: 'Basic Meal', type: 'food',
              cost:  5, effect: { stat: 'wellbeing', amount: WELLBEING_MEAL },
              desc: 'Restores wellbeing.' },
        ],
    },
    // Owen's menu (CONTENT.md, "Owen's Sandwich Shop (menu)"); no sandwich badge yet, so the cup
    'sandwich-counter': {
        name: "Owen's Sandwich Shop",
        accent: '#6b8e4e',
        icon: 'shop_cafe',
        items: [
            { id: 'turkey-swiss', name: 'Turkey & Swiss',  type: 'food',
              cost: 5, effect: { stat: 'wellbeing', amount: WELLBEING_MEAL },
              desc: 'On sourdough. A meal.' },
            { id: 'the-cascade',  name: 'The Cascade',     type: 'food',
              cost: 8, effect: { stat: 'wellbeing', amount: WELLBEING_GOOD_MEAL },
              desc: 'Roast beef, cheddar, horseradish, hoagie.' },
            { id: 'clam-chowder', name: 'Clam Chowder',    type: 'food',
              cost: 4, effect: { stat: 'wellbeing', amount: WELLBEING_SMALL },
              desc: 'With bread. Less than a meal.' },
            { id: 'chips',        name: 'Chips',           type: 'consumable',
              cost: 1, effect: { stat: 'wellbeing', amount: WELLBEING_SMALL },
              desc: 'A small boost.' },
            { id: 'soda-water',   name: 'Soda or Water',   type: 'consumable',
              cost: 1, effect: { stat: 'wellbeing', amount: WELLBEING_SMALL },
              desc: 'A small boost.' },
        ],
    },
    // Sam's desk, where you deal with the aide's job (its panel has no goods)
    'aide-desk': {
        name: 'CS Lab',
        accent: '#90a4ae',
        icon: 'skill_cs',
        items: [],
    },
    'bookstore-register': {
        name: 'Campus Bookstore',
        accent: '#8d6e63',
        icon: 'shop_bookstore',
        items: [
            { id: 'notebook',      name: 'Notebook',        type: 'book',
              cost:  3, effect: null, desc: 'Required for note-taking tasks.' },
            // the textbook you own (its `course`'s OWNED_BOOK, a world item: `own` its facts): reads every
            // chapter at any seat, never due back. Used and new read the same for now
            { id: 'textbook-used', name: 'Textbook (used)', type: 'book', own: { used: 1 }, course: 'cs-101',
              cost: 25, effect: null, desc: 'All chapters, any seat. May have margin notes.' },
            { id: 'textbook-new',  name: 'Textbook (new)',  type: 'book', own: { used: 0 }, course: 'cs-101',
              cost: 50, effect: null, desc: 'All chapters, any seat. Clean pages.' },
        ],
    },
};

// The post that opens a shop (params.POSTS, its `shop`: the shop's customer station type), or null
const shopPost = type => Object.keys(params.POSTS).find(p => params.POSTS[p].shop === type) || null;

// The job dealt with at a counter (its COUNTER), or null
const jobAt = type => allJobs().find(J => J.COUNTER === type) || null;

// Whether a counter is one to deal with: a shop's, always; a job's asked of its manager (Sam's
// desk), once you've heard of the job or hold it (till then it's him you talk to there)
function shopShown(game, type) {
    const J = jobAt(type), me = game.player && game.player.agent.name;
    return !J || !J.ASKED || (!!game.world && !!me && (game.world.happened(me, heardOf(J)) !== undefined || employed(J, game.world, me)));
}

// Whether a shop serves now: while its keeper is in it on shift (postOpen); a shop with no post,
// always; a job asked of its manager, while they're the one on (serverNow)
function shopOpen(game, type) {
    const J = jobAt(type);
    if (J && J.ASKED) return serversNow(game, J.POST).some(s => s.holder === J.MANAGER);
    const post = shopPost(type);
    return !post || postOpen(game, post);
}

// What you read at a job's counter asked of its manager while your ask waits: the post's `busy`
// words while they're with someone else (orderLine), else the job's `wait` words (CONTENT §3)
function askWaitLine(game, J, o) {
    return orderLine(game, o.maker, game.stationMap[o.kind.slice('order:'.length)]) || fillIn(J.WORDS.wait, { boss: firstName(J.MANAGER) });
}

// A closed shop's line: when it opens, and who opens it ("opens at 7 AM, when Dani's in")
function closedText(game, type) {
    const J = jobAt(type);
    if (J && J.ASKED) return fillIn(J.WORDS.notOn, { boss: firstName(J.MANAGER) });
    const name = SHOP_CATALOGS[type].name, post = shopPost(type), next = post && postOpensAt(game, post);
    return next ? `${name}: closed (opens at ${clockText(next.from).replace(':00', '')}, when ${firstName(next.who)}'s in)` : `${name}: closed`;
}

class ShopSystem {
    constructor() {
        this.open          = false;
        this.selectedIndex = 0;
        this.activeStation = null;
        this.menu          = 'main';       // the café counter's job lists: 'main', 'block' or 'drop'
        this.keys          = new KeyEdge();
    }

    // The panel's rows: the shop's goods ({ item }), then at a job's counter its rows ({ name,
    // desc, tag, act }), in the list `this.menu` has open
    _rows(game, player, type) {
        const goods = this.menu === 'main' ? SHOP_CATALOGS[type].items.map(item => ({ item })) : [], J = jobAt(type);
        return J ? [...goods, ...this._jobRows(J, game, player.agent.name)] : goods;
    }

    // A job's rows at its counter
    _jobRows(J, game, who) {
        const W = game.world, boss = firstName(J.MANAGER), favor = n => `${n} favor`;
        const back = { name: '← Back', desc: '', act: () => { this.menu = 'main'; this.selectedIndex = 0; } };
        if (this.menu === 'block') return [...blockable(J, game, who).map(s => ({
            name: `Block off ${shiftText(s, true)}`, desc: s.blocked ? 'Blocked off' : `${boss} won't put you on it`, tag: s.blocked ? '' : favor(J.BLOCK_FAVOR),
            act: () => { const r = blockShift(J, game, who, s.day); notify(game, r.ok ? `Blocked off ${shiftText(s, true)}` : r.why, 4); } })), back];
        if (this.menu === 'drop') return [...shiftsOf(J, W, who).filter(s => W.now < s.from).map(s => ({
            name: `Drop ${shiftText(s, true)}`, desc: 'Gone, unpaid', tag: favor(J.DROP_FAVOR),
            act: () => { const r = dropShift(J, game, who, s.day); notify(game, r.ok ? `Dropped ${shiftText(s, true)}` : r.why, 4); } })), back];
        if (!employed(J, W, who)) {
            if (W.happened(who, heardOf(J)) === undefined) return [];
            const can = canAsk(J, game, who);
            return [{ name: J.WORDS.ask, desc: can.ok ? `${J.WORDS.kind} shifts, $${J.PAY} each; ${boss} sets the schedule` : can.why, tag: '',
                act: () => { const r = askAboutShifts(J, game, who); notify(game, r.ok ? `${J.WORDS.hired} ${scheduleNotice(J, r.slots)}` : r.why, 8); } }];
        }
        const blocked = blockable(J, game, who).filter(s => s.blocked).length;
        return [
            { name: 'Block off a shift…', desc: `Next week's schedule: ${blocked} of ${J.BLOCK_MAX} blocked off`, tag: favor(J.BLOCK_FAVOR),
              act: () => { this.menu = 'block'; this.selectedIndex = 0; } },
            { name: 'Drop a shift…', desc: (n => `${n} shift${n === 1 ? '' : 's'} still to come`)(shiftsOf(J, W, who).filter(s => W.now < s.from).length), tag: favor(J.DROP_FAVOR),
              act: () => { this.menu = 'drop'; this.selectedIndex = 0; } },
            { name: 'Quit the job', desc: 'Your shifts left are dropped', tag: favor(J.QUIT_FAVOR),
              act: () => { const r = quitJob(J, game, who); notify(game, r.ok ? J.WORDS.quit : r.why, 5); } },
        ];
    }

    update(deltaTime, game) {
        if (!game.ctx) return;
        if (game.paused) return;
        if (game.activePanel && game.activePanel !== 'shop') {
            // Another system owns the panel slot — reset shop state silently,
            // but do NOT call _close() which would clobber game.activePanel.
            this.open          = false;
            this.activeStation = null;
            return;
        }

        const player = game.player;
        if (!player) return;

        const eTap   = this.keys.tap('e',         game.keys);
        const escTap = this.keys.tap('Escape',     game.keys);
        const upTap  = this.keys.tap('ArrowUp',   game.keys) || this.keys.tap('w', game.keys);
        const dwnTap = this.keys.tap('ArrowDown',  game.keys) || this.keys.tap('s', game.keys);

        // The shop E would open: E's target, when it is a shop (interactTarget)
        const target      = game.interactTarget;
        const nearStation = target && target.kind === 'shop' ? target.station : null;

        // Panel is open, until Esc or the player walks off (LEAVE_RADIUS)
        if (this.open) {
            const open = game.stationMap[this.activeStation];
            const cx = player.position.x + player.drawWidth / 2, cy = player.position.y + player.drawHeight / 2;
            const stillNear = open && getDistance({ x: cx, y: cy }, open) < params.LEAVE_RADIUS;
            const J = open && jobAt(open.type), unseen = !!J && J.ASKED && !servedHere(game, player.agent.name, open);
            if (!stillNear || escTap || !shopOpen(game, open.type) || unseen) {
                this._close(game);
            } else {
                const rows = this._rows(game, player, open.type);
                if (this.selectedIndex >= rows.length) this.selectedIndex = 0;
                if (upTap)  this.selectedIndex = (this.selectedIndex - 1 + rows.length) % rows.length;
                if (dwnTap) this.selectedIndex = (this.selectedIndex + 1) % rows.length;
                const row = rows[this.selectedIndex];
                if (eTap && row) row.item ? this._tryBuy(game, player, open.type, row.item) : row.act();
            }
            game.activePanel = 'shop';
            if (this.open) this._drawPanel(game, player, open);
            return;
        }

        // Only clear activePanel if we own it — don't clobber other panels.
        if (game.activePanel === 'shop') game.activePanel = null;
        if (game.activePanel) return;

        if (!nearStation) return;

        // Not over an open dialogue (its E advances it)
        if (game.npcDialogue) return;

        // Closed: the prompt says when it opens, and E does nothing
        if (!shopOpen(game, nearStation.type)) {
            drawPromptSign(game, closedText(game, nearStation.type), PANEL_LOOKS.sign.ink.dim);
            return;
        }

        // A job asked of its manager: E asks, and the panel opens once they're seeing you
        const J = jobAt(nearStation.type), me = player.agent.name;
        if (J && J.ASKED && !servedHere(game, me, nearStation)) {
            if (eTap) askAt(game, me, nearStation);
            const o = orderAt(game.world, me, nearStation);
            drawPromptSign(game, o ? askWaitLine(game, J, o) : `E: Ask ${firstName(J.MANAGER)}`, o ? PANEL_LOOKS.sign.ink.dim : PANEL_LOOKS.sign.ink.text);
            return;
        }

        if (eTap || (J && J.ASKED)) {
            this.open          = true;
            this.menu          = 'main';
            this.selectedIndex = 0;
            this.activeStation = nearStation.id;
            game.activePanel   = 'shop';
            this._drawPanel(game, player, nearStation);
        } else {
            this._drawPrompt(game, nearStation);
        }
    }

    // ── Purchase logic ────────────────────────────────────────────────────────

    _tryBuy(game, player, stationType, item) {
        if (!item) return;
        if (!game.notifications) game.notifications = [];

        if (player.agent.money < item.cost) {
            game.notifications.unshift({ message: `Not enough funds (need $${item.cost})`, timer: 3 });
            return;
        }

        player.agent.money -= item.cost;

        if (item.effect) {
            // Consumable — apply immediately, no inventory entry
            if (item.effect.stat === 'wellbeing') {
                player.agent.wellbeing = Math.min(100, player.agent.wellbeing + item.effect.amount);
                player.agent.updateWellbeingState();
            }
            game.notifications.unshift({
                message: `${item.name} — wellbeing +${item.effect.amount}  ($${player.agent.money} left)`,
                timer: 4,
            });
        } else if (item.own) {
            // A thing the core's tasks use (the textbook) is the world's, held by the buyer; a used
            // copy may carry a former owner's margin notes (marginNotes)
            const course = COURSE_CATALOG.find(c => c.id === item.course), who = player.agent.name;
            const copy = game.world.make(course.rules.OWNED_BOOK, who, 0, undefined, 'bookstore', item.own);
            const margins = item.own.used ? marginNotes(game.world, course, who, copy) : [];
            game.notifications.unshift({
                message: `Bought: ${item.name}  ($${player.agent.money} left)${margins.length ? `, notes in the margins on ${margins.join(', ')}` : ''}`,
                timer: 5,
            });
        } else {
            // A thing to keep (a notebook): the world's, held by the buyer (carriedItems lists it)
            game.world.make(item.id, player.agent.name, 0, undefined, SHOP_CATALOGS[stationType].name);
            game.notifications.unshift({
                message: `Bought: ${item.name}  ($${player.agent.money} left)`,
                timer: 4,
            });
        }
    }

    _close(game) {
        // (a job asked of its manager: your order there ends with the panel)
        const at = game.stationMap && game.stationMap[this.activeStation], J = at && jobAt(at.type);
        const o = J && J.ASKED && game.player && orderAt(game.world, game.player.agent.name, at);
        if (o) endOrder(game, o);
        this.open          = false;
        this.activeStation = null;
        game.activePanel   = null;
    }

    // ── Drawing ───────────────────────────────────────────────────────────────

    _drawPrompt(game, station) {
        drawPromptSign(game, `E: ${SHOP_CATALOGS[station.type].name}`, PANEL_LOOKS.sign.ink.text);
    }

    _drawPanel(game, player, station) {
        const catalog = SHOP_CATALOGS[station.type];
        const rows    = this._rows(game, player, station.type);
        const ctx     = game.ctx;
        const cw      = ctx.canvas.width;
        const ch      = ctx.canvas.height;

        const panelW  = 520;
        const rowH    = 2 * TEXT_LINE + 24;   // name and description beside the item's icon
        const headerH = 64;
        const footerH = 44;
        const panelH  = headerH + rows.length * rowH + footerH;
        const px      = Math.round((cw - panelW) / 2);
        const py      = Math.round((ch - panelH) / 2);

        ctx.save();

        drawPanel(ctx, 'window', px, py, panelW, panelH);
        const ink = PANEL_LOOKS.window.ink;

        // Header
        ctx.fillStyle    = onPaper(catalog.accent);
        ctx.textAlign    = 'center';
        ctx.textBaseline = 'middle';
        drawText(ctx, catalog.name, px + panelW / 2, py + 22, 'title');
        drawIcon(ctx, catalog.icon, px + panelW / 2 - textWidth(catalog.name, 'title') / 2 - ICON_SIZE - 8, py + 6);

        ctx.fillStyle = ink.dim;
        drawText(ctx, `Available funds: $${player.agent.money}`, px + panelW / 2, py + 46, 'text');

        ctx.strokeStyle = ink.rule;
        ctx.lineWidth   = 1;
        ctx.beginPath();
        ctx.moveTo(px + 16, py + headerH);
        ctx.lineTo(px + panelW - 16, py + headerH);
        ctx.stroke();

        // Item rows
        const typeColors = {
            book:       '#7ab4e8',
            consumable: '#f0a87a',
            food:       '#81c784',
        };

        for (let i = 0; i < rows.length; i++) {
            const item      = rows[i].item || { ...rows[i], id: null };
            const rowY      = py + headerH + i * rowH;
            const selected  = i === this.selectedIndex;
            const canAfford = !rows[i].item || player.agent.money >= item.cost;
            const color     = rows[i].item ? typeColors[item.type] || '#ddd' : '#c8a165';

            if (selected) {
                ctx.fillStyle = `rgba(${hexToRgb(catalog.accent)},0.10)`;
                ctx.fillRect(px + 6, rowY + 4, panelW - 12, rowH - 8);
            }

            const textX = px + 16 + ICON_SIZE + 12;
            if (ITEM_ICONS[item.id]) drawIcon(ctx, ITEM_ICONS[item.id], px + 16, rowY + (rowH - ICON_SIZE) / 2);
            ctx.textAlign    = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillStyle    = onPaper(selected ? catalog.accent : color);
            drawText(ctx, item.name, textX, rowY + 20, 'largeBold');

            ctx.fillStyle = ink.faint;
            drawText(ctx, item.desc, textX, rowY + 20 + TEXT_LINE, 'body');

            ctx.textAlign = 'right';
            ctx.fillStyle = onPaper(canAfford ? catalog.accent : '#c0392b');
            drawText(ctx, rows[i].item ? `$${item.cost}` : item.tag || '', px + panelW - 20, rowY + 20, 'largeBold');
        }

        // Footer
        const footerY = py + headerH + rows.length * rowH;
        ctx.strokeStyle = ink.rule;
        ctx.lineWidth   = 1;
        ctx.beginPath();
        ctx.moveTo(px + 16, footerY + 6);
        ctx.lineTo(px + panelW - 16, footerY + 6);
        ctx.stroke();

        ctx.textAlign    = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle    = ink.hint;
        drawText(ctx, `↑↓ select   E ${rows[this.selectedIndex] && !rows[this.selectedIndex].item ? 'choose' : 'buy'}   Esc close`, px + panelW / 2, footerY + 26, 'body');

        ctx.restore();
    }

}
