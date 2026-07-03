// ===========================================================================
// routes/items.js
// ---------------------------------------------------------------------------
// This file defines the API endpoints for reports:
//   GET  /api/items   -> list lost or found reports (with optional filters)
//   POST /api/items   -> create a new lost or found report
//
// "Routes" files are where you describe WHAT URL does WHAT. The actual
// step-by-step logic is kept short here and delegated to db.js,
// utils/matcher.js and utils/ticket.js so this file stays easy to scan.
// ===========================================================================

const express = require('express');
const router = express.Router();

const db = require('../db');
const upload = require('../middleware/upload');
const { makeTicketId } = require('../utils/ticket');
const { findAndApplyMatch } = require('../utils/matcher');

// ---------------------------------------------------------------------------
// toPublicItem()
// ---------------------------------------------------------------------------
// Converts a raw database row into the object we're willing to send to
// the browser. THIS is where the "hide the contact number unless matched"
// rule actually lives - not in the frontend. Even if someone opens dev
// tools and inspects the network response directly, an unmatched item's
// contact number is simply never present in the JSON.
// ---------------------------------------------------------------------------
function toPublicItem(row) {
  return {
    id: row.id,
    ticketId: row.ticket_id,
    type: row.type,
    category: row.category,
    state: row.state,
    district: row.district,
    description: row.description,
    reporterName: row.reporter_name,
    photoUrl: row.photo_path ? `/uploads/${row.photo_path}` : null,
    matched: row.matched_with !== null,
    // The important line: only include the real number once matched.
    contactNumber: row.matched_with !== null ? row.contact_number : null,
    createdAt: row.created_at
  };
}

// ---------------------------------------------------------------------------
// GET /api/items?type=lost&state=...&district=...&category=...&search=...
// Lists reports, optionally filtered. `type` defaults to 'lost'.
// ---------------------------------------------------------------------------
router.get('/items', (req, res) => {
  const { type, state, district, category, search } = req.query;

  let query = 'SELECT * FROM items WHERE type = ?';
  const params = [type === 'found' ? 'found' : 'lost'];

  if (state) {
    query += ' AND state = ?';
    params.push(state);
  }
  if (district) {
    query += ' AND district = ?';
    params.push(district);
  }
  if (category) {
    query += ' AND category = ?';
    params.push(category);
  }
  if (search) {
    query += ' AND description LIKE ?';
    params.push(`%${search}%`);
  }

  query += ' ORDER BY created_at DESC';

  const rows = db.prepare(query).all(...params);
  res.json(rows.map(toPublicItem));
});

// ---------------------------------------------------------------------------
// POST /api/items
// Creates a new lost or found report, then immediately checks for a match.
// Expects multipart/form-data (because of the optional photo), with fields:
// type, category, state, district, description, reporterName, contactNumber
// ---------------------------------------------------------------------------
router.post('/items', upload.single('photo'), (req, res) => {
  try {
    const { type, category, state, district, description, reporterName, contactNumber } = req.body;

    // ---- Validate everything again on the server. ----
    // Never trust data just because the frontend form already checked it -
    // anyone can call this API directly, skipping your HTML form entirely.
    if (!['lost', 'found'].includes(type)) {
      return res.status(400).json({ error: 'type must be "lost" or "found"' });
    }
    if (!category || !state || !district || !reporterName) {
      return res.status(400).json({ error: 'category, state, district and reporterName are required' });
    }
    if (!/^[0-9]{10}$/.test(contactNumber || '')) {
      return res.status(400).json({ error: 'contactNumber must be exactly 10 digits' });
    }

    const ticketId = makeTicketId(type);
    const photoPath = req.file ? req.file.filename : null;

    const insert = db.prepare(`
      INSERT INTO items
        (ticket_id, type, category, state, district, description, reporter_name, contact_number, photo_path, matched_with, created_at)
      VALUES
        (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)
    `);

    const result = insert.run(
      ticketId, type, category, state, district,
      description || '', reporterName, contactNumber, photoPath,
      new Date().toISOString()
    );

    // Fetch the row we just created so we have a full object to work with.
    const newItem = db.prepare('SELECT * FROM items WHERE id = ?').get(result.lastInsertRowid);

    // This is where the "matching" magic happens.
    const match = findAndApplyMatch(newItem);

    if (match) {
      // Re-fetch newItem because findAndApplyMatch() just updated matched_with on it.
      const updatedNewItem = db.prepare('SELECT * FROM items WHERE id = ?').get(newItem.id);
      return res.status(201).json({
        matched: true,
        yourItem: toPublicItem(updatedNewItem),
        matchedItem: toPublicItem(match)
      });
    }

    res.status(201).json({ matched: false, yourItem: toPublicItem(newItem) });

  } catch (err) {
    console.error('Error creating item:', err);
    res.status(500).json({ error: 'Something went wrong while saving your report' });
  }
});

//changed by me -------------->

// ---------------------------------------------------------------------------
// GET /api/stats
// Returns live counts for the homepage counter strip.
// ---------------------------------------------------------------------------
router.get('/stats', (req, res) => {
  const lostCount = db.prepare(`SELECT COUNT(*) AS count FROM items WHERE type = 'lost'`).get().count;
  const foundCount = db.prepare(`SELECT COUNT(*) AS count FROM items WHERE type = 'found'`).get().count;

  // Every matched PAIR sets matched_with on BOTH rows, so raw count of
  // matched rows is double the number of actual matches - divide by 2.
  const matchedRows = db.prepare(`SELECT COUNT(*) AS count FROM items WHERE matched_with IS NOT NULL`).get().count;
  const matchedPairs = matchedRows / 2;

  res.json({ lost: lostCount, found: foundCount, matched: matchedPairs });
});

module.exports = router;
