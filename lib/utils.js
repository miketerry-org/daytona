// index.js:

"use strict";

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

module.exports = Abstract;
