const summaryService = require("../services/summary.service");

async function create(req, res) {
  const summary = await summaryService.create(req.user._id, req.body);
  res.status(201).json({ message: "Summary stored successfully!", summary });
}

/** Runs before the upload middleware so files are never written for summaries the user doesn't own. */
async function assertOwner(req, res, next) {
  await summaryService.getOwned(req.params.id, req.user);
  next();
}

async function attachFile(req, res) {
  const summary = await summaryService.attachFile(req.params.id, req.user, req.file);
  res.json({ message: "File uploaded and summary updated successfully.", summary });
}

async function updateFeedback(req, res) {
  const summary = await summaryService.setFeedback(req.params.id, req.user, req.body.rating);
  res.json({ message: "Summary feedback updated successfully!", summary });
}

module.exports = { create, assertOwner, attachFile, updateFeedback };
