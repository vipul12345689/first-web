# LOST&FOUND — India Lost & Found Registry

A practice full-stack project: report something lost or found anywhere in
India, and get matched automatically by category + state + district.

## Project structure

```
lost-and-found/
├── backend/                    Node.js + Express + SQLite API server
│   ├── server.js               Starts the server, wires everything together
│   ├── db.js                   Database connection + table setup
│   ├── routes/
│   │   └── items.js            API endpoints: list & create reports
│   ├── middleware/
│   │   └── upload.js           Handles photo uploads safely
│   ├── utils/
│   │   ├── matcher.js          The matching logic (category+state+district)
│   │   └── ticket.js           Generates friendly ticket IDs
│   ├── data/
│   │   └── states-districts.json   Shared list of states & districts
│   ├── uploads/                 Uploaded photos land here (created automatically)
│   ├── package.json
│   └── .env.example
│
└── frontend/                    Plain HTML/CSS/JS (no framework, easy to read)
    ├── index.html                Page structure/markup only
    ├── css/style.css             All visual design
    ├── js/app.js                 All frontend logic (talks to the API)
    └── assets/logo.svg           The LOST&FOUND logo
```

Each file has ONE job. That's on purpose — it's much easier to find and fix
something when "the database" and "the button style" aren't in the same file.

## How to run it

1. **Install Node.js** if you don't have it: https://nodejs.org (LTS version)

2. **Install backend dependencies**
   ```
   cd lost-and-found/backend
   npm install
   ```

3. **Create your local config file**
   ```
   cp .env.example .env
   ```
   (On Windows, just copy/rename the file manually.)

4. **Start the server**
   ```
   npm start
   ```
   You should see: `LOST&FOUND server running at http://localhost:3000`

5. **Open the site**
   Go to `http://localhost:3000` in your browser. The backend serves the
   frontend files automatically, so you don't need a second server.

That's it — the database file (`lostfound.db`) is created automatically
inside `backend/` the first time you run it, and uploaded photos are saved
into `backend/uploads/`.

## Why these choices (for a beginner)

- **SQLite** instead of a "real" hosted database: it's a single file, needs
  zero setup, and behaves like a real relational database — everything you
  learn here transfers directly to PostgreSQL/MySQL later.
- **Photos on disk, not in the database**: databases get slow if you store
  large binary files in them. We save the file to `backend/uploads/` and
  store only its filename in the database row.
- **Contact numbers are hidden on the server, not the frontend**: look at
  `toPublicItem()` in `backend/routes/items.js` — an unmatched report's
  phone number is never included in the API response at all. Hiding it with
  CSS on the frontend would NOT be safe, because anyone can read the raw
  network response in their browser's dev tools.
- **Validation happens twice**: once in the HTML form (for a good user
  experience) and again inside `routes/items.js` (because the server can
  never assume the browser's checks actually ran — someone could call the
  API directly).

## What to do before this goes anywhere near real users

- Add phone-number verification (OTP) before a report is published, so
  people can't file fake reports using someone else's number.
- Add rate limiting so one person can't spam the registry with reports.
- Move photo storage to a cloud service (e.g. Cloudinary or S3) instead of
  the local `uploads/` folder, since a real server's disk isn't a
  permanent, scalable place to keep user files.
- Move from SQLite to PostgreSQL if you expect real, nationwide traffic.
- Add HTTPS and proper hosting (Render, Railway, etc.) — right now this
  only runs on your own computer (`localhost`).
