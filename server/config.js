import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';

if (!process.env.VERCEL) {
  try { loadEnvFile(fileURLToPath(new URL('../.env', import.meta.url))); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}

export const storageMode = process.env.STD5_STORAGE || (process.env.VERCEL ? 'mongodb' : 'json');
if (!['json', 'mongodb'].includes(storageMode)) throw new Error('STD5_STORAGE must be json or mongodb.');
if (process.env.VERCEL && (storageMode !== 'mongodb' || !process.env.MONGODB_URI)) {
  throw new Error('Vercel requires STD5_STORAGE=mongodb and MONGODB_URI in project environment variables.');
}
export const mongoConfig = {
  uri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017',
  database: process.env.MONGODB_DATABASE || 'std5_results',
  collection: 'class_state',
  id: process.env.MONGODB_STATE_ID || 'std5-2026-27',
};
