// logtransport-mongodb.js:

"use strict";

const mongoose = require("mongoose");
const { randomUUID } = require("crypto");
const { AbstractLogTransport } = require("./logtransport-abstract");

class MongoDBLogTransport extends AbstractLogTransport {
  _database = null;
  _collection = null;
  _indexesPromise = null;

  constructor(database = "", collection = "") {
    super();

    if (!database || !collection) {
      throw new Error(
        "MongoDBLogTransport requires a database and collection name."
      );
    }

    this._database = mongoose.connection.useDb(database, {
      useCache: true,
    });

    this._collection = this._database.collection(collection);
  }

  /**
   * Creates the required collection indexes.
   */
  async _ensureIndexes() {
    if (!this._indexesPromise) {
      this._indexesPromise = Promise.all([
        this._collection.createIndex({ tenant_id: 1 }),
        this._collection.createIndex({ user_id: 1 }),
        this._collection.createIndex({ session_id: 1 }),
        this._collection.createIndex({ timestamp: 1 }),
        this._collection.createIndex({ method: 1 }),
        this._collection.createIndex({ label: 1 }),
      ]).catch((error) => {
        this._indexesPromise = null;
        throw error;
      });
    }

    return this._indexesPromise;
  }

  /**
   * Builds a MongoDB document from a log entry.
   */
  _buildDocument(data = {}) {
    const document = {
      id: randomUUID(),
    };

    for (const [key, value] of Object.entries(data)) {
      // Reserve id and _id for document identification.
      if (key !== "id" && key !== "_id") {
        document[key] = value;
      }
    }

    return document;
  }

  /**
   * Inserts a log entry into MongoDB.
   */
  async output(data = {}) {
    try {
      await this._ensureIndexes();

      const document = this._buildDocument(data);

      return await this._collection.insertOne(document);
    } catch (error) {
      console.error("MongoDBLogTransport error:", error);
      return null;
    }
  }
}

module.exports = { MongoDBLogTransport };
