import { MongoClient } from 'mongodb';
import { mongoConfig } from './config.js';

let client;
let connecting;
async function collection() {
  if (!client) client = new MongoClient(mongoConfig.uri, { serverSelectionTimeoutMS: 5000 });
  if (!connecting) connecting = client.connect().catch((error) => { connecting = null; throw error; });
  await connecting;
  return client.db(mongoConfig.database).collection(mongoConfig.collection);
}

export function createMongoRepository(getCollection, id) {
  return {
    async load(readSeed) {
      const db = await getCollection();
      let record = await db.findOne({ _id: id });
      if (!record) {
        const payload = JSON.stringify(await readSeed());
        // Never replace an existing database record when importing the file.
        await db.updateOne({ _id: id }, { $setOnInsert: { payload, schemaVersion: '1' } }, { upsert: true });
        record = await db.findOne({ _id: id });
      }
      if (typeof record?.payload !== 'string') throw new Error('Invalid MongoDB class record.');
      return JSON.parse(record.payload);
    },
    async save(state) {
      const db = await getCollection();
      await db.updateOne({ _id: id }, { $set: { payload: JSON.stringify(state), schemaVersion: '1' } }, { upsert: true });
      return state;
    },
  };
}
const repository = createMongoRepository(collection, mongoConfig.id);
function storageError() {
  const error = new Error('MongoDB is unavailable or its class record is invalid. Check the local database and try again.');
  error.statusCode = 503;
  return error;
}
export async function loadMongoState(readSeed) {
  try { return await repository.load(readSeed); } catch { throw storageError(); }
}
export async function saveMongoState(state) {
  try { return await repository.save(state); } catch { throw storageError(); }
}
export async function closeMongo() { await client?.close(); client = null; connecting = null; }
