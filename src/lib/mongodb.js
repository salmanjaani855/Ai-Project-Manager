import mongoose from "mongoose";

/**
 * The connection is cached on `globalThis` so that Next.js hot reloads and
 * serverless function reuse share a single pool instead of opening a new
 * connection on every module evaluation.
 */
const cached = globalThis._mongoose ?? { conn: null, promise: null };
globalThis._mongoose = cached;

export class MongoConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = "MongoConfigError";
    this.code = "MONGO_CONFIG";
  }
}

export class MongoConnectionError extends Error {
  constructor(message, cause) {
    super(message);
    this.name = "MongoConnectionError";
    this.code = "MONGO_CONNECTION";
    if (cause) this.cause = cause;
  }
}

/** True for missing/invalid URI or failed connection — callers should return 503. */
export function isMongoUnavailableError(err) {
  return (
    err instanceof MongoConfigError ||
    err instanceof MongoConnectionError ||
    err?.code === "MONGO_CONFIG" ||
    err?.code === "MONGO_CONNECTION"
  );
}

export async function connectToDatabase() {
  if (cached.conn) return cached.conn;

  const uri =
    typeof process.env.MONGODB_URI === "string"
      ? process.env.MONGODB_URI.trim()
      : "";

  if (!uri) {
    throw new MongoConfigError(
      "MONGODB_URI is not set. Add it to .env.local (e.g. mongodb://127.0.0.1:27017/ai-project-manager) and restart the dev server.",
    );
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, { bufferCommands: false })
      .catch((err) => {
        // Clear the cached promise so the next request can retry the connection.
        cached.promise = null;
        throw new MongoConnectionError(
          "Could not connect to MongoDB. Check that MongoDB is running and MONGODB_URI in .env.local is correct.",
          err,
        );
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

export default connectToDatabase;
