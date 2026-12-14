const fs = require("fs");
const path = require("path");
const Summary = require("../models/summary.model");
const ApiError = require("../utils/ApiError");

const BACKEND_ROOT = path.resolve(__dirname, "../..");

// Fields a client may set when saving a summary. user_id comes from the token and
// file details are only set by the upload endpoint.
const CREATABLE_FIELDS = [
  "originalContent",
  "summarizedContent",
  "keywords",
  "feedback",
  "summaryLength",
  "summaryType",
];

async function create(userId, data = {}) {
  if (!data.originalContent || !data.summarizedContent) {
    throw ApiError.badRequest("Missing required summary data.");
  }
  const fields = Object.fromEntries(
    CREATABLE_FIELDS.filter((key) => data[key] !== undefined).map((key) => [key, data[key]])
  );
  return Summary.create({
    ...fields,
    user_id: userId,
    inputMedium: { type: data.inputMedium?.type === "file" ? "file" : "text" },
  });
}

async function getOwned(summaryId, user) {
  const summary = await Summary.findById(summaryId);
  if (!summary) throw ApiError.notFound("Summary not found.");
  if (String(summary.user_id) !== String(user._id) && !user.adminAccess) {
    throw ApiError.forbidden();
  }
  return summary;
}

function removeFile(relativePath) {
  if (!relativePath) return;
  fs.unlink(path.resolve(BACKEND_ROOT, relativePath), () => {});
}

async function attachFile(summaryId, user, file) {
  if (!file) throw ApiError.badRequest("No file uploaded.");
  let summary;
  try {
    summary = await getOwned(summaryId, user);
  } catch (err) {
    removeFile(path.relative(BACKEND_ROOT, file.path)); // don't keep orphaned uploads
    throw err;
  }
  const previousPath = summary.inputMedium?.file?.filePath;
  summary.inputMedium = {
    type: "file",
    file: {
      filePath: path.relative(BACKEND_ROOT, file.path),
      name: file.originalname,
      type: file.mimetype,
      size: file.size,
    },
  };
  await summary.save();
  if (previousPath && previousPath !== summary.inputMedium.file.filePath) removeFile(previousPath);
  return summary;
}

function listByUser(userId) {
  return Summary.find({ user_id: userId }).sort({ createdAt: -1 });
}

async function setFeedback(summaryId, user, rating) {
  if (typeof rating !== "number" || rating < 1 || rating > 5) {
    throw ApiError.badRequest("Valid rating (1-5) is required.");
  }
  const summary = await getOwned(summaryId, user);
  summary.feedback = rating;
  return summary.save();
}

module.exports = { create, getOwned, attachFile, listByUser, setFeedback };
