const { Router } = require("express");
const ctrl = require("../controllers/user.controller");
const { requireAuth, requireAdmin, requireSelfOrAdmin } = require("../middleware/auth");
const validateObjectId = require("../middleware/validateObjectId");

const router = Router();

router.use(requireAuth);

router.get("/", requireAdmin, ctrl.list);
router.get("/:id", validateObjectId(), requireSelfOrAdmin(), ctrl.getById);
router.get("/:id/summaries", validateObjectId(), requireSelfOrAdmin(), ctrl.listSummaries);
router.patch("/:id/admin-access", validateObjectId(), requireAdmin, ctrl.updateAdminAccess);

module.exports = router;
