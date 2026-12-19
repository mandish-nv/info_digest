const { Router } = require("express");
const ctrl = require("../controllers/summary.controller");
const { requireAuth } = require("../middleware/auth");
const validateObjectId = require("../middleware/validateObjectId");
const { summaryFileUpload } = require("../middleware/upload");

const router = Router();

router.use(requireAuth);

router.post("/", ctrl.create);
router.post("/:id/file", validateObjectId(), ctrl.assertOwner, summaryFileUpload, ctrl.attachFile);
router.patch("/:id/feedback", validateObjectId(), ctrl.updateFeedback);

module.exports = router;
