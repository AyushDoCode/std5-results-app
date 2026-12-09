import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createApiHandlers } from '../server/apiHandlers.js';
import { validateState } from '../server/store.js';

const seed = JSON.parse(await readFile(new URL('../server/data/state.json', import.meta.url), 'utf8'));
async function call(handler, method, body) {
  const response = { statusCode: 200, headers: {}, setHeader(key, value) { this.headers[key] = value; }, end(value) { this.body = JSON.parse(value); } };
  await handler({ method, body }, response);
  return response;
}

test('shared API saves, exports and restores the complete class data', async () => {
  let saved = structuredClone(seed);
  const api = createApiHandlers({ storageMode: 'mongodb', validateState, loadState: async () => saved, saveState: async (s) => (saved = structuredClone(s)) });
  assert.deepEqual((await call(api.state, 'GET')).body, seed);
  const edited = structuredClone(seed);
  edited.marks[edited.students[0].id].term2.gujarati.exam = 'AB';
  edited.students[0].name = 'પરીક્ષણ વિદ્યાર્થી';
  const put = await call(api.state, 'PUT', edited);
  assert.equal(put.statusCode, 200);
  assert.equal(put.headers['Cache-Control'], 'private, no-store');
  const backup = await call(api.backup, 'GET');
  assert.deepEqual(backup.body, edited);
  assert.match(backup.headers['Content-Disposition'], /attachment/);
  assert.equal((await call(api.restore, 'PUT', { school: {} })).statusCode, 400);
  assert.deepEqual(saved, edited);
  assert.equal((await call(api.restore, 'PUT', seed)).statusCode, 200);
  assert.deepEqual(saved, seed);
  assert.deepEqual((await call(api.storage, 'GET')).body, { backend: 'mongodb' });
});

test('API rejects unsupported methods and hides connection error details', async () => {
  const failure = async () => { throw new Error('private connection detail'); };
  const api = createApiHandlers({ storageMode: 'mongodb', validateState, loadState: failure, saveState: failure });
  const unsupported = await call(api.state, 'DELETE');
  assert.equal(unsupported.statusCode, 405);
  assert.equal(unsupported.headers.Allow, 'GET, PUT');
  for (const [handler, method, body] of [[api.state, 'GET'], [api.state, 'PUT', seed], [api.restore, 'PUT', seed], [api.backup, 'GET']]) {
    const result = await call(handler, method, body);
    assert.equal(result.statusCode, 503);
    assert.doesNotMatch(JSON.stringify(result.body), /private connection detail/);
  }
});

test('all Vercel function entry points load without starting a local server', () => {
  const code = `for (const route of ['state','backup','restore','storage']) { const m = await import('./api/' + route + '.js'); if (typeof m.default !== 'function') throw Error(route); } console.log('Functions ready');`;
  const output = execFileSync(process.execPath, ['--input-type=module', '-e', code], {
    cwd: new URL('../', import.meta.url), timeout: 10000,
    env: { ...process.env, VERCEL: '1', STD5_STORAGE: 'mongodb', MONGODB_URI: 'mongodb://example.invalid:27017', MONGODB_MANAGED_LOCAL: 'false' },
  });
  assert.match(output.toString(), /Functions ready/);
});
