const { Router } = require("express");
const ctrl = require("../controllers/analytics.controller");
const { requireAuth, requireAdmin } = require("../middleware/auth");

const router = Router();

router.get("/", requireAuth, requireAdmin, ctrl.getAnalytics);

module.exports = router;
