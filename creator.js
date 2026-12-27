// The character creator (DEVPLAN item 86; design/character-creator.md): the screen before the
// game, on its canvas at params.CREATOR's 960 × 540 (centred in a larger window, never scaled),
// where the player types a name and dresses from the wardrobe, and sees it worn. It runs its own
// small loop before the game's (start) and, at Begin, calls `onBegin(name, outfit)` (main.js:
// startGame, which closes it). While it's up it takes the page's keys and pointer before the game
// engine's listeners see them, so nothing pressed here reaches the game.
//
// The rows run head to toe (CREATOR_ROWS). Each keeps what the player asked for and what it wears
// (creatorWear): the asked-for when it fits the rows above, else the row's fallback, with ⚠ and a
// note saying why; the asked-for is kept, so it comes back on its own once it fits. A colour row
// keeps one asked-for colour per palette: a piece with a palette of its own (the lab coat, the
// leather jacket) wears the nearest there to the one asked for in the row's own until one is picked in its
// own, and the row's own comes back with a piece that wears it. What was asked for lives only here;
// Begin takes what is worn. Surprise me dresses by the crowd's rule (dressBySeed), and everything
// it wears becomes what's asked for.
//
// The figure is dressed a few ms a frame (outfitReady), the last dressed outfit shown meanwhile, and
// every outfit the screen dressed but the one shown and the one in hand is dropped from the
// wardrobe's cache (prune); closing keeps only the chosen one.

// The rows, top to bottom: the name, the colours (`base`: the row's palette; `of`: the piece row
// it colours, whose piece may have a palette of its own) and the pieces (`slot`: the wardrobe's;
// `none`: may be none), with the two section rules between, bare lines: the rows under each say
// what they are (head, then clothes)
const CREATOR_ROWS = [
    { id: 'name', kind: 'name', label: 'Name' },
    { id: 'skin', kind: 'colour', label: 'Skin', base: 'skin' },
    { rule: true },
    { id: 'hair', kind: 'piece', label: 'Hair', slot: 'hair', none: true },
    { id: 'hairColour', kind: 'colour', label: 'colour', of: 'hair', base: 'hair' },
    { id: 'hat', kind: 'piece', label: 'Hat', slot: 'head', none: true },
    { id: 'hatColour', kind: 'colour', label: 'colour', of: 'hat', base: 'clothes' },
    { id: 'beard', kind: 'piece', label: 'Beard', slot: 'beard', none: true },
    { id: 'glasses', kind: 'glasses', label: 'Glasses' },
    { rule: true },
    { id: 'top', kind: 'piece', label: 'Top', slot: 'top' },
    { id: 'topColour', kind: 'colour', label: 'colour', of: 'top', base: 'clothes' },
    { id: 'bottoms', kind: 'piece', label: 'Bottoms', slot: 'bottoms' },
    { id: 'bottomsColour', kind: 'colour', label: 'colour', of: 'bottoms', base: 'legs' },
    { id: 'shoes', kind: 'piece', label: 'Shoes', slot: 'shoes' },
    { id: 'shoesColour', kind: 'colour', label: 'colour', of: 'shoes', base: 'shoes' },
    { id: 'bag', kind: 'piece', label: 'Bag', slot: 'back', none: true },
    { id: 'bagColour', kind: 'colour', label: 'colour', of: 'bag', base: 'clothes' },
];
const CREATOR_ROW = Object.fromEntries(CREATOR_ROWS.filter(r => r.id).map(r => [r.id, r]));
// What the stops are, in order: the rows, then the two buttons
const CREATOR_STOPS = [...CREATOR_ROWS.filter(r => r.id).map(r => r.id), 'surprise', 'begin'];
// The words a note says for a palette of a piece's own
const PALETTE_WORDS = { offWhite: 'white and off-white', leather: 'dark greys and browns' };
// The glasses row's names: a kind, and its colour when not its palette's first ("Round, brown")
const GLASSES_KINDS = { glasses: 'Round', square_glasses: 'Square', sunglasses: 'Sunglasses' };
const FRAME_WORDS = { '#5b4a3a': 'brown', '#8a8a90': 'grey' };
const BEARD_NOTE = 'Facial hair needs short hair, a shaved head, a turban or a hijab.';   // every kind; in two lines at NOTE.w

// The glasses row's options: none, then each kind in each colour of its palette, as 'piece:colour'
// (one row holds both). Its name for one
function glassesOptions() {
    const P = WARDROBE.pieces.face;
    return [null, ...Object.keys(P).flatMap(k => WARDROBE.colours[P[k].colours || 'glasses'].map(c => `${k}:${c}`))];
}
function glassesName(option) {
    if (!option) return 'None';
    const [kind, colour] = option.split(':'), P = WARDROBE.pieces.face[kind];
    return colour === WARDROBE.colours[P.colours || 'glasses'][0] ? GLASSES_KINDS[kind] : `${GLASSES_KINDS[kind]}, ${FRAME_WORDS[colour]}`;
}

// The rules a row wears by, one to a function, so the check can plant a fault in one
const CREATOR_RULES = {
    // A colour row's colour on `piece` (none: the row's own palette): the one asked for in the
    // palette it wears from, else the nearest there to the one asked for in the row's own (`base`),
    // with ⚠ and the note, unless that's the same colour
    colour(ask, slot, piece, base) {
        const own = piece && WARDROBE.pieces[slot][piece].colours, pal = own || base;
        if (ask[pal]) return { worn: ask[pal], pal };
        const worn = nearestColour(ask[base], WARDROBE.colours[pal]);
        return worn === ask[base] ? { worn, pal } : { worn, pal, warn: true, note: paletteNote(piece, pal) };
    },
    // Whether a hat fits the hair (none fits anything; a bare head is short)
    hat: (hat, hair) => !hat || !hair || hatFits(hat, hair),
    // Whether a beard goes with the hair and the hat worn: short hair, none, or all of it hidden
    beard: (hair, hat) => !hair || shortHair(hair) || !!hat && WARDROBE.pieces.head[hat].hides === 'all',
    // The beard's colour: the hair's, as worn (BEARD)
    beardColour: hairColour => hairColour,
    // Surprise me's outfit for a seed: the crowd's own rule
    surprise: seed => dressBySeed(seed),
};

// A note for a piece that comes only in a palette of its own: "Cornrows come in black and dark
// brown." / "The lab coat comes in white and off-white."
function paletteNote(piece, pal) {
    const name = pieceName(piece), words = PALETTE_WORDS[pal];
    return /s$/.test(name) ? `${name} come in ${words}.` : `The ${name.toLowerCase()} comes in ${words}.`;
}
// A hat's note when it doesn't fit the hair: the hair's, when it takes no such hat ("Afro puffs
// leave no room for a hat."), else the hat's ("The bucket hat goes over short hair or a bob.")
function hatNote(hat, hair) {
    if (hair && WARDROBE.pieces.hair[hair].noHat === WARDROBE.pieces.head[hat].hides) {
        const name = pieceName(hair);
        return /s$/.test(name) ? `${name} leave no room for a hat.` : `The ${name.toLowerCase()} leaves no room for a hat.`;
    }
    const over = WARDROBE.pieces.head[hat].over.map(o => o === 'short' ? 'short hair' : `a ${pieceName(o).toLowerCase()}`);
    return `The ${pieceName(hat).toLowerCase()} goes over ${over.join(' or ')}.`;
}

// What the rows ask for, from an outfit: each piece and colour it wears; a colour row whose piece it
// doesn't wear keeps what `was` asked (or its palette's first). Plain data
function creatorAsk(outfit, was = null) {
    const C = WARDROBE.colours, ask = { name: was ? was.name : '' };
    for (const row of CREATOR_ROWS) {
        if (row.kind === 'piece') ask[row.id] = outfit[row.slot] ? outfit[row.slot].piece : null;
        if (row.kind === 'glasses') ask.glasses = outfit.face ? `${outfit.face.piece}:${outfit.face.colour}` : null;
        if (row.kind !== 'colour') continue;
        const a = ask[row.id] = { ...(was ? was[row.id] : {}) };
        if (!a[row.base]) a[row.base] = C[row.base][0];
        if (row.base === 'skin') { a.skin = outfit.skin; continue; }
        const worn = outfit[CREATOR_ROW[row.of].slot];
        if (worn) a[WARDROBE.pieces[CREATOR_ROW[row.of].slot][worn.piece].colours || row.base] = worn.colour;
    }
    return ask;
}

// What the rows wear: { outfit, rows: { <row id>: { worn, warn, note, faint, pal } } }, the outfit
// in the wardrobe's slots (plain data, its slots in WARDROBE.order), each row as it draws
function creatorWear(ask) {
    const R = CREATOR_RULES, rows = { name: {} };
    const colour = (id, piece) => { const row = CREATOR_ROW[id]; return R.colour(ask[id], row.of && CREATOR_ROW[row.of].slot, piece, row.base); };
    rows.skin = colour('skin', null);
    // the head: hair, the hat over it, the beard by both
    const hair = ask.hair, hatOk = R.hat(ask.hat, hair), hat = hatOk ? ask.hat : null;
    const hidden = !!hair && !!hat && WARDROBE.pieces.head[hat].hides === 'all';
    rows.hair = { worn: hair, note: hidden ? `Hidden under the ${pieceName(hat).toLowerCase()}.` : null };
    rows.hairColour = { ...colour('hairColour', hair), faint: !hair };
    rows.hat = { worn: hat, warn: !hatOk, note: hatOk ? null : hatNote(ask.hat, hair) };
    rows.hatColour = { ...colour('hatColour', hat), faint: !hat };
    const beardOk = !ask.beard || R.beard(hair, hat), beard = beardOk ? ask.beard : null;
    rows.beard = { worn: beard, warn: !beardOk, note: beardOk ? null : BEARD_NOTE };
    rows.glasses = { worn: ask.glasses };
    // the clothes; a top that covers the bottoms (the overalls) greys their rows, which keep what's
    // asked for, worn (undrawn) and back in view with another top
    const covers = WARDROBE.pieces.top[ask.top].covers || [];
    for (const id of ['top', 'bottoms', 'shoes', 'bag']) {
        rows[id] = { worn: ask[id], faint: covers.includes(id) };
        rows[id + 'Colour'] = { ...colour(id + 'Colour', ask[id]), faint: !ask[id] || covers.includes(id) };
    }
    const worn = {
        shoes: { piece: ask.shoes, colour: rows.shoesColour.worn }, bottoms: { piece: ask.bottoms, colour: rows.bottomsColour.worn },
        top: { piece: ask.top, colour: rows.topColour.worn }, back: ask.bag && { piece: ask.bag, colour: rows.bagColour.worn },
        hair: hair && { piece: hair, colour: rows.hairColour.worn }, beard: beard && { piece: beard, colour: R.beardColour(rows.hairColour.worn) },
        head: hat && { piece: hat, colour: rows.hatColour.worn },
        face: ask.glasses && { piece: ask.glasses.split(':')[0], colour: ask.glasses.split(':')[1] },
    };
    const outfit = { skin: rows.skin.worn };
    for (const slot of WARDROBE.order.slice(1)) if (worn[slot]) outfit[slot] = worn[slot];
    // a faint row draws nothing it would warn of
    for (const r of Object.values(rows)) if (r.faint) { r.warn = false; r.note = null; }
    return { outfit, rows };
}

// A row's options to step through: a piece row's pieces (none first, if it may be none), the
// glasses' none and kinds in their colours, a colour row's palette as it wears now
function creatorOptions(id, wear) {
    const row = CREATOR_ROW[id];
    if (row.kind === 'piece') return [...(row.none ? [null] : []), ...Object.keys(WARDROBE.pieces[row.slot])];
    if (row.kind === 'glasses') return glassesOptions();
    return WARDROBE.colours[wear.rows[id].pal];
}

class CreatorScreen {
    constructor(ctx, onBegin) {
        this.ctx = ctx;
        this.onBegin = onBegin;
        this.ask = creatorAsk(params.PLAYER_OUTFIT);
        this.wear = creatorWear(this.ask);
        this.sel = 0;            // the stop selected (CREATOR_STOPS): the name, at first
        this.caret = 0;          // in the name
        this.facing = 0;         // the figure's row (dirIndex8's): south
        this.walking = false;
        this.time = 0;
        this.seed = null;        // Surprise me's last seed
        this.mine = new Set();   // the outfits this screen put in the wardrobe's cache, by key
        this.pointer = { x: -1, y: -1, down: null };   // in the screen's coordinates; down: the hit pressed
        this.closed = false;
        const key = outfitKey(this.wear.outfit);
        if (!WARDROBE_CACHE.has(key)) this.mine.add(key);
        this.shown = { key, sheets: outfitSheets(this.wear.outfit) };   // dressed at once: the first frame has it
    }

    // ── its loop and the page's input, while it's up ─────────────────────────────────────────
    start() {
        const on = (f, prevent) => e => { e.stopPropagation(); if (prevent) e.preventDefault(); f(e); };
        const at = e => { const r = this.ctx.canvas.getBoundingClientRect(), o = this.origin(); return [e.clientX - r.left - o.x, e.clientY - r.top - o.y]; };
        this.listeners = {
            keydown:   on(e => this.key(e.key, e.shiftKey), true),
            keyup:     on(() => {}),
            mousemove: on(e => this.point('move', ...at(e))),
            mousedown: on(e => this.point('down', ...at(e))),
            mouseup:   on(e => this.point('up', ...at(e))),
            click:     on(() => {}),
        };
        for (const [type, f] of Object.entries(this.listeners)) window.addEventListener(type, f, true);
        let last = performance.now();
        const loop = now => {
            if (this.closed) return;
            this.frame(Math.min(0.1, (now - last) / 1000));
            last = now;
            this.raf = requestAnimationFrame(loop);
        };
        this.raf = requestAnimationFrame(loop);
    }

    // Stops its loop and gives the input back, keeping in the cache only the outfit `keep` (a key)
    close(keep) {
        if (this.closed) return;
        this.closed = true;
        if (this.raf) cancelAnimationFrame(this.raf);
        for (const [type, f] of Object.entries(this.listeners || {})) window.removeEventListener(type, f, true);
        this.prune(keep);
    }

    frame(dt) {
        this.update(dt);
        this.draw();
    }

    update(dt) {
        this.time += dt;
        const want = this.wear.outfit, key = outfitKey(want);
        if (key !== this.shown.key) {
            if (!WARDROBE_CACHE.has(key)) this.mine.add(key);   // a job someone left for it: it finishes here, so it's ours
            const sheets = outfitReady(want, params.CREATOR.BUDGET);
            if (sheets) this.shown = { key, sheets };
        }
        this.prune(this.shown.key, key);
    }

    // Drops from the wardrobe's cache (and its jobs in hand) every outfit this screen dressed but those kept
    prune(...keep) {
        for (const key of this.mine) if (!keep.includes(key)) {
            WARDROBE_CACHE.delete(key);
            WARDROBE_JOBS.delete(key);
            this.mine.delete(key);
        }
    }

    // ── what the keys and the pointer do ─────────────────────────────────────────────────────
    get stop() { return CREATOR_STOPS[this.sel]; }

    key(k, shift = false) {
        if (this.closed) return;
        const onName = this.stop === 'name';
        if (onName && k.length === 1) return this.type(k);
        switch (k) {
            case 'ArrowUp': case 'w': case 'W': return this.move(-1);
            case 'ArrowDown': case 's': case 'S': return this.move(1);
            case 'Tab': return this.move(shift ? -1 : 1);
            case 'ArrowLeft': case 'a': case 'A': return this.step(-1);
            case 'ArrowRight': case 'd': case 'D': return this.step(1);
            case 'q': case 'Q': return this.turn(-1);
            case 'e': case 'E': return this.turn(1);
            case ' ': this.walking = !this.walking; return;
            case 'r': case 'R': return this.surprise();
            case 'Enter': return this.enter();
            case 'Backspace':
                if (onName && this.caret > 0) { this.ask.name = this.ask.name.slice(0, this.caret - 1) + this.ask.name.slice(this.caret); this.caret--; }
                return;
            case 'Delete':
                if (onName) this.ask.name = this.ask.name.slice(0, this.caret) + this.ask.name.slice(this.caret + 1);
                return;
        }
    }

    // A letter typed into the name, if the font has it and the name has room (NAME_MAX letters, and
    // its field's width)
    type(ch) {
        const C = params.CREATOR, name = this.ask.name.slice(0, this.caret) + ch + this.ask.name.slice(this.caret);
        if (ch !== ' ' && !FONT.glyphs.includes(ch)) return;
        if (name.length > C.NAME_MAX || textWidth(name, 'text') > C.RIGHT - C.VALUE - 12) return;
        this.ask.name = name;
        this.caret++;
    }

    // Enter: on the name, on to Skin; on Surprise me, a surprise; anywhere else, Begin
    enter() {
        if (this.stop === 'name') return void (this.sel = CREATOR_STOPS.indexOf('skin'));
        if (this.stop === 'surprise') return this.surprise();
        this.begin();
    }

    // The previous or next stop, past the faint rows; neither end wraps
    move(d) {
        let i = this.sel + d;
        while (i > 0 && i < CREATOR_STOPS.length - 1 && this.faint(CREATOR_STOPS[i])) i += d;
        if (i >= 0 && i < CREATOR_STOPS.length) this.sel = i;
    }
    faint(id) { return !!(this.wear.rows[id] && this.wear.rows[id].faint); }

    // ← →: the name's caret, a row's piece or colour (wrapping), or from one button to the other
    step(d) {
        const id = this.stop;
        if (id === 'name') { this.caret = Math.max(0, Math.min(this.ask.name.length, this.caret + d)); return; }
        if (id === 'surprise' || id === 'begin') { this.sel = CREATOR_STOPS.indexOf(id === 'begin' ? 'surprise' : 'begin'); return; }
        if (this.faint(id)) return;
        const options = creatorOptions(id, this.wear), now = this.current(id);
        this.choose(id, options[(options.indexOf(now) + d + options.length) % options.length]);
    }
    // What a row has now: a piece or glasses row its asked-for, a colour row its worn colour
    current(id) { return CREATOR_ROW[id].kind === 'colour' ? this.wear.rows[id].worn : this.ask[id]; }
    // Asks for `v` in a row: a piece, the glasses, or a colour in the palette the row wears from
    choose(id, v) {
        if (CREATOR_ROW[id].kind === 'colour') this.ask[id][this.wear.rows[id].pal] = v;
        else this.ask[id] = v;
        this.wear = creatorWear(this.ask);
    }

    turn(d) { this.facing = (this.facing + d + 8) % 8; }

    // A new outfit by the crowd's rule, never the one worn now; all it wears is asked for
    surprise() {
        const now = outfitKey(this.wear.outfit);
        let outfit;
        do { this.seed = Math.floor(Math.random() * 2 ** 31); outfit = CREATOR_RULES.surprise(this.seed); } while (outfitKey(outfit) === now);
        this.ask = creatorAsk(outfit, this.ask);
        this.wear = creatorWear(this.ask);
    }

    // Begin: the name (blank: the default) and the outfit worn, to onBegin
    begin() {
        if (this.closed) return;
        const outfit = JSON.parse(JSON.stringify(this.wear.outfit));
        this.close(outfitKey(outfit));
        this.onBegin(this.ask.name.trim() || params.PLAYER_NAME, outfit);
    }

    // The pointer, in the screen's coordinates: pressed and let go on the same thing, it acts
    point(what, x, y) {
        if (this.closed) return;
        this.pointer.x = x; this.pointer.y = y;
        const hit = this.hits().find(h => inBox({ x, y }, h.box));
        if (what === 'down') this.pointer.down = hit || null;
        if (what !== 'up') return;
        const down = this.pointer.down;
        this.pointer.down = null;
        if (hit && down && hit.part === down.part && hit.id === down.id && hit.i === down.i) this.act(hit);
    }
    act(hit) {
        const { id, part, i } = hit, stop = CREATOR_STOPS.indexOf(id);
        if (this.faint(id)) return;
        if (stop >= 0) this.sel = stop;
        if (part === 'prev' || part === 'next') this.step(part === 'prev' ? -1 : 1);
        if (part === 'swatch') this.choose(id, creatorOptions(id, this.wear)[i]);
        if (part === 'field') this.caret = this.ask.name.length;
        if (part === 'turn') this.turn(i);
        if (part === 'figure') this.walking = !this.walking;
        if (part === 'button') id === 'begin' ? this.begin() : this.surprise();
    }

    // ── where things are, in the screen's coordinates (params.CREATOR) ───────────────────────
    // The screen's top-left on the canvas: centred, never off its top or left
    origin() {
        const C = params.CREATOR, c = this.ctx.canvas;
        return { x: Math.max(0, Math.floor((c.width - C.W) / 2)), y: Math.max(0, Math.floor((c.height - C.H) / 2)) };
    }

    // Every row's box and where it stands: [{ id, y, h }] and the rules [{ rule, y }]
    rows() {
        const C = params.CREATOR, out = [];
        let y = C.TOP;
        for (const row of CREATOR_ROWS) {
            const h = row.rule ? C.RULE : row.kind === 'name' ? C.NAME : C.ROW;
            out.push({ ...row, y, h });
            y += h;
        }
        return out;
    }

    // What the pointer can press: [{ id, part, i?, box }], the most particular first
    hits() {
        const C = params.CREATOR, out = [], I = ICONS.cell;
        for (const r of this.rows()) {
            if (r.rule) continue;
            const mid = r.y + (r.h - I) / 2;
            if (r.kind === 'name') out.push({ id: r.id, part: 'field', box: { x: C.VALUE, y: r.y, w: C.RIGHT - C.VALUE, h: r.h } });
            else if (r.kind === 'colour') creatorOptions(r.id, this.wear).forEach((_, i) =>
                out.push({ id: r.id, part: 'swatch', i, box: { x: C.VALUE + i * C.PITCH, y: mid, w: C.SWATCH, h: C.SWATCH } }));
            else {
                out.push({ id: r.id, part: 'prev', box: { x: C.VALUE, y: mid, w: I, h: I } });
                out.push({ id: r.id, part: 'next', box: { x: C.VALUE + I + C.STEP, y: mid, w: I, h: I } });
            }
            out.push({ id: r.id, part: 'row', box: { x: C.SPLIT + 4, y: r.y, w: C.RIGHT + 8 - C.SPLIT - 4, h: r.h } });
        }
        for (const b of this.buttons()) out.push({ id: b.id, part: 'button', box: b.box });
        const f = this.figure(), T = C.TURN;
        out.push({ id: 'figure', part: 'turn', i: -1, box: { x: T.x, y: T.y, w: ICON_SIZE, h: ICON_SIZE } });
        out.push({ id: 'figure', part: 'turn', i: 1, box: { x: T.x + T.w - ICON_SIZE, y: T.y, w: ICON_SIZE, h: ICON_SIZE } });
        out.push({ id: 'figure', part: 'figure', box: f });
        return out;
    }

    // The two buttons' boxes, Begin flush right at the foot of the right column, Surprise me before it
    buttons() {
        const C = params.CREATOR, B = C.BUTTON;
        const w = label => textWidth(label, 'large') + 2 * B.PAD;
        const bw = w('Begin'), sw = w('Surprise me');
        return [{ id: 'surprise', label: 'Surprise me', box: { x: C.RIGHT - bw - B.GAP - sw, y: B.Y, w: sw, h: B.H } },
                { id: 'begin', label: 'Begin', box: { x: C.RIGHT - bw, y: B.Y, w: bw, h: B.H } }];
    }

    // The figure's cell: the character cell at FIGURE times, centred in the left column
    figure() {
        const C = params.CREATOR, s = params.CHAR_CELL * C.FIGURE;
        return { x: Math.round(C.LEFT_MID - s / 2), y: C.FIGURE_Y, w: s, h: s };
    }

    // The note under the figure: the selected row's, as at most two lines
    note() {
        const r = this.wear.rows[this.stop];
        if (!r || !r.note) return [];
        return wrapText((r.warn ? '\u26a0 ' : '') + r.note, params.CREATOR.NOTE.w, 'note');
    }

    // ── drawing ──────────────────────────────────────────────────────────────────────────────
    draw() {
        const ctx = this.ctx, C = params.CREATOR, ink = PAPER_INK, o = this.origin();
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = C.GROUND;
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.translate(o.x, o.y);
        drawPanel(ctx, 'sheet', C.PANEL.x, C.PANEL.y, C.PANEL.w, C.PANEL.h);
        ctx.fillStyle = ink.rule;
        ctx.fillRect(C.SPLIT, C.PANEL.y + 8, 2, C.PANEL.h - 16);
        ctx.textBaseline = 'middle';
        this.drawLeft(ctx, ink);
        for (const r of this.rows()) this.drawRow(ctx, r, ink);
        for (const b of this.buttons()) this.drawButton(ctx, b);
        this.drawKeys(ctx);
        ctx.restore();
    }

    // The title, the figure, its turn arrows and walk key, and the note
    drawLeft(ctx, ink) {
        const C = params.CREATOR, f = this.figure(), cell = params.CHAR_CELL;
        drawText(ctx, 'WONDERWOOD UNIVERSITY', C.LEFT_MID, C.TITLE_Y, 'heading', ink.title, 'center');
        const state = this.walking ? 'walk' : 'idle', fmt = params.CHAR_STATES[state];
        const frame = Math.floor(this.time * fmt.fps) % fmt.frames;
        ctx.drawImage(this.shown.sheets[state], frame * cell, this.facing * cell, cell, cell, f.x, f.y, f.w, f.h);
        // ◀ Q turn E ▶
        const T = C.TURN, y = T.y + ICON_SIZE / 2;
        this.drawArrow(ctx, 'left', 'figure', -1, T.x, T.y, params.ART_SCALE);
        this.drawArrow(ctx, 'right', 'figure', 1, T.x + T.w - ICON_SIZE, T.y, params.ART_SCALE);
        let x = T.x + ICON_SIZE + 6;
        x += drawKeycap(ctx, 'Q', x, y - 12) + 8;
        drawText(ctx, 'turn', x, y, 'note', ink.dim, 'left');
        x += textWidth('turn', 'note') + 8;
        drawKeycap(ctx, 'E', x, y - 12);
        // Space walk (or stand)
        const word = this.walking ? 'stand' : 'walk', kw = textWidth('Space', 'note') + 12 + 8 + textWidth(word, 'note');
        x = C.LEFT_MID - kw / 2;
        x += drawKeycap(ctx, 'Space', x, C.WALK_Y - 12) + 8;
        drawText(ctx, word, x, C.WALK_Y, 'note', ink.dim, 'left');
        // the note
        this.note().forEach((line, i) => drawText(ctx, line, C.NOTE.x, C.NOTE.y + i * TEXT_LINE, 'note', ink.faint, 'left'));
    }

    drawRow(ctx, r, ink) {
        const C = params.CREATOR, mid = r.y + r.h / 2;
        if (r.rule) {
            ctx.fillStyle = ink.rule;
            ctx.fillRect(C.LABEL, Math.round(mid) - 1, C.RIGHT - C.LABEL, 2);
            return;
        }
        const w = this.wear.rows[r.id], faint = w.faint;
        if (this.stop === r.id) drawRowWash(ctx, C.SPLIT + 4, r.y, C.RIGHT + 8 - C.SPLIT - 4, r.h);
        drawText(ctx, r.label, C.LABEL, mid, 'text', faint ? ink.faint : ink.dim, 'left');
        ctx.globalAlpha = faint ? 0.3 : 1;   // a faint row's value: there, but nothing to change
        if (r.kind === 'name') {
            const blank = !this.ask.name;
            drawText(ctx, blank ? params.PLAYER_NAME : this.ask.name, C.VALUE + 6, mid, 'text', blank ? ink.faint : ink.text, 'left');
            ctx.fillStyle = ink.rule;
            ctx.fillRect(C.VALUE, r.y + r.h - 6, C.RIGHT - C.VALUE, 2);
            if (this.stop === 'name' && this.time % 1 < 0.5) {
                ctx.fillStyle = ink.text;
                ctx.fillRect(C.VALUE + 6 + textWidth(this.ask.name.slice(0, this.caret), 'text'), mid - 8, 2, 16);
            }
        } else if (r.kind === 'colour') {
            const options = creatorOptions(r.id, this.wear), y = Math.round(mid - C.SWATCH / 2);
            options.forEach((hex, i) => {
                const x = C.VALUE + i * C.PITCH;
                ctx.fillStyle = ink.text;
                ctx.fillRect(x, y, C.SWATCH, C.SWATCH);
                ctx.fillStyle = hex;
                ctx.fillRect(x + 2, y + 2, C.SWATCH - 4, C.SWATCH - 4);
                if (!faint && hex === w.worn) {   // the chosen one: a 2 px ring, 2 px out
                    ctx.fillStyle = ink.title;
                    for (const [rx, ry, rw, rh] of [[-4, -4, C.SWATCH + 8, 2], [-4, C.SWATCH + 2, C.SWATCH + 8, 2], [-4, -2, 2, C.SWATCH + 4], [C.SWATCH + 2, -2, 2, C.SWATCH + 4]])
                        ctx.fillRect(x + rx, y + ry, rw, rh);
                }
            });
        } else {
            const y = Math.round(mid - ICONS.cell / 2), name = r.kind === 'glasses'
                ? glassesName(w.worn)
                : (this.ask[r.id] ? pieceName(this.ask[r.id]) : 'None');
            this.drawArrow(ctx, 'left', r.id, 'prev', C.VALUE, y, 1);
            drawText(ctx, name, C.VALUE + ICONS.cell + C.STEP / 2, mid, 'text', ink.text, 'center');
            this.drawArrow(ctx, 'right', r.id, 'next', C.VALUE + ICONS.cell + C.STEP, y, 1);
        }
        ctx.globalAlpha = 1;
        if (w.warn) drawText(ctx, '\u26a0', C.RIGHT, mid, 'text', ink.title, 'right');
    }

    // An arrow icon in its state: pressed while held, selected under the pointer, else normal
    drawArrow(ctx, side, id, which, x, y, scale) {
        const size = ICONS.cell * scale, p = this.pointer, d = p.down;
        const over = p.x >= x && p.x < x + size && p.y >= y && p.y < y + size;
        const held = d && d.id === id && (d.part === which || d.i === which);
        const state = held && over ? 'pressed' : over ? 'selected' : 'normal';
        drawIcon(ctx, `arrow_${side}_${state}`, x, y, 0, scale);
    }

    // A button: the sign plank and its cream ink; the row wash over it selected, 1 art px lower pressed
    drawButton(ctx, b) {
        const d = this.pointer.down, pressed = d && d.part === 'button' && d.id === b.id ? params.ART_SCALE : 0;
        const { x, y, w, h } = b.box;
        drawPanel(ctx, 'sign', x, y + pressed, w, h);
        drawText(ctx, b.label, x + w / 2, y + pressed + h / 2, 'large', PANEL_LOOKS.sign.ink.text, 'center');
        if (this.stop === b.id) drawRowWash(ctx, x, y + pressed, w, h);
    }

    // The keys line under the panel: its left and width, centred (KEYS: key-caps and what they do)
    keyLine() {
        const C = params.CREATOR, k = params.ART_SCALE, cap = UI_FRAMES.keycap;
        const caps = keys => keys.reduce((w, key) => w + Math.max(cap.w * k, textWidth(key, 'note') + 2 * cap.l * k) + 2, 0);
        const w = C.KEYS.reduce((w, [keys, word]) => w + caps(keys) + 4 + textWidth(word, 'note') + C.KEYS_GAP, -C.KEYS_GAP);
        return { x: Math.round(C.W / 2 - w / 2), w };
    }
    drawKeys(ctx) {
        const C = params.CREATOR, ink = PANEL_LOOKS.hud.ink;
        let x = this.keyLine().x;
        for (const [keys, word] of C.KEYS) {
            for (const key of keys) x += drawKeycap(ctx, key, x, C.KEYS_Y) + 2;
            x += 4;
            drawText(ctx, word, x, C.KEYS_Y + 12, 'note', ink.dim, 'left');
            x += textWidth(word, 'note') + C.KEYS_GAP;
        }
    }
}
