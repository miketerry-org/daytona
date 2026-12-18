// console-log-transport.js:

"use strict";

const { AbstractLogTransport } = require("mt-abstract");

class ConsoleLogTransport extends AbstractLogTransport {
  output(data = {}) {
    console.info(data);
  }
}

module.exports = { ConsoleLogTransport };
