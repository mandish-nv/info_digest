const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const env = require("../config/env");
const User = require("../models/user.model");
const ApiError = require("../utils/ApiError");

const SALT_ROUNDS = 10;

function toPublicUser(user) {
  const { password, ...rest } = user.toObject ? user.toObject() : user; // eslint-disable-line no-unused-vars
  return rest;
}

function signToken(user) {
  // Only the user id is trusted from the token; roles are re-read from the DB on every request.
  return jwt.sign({ sub: String(user._id) }, env.jwtSecret, {
    algorithm: "HS256",
    expiresIn: env.jwtExpiresIn,
  });
}

async function register({ fullName, userName, gender, dob, email, password, profilePicture }) {
  if (!fullName || !userName || !gender || !dob || !email || !password) {
    throw ApiError.badRequest("All fields are required.");
  }

  const [userNameTaken, emailTaken] = await Promise.all([
    User.exists({ userName }),
    User.exists({ email }),
  ]);
  if (userNameTaken && emailTaken) throw ApiError.conflict("userName and email already exists.");
  if (userNameTaken) throw ApiError.conflict("userName already exists.");
  if (emailTaken) throw ApiError.conflict("email already exists.");

  const user = await User.create({
    fullName,
    userName,
    gender,
    dob,
    email,
    password: await bcrypt.hash(password, SALT_ROUNDS),
    profilePicture,
  });
  return toPublicUser(user);
}

/** `identifier` may be a userName or an email. */
async function login(identifier, password) {
  if (!identifier || !password) throw ApiError.badRequest("Username and password are required.");

  const user = await User.findOne({ $or: [{ userName: identifier }, { email: identifier }] });
  if (!user) throw ApiError.unauthorized("User not found.");
  if (!(await bcrypt.compare(password, user.password))) {
    throw ApiError.unauthorized("Incorrect password.");
  }
  return { token: signToken(user), user: toPublicUser(user) };
}

module.exports = { register, login, toPublicUser };
