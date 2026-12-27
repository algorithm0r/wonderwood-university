// MusicSystem — the campus theme, a chiptune synthesized live with Web Audio (no sound files).
// The score below is written in scale degrees, not pitches: the season picks a tonic, a mode and a
// tempo (params.MUSIC.KEYS), so one melody sounds dorian in fall, aeolian in winter, ionian in
// spring and mixolydian in summer. Chords are thirds stacked on a degree within the mode, with a
// diminished triad swapped for the chord two below it (chordRoot). The game's state picks the
// layers (musicState, musicLayers): night, rain, snow and being indoors each change a voice, the
// tempo or the filter. A change lands on the next bar; a new key waits for the next phrase.
// Each frame it schedules the notes starting in the next LOOKAHEAD s against the audio clock, so
// timing never rides on the frame rate. The audio opens on Begin (start, from main.js: browsers
// need a user gesture) and suspends while the tab is hidden. M mutes; seeMusic() forces a state.

// The theme: A A' B A', four phrases of 8 bars in 4/4, about 80 s a loop. A phrase has a chord a
// bar (its degree: 0 I, 1 ii, 2 iii, 3 IV, 4 V, 5 vi) and the melody in eighths, a bar a string: a
// degree starts a note (7 is the octave, 8 the 9th), - holds it, . rests. On beats 1 and 3 the
// melody sounds a tone of the chord, after the swap (tools/music_check.js): over ii, iii and vi,
// which some mode turns diminished, that means their root or third
const THEME = {
    PHRASES: {
        A:  { chords: [0, 3, 5, 4, 0, 3, 1, 4],
              melody: ['4 . 2 3 4 - 7 -', '5 - 3 - 5 6 7 5', '7 - - 6 5 - 4 2', '4 - - - 6 - 5 -',
                       '4 . 2 3 4 - 7 -', '5 - 3 - 5 6 7 8', '8 - 7 5 3 - 5 -', '4 - - - - - . .'] },
        A2: { chords: [0, 3, 5, 4, 3, 4, 0, 0],
              melody: ['4 . 2 3 4 - 7 -', '5 - 3 - 5 6 7 5', '7 - - 6 5 - 4 2', '4 - - - 6 - 5 -',
                       '7 - 5 - 3 - 5 -', '6 - 5 4 8 - 6 -', '7 - - - - - 4 2', '0 - - - - - . .'] },
        B:  { chords: [5, 2, 3, 0, 5, 2, 1, 4],
              melody: ['5 - - 4 5 - 7 -', '4 - - 3 4 - 6 -', '3 - - 2 3 - 5 -', '2 - - - 4 - - -',
                       '7 - - 6 7 - 9 -', '4 - 5 6 4 - 2 -', '3 - - 2 3 - 5 -', '4 - - - 6 - 8 -'] },
    },
    FORM: ['A', 'A2', 'B', 'A2'],
    BASS:  '0 - 4 - 7 - 4 -',     // eighths, in degrees above the chord's root
    ARP:   '0 2 4 7 4 2',         // sixteenths, the same; six steps cycling against the bar's sixteen
    KICK:  'x . . . . . . . x . x . . . . .',   // sixteenths
    SNARE: '. . . . x . . . . . . . x . . .',
    FILL:  '. . . . x . . . . . . . x x x x',   // the snare in a phrase's last bar
    HAT:   'x . x . x . x . x . x . x . x .',
};

/** A bar's tokens: a number starts a note on that degree, '-' holds, '.' rests; a drum's 'x' hits */
const scoreTokens = s => s.trim().split(/\s+/).map(t => (/^-?\d+$/.test(t) ? Number(t) : t));

/** The note starting in slot i of a bar's tokens, { degree, slots }, else null */
const noteStarting = (tokens, i) => {
    if (typeof tokens[i] !== 'number') return null;
    let slots = 1;
    while (tokens[i + slots] === '-') slots++;
    return { degree: tokens[i], slots };
};

/** The degree sounding in slot i of a bar's tokens (started there or held into it), else null */
const noteSounding = (tokens, i) => {
    for (let j = i; j >= 0; j--) {
        if (typeof tokens[j] === 'number') return tokens[j];
        if (tokens[j] === '.') return null;
    }
    return null;
};

/** A pulse wave of a duty cycle, as a Web Audio PeriodicWave: its Fourier series to 64 harmonics */
const pulseWave = (audio, duty) => {
    const n = 64, real = new Float32Array(n), imag = new Float32Array(n);
    for (let k = 1; k < n; k++) real[k] = 2 * Math.sin(Math.PI * k * duty) / (Math.PI * k);
    return audio.createPeriodicWave(real, imag);
};

/** A second of white noise, for the snare and the hat */
const noiseBuffer = audio => {
    const buffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
};

class MusicSystem {
    static view = true;   // it draws, or keeps a view: skipping time leaves it out (stepGame)

    constructor() {
        this.keys     = new KeyEdge();
        this.muted    = params.MUSIC.START_MUTED;   // M turns it on (Begin shows how: start)
        this.volume   = params.MUSIC.VOLUME;   // whole steps of VOLUME_STEPS (- and =)
        this.shown    = 0;                      // s the HUD still shows the level (UISystem)
        this.override = {};     // seeMusic's forced state, laid over the game's
        this.audio    = null;   // the AudioContext, from Begin
        this.tracks   = {};     // the score as tokens: melody bars by phrase, and each pattern
        for (const [name, p] of Object.entries(THEME.PHRASES)) this.tracks[name] = p.melody.map(scoreTokens);
        for (const k of ['BASS', 'ARP', 'KICK', 'SNARE', 'FILL', 'HAT']) this.tracks[k] = scoreTokens(THEME[k]);
    }

    // Opens the audio. Called on Begin, inside its click: browsers start audio only from a gesture.
    // Started muted, the HUD shows its level ("muted: M") for START_SHOW s, so you can see how to
    // turn it on
    start() {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC || this.audio) return;
        this.attach(new AC());
        if (this.muted) this.shown = params.MUSIC.START_SHOW;
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) this.audio.suspend(); else this.audio.resume();
        });
    }

    // Builds the voices' graph on an audio context (the game's, or an OfflineAudioContext for the
    // checks): each voice into its bus at its MIX level, the buses into one low-pass, into the master
    attach(audio) {
        const M = params.MUSIC;
        this.audio  = audio;
        this.master = audio.createGain();       // the state's level (indoors is quieter)
        this.master.gain.value = this.level();
        this.out = audio.createGain();          // M's mute, apart, so no bar's level undoes it
        this.out.gain.value = this.muted ? 0 : 1;
        this.filter = audio.createBiquadFilter();
        this.filter.type = 'lowpass';
        this.filter.frequency.value = M.OPEN_CUTOFF;
        this.filter.Q.value = Math.SQRT1_2;
        this.filter.connect(this.master);
        this.master.connect(this.out).connect(audio.destination);
        this.bus = {};
        for (const [voice, level] of Object.entries(M.MIX)) {
            this.bus[voice] = audio.createGain();
            this.bus[voice].gain.value = level;
            this.bus[voice].connect(this.filter);
        }
        this.waves = { lead: pulseWave(audio, M.DUTY.lead), arp: pulseWave(audio, M.DUTY.arp) };
        this.noise = noiseBuffer(audio);
        this.step  = 0;                          // the next sixteenth to play, in the whole form
        this.time  = audio.currentTime + 0.05;   // when it starts, on the audio clock
        this.key   = null;                       // the season playing; it changes only at a phrase
    }

    update(deltaTime, game) {
        if (this.keys.tap('m', game.keys)) this.mute(!this.muted);
        const down = this.keys.tap('-', game.keys) || this.keys.tap('_', game.keys);
        const up   = this.keys.tap('=', game.keys) || this.keys.tap('+', game.keys);
        if (down || up) this.setVolume(this.volume + (up ? 1 : -1));
        this.shown = Math.max(0, this.shown - deltaTime);
        if (!this.audio || this.audio.state !== 'running') return;
        this.pending = Object.assign(musicState(game), this.override);
        this.schedule(this.audio.currentTime + params.MUSIC.LOOKAHEAD);
    }

    // The master's level, 0..1, from the volume's whole steps
    level() { return this.volume / params.MUSIC.VOLUME_STEPS; }

    // Sets the volume (clamped to 0..VOLUME_STEPS), gliding the master there, and shows it on the HUD
    setVolume(v) {
        this.volume = Math.max(0, Math.min(params.MUSIC.VOLUME_STEPS, v));
        this.shown  = params.MUSIC.VOLUME_SHOW;
        if (this.audio) this.master.gain.setTargetAtTime(this.level() * this.layers.gain, this.audio.currentTime, params.MUSIC.GLIDE);
    }

    mute(on) {
        this.muted = on;
        if (this.audio) this.out.gain.setTargetAtTime(on ? 0 : 1, this.audio.currentTime, params.MUSIC.GLIDE);
    }

    // Plays every sixteenth that starts before `until`; a bar's first takes up the pending state.
    // After a stall (the tab throttled, a long frame) it picks up from now rather than rushing
    schedule(until) {
        if (this.time < this.audio.currentTime) this.time = this.audio.currentTime + 0.02;
        while (this.time < until) {
            if (this.step % 16 === 0) this.takeState();
            this.play(this.step, this.time);
            this.time += 60 / (this.bpm * this.layers.tempo) / 4;
            this.step = (this.step + 1) % (16 * 8 * THEME.FORM.length);
        }
    }

    // At a bar: the pending state becomes the layers; a new season's key waits for a phrase
    takeState() {
        const s = this.pending, M = params.MUSIC;
        if (!this.key || this.step % (16 * 8) === 0) {
            this.key   = s.season;
            this.scale = modeScale(M.KEYS[this.key].mode);
            this.bpm   = M.KEYS[this.key].bpm;
        }
        this.state  = Object.assign({}, s, { season: this.key });
        this.layers = musicLayers(this.state);
        this.filter.frequency.setTargetAtTime(this.layers.cutoff, this.time, M.GLIDE);
        this.master.gain.setTargetAtTime(this.level() * this.layers.gain, this.time, M.GLIDE);
    }

    // The notes of sixteenth `step`, starting at audio time t
    play(step, t) {
        const T = this.tracks, L = this.layers, M = params.MUSIC;
        const bar = Math.floor(step / 16), s16 = step % 16, b = bar % 8, phrase = THEME.FORM[Math.floor(bar / 8)];
        const root = chordRoot(THEME.PHRASES[phrase].chords[b], this.scale);
        const tonic = M.KEYS[this.key].tonic;
        const sixteenth = 60 / (this.bpm * L.tempo) / 4;
        // a pitch: degree d above `from`'s degree, with `from` in the octave above `low`
        const pitch = (low, from, d) => {
            const base = tonic + degreeStep(from, this.scale);
            return low + ((base - low) % 12 + 12) % 12 + degreeStep(from + d, this.scale) - degreeStep(from, this.scale);
        };

        if (s16 % 2 === 0) {
            const lead = noteStarting(T[phrase][b], s16 / 2);
            if (lead) this.tone('lead', L.lead === 'triangle' ? 'triangle' : this.waves.lead,
                                pitch(M.LOW.lead, 0, lead.degree), t, lead.slots * 2 * sixteenth, L.bell ? M.BELL : 0);
            const bass = noteStarting(T.BASS, s16 / 2);
            if (bass) this.tone('bass', 'triangle', pitch(M.LOW.bass, root, bass.degree), t, bass.slots * 2 * sixteenth, 0);
        }
        const arp = T.ARP[step % T.ARP.length];
        this.tone('arp', this.waves.arp, pitch(M.LOW.arp, root, arp) + (L.arp === 'sparkle' ? 12 : 0), t,
                  sixteenth * 0.9, L.arp === 'sparkle' ? M.SPARKLE : 0);

        const snare = b === 7 ? T.FILL : T.SNARE;
        if (L.kick && T.KICK[s16] === 'x') this.kick(t);
        if (L.snare && snare[s16] === 'x') this.hiss('snare', t);
        if (L.hat && T.HAT[s16] === 'x') this.hiss('hat', t);
    }

    // One note: `wave` (a type or a PeriodicWave) at MIDI `midi` from t for dur s, into its bus.
    // It ramps up over ATTACK and down over RELEASE; a bell rings down from the strike (`decay`)
    tone(voice, wave, midi, t, dur, decay) {
        const a = this.audio, M = params.MUSIC, osc = a.createOscillator(), env = a.createGain();
        if (typeof wave === 'string') osc.type = wave; else osc.setPeriodicWave(wave);
        osc.frequency.value = midiHz(midi);
        const end = t + Math.max(dur, M.ATTACK + M.RELEASE) - M.RELEASE;
        env.gain.setValueAtTime(0, t);
        env.gain.linearRampToValueAtTime(1, t + M.ATTACK);
        if (decay) env.gain.setTargetAtTime(0, t + M.ATTACK, decay);
        env.gain.setTargetAtTime(0, end, M.RELEASE / 3);
        osc.connect(env).connect(this.bus[voice]);
        osc.start(t);
        osc.stop(end + M.RELEASE * 2);
    }

    // The kick: a triangle falling in pitch, gone in a moment
    kick(t) {
        const a = this.audio, K = params.MUSIC.KICK, osc = a.createOscillator(), env = a.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(K.from, t);
        osc.frequency.exponentialRampToValueAtTime(K.to, t + K.time);
        env.gain.setValueAtTime(0, t);
        env.gain.linearRampToValueAtTime(1, t + params.MUSIC.ATTACK);
        env.gain.setTargetAtTime(0, t + params.MUSIC.ATTACK, K.time / 2);
        osc.connect(env).connect(this.bus.kick);
        osc.start(t);
        osc.stop(t + K.time * 4);
    }

    // The snare (band-passed noise) or the hat (high-passed, shorter)
    hiss(voice, t) {
        const a = this.audio, S = params.MUSIC[voice.toUpperCase()], src = a.createBufferSource();
        const shape = a.createBiquadFilter(), env = a.createGain();
        src.buffer = this.noise;
        shape.type = voice === 'snare' ? 'bandpass' : 'highpass';
        shape.frequency.value = S.freq;
        if (S.q) shape.Q.value = S.q;
        env.gain.setValueAtTime(0, t);
        env.gain.linearRampToValueAtTime(1, t + params.MUSIC.ATTACK);
        env.gain.setTargetAtTime(0, t + params.MUSIC.ATTACK, S.decay);
        src.connect(shape).connect(env).connect(this.bus[voice]);
        src.start(t, Math.random() * 0.5);
        src.stop(t + S.decay * 8);
    }
}

// Debug, for listening (console), beside seeSeason and seeHour: seeMusic('winter night') plays the
// theme as a winter night whatever the game is doing. Words: a season; day or night; an hour (a
// number: night if the lamps would be on then); rain or dry; snow or nosnow; indoors or outdoors.
// Each call adds to the last; seeMusic() clears them all and the music follows the game again. It
// changes only the music, never the game, and lands on the next bar (a season on the next
// phrase). Returns the state and the layers it will play
function seeMusic(words) {
    const music = gameEngine.music;
    if (!music || !music.audio) return 'no music yet: it starts on Begin';
    if (words === undefined) music.override = {};
    const o = music.override;
    for (const w of String(words === undefined ? '' : words).trim().split(/\s+/).filter(Boolean)) {
        if (params.SEASONS.includes(w)) o.season = w;
        else if (!isNaN(Number(w))) o.night = lampsOn(Number(w) < DAY_START_HOUR ? Number(w) + 24 : Number(w), o.season || gameEngine.season);
        else if (w === 'day' || w === 'night') o.night = w === 'night';
        else if (w === 'rain' || w === 'dry') o.rain = w === 'rain';
        else if (w === 'snow') Object.assign(o, { snow: true, season: 'winter' });   // a snow day is a winter day
        else if (w === 'nosnow') o.snow = false;
        else if (w === 'indoors' || w === 'outdoors') o.indoors = w === 'indoors';
        else return `seeMusic takes a season, day, night, an hour, rain, dry, snow, nosnow, indoors, outdoors; or nothing to clear`;
    }
    const s = Object.assign(musicState(gameEngine), o);
    return (music.muted ? '(muted: M) ' : '') + describeMusic(s, musicLayers(s));
}
