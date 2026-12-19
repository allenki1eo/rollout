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

## Connect an account

Use `wrangler whoami` to verify the account, then `wrangler d1 list`. Reuse the game's database if already provisioned. Otherwise run `wrangler d1 create rollout-daily` once. Copy `cloudflare/wrangler.toml` to `cloudflare/wrangler.remote.toml` and replace only `local-only` with that database UUID. The config has a D1 binding named DB. Its allowed app origin is the Capacitor default `https://localhost`.

Apply the schema with `wrangler d1 migrations apply rollout-daily --remote --config cloudflare/wrangler.remote.toml`. This is independent of deploying the Worker. Keep all API tokens out of the game, repo and client builds.

For a separate authorized deployment, test limits, CORS, latency, replay CPU time, costs, privacy contact and data retention first. The endpoint must be HTTPS. Rebuild the app with `ROLLOUT_BOARD_URL=https://YOUR-WORKER/api/winter npm run cap:sync` after the service is live. Without an endpoint the Android app stays in personal-best mode. The in-app check is not server authentication. Someone can automate play or use multiple keys. Do not award anything of real-world value based on these rankings.
