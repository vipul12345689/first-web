// ===========================================================================
// server.js
// ---------------------------------------------------------------------------
// This is the START of the whole backend. Run it with:  node server.js
// Its job is small and simple: set up the Express app, plug in all the
// pieces (routes, static files, uploads), and start listening for requests.
// All the actual "business logic" lives in other files - this one just
// wires everything together.
// ===========================================================================

require('dotenv').config(); // loads variables from a local .env file, if present

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const itemsRouter = require('./routes/items');

const app = express();
const PORT = process.env.PORT || 3000;

// ---- Middleware (runs on every request, in this order) ----

// Allow the frontend (which may be opened from a different origin during
// development) to call this API.
app.use(cors());

// Let Express understand JSON and normal form bodies.
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ---- Serve uploaded photos ----
// Anything saved into backend/uploads becomes reachable at /uploads/<filename>
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
app.use('/uploads', express.static(uploadDir));

// ---- Serve the frontend ----
// This lets you open http://localhost:3000 directly and get the website,
// with no separate frontend server needed. (During development you can
// also just open frontend/index.html in a browser, as long as this API
// server is running for the fetch() calls to reach.)
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// ---- Small endpoint to hand the frontend our states/districts data ----
// Keeping this data as one shared JSON file (backend/data/states-districts.json)
// means the frontend dropdowns and any future backend validation both read
// from the exact same source - no risk of the two lists drifting apart.
app.get('/api/states-districts', (req, res) => {
  const statesDistricts = require('./data/states-districts.json');
  res.json(statesDistricts);
});

// ---- The main report/matching API ----
app.use('/api', itemsRouter);

// ---- Start listening ----
app.listen(PORT, () => {
  console.log(`LOST&FOUND server running at http://localhost:${PORT}`);
});