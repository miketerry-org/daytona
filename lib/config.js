"use strict";

const dotenv = require("dotenv");
const fs = require("fs");
const path = require("path");

const rootPath = process.cwd();
const configPath = path.join(rootPath, "config");

// Load local configuration values from .env.
dotenv.config({
  path: path.join(rootPath, ".env"),
  quiet: true,
});

// Load environment-specific configuration.
if (process.env.NODE_ENV) {
  const filename = path.join(configPath, `${process.env.NODE_ENV}.env`);

  if (fs.existsSync(filename)) {
    dotenv.config({
      path: filename,
      quiet: true,
    });
  }
}

// Load common configuration values.
dotenv.config({
  path: path.join(configPath, "common.env"),
  quiet: true,
});

module.exports = { config: process.env };
