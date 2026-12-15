const { Router } = require("express");
const ctrl = require("../controllers/summarize.controller");
const { tempUpload } = require("../middleware/upload");

// Public: the landing-page summarizer works without logging in.
const router = Router();

router.post("/text", ctrl.summarizeText);
router.post("/file", tempUpload, ctrl.summarizeFile);

module.exports = router;
