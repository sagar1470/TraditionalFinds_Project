import stripe from "../../config/stripe.js";
import fulfillOrder from "./fulfillOrder.js";

/* ============================================================================
 * Stripe webhook receiver.
 *
 * Three things were wrong with the previous version:
 *
 * 1. Signature verification was not real. It built its own header with
 *    `stripe.webhooks.generateTestHeaderString({ payload, secret })` and then
 *    verified that against the same secret, ignoring the incoming
 *    `stripe-signature` header. Signing a payload and then checking your own
 *    signature always passes, so the endpoint accepted any anonymous POST and
 *    wrote a paid order straight from the request body.
 *
 * 2. It replied `200` *before* awaiting the database work. Stripe was told the
 *    event succeeded no matter what happened next, so a failed save was never
 *    retried and surfaced only as an unhandled rejection.
 *
 * 3. Verifying a real signature needs the raw request bytes, and
 *    `app.use(express.json())` in index.js had already consumed and re-parsed
 *    them. Re-stringifying a parsed body does not reliably reproduce the original
 *    bytes, so real verification could not have worked here even if it had been
 *    attempted. This route is now mounted in index.js with
 *    `express.raw({ type: "application/json" })` *before* the JSON parser, so
 *    `request.body` arrives as a Buffer.
 * ==========================================================================*/

const endpointSecret = process.env.STRIPE_ENDPOINT_WEBHOOK_SECRET_KEY;

const webhooks = async (request, response) => {
  if (!endpointSecret) {
    console.error(
      "STRIPE_ENDPOINT_WEBHOOK_SECRET_KEY is not set — refusing to trust webhook payloads."
    );
    return response.status(500).send("Webhook secret not configured");
  }

  const signature = request.headers["stripe-signature"];
  let event;

  try {
    // request.body must be the raw Buffer for this to succeed
    event = stripe.webhooks.constructEvent(request.body, signature, endpointSecret);
  } catch (err) {
    console.error("Webhook signature verification failed:", err?.message);
    return response.status(400).send(`Webhook Error: ${err?.message}`);
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      // An async payment method can complete after the session does, so both
      // events lead to the same idempotent fulfilment.
      case "checkout.session.async_payment_succeeded": {
        const result = await fulfillOrder(event.data.object);

        if (!result.fulfilled) {
          console.log(`Session ${event.data.object?.id} not fulfilled: ${result.reason}`);
        } else if (result.alreadyFulfilled) {
          console.log(`Session ${event.data.object?.id} was already fulfilled — no change.`);
        } else {
          console.log(`Order ${result.order?._id} recorded from webhook.`);
        }
        break;
      }

      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    // Acknowledged only once the work is actually done
    return response.status(200).json({ received: true });
  } catch (err) {
    /* A non-2xx tells Stripe to retry with backoff, which is what we want for a
       transient database failure — the alternative is a silently lost order. */
    console.error("Webhook handling failed:", err);
    return response.status(500).send("Webhook handler failed");
  }
};

export default webhooks;
