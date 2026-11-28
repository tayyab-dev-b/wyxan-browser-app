import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import express, {
  type Express,
  type Request,
  type Response,
} from 'express';
import { AppModule } from '../src/app.module.js';
import { runSeed } from '../src/seed.js';

/**
 * Vercel serverless entry for the Wyxan API.
 *
 * Vercel turns this file into a single serverless function and
 * vercel.json rewrites every path to it. The Nest application is
 * bootstrapped lazily on the first request and the resulting Express
 * instance is cached, so warm invocations reuse it instead of paying
 * the Nest startup cost (and opening a second Mongo connection) on
 * every request. Nothing listens on a port here — `src/main.ts`
 * remains the entry for local / Render runs (`npm run start:prod`).
 */
let cachedServer: Express | null = null;
let bootstrapPromise: Promise<Express> | null = null;

function bootstrapServer(): Promise<Express> {
  if (cachedServer) {
    return Promise.resolve(cachedServer);
  }
  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      const server = express();
      const app = await NestFactory.create(
        AppModule,
        new ExpressAdapter(server),
      );
      app.enableCors();
      await app.init();
      cachedServer = server;
      return server;
    })();
    // If bootstrap fails (e.g. the database is briefly unreachable),
    // forget the rejected promise so the next request retries instead
    // of failing fast on a cached rejection for the life of the
    // process.
    bootstrapPromise.catch(() => {
      bootstrapPromise = null;
    });
  }
  return bootstrapPromise;
}

/**
 * Write a JSON response with plain Node http APIs (not Express's
 * res.status().json()) so the intercepted route below behaves
 * identically on Vercel and in a bare Node process.
 */
function sendJson(res: Response, status: number, body: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

export default async function handler(
  req: Request,
  res: Response,
): Promise<void> {
  const path = (req.url ?? '').split('?')[0];

  // One-time demo-data loader. Intercepted here, before the request
  // reaches the Nest app, and deliberately NOT a Nest route: it only
  // answers when the caller presents the SEED_TOKEN secret, and it
  // will be removed once the production database has been seeded.
  if (req.method === 'POST' && path === '/__seed') {
    const expected = process.env.SEED_TOKEN;
    if (!expected || req.headers['x-seed-token'] !== expected) {
      sendJson(res, 404, { statusCode: 404, message: 'Not Found' });
      return;
    }
    try {
      const summary = await runSeed();
      sendJson(res, 200, { seeded: true, ...summary });
    } catch (err) {
      console.error(err);
      sendJson(res, 500, { seeded: false, error: 'Seed failed' });
    }
    return;
  }

  const server = await bootstrapServer();
  server(req, res);
}
