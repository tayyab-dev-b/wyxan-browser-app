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

## Sanity check after deploying

- `GET https://<your-api>.onrender.com/` answers (health check).
- The web app loads, the person picker lists the seeded people, and
  visiting `tidepool.zz` renders a page. Searching for `lanterns` finds
  the page that hides it.
