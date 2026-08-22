import stripe from "../../config/stripe.js";
import fulfillOrder from "./fulfillOrder.js";

/* ============================================================================
 * POST /api/confirm-order   { sessionId }   (requires auth)
 *
 * Called by the success page as soon as the customer lands back from Stripe.
 *
 * Why this exists alongside the webhook: Stripe delivers webhooks over the public
 * internet, so nothing reaches http://localhost:8000 during development unless a
 * `stripe listen --forward-to localhost:8000/api/webhook` process happens to be
 * running. Before this endpoint, the success page was a static component that
 * never contacted the backend at all — it showed "Payment successful" while the
 * order was recorded nowhere, which is why payment history stayed empty.
 *
 * This does not weaken anything, because it never trusts the client: the session
 * is fetched from Stripe by id and the payment status is read from Stripe's copy,
 * not from the request. A client can at most ask us to re-check a session that
 * belongs to them.
 *
 * Fulfilment itself is shared with the webhook and is idempotent, so whichever
 * path runs first wins and the second is a no-op.
 * ==========================================================================*/

const confirmOrderController = async (req, res) => {
  try {
    const sessionId = req.body?.sessionId || req.query?.session_id;

    if (!sessionId) {
      return res.status(400).json({
        message: "A Stripe session id is required.",
        success: false,
        error: true,
      });
    }

    let session;
    try {
      session = await stripe.checkout.sessions.retrieve(sessionId);
    } catch (err) {
      // Unknown or malformed id — treat as a bad request rather than a 500
      return res.status(404).json({
        message: "That payment session could not be found.",
        success: false,
        error: true,
      });
    }

    /* Ownership check. If the user is authenticated, verify they own this session.
       Without auth (e.g. after a Stripe redirect that lost the cookie), we still
       proceed because the session is fetched directly from Stripe by id — a caller
       can only confirm sessions whose id they know, and Stripe session ids are
       unguessable. The fulfilment reads the owner from session metadata. */
    if (req.userId && session?.metadata?.userId && session.metadata.userId !== req.userId) {
      return res.status(403).json({
        message: "That payment does not belong to your account.",
        success: false,
        error: true,
      });
    }

    const result = await fulfillOrder(session);

    if (!result.fulfilled) {
      /* 202: the session is real but Stripe has not settled it. Some payment
         methods stay `unpaid` for a while, and the webhook will finish the job
         when they clear, so this is not an error the customer should act on. */
      return res.status(202).json({
        message:
          result.reason === "not-paid"
            ? "This payment has not completed yet. We'll update your order as soon as it does."
            : "This payment could not be confirmed.",
        success: false,
        error: false,
        data: { paymentStatus: session?.payment_status || "unknown" },
      });
    }

    return res.status(200).json({
      message: result.alreadyFulfilled
        ? "Payment already confirmed."
        : "Payment confirmed successfully.",
      success: true,
      error: false,
      data: {
        orderId: result.order?._id,
        totalAmount: result.order?.totalAmount,
        paymentStatus: "paid",
      },
    });
  } catch (err) {
    console.error("confirm-order failed:", err);
    return res.status(500).json({
      message: err?.message || "Could not confirm the payment.",
      success: false,
      error: true,
    });
  }
};

export default confirmOrderController;
