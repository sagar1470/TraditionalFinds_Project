import Stripe from "stripe";
import dotenv from "dotenv";

dotenv.config();

/* ============================================================================
 * The previous version caught its own initialisation failure, logged it and
 * exported `undefined`. Every later Stripe call then failed with
 * "Cannot read properties of undefined (reading 'checkout')" — a confusing
 * TypeError deep inside a request, several layers away from the actual cause,
 * which was simply a missing STRIPE_KEY.
 *
 * Throwing here fails the deployment at import time with the real reason, which
 * is the behaviour you want for a missing credential.
 * ==========================================================================*/

if (!process.env.STRIPE_KEY) {
  throw new Error(
    "STRIPE_KEY is not set. Add it to your environment before starting the server."
  );
}

const stripe = new Stripe(process.env.STRIPE_KEY, {
  apiVersion: "2023-10-16",
});

export default stripe;
