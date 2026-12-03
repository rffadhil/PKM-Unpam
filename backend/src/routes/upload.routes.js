/** @format */

import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { query } from "../config/db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Pastikan folder backend/uploads tersedia
const uploadDir = path.join(__dirname, "../../uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, safeName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // Maksimal 5 MB sesuai PRD
  fileFilter: (_req, file, cb) => {
    const allowed = /jpeg|jpg|png|webp|svg|gif|pdf|doc|docx|xls|xlsx/;
    const extValid = allowed.test(
      path.extname(file.originalname).toLowerCase(),
    );
    if (extValid) {
      return cb(null, true);
    }
    cb(new Error("Format file tidak didukung."));
  },
});

const router = Router();

// Pastikan tabel uploaded_files tersedia untuk persistensi lintas-deploy
let uploadTableReady = false;
async function ensureUploadTable() {
  if (uploadTableReady) return;
  await query(`
    CREATE TABLE IF NOT EXISTS uploaded_files (
      filename TEXT PRIMARY KEY,
      mime_type TEXT NOT NULL,
      data BYTEA NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);
  uploadTableReady = true;
}

// POST /api/upload
router.post("/", requireAuth, upload.single("file"), async (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "Tidak ada file yang diunggah.",
    });
  }

  try {
    await ensureUploadTable();
    const fileBuffer = fs.readFileSync(req.file.path);
    await query(
      `INSERT INTO uploaded_files (filename, mime_type, data)
       VALUES ($1, $2, $3)
       ON CONFLICT (filename) DO UPDATE
       SET mime_type = EXCLUDED.mime_type, data = EXCLUDED.data`,
      [req.file.filename, req.file.mimetype || "application/octet-stream", fileBuffer]
    );
  } catch (err) {
    return next(err);
  }

  const baseUrl = `${req.protocol}://${req.get("host")}`;
  const fileUrl = `${baseUrl}/uploads/${req.file.filename}`;

  return res.status(200).json({
    success: true,
    url: fileUrl,
    filename: req.file.filename,
    size: req.file.size,
  });
});

export default router;
