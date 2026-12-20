"use strict";

const mongoose = require("mongoose");
const { createWebApp } = require("./app-web-create");
const { envString, envNumber } = require("./utils");

/**
 * Creates and connects the MongoDB database connection.
 *
 * @returns {Promise<mongoose.Connection>}
 */
async function connectDB() {
  const uri = envString("MONGODB_URI");
  const database = envString("MONGODB_DATABASE");

  if (!uri) {
    throw new Error("MONGODB_URI is required.");
  }

  if (!database) {
    throw new Error("MONGODB_DATABASE is required.");
  }

  const options = {
    dbName: database,
    maxPoolSize: envNumber("MONGODB_MAX_POOL_SIZE", 10),
    minPoolSize: envNumber("MONGODB_MIN_POOL_SIZE", 0),
    serverSelectionTimeoutMS: envNumber(
      "MONGODB_SERVER_SELECTION_TIMEOUT",
      30000
    ),
    socketTimeoutMS: envNumber("MONGODB_SOCKET_TIMEOUT", 45000),
    connectTimeoutMS: envNumber("MONGODB_CONNECT_TIMEOUT", 30000),
  };

  const dbConnection = mongoose.createConnection();

  try {
    await dbConnection.openUri(uri, options);

    console.log("Database is ready.");

    return dbConnection;
  } catch (error) {
    await dbConnection.close().catch(() => {});

    throw error;
  }
}

/**
 * Creates and starts a web application.
 *
 * @param {Array<function>} middlewares
 * @param {Array<object>} controllers
 * @returns {Promise<object>}
 */
async function runWebApp(middlewares = [], controllers = []) {
  let dbConnection;

  try {
    // Connect to MongoDB first.
    dbConnection = await connectDB();

    // Create the Express application.
    const app = await createWebApp(dbConnection, middlewares, controllers);

    // Get the configured port.
    const port = app.locals.port || 3000;

    // Start the HTTP server.
    const server = await new Promise((resolve, reject) => {
      const httpServer = app.listen(port, () => {
        resolve(httpServer);
      });

      httpServer.once("error", reject);
    });

    // Expose the database connection.
    server.dbConnection = dbConnection;

    // Close the database connection when the server closes.
    server.once("close", async () => {
      await dbConnection.close();
    });

    console.log(`Application listening on port ${port}.`);

    return server;
  } catch (error) {
    if (dbConnection) {
      await dbConnection.close().catch(() => {});
    }

    console.error("Application startup failed:", error);

    throw error;
  }
}

module.exports = {
  runWebApp,
};
