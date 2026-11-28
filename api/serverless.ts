import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import express, {
  type Express,
  type Request,
  type Response,
} from 'express';
import { AppModule } from './src/app.module';

/**
 * Source for the Vercel serverless bundle.
 *
 * This file is NOT deployed directly. It is bundled (with
 * @vercel/ncc, format=esm — see DEPLOY_NOTES.md, "Vercel (API)")
 * into `api/index.js`, which
 * is the actual Vercel function. The pre-bundled single ESM file is
 * necessary because NestJS ships ESM-only packages and Vercel's
 * per-file CommonJS transpile of the entry cannot require() them
 * (ERR_REQUIRE_ESM at runtime). Bundling everything into one ESM
 * file sidesteps the runtime module loading entirely.
 *
 * The Nest application is bootstrapped lazily on the first request
 * and the resulting Express instance is cached, so warm invocations
 * reuse it instead of paying the Nest startup cost (and opening a
 * second Mongo connection) on every request. Nothing listens on a
 * port here — `src/main.ts` remains the entry for local runs
 * (`npm run start:prod`).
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

export default async function handler(
  req: Request,
  res: Response,
): Promise<void> {
  const server = await bootstrapServer();
  server(req, res);
}
