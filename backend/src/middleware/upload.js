const fs = require("fs");
const path = require("path");
const multer = require("multer");
const env = require("../config/env");
const ApiError = require("../utils/ApiError");

const ALLOWED_EXTENSIONS = ["txt", "pdf", "docx"];
const FIELD_NAME = "summaryFile"; // must match the frontend FormData field

const dirs = {
  temp: path.join(env.uploadDir, "temp"),
  files: path.join(env.uploadDir, "files"),
};
Object.values(dirs).forEach((dir) => fs.mkdirSync(dir, { recursive: true }));

function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase().slice(1);
  if (ALLOWED_EXTENSIONS.includes(ext)) return cb(null, true);
  cb(ApiError.badRequest("Invalid file type. Only .txt, .pdf, and .docx files are allowed."));
}

/**
 * @param {"temp"|"files"} target  temp: deleted after forwarding; files: kept with the summary
 * @param {(req, file) => string} [prefix]  filename prefix (defaults to a timestamp)
 */
function createUpload(target, prefix = () => Date.now()) {
  return multer({
    storage: multer.diskStorage({
      destination: dirs[target],
      filename: (req, file, cb) => cb(null, `${prefix(req, file)}-${file.originalname}`),
    }),
    limits: { fileSize: env.maxUploadBytes },
    fileFilter,
  }).single(FIELD_NAME);
}

module.exports = {
  tempUpload: createUpload("temp"),
  summaryFileUpload: createUpload("files", (req) => req.params.id),
};
