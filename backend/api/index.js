/* ============================================================================
 * Deployment entry point.
 *
 * The platform imports this module and invokes the default export as the request
 * handler, so there is no app.listen() here — starting a listener is the job of
 * index.js, which is only used for local development.
 *
 * vercel.json rewrites every incoming path to this file, and the app still mounts
 * its routes under /api internally, so the public URLs are unchanged:
 *   https://<deployment>/api/signin  ->  this handler  ->  router /signin
 * ==========================================================================*/

import app from "../app.js";

export default app;
