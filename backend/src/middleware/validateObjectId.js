const mongoose = require("mongoose");
const ApiError = require("../utils/ApiError");

const validateObjectId = (param = "id") => (req, res, next) => {
  if (!mongoose.Types.ObjectId.isValid(req.params[param])) {
    return next(ApiError.badRequest(`Invalid ${param} format.`));
  }
  next();
};

module.exports = validateObjectId;
