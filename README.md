# Studio Hours — Studio calendar

Reserve an hour within the next 90 days, cancel it and reuse the slot. A unique index prevents two active reservations at the same time.

**Node.js 24 · SQLite · Vanilla JavaScript** | [Preview the earlier frontend demo](https://abubakarshahid7.github.io/business-apps-portfolio/#booking)

## Run the full app

Use Node.js 24 or later. No npm installation or database setup is required.

```sh
node server.mjs
```

Open http://127.0.0.1:4313 or double-click Start.cmd on Windows instead. Keep the terminal open. Use Ctrl+C to stop. Data persists in data.sqlite beside the server.

## Under the hood

- GET /api returns the current workspace.
- POST /api validates JSON and commits changes inside a SQLite transaction.
- Run `node --test test.mjs` to exercise the HTTP API against an isolated in-memory database.
- Set PORT and DB_FILE to change the listening port and database path.

## Scope

Single-user portfolio project for local use with sample records. No authentication, external notifications or payment processing. Keep the server on loopback. Public multi-user hosting requires access controls and a deployment plan.

Built by Abubakar Shahid.
