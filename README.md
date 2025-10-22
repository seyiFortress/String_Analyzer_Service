# String Analyzer Service

Small Express service that analyzes strings, stores their properties in a local json-server (data/db.json), and exposes endpoints to create, query and delete analyzed strings.

This README shows how to set up and run the project locally on Windows PowerShell, lists project dependencies, and describes the environment variables the app supports.

## Requirements

- Node.js 18+ (recommended)
- npm (comes with Node.js)
- PowerShell (Windows) or any POSIX-compatible shell

## Quick setup (PowerShell)

Open PowerShell in the project root and run:

```powershell
# Install all dependencies (dev + prod)
npm install

# Start the JSON data server (serves data/db.json at http://localhost:4001)
npm run json-server
```

In a separate PowerShell window (or use the concurrently script below) run:

```powershell
# Start the API server in development (nodemon)
npm run dev

# Or run both JSON server + API together (recommended for development)
npm run start:all
```

## Scripts

- `npm run json-server` — start json-server on port 4001
- `npm run dev` — start the API server (nodemon server/index.js)
- `npm start` — start both using concurrently (production-like)
- `npm run start:all` — concurrently start json-server and dev server

## Endpoints (examples)

- `POST /api/strings` — create an analysed string (body: { "value": "some text" })
- `GET /api/strings` — list all strings; accepts query params: isPalindrome, minLength, maxLength, wordCount, containsCharacter
- `GET /api/strings/:stringValue` — get a specific string by value or id (sha256); returns the first match
- `GET /api/strings/filter-by-natural-language?query=...` — interpret a natural-language query to filters
- `DELETE /api/strings/:stringValue` — delete a string by value (first match)

Adjust host/port depending on environment variables (below).

## Environment variables

Create a `.env` file in the repository root to override defaults. Supported variables:

- `PORT` — port the Express API will listen on (default: 7000)
- `JSON_SERVER_URL` — full URL to the json-server resource root (default: `http://localhost:4001/strings`)

Example `.env`:

```
PORT=7000
JSON_SERVER_URL=http://localhost:4001/strings
```

Notes:

- The default json-server port is 4001; the code expects a `/strings` resource (data/db.json should contain a `strings` array).
- You can point `JSON_SERVER_URL` to another json-server or test fixture for integration testing.

## Dependencies

Dependencies are declared in `package.json`. Key dependencies used by the app:

- `axios` — HTTP client used to call json-server and external APIs
- `express` — web framework
- `cors` — middleware for CORS
- `json-server` — local dev data server (script)
- `concurrently` — run multiple scripts in parallel for development

Dev dependencies include:

- `dotenv` — environment variable loader (imported via `dotenv/config`)
- `nodemon` — development server auto-reload

To install production dependencies only:

```powershell
npm install --omit=dev
```

To install dev + prod (default):

```powershell
npm install
```

## Notes and suggestions

- The controller maps stored timestamp fields to `created_at` when returning a specific record. If you prefer the DB to contain `created_at` explicitly, modify `createAnalysedString` to add `created_at` before posting to json-server.
- When testing locally, use the `npm run start:all` or run `npm run json-server` and `npm run dev` in separate terminals.
- Tests are not included — consider adding a small integration test that posts a string and then retrieves it by id and by value.

## Troubleshooting

- If `npm run json-server` fails, ensure `json-server` is installed (check `node_modules/.bin`) or run `npx json-server --watch data/db.json --port 4001`.
- If ports collide, adjust `PORT` or `JSON_SERVER_URL` in your `.env`.

---
