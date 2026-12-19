const multer = require("multer");
const ApiError = require("../utils/ApiError");

function notFound(req, res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.statusCode || 500;
  let message = err.message || "Internal server error";
  let details = err.details;

  if (err instanceof multer.MulterError) {
    status = 400;
    message = `Upload error: ${err.message}`;
  } else if (err.name === "ValidationError") {
    status = 400;
    message = "Validation failed";
    details = err.errors;
  } else if (err.name === "CastError") {
    status = 400;
    message = `Invalid ${err.path}`;
  }

  if (status === 500) console.error(err); // unexpected: full stack
  else if (status > 500) console.warn(`${req.method} ${req.originalUrl} → ${status}: ${message}`); // upstream (ML service)

  // Both `message` and `error` are sent so existing frontend error handling keeps working.
  res.status(status).json({ message, error: message, ...(details && { details }) });
}

module.exports = { notFound, errorHandler };
