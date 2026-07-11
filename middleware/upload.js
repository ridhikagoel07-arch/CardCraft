// middleware/upload.js — Multer configuration for file uploads
const multer = require('multer');
const path   = require('path');
const fs     = require('fs');

const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
};

// Storage engine
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let uploadPath = path.join(__dirname, '../public/uploads/');
    if (file.fieldname === 'logo') {
      uploadPath += 'logos/';
    } else if (file.fieldname === 'bg_images') {
      uploadPath += 'gallery/bg/';   // sub-folder for background images
    } else {
      uploadPath += 'gallery/';
    }
    ensureDir(uploadPath);
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const safe   = path.basename(file.originalname, path.extname(file.originalname))
                      .replace(/[^a-z0-9]/gi, '-').toLowerCase().substring(0, 30);
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${safe}-${unique}${path.extname(file.originalname).toLowerCase()}`);
  }
});

// File filter — images only
const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|gif|webp|svg|avif/;
  const extOk   = allowed.test(path.extname(file.originalname).toLowerCase());
  const mimeOk  = /image/.test(file.mimetype);
  if (extOk && mimeOk) return cb(null, true);
  cb(new Error('Only image files are allowed (jpg, png, gif, webp, avif, svg)'));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: (parseInt(process.env.MAX_FILE_SIZE_MB) || 10) * 1024 * 1024 }
});

module.exports = upload;
