# Deploy the school app on Vercel

The React build and the API functions must be deployed together. Uploading only `dist` or `src` leaves `/api/state` unavailable.

## Project setup

1. Commit the app folder, including `api/`, `server/`, `src/`, `public/`, `package.json`, `package-lock.json`, and `vercel.json`.
2. In Vercel, set **Root Directory** to the folder containing this app's `package.json` and `vercel.json`. If the app's contents are at the repository root, leave Root Directory at the root. If the repository contains this workspace, choose `outputs/std5-results-app`.
3. Framework Preset: **Vite**. Build Command: **npm run build**. Output Directory: **dist**. Use Node.js **24.x** (or 22.x, at least 22.12).
4. Add the variables below separately in Vercel's Environment Variables settings. Do not paste backslashes, multiline continuation characters, or the whole block into a single value. Apply them to Production and to Preview if using preview deployments.

```dotenv
STD5_STORAGE=mongodb
MONGODB_URI=<your rotated MongoDB Atlas connection string>
MONGODB_DATABASE=std5_results
MONGODB_STATE_ID=std5-2026-27
MONGODB_MANAGED_LOCAL=false
```

Do not commit `.env` or put the URI in a `VITE_` variable; it belongs only to the server. A password previously shared in chat should be rotated in Atlas before deployment.

5. Push the changes and redeploy. Existing deployments do not gain new API files or updated environment values until rebuilt/redeployed.

## Check the deployment

- `/api/storage` must return `{"backend":"mongodb"}`. This checks API routing without contacting Atlas.
- `/api/state` must return JSON containing `school`, `students`, `marks`, `patrakB`, and `settings`.
- A **404** means the API files were not deployed from the correct project root (or a dashboard routing override is intercepting `/api/*`).
- A **503** means the API exists but could not read or write data. Check the Atlas connection string, database user permissions, cluster availability, and network access rules for the deployed functions.
- `/api/backup` exports the full saved class record. Restore accepts a full app backup, not an Excel file.

The configured MongoDB document is preserved when it already exists. An empty Atlas database imports `server/data/state.json`, included in the function bundle. To transfer the latest local MongoDB edits, download a fresh backup from the local app and restore it into the deployed app; the file seed may be older than local MongoDB.

Vercel serves the frontend from `dist` and runs the files in `api/` as Node functions. These functions never launch `mongod` or call the local `server/start.js`. The existing local `npm run dev` and `npm start` commands continue to work.

References: [Vercel Node functions](https://vercel.com/docs/functions/runtimes/node-js), [function file inclusion](https://vercel.com/docs/project-configuration/vercel-json#functions).
