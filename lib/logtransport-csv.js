// logtransport-csv:

"use strict";

const fs = require("fs");
const { AbstractLogTransport } = require("./logtransport-abstract");

class CSVLogTransport extends AbstractLogTransport {
  _filename = "";

  constructor(filename = "") {
    super();

    this._filename = filename || "output.csv";
  }

  /**
   * Converts a value into a properly escaped CSV field.
   */
  _escape(value) {
    if (value === null || value === undefined) {
      return "";
    }

    const text = String(value);

    if (/[",\r\n]/.test(text)) {
      return `"${text.replace(/"/g, '""')}"`;
    }

    return text;
  }

  /**
   * Builds a CSV line using the specified field order.
   */
  _buildLine(data = {}) {
    const fields = [
      data.method,
      data.label,
      data.message,
      data.timestamp,
      data.tenant_id,
      data.user_id,
      data.session_id,
    ];

    return fields.map((value) => this._escape(value)).join(",") + "\n";
  }

  /**
   * Appends a log entry to the CSV file.
   */
  output(data = {}) {
    fs.appendFile(this._filename, this._buildLine(data), "utf8", (error) => {
      if (error) {
        console.error("CSVLogTransport error:", error);
      }
    });
  }
}

module.exports = { CSVLogTransport };
