const { Router } = require("express");

const router = Router();

router.get("/health", (req, res) => res.json({ status: "ok" }));
router.use("/auth", require("./auth.routes"));
router.use("/users", require("./user.routes"));
router.use("/summaries", require("./summary.routes"));
router.use("/summarize", require("./summarize.routes"));
router.use("/analytics", require("./analytics.routes"));

module.exports = router;
