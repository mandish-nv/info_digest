const userService = require("../services/user.service");
const summaryService = require("../services/summary.service");

async function list(req, res) {
  res.json(await userService.listAll());
}

async function getById(req, res) {
  res.json(await userService.getById(req.params.id));
}

async function updateAdminAccess(req, res) {
  const user = await userService.setAdminAccess(req.params.id, req.body.adminAccess);
  res.json({ message: "User admin access updated successfully.", user });
}

async function listSummaries(req, res) {
  res.json(await summaryService.listByUser(req.params.id));
}

module.exports = { list, getById, updateAdminAccess, listSummaries };
