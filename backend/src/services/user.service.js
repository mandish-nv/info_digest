const User = require("../models/user.model");
const ApiError = require("../utils/ApiError");

async function getById(id) {
  const user = await User.findById(id).select("-password");
  if (!user) throw ApiError.notFound("User not found.");
  return user;
}

function listAll() {
  return User.find({}).select("-password");
}

async function setAdminAccess(id, adminAccess) {
  if (typeof adminAccess !== "boolean") {
    throw ApiError.badRequest("Invalid value for adminAccess. Must be true or false.");
  }
  const user = await User.findByIdAndUpdate(id, { adminAccess }, { new: true }).select("-password");
  if (!user) throw ApiError.notFound("User not found.");
  return user;
}

module.exports = { getById, listAll, setAdminAccess };
