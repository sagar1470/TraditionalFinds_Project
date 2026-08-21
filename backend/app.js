import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";

import connectDB from "./config/db.js";
import router from "./routes/index.js";
import webhooks from "./controller/order/webhooks.js";

dotenv.config();

/* ============================================================================
 * The Express app, with no server attached.
 *
 * Previously index.js built the app, awaited the database at module scope and
 * called app.listen() in one file. A serverless platform imports the module and
 * calls the exported handler itself, so the listener has to be separable:
 *
 *   app.js        builds and exports the app        (used by both)
 *   index.js      app.listen(...)                  (local development)
 *   api/index.js  exports the app as the handler    (deployment)
 * ==========================================================================*/

const app = express();

/* --- CORS ------------------------------------------------------------------
 * FRONTEND_URL accepts a comma-separated list. A single fixed origin meant every
 * preview deployment — which gets its own generated URL — failed CORS, and with
 * `credentials: true` a wildcard origin is not permitted by the browser, so the
 * allowed origins have to be named explicitly.
 *
 * A request with no Origin header (curl, server-to-server, Stripe's webhook) is
 * allowed through: CORS is a browser policy, and blocking those would break the
 * webhook without adding protection.
 * ------------------------------------------------------------------------*/
const allowedOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);

      const normalizedOrigin = origin.replace(/\/$/, "");

      // Allow explicitly listed origins
      if (allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }

      // Allow any Vercel preview deployment for this project
      if (/^https:\/\/traditional-finds-project[a-z0-9-]*\.vercel\.app$/.test(normalizedOrigin)) {
        return callback(null, true);
      }

      return callback(new Error(`Origin ${origin} is not allowed by CORS`));
    },
    credentials: true,
  })
);

/* --- Stripe webhook -------------------------------------------------------
 * Must be registered BEFORE express.json(), and with a raw body parser.
 *
 * Stripe signs the exact bytes it sends. Once express.json() has parsed the body
 * into an object those bytes are gone, and re-serialising the object does not
 * reliably reproduce them, so signature verification cannot succeed. Mounting the
 * route here with express.raw() gives the handler a Buffer to verify against.
 *
 * The route is intentionally absent from routes/index.js — that router sits
 * behind the JSON parser below.
 * ------------------------------------------------------------------------*/
app.post("/api/webhook", express.raw({ type: "application/json" }), webhooks);

/* 4mb keeps us just inside the 4.5mb request limit serverless platforms impose,
   which the previous 10mb would have hit as an opaque platform-level 413 rather
   than an application error. Product images never travel through here — they go
   straight from the browser to Cloudinary and only the URL is posted. */
app.use(express.json({ limit: "4mb" }));
app.use(express.urlencoded({ extended: true, limit: "4mb" }));
app.use(cookieParser());

/* --- Database -------------------------------------------------------------
 * Awaited per request rather than once at import. connectDB caches the connection
 * promise, so this costs nothing on a warm instance and guarantees a cold one is
 * connected before a route touches a model. Awaiting at module scope instead
 * meant an unreachable database took the whole module down at import time, with
 * no route left to report it.
 * ------------------------------------------------------------------------*/
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error("Database connection failed:", error?.message);
    res.status(503).json({
      message: "The service is temporarily unavailable. Please try again shortly.",
      error: true,
      success: false,
    });
  }
});

app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok", success: true, error: false });
});

app.use("/api", router);

/* --- Unmatched routes ---------------------------------------------------- */
app.use((req, res) => {
  res.status(404).json({
    message: `Cannot ${req.method} ${req.originalUrl}`,
    error: true,
    success: false,
  });
});

/* --- Errors ---------------------------------------------------------------
 * There was no error handler at all, so anything thrown outside a controller's
 * own try/catch fell through to Express's default handler, which replies with an
 * HTML error page. Two problems with that on a serverless host: the client is
 * parsing the reply as JSON, and rendering its own error page lets Express keep a
 * function alive in an undefined state instead of the platform discarding it.
 *
 * Four arguments are required here — Express identifies error middleware by
 * arity, and dropping `next` would silently turn this back into a normal handler.
 * ------------------------------------------------------------------------*/
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);

  // A rejected CORS origin is a client mistake, not a server fault
  const status = err?.message?.includes("not allowed by CORS") ? 403 : 500;

  if (res.headersSent) return next(err);

  res.status(status).json({
    message: err?.message || "Something went wrong.",
    error: true,
    success: false,
  });
});

export default app;
