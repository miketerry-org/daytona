"use strict";

const dotenv = require("dotenv");
const fs = require("fs");
const path = require("path");

const rootPath = process.cwd();
const configPath = path.join(rootPath, "config");

console.log("configPath:", configPath);

// Load local configuration values from .env.
dotenv.config({
  path: path.join(rootPath, ".env"),
  quiet: true,
});

console.log('Loading configuration file: ".env"');

// Load environment-specific configuration.
if (process.env.NODE_ENV) {
  const filename = path.join(configPath, `${process.env.NODE_ENV}.env`);

  console.log(`Loading configuration file: "${filename}"`);

  if (fs.existsSync(filename)) {
    dotenv.config({
      path: filename,
      quiet: true,
    });
  }
}

// Load common configuration values.
const commonFilename = path.join(configPath, "common.env");

console.log(`Loading configuration file: "${commonFilename}"`);

dotenv.config({
  path: commonFilename,
  quiet: true,
});

module.exports = {
  config: process.env,
};
