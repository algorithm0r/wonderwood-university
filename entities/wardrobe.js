// The wardrobe (Stage 16, item 85; ART.md, "The wardrobe"): one bare body and the pieces it wears,
// baked by tools/build_wardrobe.py into sprites/wardrobe/<slot>_<name>_{walk,idle,sit}.png in the
// characters' own grid (CHAR_CELL cells, CHAR_STATES' walk and idle, rows dirIndex8's), so a
// dressed person is their layers drawn in WARDROBE.order, cell for cell. The sit sheet is drawn
// seated side on (the idle's grid, its east and west rows only): every piece has one but the bags,
// which nobody keeps on sitting (SITLESS).
//
// An outfit is plain data, what a save would hold: { skin, <slot>: { piece, colour } } for the
// slots it wears ({ skin: '#c98a5e', top: { piece: 'plaid_flannel', colour: '#8c3b3b' }, ... }).
// outfitSheets(outfit) composites it once, on canvases, cached by the outfit, and those draw as
// any character's walk and idle sheets do. The canvases are never kept anywhere but the cache.
//
// Colour is the tool's rule (tools/wardrobe_crowd.py, `tint`): each pixel keeps its lightness
// relative to the piece's own middle tone, the near-black outline untouched, and a piece's `keep`
// leaves its second colour as drawn (KEEPS: the flannel's white tee, the denim jacket's black shirt).
// A piece's `colours` names the palette it's dressed from, when not its slot's (the lab coat stays
// off-white, the leather jacket dark; every hair takes the whole hair palette).
//
// The rules between pieces (`hides`, `under`, `covers`, `over`, `noHat`):
// - a hijab or a turban hides the hair, all of it; headphones hide none, worn over it;
// - a cap or a beanie hides the hair above its brim (in each column, above the hat's lowest row
//   there; beyond the hat's sides, above its brim's middle height) and leaves the rest;
// - a hat `over` only some hairs goes over those alone (the bucket hat), and a hair with `noHat`
//   takes no hat that hides that much (the afro puffs, all above the brim: they'd vanish): hatFits;
// - glasses (the face) sit with any hair or hat, and with a beard (a slot of its own, after the
//   hair, in the hair's colour);
// - a piece `under` another goes beneath it in the same colour (the braids have no scalp: the buzz
//   cut is theirs);
// - a piece that `covers` slots leaves them undrawn, though the outfit keeps what's in them (the
//   overalls cover the legs, and any bottoms would show between and beside them).
// New pieces are new entries here, their files in sprites/wardrobe/.
const WARDROBE = {
    order: ['body', 'shoes', 'bottoms', 'top', 'back', 'hair', 'beard', 'head', 'face'],
    pieces: {
        shoes:   { white_sneakers: {}, combat_boots: {}, loafers: {}, rain_boots: {}, canvas_high_tops: { keep: 'white' },
                   sandals_and_socks: { keep: 'grey' }, hiking_boots: { keep: 'red' } },
        bottoms: { blue_jeans: {}, cargo_shorts: {}, corduroy_skirt: {}, trousers: {}, baggy_jeans: {}, plaid_skirt: { keep: 'dark' },
                   long_skirt: {}, sweatpants: {}, flares: {}, leggings: {} },
        top: {
            cardigan: { keep: 'white' }, denim_jacket: { keep: 'dark' }, floral_dress: { keep: 'white' },
            knit_sweater: {}, overcoat: {}, plaid_flannel: { keep: 'white' }, plain_grey_hoodie: {},
            shirt_and_tie: {}, t_shirt: {}, varsity_jacket: { keep: 'white' }, windbreaker: {},
            overalls: { keep: 'warm', covers: ['bottoms'] }, puffer_vest: { keep: 'warm' }, corduroy_blazer: { keep: 'cream' }, raincoat: {},
            lab_coat: { keep: 'blue', colours: 'offWhite' }, leather_jacket: { keep: 'white', colours: 'leather' }, rugby_shirt: { keep: 'cream' },
            turtleneck: {}, fleece_pullover: { keep: 'plum' }, pea_coat: {}, kurta: { keep: 'cream' }, track_jacket: { keep: 'white' }, blouse: {},
            layered_tee: { keep: 'cream' }, sweater_vest: { keep: 'cream' },
        },
        // the messenger bag and the tote drawn on the left hip every way (build_wardrobe.py's SIDED);
        // the guitar bag a pack on the back, one bag in ten (`share`: of the slot's dice)
        back: { dark_navy_backpack: {}, messenger_bag: {}, tote_bag: {}, guitar_bag: { share: 0.1 } },
        hair: {
            balding: {}, bob: {}, braids: { under: 'buzz_cut' }, bun: {}, buzz_cut: {}, curtains: {},
            locs: {}, long_curls: {}, ponytail: {}, short_afro: {}, short_dark_hair: {}, spiky: {},
            long_straight: {}, layered: {}, high_top_fade: { short: true }, short_twists: { short: true },
            pixie: {}, afro_puffs: { noHat: 'above' }, wavy: {}, side_part: {}, cornrows: {},
            mullet: {}, pigtails: {}, single_braid: {}, tousled: { short: true }, bowl_cut: { short: true }, full_curls: {},
        },
        // facial hair, in the hair's colour, one in seven with short hair or none (BEARD), of any kind
        beard: { beard: { file: 'head_beard' }, moustache: { file: 'head_moustache' }, goatee: { file: 'head_goatee' }, long_beard: { file: 'head_long_beard' } },
        // a hat `over` only some hairs: the short ones (BEARD.with and `short: true`) and those named
        head: { baseball_cap: { hides: 'above' }, beanie: { hides: 'above' }, hijab: { hides: 'all' }, turban: { hides: 'all' }, headphones: { keep: 'dark' },
                bucket_hat: { hides: 'above', over: ['short', 'bob'] }, beret: { hides: 'above' }, bandana: { hides: 'above' }, felt_hat: { hides: 'above' } },
        // the square glasses drawn too dark to tint, so black; sunglasses `outdoors` (the crowd never
        // wears them: a crowd outfit is worn in and out)
        face: { glasses: { file: 'head_glasses' }, square_glasses: { file: 'head_square_glasses', colours: 'black' },
                sunglasses: { file: 'head_sunglasses', colours: 'darkFrames', outdoors: true } },
    },
    // The palettes a seed dresses from (tools/wardrobe_crowd.py): skin, hair, clothes, legs, shoes
    colours: {
        skin:    ['#f0b795', '#e3a67e', '#c98a5e', '#a76d45', '#7f4f33', '#5f3a28'],
        hair:    ['#2c2a2e', '#4a3226', '#7a4a2c', '#b07a42', '#d8b466', '#8c3a22', '#8a8a90'],
        clothes: ['#8c3b3b', '#3c5a7c', '#4d6b45', '#c9a24a', '#5d4a72', '#c8c2b2', '#2f3440', '#b5653a', '#4f7f80', '#8b8f97'],
        legs:    ['#3f5f86', '#2f3440', '#8f7c56', '#5b4a3a', '#4d5a44', '#6b3f3f'],
        shoes:   ['#e8e6e0', '#2f3440', '#6b4a32', '#8c3b3b'],
        offWhite: ['#f2f0ea', '#e9e5d8'],                       // the lab coat, white or near it
        leather:  ['#2f3440', '#3b3735', '#5b4a3a', '#6b4a32'], // dark greys and browns
        glasses:  ['#2c2a2e', '#5b4a3a', '#8a8a90'],            // the frames: black, brown, grey
        black:    ['#2c2a2e'],                                  // the square glasses
        darkFrames: ['#2c2a2e', '#5b4a3a'],                     // the sunglasses: black, dark brown
    },
    // The hairs short enough for a beard (with the `short: true` pieces), and its odds
    BEARD: { with: ['buzz_cut', 'short_dark_hair', 'balding', 'short_afro', 'curtains', 'side_part', 'cornrows'], odds: 1 / 7 },
};
// The slots with no sit sheet: what's taken off to sit
const SITLESS = ['back'];
// A piece's name as the character creator shows it: its key in words, capitalised ("Combat boots"),
// but for the keys that name a colour (chosen apart from the piece) and those that want a hyphen
const WARDROBE_NAMES = { plain_grey_hoodie: 'Hoodie', dark_navy_backpack: 'Backpack', short_dark_hair: 'Short', white_sneakers: 'Sneakers',
                         blue_jeans: 'Jeans', canvas_high_tops: 'High-tops', high_top_fade: 'High-top fade', t_shirt: 'T-shirt' };
const pieceName = key => WARDROBE_NAMES[key] || key[0].toUpperCase() + key.slice(1).replace(/_/g, ' ');
// The idle sheet's row seen from behind (dirIndex8's north): a desk's sitter
const NORTH_ROW = 4;
// A piece's second colour, kept as drawn: which pixels (r, g, b) stay out of the tint. The body's
// is everything that isn't skin
const KEEPS = {
    white: (r, g, b) => Math.min(r, g, b) > 150 && Math.max(r, g, b) - Math.min(r, g, b) < 30,
    dark:  (r, g, b) => Math.max(r, g, b) < 75,
    warm:  (r, g, b) => r > b + 8,                         // the overalls' striped tee, the vest's cream sleeves
    blue:  (r, g, b) => b > r + 40,                        // the shirt under the lab coat
    plum:  (r, g, b) => r > g + 15,                        // the fleece's collar and pocket
    cream: (r, g, b) => Math.min(r, g, b) > 110,           // the blazer's turtleneck, the rugby shirt's collar, the kurta's, the layered tee's and the sweater vest's
    grey:  (r, g, b) => Math.min(r, g, b) > 70 && Math.max(r, g, b) - Math.min(r, g, b) < 24,   // the socks under the sandals
    red:   (r, g, b) => r > g + 90 && r > b + 90,           // the hiking boots' laces
    notSkin: (r, g, b) => Math.abs(r - b) < 40,
};
const WARDROBE_KINDS = ['walk', 'idle', 'sit'];
const WARDROBE_CACHE = new Map();

// Whether a hair is short: short enough for a beard (BEARD.with) or drawn short (`short: true`)
const shortHair = name => WARDROBE.BEARD.with.includes(name) || !!WARDROBE.pieces.hair[name].short;
// Whether a hat may go over a hair: any, unless the hat names the hairs it goes `over`, or the
// hair takes no hat that hides as much as this one (`noHat`)
const hatFits = (hat, hair) => {
    const h = WARDROBE.pieces.head[hat], over = h.over;
    if (h.hides && WARDROBE.pieces.hair[hair].noHat === h.hides) return false;
    return !over || over.includes(hair) || over.includes('short') && shortHair(hair);
};

// A piece's sheet path ('body' for the bare body)
function wardrobeFile(slot, name, kind) {
    const def = slot === 'body' ? {} : WARDROBE.pieces[slot][name];
    return `sprites/wardrobe/${def.file || (slot === 'body' ? 'body' : `${slot}_${name}`)}_${kind}.png`;
}

// Every sheet the wardrobe has (for the preload)
function wardrobeFiles() {
    const files = WARDROBE_KINDS.map(k => wardrobeFile('body', null, k));
    for (const [slot, pieces] of Object.entries(WARDROBE.pieces))
        for (const name of Object.keys(pieces)) for (const k of WARDROBE_KINDS) if (k !== 'sit' || !SITLESS.includes(slot)) files.push(wardrobeFile(slot, name, k));
    return files;
}

// An image's pixels in a colour by the tint rule (tools/wardrobe_crowd.py): ImageData. Its
// lightness is taken in whole steps, so the rule is three tables of 256 per piece and colour
function tintPixels(image, hex, keep) {
    const c = document.createElement('canvas');
    c.width = image.width; c.height = image.height;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(image, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
    const mid = wardrobeMid(image, p), v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    const table = v.map(c => Uint8ClampedArray.from({ length: 256 }, (_, L) => {
        const t = L / mid;
        return t <= 1 ? Math.round(c * t) : Math.round(c + (255 - c) * Math.min(0.5, (t - 1) * 0.6));
    }));
    for (let o = 0; o < p.length; o += 4) {
        if (!p[o + 3]) continue;
        const L = Math.round(0.3 * p[o] + 0.59 * p[o + 1] + 0.11 * p[o + 2]);
        if (L <= 32 || (keep && keep(p[o], p[o + 1], p[o + 2]))) continue;
        p[o] = table[0][L]; p[o + 1] = table[1][L]; p[o + 2] = table[2][L]; p[o + 3] = 255;
    }
    return d;
}

// A piece's middle tone: the median lightness of its drawn pixels brighter than the outline, once an image
const WARDROBE_MIDS = new WeakMap();
function wardrobeMid(image, p) {
    if (WARDROBE_MIDS.has(image)) return WARDROBE_MIDS.get(image);
    const count = new Uint32Array(256);
    let n = 0;
    for (let o = 0; o < p.length; o += 4) {
        if (!p[o + 3]) continue;
        const L = 0.3 * p[o] + 0.59 * p[o + 1] + 0.11 * p[o + 2];
        if (L > 45) { count[Math.round(L)]++; n++; }
    }
    let mid = 90;
    for (let L = 0, seen = 0; n && L < 256; L++) if ((seen += count[L]) > n / 2) { mid = L; break; }
    WARDROBE_MIDS.set(image, mid);
    return mid;
}

// Clear the hair a hat hides: all of it, or what's above its brim (per CHAR_CELL cell)
function hideHair(hair, hat, how) {
    const p = hair.data, h = hat.data, W = hair.width, cell = params.CHAR_CELL;
    if (how === 'all') { p.fill(0); return; }
    for (let cy = 0; cy < hair.height; cy += cell) for (let cx = 0; cx < W; cx += cell) {
        const low = [];
        for (let q = 0; q < cell; q++) {
            let y = -1;
            for (let r = 0; r < cell; r++) if (h[((cy + r) * W + cx + q) * 4 + 3] > 0) y = r;
            low.push(y);
        }
        const worn = low.filter(y => y >= 0).sort((a, b) => a - b);
        if (!worn.length) continue;
        const brim = worn[Math.floor(worn.length / 2)];
        for (let q = 0; q < cell; q++) {
            const to = low[q] >= 0 ? low[q] : brim;
            for (let r = 0; r <= to; r++) p[((cy + r) * W + cx + q) * 4 + 3] = 0;
        }
    }
}

// The layers an outfit draws, in order: [{ slot, name, colour, keep }], the `under` pieces before
// theirs, and the hat's rule on the hair
function outfitLayers(outfit) {
    const layers = [{ slot: 'body', name: null, colour: outfit.skin, keep: KEEPS.notSkin }], covered = coveredSlots(outfit);
    for (const slot of WARDROBE.order.slice(1)) {
        const worn = outfit[slot];
        if (!worn || covered.includes(slot)) continue;
        const def = WARDROBE.pieces[slot][worn.piece];
        if (def.under) layers.push({ slot, name: def.under, colour: worn.colour });
        layers.push({ slot, name: worn.piece, colour: worn.colour, keep: def.keep && KEEPS[def.keep] });
    }
    return layers;
}

// An outfit's walk, idle and sit sheets, composited once and cached by the outfit
function outfitSheets(outfit) {
    const key = outfitKey(outfit);
    if (!WARDROBE_CACHE.has(key)) for (const _ of outfitSteps(outfit, key)) ;
    return WARDROBE_CACHE.get(key);
}

// The same work a layer at a time (each about 2 ms), so a frame can take a little of it: the
// outfit's sheets once dressed, else null, having spent up to `ms` on it (wardrobe jobs in hand are
// kept by key, so a call next frame carries on)
const WARDROBE_JOBS = new Map();
function outfitReady(outfit, ms) {
    const key = outfitKey(outfit);
    if (WARDROBE_CACHE.has(key)) return WARDROBE_CACHE.get(key);
    if (!WARDROBE_JOBS.has(key)) WARDROBE_JOBS.set(key, outfitSteps(outfit, key));
    const job = WARDROBE_JOBS.get(key), until = performance.now() + ms;
    while (performance.now() < until) if (job.next().done) { WARDROBE_JOBS.delete(key); return WARDROBE_CACHE.get(key); }
    return null;
}

// The compositing, yielding after each layer; the sheets go in the cache at the end
function* outfitSteps(outfit, key) {
    const layers = outfitLayers(outfit), head = outfit.head && WARDROBE.pieces.head[outfit.head.piece];
    const sheets = {};
    for (const kind of WARDROBE_KINDS) {
        const body = ASSET_MANAGER.getAsset(wardrobeFile('body', null, kind));
        const c = document.createElement('canvas'), layer = document.createElement('canvas');
        c.width = layer.width = body.width; c.height = layer.height = body.height;
        const x = c.getContext('2d'), lx = layer.getContext('2d');
        // the hat first, when it hides hair: its pixels say where
        const hat = head && head.hides ? tintPixels(ASSET_MANAGER.getAsset(wardrobeFile('head', outfit.head.piece, kind)), outfit.head.colour) : null;
        for (const l of layers) {
            if (kind === 'sit' && SITLESS.includes(l.slot)) continue;
            const px = l.slot === 'head' && hat ? hat : tintPixels(ASSET_MANAGER.getAsset(wardrobeFile(l.slot, l.name, kind)), l.colour, l.keep);
            if (l.slot === 'hair' && hat) hideHair(px, hat, head.hides);
            lx.putImageData(px, 0, 0); x.drawImage(layer, 0, 0);
            yield;
        }
        c.src = `wardrobe:${key}:${kind}`;   // a name, as an image's: what's keyed by an image's src (contact shadows) tells two apart
        sheets[kind] = c;
    }
    WARDROBE_CACHE.set(key, sheets);
}

// Typing, seen from behind (tools/wardrobe_crowd.py's `desk_hands`): the dressed sheets' north
// idle cell with the forearms gone (they reach forward, out of sight) and one elbow lifted a pixel
// in turn: four frames, the left lifted in none of -1, 0, -1, 1's -1s, then the left, then the
// right. Made once per outfit, kept with its sheets (`type`)
const DESK_HANDS = [-1, 0, -1, 1];
function outfitTyping(sheets) {
    if (sheets.type) return sheets.type;
    const C = params.CHAR_CELL, north = NORTH_ROW;
    const cell = document.createElement('canvas'); cell.width = cell.height = C;
    const cx = cell.getContext('2d', { willReadFrequently: true });
    cx.drawImage(sheets.idle, 0, north * C, C, C, 0, 0, C, C);
    const a = cx.getImageData(0, 0, C, C).data;
    const out = document.createElement('canvas'); out.width = C * DESK_HANDS.length; out.height = C;
    const ox = out.getContext('2d');
    DESK_HANDS.forEach((up, f) => {
        const img = cx.createImageData(C, C), b = img.data; b.set(a);
        const at = (x, y) => (y * C + x) * 4;
        [[0, 29], [44, C]].forEach(([x0, x1], side) => {     // the arms lie outside the torso's columns
            const d = up === side ? 1 : 0;
            for (let x = x0; x < x1; x++) {
                for (let y = 36; y < 60; y++) b.fill(0, at(x, y), at(x, y) + 4);
                for (let y = 36; y < 44; y++) b.set(a.subarray(at(x, y), at(x, y) + 4), at(x, y - d));
                if (a[at(x, 43) + 3]) b.set([23, 18, 28, 255], at(x, 44 - d));   // the elbow's underside
            }
        });
        ox.putImageData(img, f * C, 0);
    });
    out.src = `${sheets.idle.src}:type`;
    return sheets.type = out;
}

// Seated at a desk, seen from behind: the dressed idle's north frame 0, one cell (the player's sit,
// drawn in the seat as every sitter is). Made once per outfit, kept with its sheets (`seated`)
function outfitSeated(sheets) {
    if (sheets.seated) return sheets.seated;
    const C = params.CHAR_CELL, c = document.createElement('canvas');
    c.width = c.height = C;
    c.getContext('2d').drawImage(sheets.idle, 0, NORTH_ROW * C, C, C, 0, 0, C, C);
    c.src = `${sheets.idle.src}:seated`;
    return sheets.seated = c;
}

// An outfit as one string, its slots in order (the cache's key): what's drawn, so a covered slot is blank
function outfitKey(outfit) {
    const covered = coveredSlots(outfit);
    return [outfit.skin, ...WARDROBE.order.slice(1).map(s => outfit[s] && !covered.includes(s) ? `${outfit[s].piece}:${outfit[s].colour}` : '')].join('|');
}

// The slots an outfit's pieces cover (`covers`: the overalls' bottoms), drawn as if empty
const coveredSlots = outfit => WARDROBE.order.slice(1).flatMap(s => (outfit[s] && WARDROBE.pieces[s][outfit[s].piece].covers) || []);

// An outfit dressed by seed (tools/wardrobe_crowd.py's `person`): shoes, bottoms and a top always;
// a bag one time in two (the guitar bag one in ten of those: `share`); a hijab one in eight, else
// hair, under a hat (any but the hijab, one the hair takes: hatFits) one
// in six; facial hair one in seven with short hair or none (BEARD), of any kind; glasses one in
// five, of any kind not `outdoors`. Each piece's colour from its own palette (`colours`) or its
// slot's. `from` narrows the pieces a slot draws on ({ top: ['overcoat', ...] }: the dog walkers'
// older pieces)
function dressBySeed(seed, from = {}) {
    const rng = seededRng(seed), roll = () => rng() / 2 ** 32;
    const pick = list => list[Math.floor(roll() * list.length)], C = WARDROBE.colours, P = WARDROBE.pieces;
    // a slot's piece, one roll: one with a `share` takes that much of it, the rest split what's
    // left evenly (with no shares, as `pick`)
    const piece = slot => {
        const names = (from[slot] || Object.keys(P[slot])).filter(n => !P[slot][n].outdoors), r = roll(), share = n => P[slot][n].share;
        const even = (1 - names.reduce((t, n) => t + (share(n) || 0), 0)) / names.filter(n => !share(n)).length;
        let upTo = 0;
        for (const n of names) if (r < (upTo += share(n) || even)) return n;
        return names[names.length - 1];
    };
    const wear = (slot, palette) => { const p = piece(slot), own = P[slot][p].colours; return { piece: p, colour: pick(C[own || palette]) }; };
    const outfit = { skin: pick(C.skin) };
    outfit.shoes   = wear('shoes', 'shoes');
    outfit.bottoms = wear('bottoms', 'legs');
    outfit.top     = wear('top', 'clothes');
    if (roll() < 0.5) outfit.back = wear('back', 'clothes');
    if (roll() < 1 / 8 && !from.head) outfit.head = { piece: 'hijab', colour: pick(C.clothes) };
    else {
        outfit.hair = wear('hair', 'hair');
        const hats = (from.head || Object.keys(P.head).filter(h => h !== 'hijab')).filter(h => hatFits(h, outfit.hair.piece));
        if (roll() < (from.head ? 1 / 2 : 1 / 6) && hats.length) outfit.head = { piece: pick(hats), colour: pick(C.clothes) };
        const B = WARDROBE.BEARD, hidden = outfit.head && P.head[outfit.head.piece].hides === 'all';
        if ((hidden || shortHair(outfit.hair.piece)) && roll() < B.odds)
            outfit.beard = { piece: piece('beard'), colour: outfit.hair.colour };
    }
    if (roll() < 1 / 5) outfit.face = wear('face', 'glasses');
    return outfit;
}
