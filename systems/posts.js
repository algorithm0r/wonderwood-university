// PostSystem — standing jobs' shifts judged (entities/posts.js; DEVPLAN item 65 (c)), each frame,
// after the stations have worked (TaskInteractionSystem lands a shift's last steps at its end): a
// shift that has ended closes, judged by its post's employer into favor (Container.close), unseen
// for now. It holds no fact: the judgement is the holder's grade item, and the favor the world's.
class PostSystem {
    update(deltaTime, game) {
        if (!game.world || !game.posts) return;
        const W = game.world;
        for (const post of game.posts) for (const shift of post.children)
            if (W.now >= shift.shift.to && !shift.closedIn(W)) shift.close(W);
    }
}
