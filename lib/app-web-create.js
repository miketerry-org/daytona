// app-web-create.js:

"use strict";

const path = require("path");
const engine = require("./view");
const { createExpressApp } = require("./app-express-create");
const { envString, envNumber } = require("./utils");

/**
 * Connects the supplied Mongoose connection if necessary.
 *
 * @param {object} dbConnection
 * @returns {Promise<object>}
 */
async function connectDB(dbConnection) {
  if (!dbConnection) {
    throw new Error("A MongoDB database connection is required.");
  }

  if (dbConnection.readyState === 1) {
    return dbConnection;
  }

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

  await dbConnection.openUri(uri, options);

  return dbConnection;
}

/**
 * Determines whether the request hostname is one of the main domains.
 *
 * @param {string} hostname
 * @param {string[]} mainDomains
 * @returns {boolean}
 */
function isMainDomain(hostname, mainDomains) {
  return mainDomains.includes(hostname.toLowerCase());
}

/**
 * Creates the tenant lookup middleware.
 *
 * @param {object} dbConnection
 * @returns {function}
 */
function createTenantMiddleware(dbConnection) {
  const baseDomain = envString("MVC_TENANT_BASE_DOMAIN", "")
    .trim()
    .toLowerCase();

  const mainDomains = envString("MVC_MAIN_DOMAINS", "")
    .split(",")
    .map((domain) => domain.trim().toLowerCase())
    .filter(Boolean);

  const collectionName = envString("MVC_TENANT_COLLECTION", "tenants");

  const idField = envString("MVC_TENANT_ID_FIELD", "tenant_id");

  const domainsField = envString("MVC_TENANT_DOMAINS_FIELD", "domains");

  const statusField = envString("MVC_TENANT_STATUS_FIELD", "status");

  const activeStatus = envString("MVC_TENANT_ACTIVE_STATUS", "active");

  return async function tenantMiddleware(req, res, next) {
    try {
      const hostname = (req.hostname || req.host || "")
        .split(":")[0]
        .toLowerCase();

      req.tenant = null;

      if (!hostname) {
        return next();
      }

      if (isMainDomain(hostname, mainDomains)) {
        return next();
      }

      if (!baseDomain) {
        return next();
      }

      if (!hostname.endsWith(`.${baseDomain}`)) {
        const tenant = await dbConnection.collection(collectionName).findOne({
          [domainsField]: hostname,
          [statusField]: activeStatus,
        });

        if (tenant) {
          req.tenant = tenant;
        }

        return next();
      }

      const subdomain = hostname.slice(0, -(baseDomain.length + 1));

      if (!subdomain || subdomain.includes(".")) {
        return next();
      }

      const tenant = await dbConnection.collection(collectionName).findOne({
        [idField]: subdomain,
        [statusField]: activeStatus,
      });

      if (tenant) {
        req.tenant = tenant;
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
}

/**
 * Registers controller routes.
 *
 * @param {object} app
 * @param {Array<object>} controllers
 */
function registerControllers(app, controllers) {
  for (const controller of controllers) {
    if (!controller || typeof controller.path !== "function") {
      throw new Error("Every controller must provide a path() method.");
    }

    const basePath = controller.path();

    if (typeof controller.index === "function") {
      app.get(basePath, controller.index);
    }

    if (typeof controller.new === "function") {
      app.get(`${basePath}/new`, controller.new);
    }

    if (typeof controller.show === "function") {
      app.get(`${basePath}/:id`, controller.show);
    }

    if (typeof controller.create === "function") {
      app.post(basePath, controller.create);
    }

    if (typeof controller.edit === "function") {
      app.get(`${basePath}/:id/edit`, controller.edit);
    }

    if (typeof controller.update === "function") {
      app.put(`${basePath}/:id`, controller.update);
    }

    if (typeof controller.destroy === "function") {
      app.delete(`${basePath}/:id`, controller.destroy);
    }
  }
}

/**
 * Creates a web application.
 *
 * @param {object} dbConnection
 * @param {Array<function>} middlewares
 * @param {Array<object>} controllers
 * @returns {Promise<object>}
 */
async function createWebApp(dbConnection, middlewares = [], controllers = []) {
  if (!Array.isArray(middlewares)) {
    throw new TypeError("Middlewares must be supplied as an array.");
  }

  if (!Array.isArray(controllers)) {
    throw new TypeError("Controllers must be supplied as an array.");
  }

  await connectDB(dbConnection);

  const viewsDirectory = path.resolve(
    process.cwd(),
    envString("MVC_VIEWS_DIRECTORY", "views")
  );

  const layoutsDirectory = path.resolve(
    process.cwd(),
    envString("MVC_LAYOUTS_DIRECTORY", "views/layouts")
  );

  const partialsDirectory = path.resolve(
    process.cwd(),
    envString("MVC_PARTIALS_DIRECTORY", "views/partials")
  );

  const viewExtension = envString("MVC_VIEW_EXTENSION", "js").replace(
    /^\./,
    ""
  );

  const originalConfigureRoutes = createExpressApp.configureRoutes;

  createExpressApp.configureRoutes = function (app) {
    app.set("views", viewsDirectory);
    app.set("view engine", viewExtension);

    app.engine(viewExtension, engine);

    app.locals.dbConnection = dbConnection;
    app.locals.layoutsDirectory = layoutsDirectory;
    app.locals.partialsDirectory = partialsDirectory;

    // Make the database connection available to all routes.
    app.use((req, res, next) => {
      req.dbConnection = dbConnection;
      next();
    });

    // Register tenant lookup middleware.
    app.use(createTenantMiddleware(dbConnection));

    // Register application middleware.
    for (const middleware of middlewares) {
      if (typeof middleware !== "function") {
        throw new TypeError("Every middleware must be a function.");
      }

      app.use(middleware);
    }

    // Register controller routes.
    registerControllers(app, controllers);
  };

  try {
    return await createExpressApp();
  } finally {
    createExpressApp.configureRoutes = originalConfigureRoutes;
  }
}

module.exports = { createWebApp };
