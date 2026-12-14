const authService = require("../services/auth.service");

async function register(req, res) {
  await authService.register(req.body);
  res.status(201).json({ message: "Registered successfully!" });
}

async function login(req, res) {
  // `userName` accepts either a username or an email address.
  const { token, user } = await authService.login(req.body.userName, req.body.password);
  res.json({ message: "Logged in successfully!", token, user });
}

async function me(req, res) {
  res.json(req.user);
}

module.exports = { register, login, me };
