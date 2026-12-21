// index3.js:

"use strict";

const { logger } = require("./lib/logger");
const { config } = require("./lib/config");
const { createDBConnection } = require("./lib/createDBConnection");
const { createExpressApp } = require("./lib/createExpressApp");
const { envBoolean, envNumber, envString } = require("./lib/utils.js");

async function main() {
  let dbConnection;

  try {
    dbConnection = await createDBConnection();
    logger.info("Database connected", dbConnection.readyState === 1);

    // Continue application initialization here.
    const app = await createExpressApp(dbConnection);

    app.get("/", (req, res) => {
      res.status(200).send("hello world");
    });

    const port = envNumber("PORT");
    app.listen(port, () => {
      logger.info("Server listening on port", port);
    });
  } catch (error) {
    console.error("Application startup failed:", error);
    process.exitCode = 1;
  }
}

main();
