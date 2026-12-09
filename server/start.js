import { ensureLocalMongo } from './localMongo.js';
try {
  await ensureLocalMongo();
  await import('./index.js');
} catch (error) { console.error(error.message); process.exitCode = 1; }
