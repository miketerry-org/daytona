// utils.js:

"use strict";

/**
 * Abstract base class.
 */
class Abstract {
  _classname;

  constructor() {
    this._classname = this.constructor.name;
  }

  get classname() {
    return this._classname;
  }

  notImplemented(method = "") {
    const msg = `"${this.classname}.${method}", Method must be implemented!`;
    throw new Error(msg);
  }
}

/**
 * Returns an environment variable as a string.
 *
 * @param {string} name
 * @param {string|null} defaultValue
 * @returns {string|null}
 */
function envString(name, defaultValue = null) {
  const value = process.env[name];

  if (value === undefined || value.trim() === "") {
    return defaultValue;
  }

  return value.trim();
}

/**
 * Returns an environment variable as a number.
 *
 * @param {string} name
 * @param {number} defaultValue
 * @returns {number}
 */
function envNumber(name, defaultValue = 0) {
  const value = process.env[name];

  if (value === undefined || value.trim() === "") {
    return defaultValue;
  }

  const number = Number(value.trim());

  if (!Number.isFinite(number)) {
    throw new Error(
      `Environment variable "${name}" must be a valid number.`
    );
  }

  return number;
}

/**
 * Returns an environment variable as a boolean.
 *
 * Accepted true values:
 * true, 1, yes, on
 *
 * Accepted false values:
 * false, 0, no, off
 *
 * @param {string} name
 * @param {boolean} defaultValue
 * @returns {boolean}
 */
function envBoolean(name, defaultValue = false) {
  const value = process.env[name];

  if (value === undefined || value.trim() === "") {
    return defaultValue;
  }

  const normalized = value.trim().toLowerCase();

  const trueValues = ["true", "1", "yes", "on"];
  const falseValues = ["false", "0", "no", "off"];

  if (trueValues.includes(normalized)) {
    return true;
  }

  if (falseValues.includes(normalized)) {
    return false;
  }

  throw new Error(
    `Environment variable "${name}" must be a valid boolean.`
  );
}

module.exports = {
  Abstract,
  envString,
  envNumber,
  envBoolean,
};
