# Wyxan — a small web, and its browser

Wyxan is a tiny, self-contained web that lives in a database — and the
browser you explore it with. Sites are small hand-written HTML pages stored
in MongoDB; the browser renders them, keeps your trail, searches the words
inside pages, and lets you publish new sites of your own.

## Features

- **Browse** — type an address (try `tidepool.zz`) and follow the links
  inside pages. Back/forward navigation works like a real browser.
- **Retrace** — every visit is recorded per person, so you can see where
  you've been, when, and how you got there — and jump back in.
- **Search** — full-text search over the words *inside* pages, not just
  titles. Some words (like `lanterns`) live in exactly one place.
- **Publish** — write a small HTML page, give it an address, and it's live
  on the little web for the next visitor.

Published HTML is sanitized server-side (DOMPurify) and can never navigate
on its own: links inside pages only work through the browser's own click
handling.

## Stack

- **API** — NestJS 12 + Mongoose 9 (MongoDB), TypeScript. Modules for
  `people`, `sites` (including search and sanitization) and `visits`.
- **Web** — Next.js 16 + React 19, TypeScript, plain global CSS. A single
  client component drives the whole browser UI.
- **Database** — MongoDB (local by default, Atlas when deployed).

## Run it locally

You need Node.js and a MongoDB to point the API at (a local `mongod` is
fine — the API falls back to `mongodb://127.0.0.1:27017/wyxan`).

### 1. API

```sh
cd api
npm install
cp .env.example .env   # set MONGODB_URI / PORT if the defaults don't fit
npm run start:dev      # http://localhost:3001
```

### 2. Seed the little web

With the API's database reachable and `api/.env` in place:

```sh
cd api
npm run seed
```

This creates the people (Amara, Dev, Mira, Yusuf, Sana) and the starter
sites (`tidepool.zz` and friends). Skip it and the browser opens on an
empty web.

### 3. Web

```sh
cd web
npm install
npm run dev            # http://localhost:3000
```

## Environment variables

| Variable | Used by | Default | Purpose |
| --- | --- | --- | --- |
| `MONGODB_URI` | api, seed | `mongodb://127.0.0.1:27017/wyxan` | MongoDB connection string |
| `PORT` | api | `3001` | Port the API listens on |
| `NEXT_PUBLIC_API_URL` | web | `http://localhost:3001` | Base URL of the API, read at build time |

See `api/.env.example` and `web/.env.example`.

## Deploying

Web on Vercel, API on Render, data on MongoDB Atlas — step-by-step in
[DEPLOY_NOTES.md](DEPLOY_NOTES.md).
