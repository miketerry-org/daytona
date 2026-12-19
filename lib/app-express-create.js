// createExpressApp.js:

"use strict";

const express = require("express");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const { MongoClient } = require("mongodb");
const { csrfSync } = require("csrf-sync");
const compression = require("compression");
const cookieParser = require("cookie-parser");
const path = require("path");
const { envBoolean, envString, envNumber } = require("./utils");

/**
 * Reads the Express trust proxy setting.
 */
function envTrustProxy() {
  const value = envString("trust_proxy", "false");

  if (value.toLowerCase() === "true") {
    return true;
  }

  if (value.toLowerCase() === "false") {
    return false;
  }

  const number = Number(value);

  if (value.trim() !== "" && Number.isInteger(number)) {
    return number;
  }

  return value;
}

/**
 * initializes and initializes an Express application.
 *
 * All configuration values are read from process.env.
 *
 * @returns {Promise<Express.Application>}
 */
async function createExpressApp() {
  const environment = envString("NODE_ENV", "development");

  const production = environment === "production";

  const port = envNumber("PORT", 3000);

  const sessionEnabled = envBoolean("SESSION_ENABLED", true);

  const csrfEnabled = envBoolean("CSRF_ENABLED", true);

  const helmetEnabled = envBoolean("HELMET_ENABLED", true);

  const compressionEnabled = envBoolean("COMPRESSION_ENABLED", true);

  const rateLimitEnabled = envBoolean("RATE_LIMIT_ENABLED", true);

  const bodyParserEnabled = envBoolean("BODY_PARSER_ENABLED", true);

  const staticEnabled = envBoolean("STATIC_ENABLED", true);

  const trustProxy = envTrustProxy();

  const sessionSecret = envString("session_secret");

  const sessionName = envString("SESSION_NAME", "app.sid");

  const sessionMaxAge = envNumber("SESSION_MAX_AGE", 86400000);

  const sessionCollection = envString("SESSION_COLLECTION", "sessions");

  const sessionSecure = envBoolean("SESSION_SECURE", production);

  const sessionSameSite = envString("SESSION_SAME_SITE", "lax");

  const sessionRolling = envBoolean("SESSION_ROLLING", false);

  const rateLimitWindowMs = envNumber("RATE_LIMIT_WINDOW_MS", 900000);

  const rateLimitMax = envNumber("RATE_LIMIT_MAX", 100);

  const jsonLimit = envString("JSON_LIMIT", "1mb");

  const urlencodedLimit = envString("URLENCODED_LIMIT", "1mb");

  const staticDirectory = envString("STATIC_DIRECTORY", "public");

  const staticIndex = envString("STATIC_INDEX", "index.html");

  // Validate required configuration.

  if (sessionEnabled) {
    if (!envString("mongodb_uri")) {
      throw new Error("Missing configuration: mongodb_uri");
    }

    if (!envString("mongodb_database")) {
      throw new Error("Missing configuration: mongodb_database");
    }

    if (!sessionSecret) {
      throw new Error("Missing configuration: session_secret");
    }

    if (sessionMaxAge <= 0) {
      throw new Error("SESSION_MAX_AGE must be greater than zero.");
    }
  }

  if (csrfEnabled && !sessionEnabled) {
    throw new Error("CSRF protection requires sessions to be enabled.");
  }

  if (rateLimitWindowMs <= 0 || rateLimitMax <= 0) {
    throw new Error("Rate limit settings must be greater than zero.");
  }

  const app = express();

  app.disable("x-powered-by");
  app.set("env", environment);
  app.set("trust proxy", trustProxy);

  app.locals.port = port;

  // Initialize the shared MongoDB connection.

  let mongoClient = null;

  app.connection = null;

  if (sessionEnabled) {
    mongoClient = new MongoClient(process.env.mongodb_uri);

    try {
      await mongoClient.connect();

      await mongoClient.db(process.env.mongodb_database).command({ ping: 1 });

      // Expose the connected MongoDB client.

      app.connection = mongoClient;
    } catch (error) {
      await mongoClient.close().catch(() => {});

      throw new Error(`MongoDB initialization failed: ${error.message}`, {
        cause: error,
      });
    }
  }

  // Security headers.

  if (helmetEnabled) {
    app.use(helmet());
  }

  // Compression.

  if (compressionEnabled) {
    app.use(compression());
  }

  // Rate limiting.

  if (rateLimitEnabled) {
    app.use(
      rateLimit({
        windowMs: rateLimitWindowMs,
        limit: rateLimitMax,
        standardHeaders: true,
        legacyHeaders: false,
        message: "Too many requests. Please try again later.",
      })
    );
  }

  // Static files.

  if (staticEnabled) {
    const directory = path.resolve(process.cwd(), staticDirectory);

    app.use(
      express.static(directory, {
        index: staticIndex,
        dotfiles: "deny",
        fallthrough: true,
      })
    );
  }

  // Request body parsers.

  if (bodyParserEnabled) {
    app.use(
      express.json({
        limit: jsonLimit,
      })
    );

    app.use(
      express.urlencoded({
        extended: true,
        limit: urlencodedLimit,
      })
    );
  }

  // Cookie parser.

  app.use(cookieParser());

  // MongoDB session store.

  if (sessionEnabled) {
    const sessionStore = MongoStore.create({
      clientPromise: Promise.resolve(mongoClient),
      dbName: process.env.mongodb_database,
      collectionName: sessionCollection,
      ttl: Math.floor(sessionMaxAge / 1000),
      autoRemove: "native",
    });

    app.use(
      session({
        name: sessionName,
        secret: sessionSecret,
        store: sessionStore,
        resave: false,
        saveUninitialized: false,
        rolling: sessionRolling,

        cookie: {
          httpOnly: true,
          secure: sessionSecure,
          sameSite: sessionSameSite,
          maxAge: sessionMaxAge,
          path: "/",
        },
      })
    );
  }

  // CSRF protection.

  if (csrfEnabled) {
    const { csrfSynchronisedProtection } = csrfSync({
      getTokenFromRequest: (req) => {
        if (req.body && req.body._csrf) {
          return req.body._csrf;
        }

        return req.get("x-csrf-token");
      },
    });

    app.use(csrfSynchronisedProtection);

    // Make the CSRF token available to templates.

    app.use((req, res, next) => {
      res.locals.csrfToken = req.csrfToken();
      next();
    });
  }

  // Application routes.

  if (typeof createApp.configureRoutes === "function") {
    await createApp.configureRoutes(app);
  }

  // 404 handler.

  app.use((req, res) => {
    res.status(404).send("Not Found");
  });

  // Central error handler.

  app.use((error, req, res, next) => {
    if (res.headersSent) {
      return next(error);
    }

    const status = error.status || error.statusCode || 500;

    console.error(`${req.method} ${req.originalUrl}:`, error);

    let message = "Internal Server Error";

    if (status === 403) {
      message = "Forbidden";
    } else if (status < 500) {
      message = error.message || "Request Error";
    }

    res
      .status(status)
      .send(production && status >= 500 ? "Internal Server Error" : message);
  });

  // Close the shared MongoDB connection.

  app.locals.close = async () => {
    if (app.connection) {
      await app.connection.close();
      app.connection = null;
    }
  };

  return app;
}

module.exports = { createExpressApp };
