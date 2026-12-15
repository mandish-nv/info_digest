const env = require("./config/env");
const connectDB = require("./config/db");
const app = require("./app");

async function start() {
  try {
    await connectDB();
    app.listen(env.port, () => {
      console.log(`API server running on port ${env.port}`);
      console.log(`Forwarding summarize requests to ML service at ${env.mlServiceUrl}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
}

start();
