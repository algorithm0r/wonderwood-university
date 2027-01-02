class AssetManager {
    constructor() {
        this.successCount = 0;
        this.errorCount = 0;
        this.cache = [];
        this.downloadQueue = [];
    };

    queueDownload(path) {
        console.log("Queueing " + path);
        this.downloadQueue.push(path);
    };

    isDone() {
        return this.downloadQueue.length === this.successCount + this.errorCount;
    };

    downloadAll(callback) {
        if (this.downloadQueue.length === 0) setTimeout(callback, 10);
        for (const path of this.downloadQueue) this.download(path, 0, callback);
    };

    // One picture. One that fails is asked for again, params.ASSETS.RETRIES more times, WAIT ms
    // times the try apart, and counts as failed only then: the shared server, asked for ~1,460 files
    // at once, sometimes refuses a few, and a prop's or a tile's lost picture stops the game (the
    // tester, 12-30)
    download(path, tries, callback) {
        const A = params.ASSETS, img = new Image();
        img.addEventListener("load", () => {
            console.log("Loaded " + img.src);
            this.successCount++;
            if (this.isDone()) callback();
        });
        img.addEventListener("error", () => {
            if (tries < A.RETRIES) {
                console.log(`Error loading ${img.src}: asking again`);
                setTimeout(() => this.download(path, tries + 1, callback), A.WAIT * (tries + 1));
                return;
            }
            console.log("Error loading " + img.src);
            this.errorCount++;
            if (this.isDone()) callback();
        });
        img.src = path;
        this.cache[path] = img;
    };

    getAsset(path) {
        return this.cache[path];
    };
};
