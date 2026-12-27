# Rollout daily times on D1

Use Node 24 and Wrangler 4.176.0 from the **repository root**. Keep the Worker and app on the same physics revision. The custom build extracts static verifier code from the game. User input is an array of integers. D1 stores the day, a daily pseudonym hash and a best tick count. The Worker does not log the request body or store replay controls. The rate limiter uses the connecting IP in memory. A daily scheduled event deletes older rows and a score submission also triggers cleanup.

## Local verification

Use a fresh local database for the ranking tests. The following commands do not deploy anything.

```sh
npx wrangler@4.176.0 d1 migrations apply rollout-daily --local --config cloudflare/wrangler.toml
npx wrangler@4.176.0 dev --local --port 8790 --inspector-port 9229 --ip 127.0.0.1 --config cloudflare/wrangler.toml
# In another terminal, with an empty local board
TEST_BOARD_URL=http://127.0.0.1:8790/api/winter node scripts/test-board.mjs
```

## Cloudflare account

The D1 database `rollout-daily` exists. The schema was applied through the dashboard and the table and index verified on 20 December 2026. The region hint was Western Europe. The checked-in binding is its resource ID, not an API credential. No app build contains Cloudflare credentials. Local Wrangler commands use an isolated copy.

Before any future remote migration use `wrangler whoami` and `wrangler d1 list` to confirm the account and UUID match this game. The initial migration is idempotent because D1's SQL console does not populate Wrangler's migration ledger. To record migrations use `wrangler d1 migrations apply rollout-daily --remote --config cloudflare/wrangler.toml` after reviewing the SQL. The binding is DB and the allowed app origin is the Capacitor default `https://localhost`.

For a separate authorized deployment, test limits, CORS, latency, replay CPU time, costs, privacy contact and data retention first. The endpoint must be HTTPS. Rebuild the app with `ROLLOUT_BOARD_URL=https://YOUR-WORKER/api/winter npm run cap:sync` after the service is live. Without an endpoint the Android app stays in personal-best mode. The in-app check is not server authentication. Someone can automate play or use multiple keys. Do not award anything of real-world value based on these rankings.

## Private rooms for the beta

The Worker exposes /rooms as a WebSocket endpoint. Deploy with the Rooms Durable Object binding and migration in wrangler.toml. Set APP_ORIGIN to the exact permitted game origin (https://localhost for Capacitor). Build with ROLLOUT_ROOMS_URL=wss://YOUR-WORKER/rooms and ROLLOUT_BOARD_URL=https://YOUR-WORKER/api/winter only after verifying both endpoints. Leaving these unset retains PeerJS, offline personal times and local play. No automatic production deployment is configured.

The directory holds up to 128 private rooms in memory on one Durable Object. It expires a room after two hours and reserves disconnected seats for 8.5 seconds. Clients keep a random resume token in memory only. A Worker restart can close rooms. Standard WebSocket connections can incur active duration charges. Test on separate mobile networks before rollout. Match targets on the daily board come from verified replay times. Friend rooms are host simulated and do not award leaderboard times.
