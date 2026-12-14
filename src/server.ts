import { createApp } from './app.js';

// Temporary: step 1.2 replaces this with validated config (Zod) that fails fast on bad values.
const port = Number(process.env.PORT ?? 3000);

const app = createApp();

// Express 5 passes an error to this callback if listening fails (for example, the port is already in use).
app.listen(port, (error) => {
  if (error) {
    console.error(`Failed to start on port ${port}:`, error.message);
    process.exit(1);
  }
  console.log(`Hookshot API listening on http://localhost:${port}`);
});
