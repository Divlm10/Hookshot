import express, { type Express } from 'express';

// Builds and returns the Express app WITHOUT listening on a port.
// Tests import this directly (supertest calls it in memory); only server.ts opens a port.
export function createApp(): Express {
  const app = express();

  // Liveness check: "is the process up and able to answer HTTP?"
  // It deliberately checks nothing else (no database). Readiness comes in step 1.3.
  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  return app;
}
