const jwt = require("jsonwebtoken");
const env = require("../config/env");
const User = require("../models/user.model");
const ApiError = require("../utils/ApiError");

function readToken(req) {
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.slice(7) : null;
}

async function resolveUser(token) {
  const payload = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
  return User.findById(payload.sub).select("-password");
}

/** Requires a valid Bearer token; attaches req.user. */
async function requireAuth(req, res, next) {
  const token = readToken(req);
  if (!token) return next(ApiError.unauthorized());
  try {
    const user = await resolveUser(token);
    if (!user) return next(ApiError.unauthorized("User no longer exists."));
    req.user = user;
    next();
  } catch {
    next(ApiError.unauthorized("Invalid or expired token."));
  }
}

/** Attaches req.user when a valid token is present; never rejects. */
async function optionalAuth(req, res, next) {
  const token = readToken(req);
  if (token) {
    try {
      req.user = (await resolveUser(token)) || undefined;
    } catch {
      /* ignore invalid token on public routes */
    }
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user?.adminAccess) return next(ApiError.forbidden());
  next();
}

/** Allows the user referenced by :param, or any admin. */
const requireSelfOrAdmin = (param = "id") => (req, res, next) => {
  if (req.user?.adminAccess || String(req.user?._id) === req.params[param]) return next();
  next(ApiError.forbidden());
};

module.exports = { requireAuth, optionalAuth, requireAdmin, requireSelfOrAdmin };
