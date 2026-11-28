import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import express, {
  type Express,
  type Request,
  type Response,
} from 'express';
import { AppModule } from '../src/app.module';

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

export default async function handler(
  req: Request,
  res: Response,
): Promise<void> {
  const server = await bootstrapServer();
  server(req, res);
}
