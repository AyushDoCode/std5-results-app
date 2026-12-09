import { loadState, saveState, validateState } from './store.js';
import { storageMode } from './config.js';

// Shared by the local Express server and Vercel's Node functions.
export function createApiHandlers(store) {
  function json(response, status, body) {
    response.statusCode = status;
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('Cache-Control', 'private, no-store');
    response.end(JSON.stringify(body));
  }
  function allow(request, response, methods) {
    if (methods.includes(request.method)) return true;
    response.setHeader('Allow', methods.join(', '));
    json(response, 405, { error: 'Method not allowed.' });
    return false;
  }
  async function write(request, response) {
    let state;
    try { state = store.validateState(request.body); }
    catch (error) { return json(response, 400, { error: error.message || 'Invalid class data.' }); }
    try { json(response, 200, await store.saveState(state)); }
    catch { json(response, 503, { error: 'Could not save the class data. Check the database connection and try again.' }); }
  }
  return {
    async state(request, response) {
      if (!allow(request, response, ['GET', 'PUT'])) return;
      if (request.method === 'PUT') return write(request, response);
      try { json(response, 200, await store.loadState()); }
      catch { json(response, 503, { error: 'Could not read the saved class data. Check the database connection and try again.' }); }
    },
    async backup(request, response) {
      if (!allow(request, response, ['GET'])) return;
      try {
        const state = await store.loadState();
        response.setHeader('Content-Disposition', 'attachment; filename="std5-results-backup.json"');
        json(response, 200, state);
      } catch { json(response, 503, { error: 'Could not create a backup. Check the database connection.' }); }
    },
    async restore(request, response) {
      if (allow(request, response, ['PUT'])) return write(request, response);
    },
    async storage(request, response) {
      if (allow(request, response, ['GET'])) json(response, 200, { backend: store.storageMode });
    },
  };
}
export const handlers = createApiHandlers({ loadState, saveState, validateState, storageMode });
