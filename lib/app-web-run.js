// app-web-run.js:

"use strict";

const { dbConnection, connectionPromise } = require("./db");
const { createWebApp } = require("./app-web-create");

async function runApp(setup = null) {
  try {
    // Wait until MongoDB is connected.
    await connectionPromise;

    console.log("Database is ready.");

    // Create the MVC application.
    const app = createMVCApp(dbConnection);
    console.info();

    if (typeof setup === "function") {
      setup(app);
    }

    // Start the HTTP server.
    const port = process.env.PORT || 3000;

    app.listen(port, () => {
      console.log(`Server listening on port ${port}`);
    });
  } catch (error) {
    console.error("Application startup failed:", error);

    process.exit(1);
  }
}

module.exports = { runApp };
