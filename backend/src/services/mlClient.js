// HTTP client for the FastAPI ML service.
const fs = require("fs");
const axios = require("axios");
const FormData = require("form-data");
const env = require("../config/env");
const ApiError = require("../utils/ApiError");

const client = axios.create({
  baseURL: env.mlServiceUrl,
  timeout: env.mlTimeoutMs, // abstractive generation on CPU can take a while
  maxContentLength: Infinity,
  maxBodyLength: Infinity,
});

function toApiError(error) {
  if (error.response) {
    const { status, data } = error.response;
    const detail = data?.detail;
    const message =
      typeof detail === "string" ? detail : detail ? JSON.stringify(detail) : "Summarizer service error.";
    return new ApiError(status, message);
  }
  if (error.code === "ECONNABORTED") {
    return new ApiError(504, "The summarizer service took too long to respond.");
  }
  return new ApiError(502, "Failed to communicate with Python summarizer service");
}

/** Returns the ML service health payload, or null when it is unreachable. */
async function health() {
  try {
    const { data } = await client.get("/health", { timeout: 3000 });
    return data;
  } catch {
    return null;
  }
}

async function summarizeText({ text, ratio, selectedOptionValue, summaryType }) {
  try {
    const { data } = await client.post("/summarize/text", {
      text,
      ratio,
      selectedOptionValue,
      summaryType,
    });
    return data;
  } catch (error) {
    throw toApiError(error);
  }
}

async function summarizeFile(file, { ratio, selectedOptionValue, summaryType }) {
  const form = new FormData();
  form.append("file", fs.createReadStream(file.path), {
    filename: file.originalname,
    contentType: file.mimetype,
  });
  form.append("ratio", String(ratio));
  form.append("selectedOptionValue", selectedOptionValue);
  form.append("summaryType", summaryType);

  try {
    const { data } = await client.post("/summarize/file", form, { headers: form.getHeaders() });
    return data;
  } catch (error) {
    throw toApiError(error);
  } finally {
    fs.unlink(file.path, (err) => err && console.error("Error deleting temp file:", err));
  }
}

module.exports = { summarizeText, summarizeFile, health };
