// ===========================================================================
// db.js
// ---------------------------------------------------------------------------
// This file has ONE job: set up and export the database connection.
// Every other file that needs to read/write data will `require('./db')`
// and use what this file gives them.
//
// We use SQLite (via the "better-sqlite3" package) because:
//   1) It needs no separate database server to install or run.
//   2) The entire database is a single file: lostfound.db (created
//      automatically the first time you start the server).
//   3) Its "synchronous" style (db.prepare(...).run(...)) is much easier
//      to read as a beginner than callback/promise-based databases.
//
// NOTE: SQLite is great for learning and small projects. If this app ever
// needs to handle serious real-world traffic across all of India, you'd
// eventually move to something like PostgreSQL - but the table structure
// and the logic in the rest of this project would barely need to change.
// ===========================================================================

const Database = require('better-sqlite3');
const path = require('path');

// Open (or create, if this is the first run) the database file.
// __dirname always points to the folder this file lives in, so the
// database file will sit right next to db.js, inside backend/.
const db = new Database(path.join(__dirname, 'lostfound.db'));

// WAL mode makes reads and writes work smoothly together. You don't need
// to fully understand this yet - just know it's a recommended default.
db.pragma('journal_mode = WAL');

// Create the "items" table if it does not already exist.
// We store BOTH lost reports and found reports in this one table, and
// use the "type" column to tell them apart ('lost' or 'found').
// Keeping them together makes the matching logic (comparing lost rows
// against found rows) much simpler to write.
db.exec(`
  CREATE TABLE IF NOT EXISTS items (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_id       TEXT    NOT NULL,   -- friendly reference code, e.g. LST-AB-4821
    type            TEXT    NOT NULL,   -- 'lost' or 'found'
    category        TEXT    NOT NULL,   -- e.g. 'Mobile Phone', 'Wallet / Purse'
    state           TEXT    NOT NULL,
    district        TEXT    NOT NULL,
    description     TEXT,
    reporter_name   TEXT    NOT NULL,
    contact_number  TEXT    NOT NULL,   -- IMPORTANT: only ever sent to the
                                         -- frontend once matched_with is set.
                                         -- See routes/items.js -> toPublicItem()
    photo_path      TEXT,               -- just the filename, actual file lives in /uploads
    matched_with    INTEGER,            -- id of the matching row, or NULL if unmatched
    created_at      TEXT    NOT NULL
  )
`);

// Any file that does `const db = require('./db')` gets this same,
// already-connected database object.
module.exports = db;
