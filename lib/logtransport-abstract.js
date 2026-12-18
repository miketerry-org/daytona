// abstractlogger.js:

"use strict";

class AbstractLogTransport {
  constructor() {}

  async debug(...args) {}

  async error(...args) {}

  async info(...args) {}

  async warn(...args) {}
}

module.exports = { AbstractLogTransport };
