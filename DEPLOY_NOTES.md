# Wyxan — Deployment Notes

Wyxan ships as two services plus a database:

| Piece | Where it runs | Notes |
| --- | --- | --- |
| `api/` (NestJS) | Render (free web service) | Config in `api/render.yaml` |
| `web/` (Next.js) | Vercel | Needs `NEXT_PUBLIC_API_URL` |
| MongoDB | MongoDB Atlas (free cluster) | Connection string feeds both the API and the seed |

The API's root route (`GET /`) doubles as its health check — Render's
`healthCheckPath: /` in `api/render.yaml` relies on it. There is no separate
`/health` endpoint.

## Order of operations

1. **MongoDB Atlas — create the free cluster.**
   Create an M0 (free) cluster, add a database user, allow network access,
   and copy the connection string. That string is your `MONGODB_URI`
   (point it at a database named `wyxan`, e.g.
   `mongodb+srv://<user>:<password>@<cluster>/wyxan?...`).

2. **Render — deploy the API.**
   Create the web service from `api/render.yaml` (or configure it by hand:
   build `npm install && npm run build`, start `npm run start:prod`).
   Set the environment variables:
   - `MONGODB_URI` — the Atlas connection string from step 1.
   - `PORT` — Render provides this; the API listens on `process.env.PORT ?? 3001`.
   Wait for the deploy to go live and note the service URL
   (e.g. `https://wyxan-api.onrender.com`). Opening `/` on it should answer.

3. **Seed the database (once).**
   From a checkout of this repo, with the Atlas URI in `api/.env`:

   ```sh
   cd api
   npm install
   npm run seed
   ```

   This loads the people (Amara, Dev, Mira, Yusuf, Sana) and the tidepool
   set of sites into Atlas. Without the seed, the web app has nobody to
   browse as and no sites to visit.

4. **Vercel — deploy the web app.**
   Import the repo on Vercel with the project root set to `web/`, and set:
   - `NEXT_PUBLIC_API_URL` — the Render API URL from step 2
     (no trailing slash needed; see `web/.env.example`).
   `NEXT_PUBLIC_*` variables are baked in at build time, so set it before
   the first build — changing it later requires a redeploy.

5. **CORS — nothing to do.**
   The API already enables CORS for all origins (`app.enableCors()` in
   `api/src/main.ts`), so the Vercel-hosted web app can call the
   Render-hosted API from the browser without further configuration.

## Vercel (API) — LIVE

The API runs as a Vercel serverless function — project **wyxan-api**,
Root Directory `api`, production URL
https://wyxan-api-zeta.vercel.app (deployed and seeded 2026-11-28).
The web frontend is a separate project **wyxan-web** (Root Directory
`web`, `NEXT_PUBLIC_API_URL=https://wyxan-api-zeta.vercel.app`), live
at https://wyxan-web.vercel.app.

**The function is a pre-bundled single file**, `api/index.js` (plus
its `*.index.js` chunk files and `xhr-sync-worker.js`), built with
[@vercel/ncc](https://www.npmjs.com/package/@vercel/ncc) from the
source entry `serverless.ts`. Do NOT replace it with a plain
TypeScript entry under `api/`: Vercel's per-file CommonJS transpile
cannot `require()` NestJS's ESM-only packages and every invocation
dies with `ERR_REQUIRE_ESM` / `FUNCTION_INVOCATION_FAILED` (verified
the hard way on 2026-11-28). The ncc bundle inlines everything, so no
runtime `require()` of `@nestjs/*` ever happens. `src/main.ts` is
untouched and `npm run start:prod` keeps working for local runs.

To regenerate the bundle after changing API code:

```sh
cd api
npx @vercel/ncc build serverless.ts -o /tmp/ncc-out
cp /tmp/ncc-out/index.js /tmp/ncc-out/*.index.js /tmp/ncc-out/xhr-sync-worker.js api/
```

Then commit and push — the git-connected project redeploys itself.

Environment variables (Production): only `MONGODB_URI` — the Atlas
connection string pointing at the `wyxan` database, using the
dedicated `wyxanuser` database user (never reuse the Task Manager
app's `appuser`). The database was seeded once on 2026-11-28 with the
tidepool demo data (5 people, 10 sites, 34 visits) through a
temporary token-guarded seed route that has since been removed from
the code and whose `SEED_TOKEN` variable was deleted — there is no
seed route in the current deployment. To re-seed, run
`npm run seed` locally against the Atlas URI instead.

## Sanity check after deploying

- `GET https://<your-api>.onrender.com/` answers (health check).
- The web app loads, the person picker lists the seeded people, and
  visiting `tidepool.zz` renders a page. Searching for `lanterns` finds
  the page that hides it.
