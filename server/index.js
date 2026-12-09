import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadState, saveState, validateState } from './store.js';
import { storageMode } from './config.js';

const app = express();
const port = Number(process.env.PORT || 3001);
const host = '127.0.0.1';
const here = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.resolve(here, '../dist');

app.use(express.json({ limit: '15mb' }));

app.get('/api/state', async (_request, response) => {
  try {
    response.json(await loadState());
  } catch (error) {
    response.status(error.statusCode || 500).json({ error: 'Could not read the saved class data. Check the database connection and try again.' });
  }
});

app.put('/api/state', async (request, response) => {
  try {
    response.json(await saveState(validateState(request.body)));
  } catch (error) {
    response.status(error.statusCode || 400).json({ error: error.message || 'The changes could not be saved.' });
  }
});

app.get('/api/backup', async (_request, response) => {
  try {
    response.attachment('std5-results-backup.json').type('application/json').send(JSON.stringify(await loadState(), null, 2));
  } catch { response.status(503).json({ error: 'Could not create a backup. Check the database connection.' }); }
});

app.get('/api/storage', (_request, response) => response.json({ backend: storageMode }));

app.put('/api/restore', async (request, response) => {
  try {
    response.json(await saveState(validateState(request.body)));
  } catch (error) {
    response.status(error.statusCode || 400).json({ error: error.message || 'That backup file could not be restored.' });
  }
});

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
