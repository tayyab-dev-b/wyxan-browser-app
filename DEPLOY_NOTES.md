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

## Alternative: Vercel (API)

The API can also run as a Vercel serverless function instead of a
Render web service — `api/api/index.ts` is a serverless entry that
bootstraps the same Nest app once per process and serves it through a
cached Express instance, and `api/vercel.json` rewrites every path to
that function (60s max duration). `src/main.ts` is untouched and
`npm run start:prod` keeps working for local / Render runs.

To deploy this way:

1. Create a **separate Vercel project** for the API with its
   **Root Directory set to `api`**. Do not override the build command —
   Vercel detects and builds the function itself.
2. Set the environment variables:
   - `MONGODB_URI` — the Atlas connection string, pointing at the
     `wyxan` database
     (`mongodb+srv://<user>:<password>@<cluster>/wyxan?...`).
   - `SEED_TOKEN` — a one-time secret of your choosing, used only for
     the seed call below; remove it afterwards.
3. Seed the database (once) by calling the temporary seed route,
   which loads the same tidepool demo data as `npm run seed`:

   ```sh
   curl -X POST https://<api-url>/__seed -H "x-seed-token: <SEED_TOKEN>"
   ```

   It answers with a JSON summary
   (`{"seeded":true,"people":5,"sites":10,"visits":34}`). Without the
   correct `x-seed-token` header it returns 404. After seeding, delete
   the `SEED_TOKEN` environment variable (and the route can be removed
   from `api/api/index.ts`).
4. Point the web app at it: set `NEXT_PUBLIC_API_URL` to the Vercel
   API URL in the web project, as in step 4 above. CORS needs no
   changes — the serverless entry enables it just like `main.ts`.

## Sanity check after deploying

- `GET https://<your-api>.onrender.com/` answers (health check).
- The web app loads, the person picker lists the seeded people, and
  visiting `tidepool.zz` renders a page. Searching for `lanterns` finds
  the page that hides it.
