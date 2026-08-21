import app from "./app.js";
import connectDB from "./config/db.js";

/* ============================================================================
 * Local development server.
 *
 * The app itself lives in app.js so that a serverless deployment can import it
 * without a listener being started as a side effect. This file is only the
 * long-running-process entry point: `npm start` / `npm run dev`.
 * ==========================================================================*/

// The operands were the wrong way round (`8000 || process.env.PORT`), which always
// evaluates to 8000 and left PORT from the environment permanently ignored.
const PORT = process.env.PORT || 8000;

/* Connect up front here — not because the app needs it (a per-request middleware
   handles that) but so a bad connection string fails loudly at startup instead of
   on the first request. */
connectDB()
  .then(() => {
    console.log("MongoDB connected successfully...");
  })
  .catch((err) => {
    console.log("MongoDB Error", err);
  });

app.listen(PORT, () => {
  console.log(`Server is listening on port ${PORT}...`);
});
