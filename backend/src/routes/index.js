const { Router } = require("express");
const mongoose = require("mongoose");
const mlClient = require("../services/mlClient");

const router = Router();

// Reports the status of every dependency the API needs.
router.get("/health", async (req, res) => {
  const ml = await mlClient.health();
  const database = mongoose.connection.readyState === 1 ? "connected" : "disconnected";
  const ok = database === "connected" && ml !== null;
  res.status(ok ? 200 : 503).json({
    status: ok ? "ok" : "degraded",
    database,
    mlService: ml ? "reachable" : "unreachable",
    abstractiveModelLoaded: ml?.abstractive_model_loaded ?? false,
  });
});
router.use("/auth", require("./auth.routes"));
router.use("/users", require("./user.routes"));
router.use("/summaries", require("./summary.routes"));
router.use("/summarize", require("./summarize.routes"));
router.use("/analytics", require("./analytics.routes"));

module.exports = router;
