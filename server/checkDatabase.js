import { ensureLocalMongo } from './localMongo.js';
import { loadState } from './store.js';
import { closeMongo } from './mongoStore.js';
import { storageMode } from './config.js';
try {
  await ensureLocalMongo();
  const state = await loadState();
  console.log(`${storageMode}: ${state.students.length} students loaded successfully.`);
} catch (error) { console.error(error.message); process.exitCode = 1; }
finally { await closeMongo(); }
