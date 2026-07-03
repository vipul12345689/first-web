// ===========================================================================
// utils/ticket.js
// ---------------------------------------------------------------------------
// A tiny, focused helper: turn a report type ('lost' or 'found') into a
// friendly reference code the reporter can quote later, e.g. "LST-AB-4821".
// Keeping this in its own file means routes/items.js doesn't get cluttered
// with random-string logic, and you can reuse/test this function on its own.
// ===========================================================================

function makeTicketId(type) {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I/O to avoid confusion with 1/0
  const pickLetter = () => letters[Math.floor(Math.random() * letters.length)];
  const randomNumber = Math.floor(1000 + Math.random() * 9000); // always 4 digits

  const prefix = type === 'lost' ? 'LST' : 'FND';

  return `${prefix}-${pickLetter()}${pickLetter()}-${randomNumber}`;
}

module.exports = { makeTicketId };
