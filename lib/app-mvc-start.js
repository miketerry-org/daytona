// startMVCApp.js:

"use strict";

const { dbConnection, connectionPromise } = require("mt-db");
const { createMVCApp } = require("./createMVCApp");

async function start() {
  try {
    // Wait until MongoDB is connected.
    await connectionPromise;

    console.log("Database is ready.");

    // Create the MVC application.
    const app = createMVCApp(dbConnection);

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

start();
