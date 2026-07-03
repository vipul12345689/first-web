// ===========================================================================
// utils/matcher.js
// ---------------------------------------------------------------------------
// This is the heart of the whole website: deciding whether a newly
// submitted report matches an existing one from the OPPOSITE list.
//
// Kept in its own file (separate from routes/items.js) on purpose:
//   - it's easier to read in isolation
//   - it's easier to test on its own later
//   - the matching RULE (same category + state + district) lives in
//     exactly one place, so if you want to change how matching works,
//     you only edit it here.
// ===========================================================================

const db = require('../db');

/**
 * Given a freshly-inserted item row, look for an unmatched row of the
 * OPPOSITE type ('lost' <-> 'found') that shares the same category,
 * state and district.
 *
 * If one is found:
 *   - both rows are updated so matched_with points at each other
 *   - the matching row is returned
 * If none is found:
 *   - returns null
 */
function findAndApplyMatch(newItem) {
  const oppositeType = newItem.type === 'lost' ? 'found' : 'lost';

  // Look for the OLDEST unmatched candidate first (first come, first served).
  const candidate = db.prepare(`
    SELECT * FROM items
    WHERE type = ?
      AND category = ?
      AND state = ?
      AND district = ?
      AND matched_with IS NULL
    ORDER BY created_at ASC
    LIMIT 1
  `).get(oppositeType, newItem.category, newItem.state, newItem.district);

  if (!candidate) {
    return null; // no match yet - that's a completely normal outcome
  }

  // Link the two rows to each other so future queries know they're matched.
  db.prepare(`UPDATE items SET matched_with = ? WHERE id = ?`).run(candidate.id, newItem.id);
  db.prepare(`UPDATE items SET matched_with = ? WHERE id = ?`).run(newItem.id, candidate.id);

  return candidate;
}

module.exports = { findAndApplyMatch };
