import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handlers } from './apiHandlers.js';

const app = express();
const port = Number(process.env.PORT || 3001);
const host = '127.0.0.1';
const here = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.resolve(here, '../dist');

app.use(express.json({ limit: '15mb' }));

for (const route of ['state', 'backup', 'restore', 'storage']) {
  app.all(`/api/${route}`, handlers[route]);
}

app.use(express.static(distPath));
app.use(async (request, response, next) => {
  if (request.method !== 'GET' || request.path.startsWith('/api/')) return next();
  try {
    response.sendFile(path.join(distPath, 'index.html'));
  } catch (error) {
    next(error);
  }
});

app.listen(port, host, () => {
  process.stdout.write(`Gujarati results app is listening at http://${host}:${port}\n`);
});
