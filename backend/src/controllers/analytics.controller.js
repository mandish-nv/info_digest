const analyticsService = require("../services/analytics.service");

async function getAnalytics(req, res) {
  res.json(await analyticsService.getAnalytics());
}

module.exports = { getAnalytics };
