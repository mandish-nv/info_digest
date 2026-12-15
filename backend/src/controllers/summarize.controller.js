const mlClient = require("../services/mlClient");
const ApiError = require("../utils/ApiError");

function options(body) {
  return {
    ratio: Number(body.ratio) || 0.3,
    selectedOptionValue: body.selectedOptionValue || "medium",
    summaryType: body.summaryType || "extractive",
  };
}

async function summarizeText(req, res) {
  const { text } = req.body;
  if (!text || !text.trim()) throw ApiError.badRequest("Text is required.");
  res.json(await mlClient.summarizeText({ text, ...options(req.body) }));
}

async function summarizeFile(req, res) {
  if (!req.file) throw ApiError.badRequest("File is required.");
  res.json(await mlClient.summarizeFile(req.file, options(req.body)));
}

module.exports = { summarizeText, summarizeFile };
