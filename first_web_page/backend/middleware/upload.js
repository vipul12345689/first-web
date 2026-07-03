// ===========================================================================
// middleware/upload.js
// ---------------------------------------------------------------------------
// "Middleware" is code that runs BETWEEN a request arriving and your route
// handler processing it. This particular middleware's job: take a photo
// file sent from the browser, check it's actually a safe image type, give
// it a unique name (so two people uploading "photo.jpg" don't overwrite
// each other), and save it into the /uploads folder.
//
// We use the "multer" package because handling file uploads by hand
// (parsing multipart/form-data) is fiddly and easy to get wrong.
// ===========================================================================

const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Make sure the uploads folder exists before we try to save anything into it.
const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

// Tell multer WHERE to save files and WHAT to name them.
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Date.now() + a random number keeps filenames unique even if two
    // people upload at the exact same millisecond.
    const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1e9) + path.extname(file.originalname);
    cb(null, uniqueName);
  }
});

// Only accept real image files - never trust the file extension alone,
// check the actual mime type the browser reports.
function fileFilter(req, file, cb) {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPG, PNG or WEBP images are allowed'));
  }
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 5 MB max per photo, stops huge uploads
});

module.exports = upload;
