// One break per completed solo knockout at most. Only called on leaving results.
function resultBreaks(native, mute, now = Date.now) {
  let games = 0, lastShown = -Infinity, busy = false;
  return async function leave(game, next) {
    if (busy) return;
    if (!native?.results || game.mode !== 'solo' || game.trial || game.zen ||
        !game.run.awarded || game.run.leftResults) return next();
    game.run.leftResults = true;
    games++;
    busy = game.adPause = true;
    mute(true);
    try {
      const result = await native.results({eligible: games >= 3 && now() - lastShown >= 180000});
      if (result?.shown) {
        games = 0;
        lastShown = now();
      }
    } catch { /* Missing SDK, offline or unavailable. Never block replay. */ }
    finally {
      mute(false);
      busy = game.adPause = false;
    }
    next();
  };
}
