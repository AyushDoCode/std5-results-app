import test from 'node:test';
import assert from 'node:assert/strict';
import { MongoClient } from 'mongodb';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createMongoRepository } from '../server/mongoStore.js';
import { validateState } from '../server/store.js';

test('MongoDB text persistence, restart reads and safe import', { skip: !process.env.STD5_TEST_MONGO_URI }, async () => {
  const client = new MongoClient(process.env.STD5_TEST_MONGO_URI, { serverSelectionTimeoutMS: 3000 });
  const id = `verification-${randomUUID()}`;
  const collection = client.db('std5_results').collection('class_state');
  const repository = createMongoRepository(async () => collection, id);
  try {
    const original = validateState(JSON.parse(await readFile(new URL('../server/data/state.json', import.meta.url), 'utf8')));
    assert.deepEqual(await repository.load(async () => original), original);
    const changed = structuredClone(original);
    changed.marks[changed.students[0].id].term2.gujarati.exam = 'AB';
    changed.patrakB[changed.students[1].id].term2[39] = 5;
    await repository.save(changed);
    const restarted = createMongoRepository(async () => collection, id);
    assert.deepEqual(await restarted.load(() => { throw new Error('Existing DB must not read the seed'); }), changed);
    const document = await collection.findOne({ _id: id });
    assert.ok(Object.values(document).every((value) => typeof value === 'string'));
    assert.deepEqual(validateState(JSON.parse(document.payload)), changed);
    const unavailable = createMongoRepository(async () => { throw new Error('offline'); }, id);
    await assert.rejects(unavailable.save(original), /offline/);
    assert.deepEqual(await restarted.load(() => original), changed);
  } finally { await collection.deleteOne({ _id: id }); await client.close(); }
});
