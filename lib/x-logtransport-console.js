// console-log-transport.js:

"use strict";

const { AbstractLogTransport } = require("./logtransport-abstract");

class ConsoleLogTransport extends AbstractLogTransport {
  constructor() {
    super();
  }

  output(data = {}) {
    console.info(data);
  }
}

module.exports = { ConsoleLogTransport };
