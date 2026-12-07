import 'dotenv/config';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { Server } from 'socket.io';
import { createApp } from './app.js';
import { config } from './config.js';
import { logger } from './logger.js';
import { setIo } from './realtime/io.js';
import { registerSocketHandlers } from './realtime/sockets.js';

const app = createApp();

if (config.isProduction) {
  const clientDist = path.resolve(process.cwd(), '../client/dist');
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: config.publicUrl, credentials: true },
});
setIo(io);
registerSocketHandlers(io);

server.listen(config.port, () => {
  logger.info(`Party of Honor server listening on port ${config.port}`);
});
