const path = require("path");
const Summary = require("../models/summary.model");
const ApiError = require("../utils/ApiError");

const BACKEND_ROOT = path.resolve(__dirname, "../..");

async function create(userId, data) {
  if (!data.originalContent || !data.summarizedContent) {
    throw ApiError.badRequest("Missing required summary data.");
  }
  // user_id always comes from the authenticated user, never the request body.
  return Summary.create({ ...data, user_id: userId });
}

async function getOwned(summaryId, user) {
  const summary = await Summary.findById(summaryId);
  if (!summary) throw ApiError.notFound("Summary not found.");
  if (String(summary.user_id) !== String(user._id) && !user.adminAccess) {
    throw ApiError.forbidden();
  }
  return summary;
}

async function attachFile(summaryId, user, file) {
  if (!file) throw ApiError.badRequest("No file uploaded.");
  const summary = await getOwned(summaryId, user);
  summary.inputMedium = {
    type: "file",
    file: {
      filePath: path.relative(BACKEND_ROOT, file.path),
      name: file.originalname,
      type: file.mimetype,
      size: file.size,
    },
  };
  return summary.save();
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

module.exports = { create, attachFile, listByUser, setFeedback };
