import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { createRequire } from 'node:module';
const pinoHttp: typeof import('pino-http').default = createRequire(import.meta.url)('pino-http');
import { logger } from './logger.js';
import { config } from './config.js';
import { attachMember } from './middleware/auth.js';
import { UPLOAD_ROOT } from './adapters/storage.js';

import { setupRouter } from './routes/setup.js';
import { authRouter } from './routes/auth.js';
import { meRouter } from './routes/me.js';
import { peopleRouter } from './routes/people.js';
import { teamsRouter } from './routes/teams.js';
import { channelsRouter } from './routes/channels.js';
import { invitesRouter } from './routes/invites.js';
import { announcementsRouter } from './routes/announcements.js';
import { eventsRouter } from './routes/events.js';
import { tasksRouter } from './routes/tasks.js';
import { songsRouter } from './routes/songs.js';
import { venueRouter } from './routes/venue.js';
import { themeRouter } from './routes/theme.js';
import { pushRouter } from './routes/push.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(
    cors({
      origin: config.publicUrl,
      credentials: true,
    }),
  );
  app.use(cookieParser());
  // Only accept JSON bodies: with SameSite=Lax cookies this is the app's CSRF defense.
  app.use(express.json({ limit: '1mb', type: 'application/json' }));
  app.use(pinoHttp({ logger }));
  app.use(attachMember);

  app.use('/uploads', express.static(UPLOAD_ROOT));

  app.use(
    '/api',
    setupRouter,
    authRouter,
    meRouter,
    peopleRouter,
    teamsRouter,
    invitesRouter,
    announcementsRouter,
    eventsRouter,
    tasksRouter,
    songsRouter,
    venueRouter,
    themeRouter,
    pushRouter,
    channelsRouter,
  );

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: { code: 'not_found', message: 'Not found' } });
  });

  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    logger.error({ err }, 'unhandled error');
    res.status(500).json({ error: { code: 'internal_error', message: 'Something went wrong' } });
  });

  return app;
}
