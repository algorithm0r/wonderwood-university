// gameengine.js
// This game shell was happily modified from Googler Seth Ladd's "Bad Aliens" game and his Google IO talk in 2011

class GameEngine {
    constructor(options) {
        this.ctx = null;
        this.entities = [];
        this.people = [];        // the entities with an agent (addEntity), a few among thousands of props: buildGame sets it
        this.systems = [];
        this.click = null;
        this.mouse = null;
        this.wheel = null;
        this.keys = {};
        this.options = options || {
            debugging: false,
        };
    };

    init(ctx) {
        this.ctx = ctx;
        this.startInput();
        this.timer = new Timer();
    };

    start() {
        this.running = true;
        const gameLoop = () => {
            this.loop();
            requestAnimFrame(gameLoop, this.ctx.canvas);
        };
        gameLoop();
    };

    startInput() {
        const getXandY = e => ({
            x: e.clientX - this.ctx.canvas.getBoundingClientRect().left,
            y: e.clientY - this.ctx.canvas.getBoundingClientRect().top
        });

        this.ctx.canvas.addEventListener("mousemove", e => {
            this.mouse = getXandY(e);
        });

        this.ctx.canvas.addEventListener("click", e => {
            if (this.options.debugging) console.log("CLICK", getXandY(e));
            this.click = getXandY(e);
        });

        this.ctx.canvas.addEventListener("wheel", e => {
            e.preventDefault();
            this.wheel = e;
        });

        this.ctx.canvas.addEventListener("contextmenu", e => {
            e.preventDefault();
            this.rightclick = getXandY(e);
        });

        // Keys: a key down since the frame began is `fresh`, and let go while fresh it stays down to
        // the frame's end (`letGo`, loop), so a tap no frame saw still counts once; a press again
        // takes back its letting go. Losing the focus or the page lets go of every key, its release
        // maybe heard by nothing (I's file window takes it, or another window does)
        this.fresh = new Set();
        this.letGo = new Set();
        this.ctx.canvas.addEventListener("keydown", event => {
            if (event.key === 'Tab') event.preventDefault(); // keep Tab inside the game
            this.keys[event.key] = true;
            this.fresh.add(event.key);
            this.letGo.delete(event.key);
        });
        this.ctx.canvas.addEventListener("keyup", event => {
            if (this.fresh.has(event.key)) this.letGo.add(event.key);
            else this.keys[event.key] = false;
        });
        const releaseAll = () => { for (const k of Object.keys(this.keys)) this.keys[k] = false; this.fresh.clear(); this.letGo.clear(); };
        this.ctx.canvas.addEventListener("blur", releaseAll);
        window.addEventListener("blur", releaseAll);
        document.addEventListener("visibilitychange", () => { if (document.hidden) releaseAll(); });
    };

    addEntity(entity) {
        this.entities.push(entity);
        if (entity.agent) this.people.push(entity);
    };

    addSystem(system) {
        this.systems.push(system);
    };

    loop() {
        this.clockTick = this.timer.tick();

        // A skip under way (the dev panel's: setup.js, skipFrame) takes the frame: a slice of it, then
        // the views draw. Otherwise every system updates
        if (this.skip) skipFrame(this);
        else for (let system of this.systems) {
            system.update(this.clockTick, this);
        }

        this.entities = this.entities.filter(e => !e.removeFromWorld);
        this.people = this.people.filter(e => !e.removeFromWorld);

        // the frame's end: every key edge sees what's down (seeKeys); a key let go while fresh goes up now (startInput)
        seeKeys(this);
        for (const k of this.letGo) this.keys[k] = false;
        this.letGo.clear();
        this.fresh.clear();
    };
};
