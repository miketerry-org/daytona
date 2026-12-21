// index.js:

"use strict";

class Logger {
  _data = {
    timestamp: "",
    tenant_id: "",
    user_id: "",
    session_id: "",
    label: "",
    message: "",
  };
  _transports = [];

  constructor(transports = []) {
    if (transports.length > 0) {
      this._transports = [...transports];
    } else {
      throw new Error("One or more log transports must be defined.");
    }
  }

  _output(method, label, message) {
    this._data.timestamp = new Date().toISOString();
    this._data.method = method;
    this._data.label = label;
    this._data.message = message;
    this._transports.forEach((transport) => {
      transport.output(this._data);
    });
  }

  debug(label = "", message = "") {
    this._output("debug", label, message);
  }

  error(label = "", message = "") {
    this._output("error", label, message);
  }

  info(label = "", message = "") {
    this._output("info", label, message);
  }

  warn(label = "", message = "") {
    this._output("warn", label, message);
  }

  get tenant_id() {
    return this._data.tenant_id;
  }

  set tenant_id(value) {
    this._data.tenant_id = value;
  }

  get user_id() {
    return this._data.user_id;
  }

  set user_id(value) {
    this._data.user_id = value;
  }

  get session_id() {
    return this._data.session_id;
  }

  set session_id(value) {
    this._data.session_id = value;
  }
}

module.exports = { Logger };
