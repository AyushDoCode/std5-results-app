import { spawn } from 'node:child_process';
import { access, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { MongoClient } from 'mongodb';
import { mongoConfig, storageMode } from './config.js';

async function reachable() {
  const client = new MongoClient(mongoConfig.uri, { serverSelectionTimeoutMS: 700 });
  try { await client.db('admin').command({ ping: 1 }); return true; }
  catch { return false; }
  finally { await client.close(); }
}
export async function ensureLocalMongo() {
  if (storageMode !== 'mongodb' || process.env.MONGODB_MANAGED_LOCAL !== 'true') return;
  if (mongoConfig.uri !== 'mongodb://127.0.0.1:27017') throw new Error('Managed MongoDB requires the local default URI.');
  if (await reachable()) return;
  const binary = fileURLToPath(new URL('../.runtime/mongodb/bin/mongod.exe', import.meta.url));
  try { await access(binary); } catch { throw new Error('Local MongoDB is not installed. Run npm run db:setup first.'); }
  const dbpath = fileURLToPath(new URL('./data/mongodb', import.meta.url));
  const logpath = fileURLToPath(new URL('./data/mongodb.log', import.meta.url));
  await mkdir(dbpath, { recursive: true });
  const child = spawn(binary, ['--dbpath', dbpath, '--bind_ip', '127.0.0.1', '--port', '27017', '--logpath', logpath, '--logappend'], { detached: true, stdio: 'ignore', windowsHide: true });
  let spawnError;
  child.on('error', (error) => { spawnError = error; });
  child.unref();
  for (let i = 0; i < 20; i++) {
    if (spawnError) throw new Error('Could not launch local MongoDB. Check its installation.');
    if (await reachable()) return;
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error('MongoDB did not start. See server/data/mongodb.log.');
}
