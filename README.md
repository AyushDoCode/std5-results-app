# ધોરણ ૫ પરિણામ વેબ એપ

Gujarati React + Node app for editing this class’s 2026–27 result workbook data. It uses the original Excel navigation buttons, cell dimensions, merged cells, borders and report layouts, with live results and print preview.

## Start the app

1. Install Node.js 22.12 or newer (tested with Node.js 24).
2. Open a terminal in this folder.
3. Run `npm install` once.
4. On a new Windows computer, run `npm run db:setup` once to install local MongoDB and create `.env`. This has already been completed on the current computer.
5. Run `npm run dev`. The app starts local MongoDB automatically if needed.
6. Open `http://127.0.0.1:5173` in a browser.

For a production build, run `npm run build`, then `npm start` and open `http://127.0.0.1:3001`.

For GitHub/Vercel deployment with MongoDB Atlas, follow [VERCEL.md](VERCEL.md). Commit the `api` and `server` folders together with the frontend; a static-only deployment cannot serve `/api/state`.

## Data and backups

- The app starts with the school details, 53 students, entered term marks, and Patrak B scores from the supplied workbook.
- Edits now save to local MongoDB at `mongodb://127.0.0.1:27017`, database `std5_results`, collection `class_state`. The app and database listen on this computer only.
- The document uses a string ID, schema-version string and a `payload` containing JSON text. School details, students, marks, Patrak B and settings are stored together; images remain local app assets. Numbers and blanks retain their original types when the JSON is read for calculations.
- MongoDB's database files are in `server/data/mongodb`. Do not edit these files manually. Use the app's JSON backup/restore to transfer data.
- `server/data/state.json` is now the initial import file, not the live database. A pre-migration backup is at `server/data/backups/before-mongodb.json`. First connection imports only when the configured document is absent; an existing MongoDB record is never replaced by the seed.
- Configuration is in `.env` (not included in the ZIP). `.env.example` contains local defaults. Use `npm run db:check` to verify connectivity. When MongoDB is configured, a database failure produces a save error; the app does not silently switch to JSON files.
- The ZIP excludes native database binaries and live database files. On another Windows computer use `npm run db:setup`, then restore a fresh JSON backup from the running app. If MongoDB is deliberately not used, set `STD5_STORAGE=json`.
- Use **બેકઅપ** to download the latest JSON backup. Use **રીસ્ટોર** to load a previously downloaded backup.
- A class can contain up to 100 students. Removing a student is reversible and keeps that student’s marks in the saved file.
- The four original legacy-encoded school fields are converted to readable Gujarati only when they exactly match the original values. The pre-conversion data is kept in `server/data/backups/before-gujarati-font-fix.json`. Custom edits are preserved.

## Reports and printing

- Desktop marks entry shows one assessment at a time, with fixed roll-number and name columns. Patrak B is split into selectable sections of up to seven indicators, keeping inputs readable.
- Mobile marks entry shows one student at a time, with a student selector and Previous/Next buttons. Search works by name or roll number. Printing still uses the original workbook layouts and all students.

- **ગુણપત્રક** and **પ્રગતિપત્રક** retain two student cards on an A4 landscape page. Choose both students, leave the second blank, or select all students.
- **માર્કશીટ + F** combines one student's marksheet and progress cover on the same page. A separate first-term version is available.
- Use **પ્રિન્ટ પૂર્વદર્શન** to inspect the actual pages, then **પ્રિન્ટ / PDF સાચવો**. Wide sheets split into readable sections, repeating headers and identifying columns, using the source workbook's layout and saved print settings.
- For the supplied 53 students, first-term marks produce six portrait pages and Patrak C produces twelve. Page counts adjust to the roster.
- White paper, Excel colors and round stamp placeholders are preserved. Long labels can flow into empty neighbouring cells; other text fits inside its allotted area.
- Report boxes use shared continuous borders, avoiding doubled edges. The reopening date appears only in its yellow field.
- The Patrak B cover includes the supplied Saraswati artwork, bundled at `public/workbook/saraswati.png`, on screen and in print.
- The horizontally scrolling sheet tabs stay at the bottom on desktop and mobile. Selecting a sheet brings its active tab into view.
- Use A4 paper, 100% scale and disable the browser's added headers/footers. Bundled fonts can differ slightly from Excel's Arial Unicode MS glyphs.

## Result calculations

- Each term subject total is quarterly assessment (40) + term exam (40) + self-study (20), out of 100.
- Annual subject results add the two terms, out of 200. Patrak B’s annual result is the rounded average of the two 200-point term totals.
- Grades use the thresholds from the source workbook. `AB` appears in the score cell and counts as zero in calculations.
- Annual result status uses the workbook rules: no E-grade subjects = “પાસ”, one = “વર્ગ બઢતી”, two or more = “નાપાસ”. A student marked disabled follows the workbook’s percentage rule.
- The app shows “અપૂર્ણ” until all required subject marks and Patrak B ratings have been entered; it avoids displaying an annual pass/fail result from blank cells.

## Gujarati font note

Noto Sans Gujarati and Noto Serif Gujarati are bundled locally in `public/fonts`, with their OFL licences. No external font service is required. The school form supports Unicode Gujarati input.

## Verification

Run `node --test tests/workbook.test.js` for migration, report binding, colors, text overflow and print pagination checks. In PowerShell, set `$env:STD5_TEST_MONGO_URI='mongodb://127.0.0.1:27017'` and run `node --test tests/mongo.test.js` for persistence tests against a temporary MongoDB record, removed afterward. Run `npm run build` to regenerate the production app after changes.

The local setup uses the [official MongoDB Windows ZIP installation](https://www.mongodb.com/docs/v8.0/tutorial/install-mongodb-on-windows-zip/) and verifies its SHA-256 checksum before extraction.
