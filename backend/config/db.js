import mongoose from "mongoose";

/* ============================================================================
 * MongoDB connection, safe to call on every request.
 *
 * The old version was a bare `mongoose.connect()` invoked once with a top-level
 * await in index.js. That is fine for a long-lived server but wrong for a
 * serverless platform, where each cold start runs the module again and traffic is
 * served by many short-lived instances. Vercel's own guidance is explicit that
 * functions open connections in proportion to traffic, so without reuse a burst
 * of requests opens a connection per invocation and exhausts the Atlas limit.
 *
 * The promise — not the resolved connection — is cached, so concurrent callers
 * during a cold start all await the same in-flight handshake instead of each
 * starting their own. The cache lives on globalThis because a module's own state
 * is not guaranteed to survive between invocations, whereas the process globals
 * do for as long as the instance is warm.
 *
 * A failed attempt clears the cache, otherwise one transient network error would
 * be memoised and every later request would await a permanently rejected promise.
 * ==========================================================================*/

const globalForMongoose = globalThis

if (!globalForMongoose.__mongooseConnection) {
  globalForMongoose.__mongooseConnection = { promise: null }
}

const cache = globalForMongoose.__mongooseConnection

async function connectDB() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not set")
  }

  // 1 = connected, 2 = connecting. Nothing to do in either case.
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection
  }

  if (!cache.promise) {
    cache.promise = mongoose
      .connect(process.env.MONGODB_URI, {
        /* Fail fast rather than hanging until the platform's own timeout: a
           request that cannot reach the database should return an error the
           client can act on. */
        serverSelectionTimeoutMS: 10000,
      })
      .then((connection) => connection.connection)
      .catch((error) => {
        cache.promise = null
        throw error
      })
  }

  return cache.promise
}

export default connectDB;
