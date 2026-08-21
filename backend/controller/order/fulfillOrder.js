import mongoose from "mongoose";

import stripe from "../../config/stripe.js";
import orderProductModel from "../../models/orderProductModel.js";
import orderRequestModel from "../../models/orderRequestModel.js";
import addToCart from "../../models/productCart.js";

/* ============================================================================
 * Turning a paid Stripe Checkout Session into order records.
 *
 * This used to live inline in webhooks.js, which made the webhook the only way
 * an order could ever reach payment history. In local development Stripe cannot
 * reach http://localhost:8000, so unless `stripe listen` happens to be running
 * the event never arrives and nothing is written — the customer sees the success
 * page while the database records nothing.
 *
 * Two callers now share this function:
 *   - controller/order/webhooks.js       (checkout.session.completed)
 *   - controller/order/confirmOrder.js   (called by the success page)
 *
 * Which means it has to be safe to run more than once for the same payment.
 * Stripe also retries webhook deliveries, so that was already true in principle.
 * Idempotency comes from the unique, sparse `sessionId` index on the order:
 * fulfilment upserts on that key, so concurrent or repeated calls converge on a
 * single order row rather than duplicating it in payment history.
 * ==========================================================================*/

/**
 * Stripe line items only carry a price and a product reference, so each product
 * has to be retrieved to recover the name, images and our own productId (which
 * paymentController stashes in product metadata).
 */
async function buildProductItems(lineItems) {
  const productItems = [];

  for (const item of lineItems?.data || []) {
    // The product can arrive expanded (an object) or as a plain id string
    const productRef = item?.price?.product;

    let product = null;
    try {
      product =
        productRef && typeof productRef === "object"
          ? productRef
          : await stripe.products.retrieve(productRef);
    } catch (err) {
      // A product deleted in Stripe should not cost us the whole order record
      console.error("Could not retrieve Stripe product:", err?.message);
    }

    productItems.push({
      productId: product?.metadata?.productId || "",
      name: product?.name || item?.description || "Item",
      price: (item?.price?.unit_amount || 0) / 100,
      quantity: item?.quantity || 0,
      image: product?.images || [],
    });
  }

  return productItems;
}

/**
 * `payment_intent` is a string id normally, or an object when expanded.
 */
const paymentIntentId = (session) =>
  typeof session?.payment_intent === "object"
    ? session?.payment_intent?.id || ""
    : session?.payment_intent || "";

/**
 * @param {object} session A Stripe Checkout Session
 * @returns {Promise<{fulfilled: boolean, reason?: string, order?: object, alreadyFulfilled?: boolean}>}
 */
async function fulfillOrder(session) {
  if (!session?.id) {
    return { fulfilled: false, reason: "missing-session" };
  }

  /* Never record an order from a session Stripe has not marked paid. The webhook
     event and the success-page redirect can both arrive while a slower payment
     method is still processing. */
  if (session.payment_status !== "paid") {
    return { fulfilled: false, reason: "not-paid" };
  }

  const userId = session.metadata?.userId || "";
  const rawOrderRequestId = session.metadata?.orderRequestId || "";
  const orderRequestId = mongoose.Types.ObjectId.isValid(rawOrderRequestId)
    ? rawOrderRequestId
    : null;

  // Fast path: already fulfilled, so skip the Stripe round-trips entirely
  const existingOrder = await orderProductModel.findOne({ sessionId: session.id });
  if (existingOrder) {
    return { fulfilled: true, order: existingOrder, alreadyFulfilled: true };
  }

  const lineItems = await stripe.checkout.sessions.listLineItems(session.id, { limit: 100 });
  const productDetails = await buildProductItems(lineItems);

  const orderDetails = {
    productDetails,
    // customer_email is only populated when it was supplied up front; Stripe puts
    // whatever the customer actually typed in customer_details
    email: session.customer_email || session.customer_details?.email || "",
    customerName: session.metadata?.userName || session.customer_details?.name || "",
    userId,
    paymentDetails: {
      paymentId: paymentIntentId(session),
      payment_method_type: session.payment_method_types || [],
      payment_status: session.payment_status,
    },
    // Optional on the session, and the old code called .map() on it unguarded
    shipping_options: (session.shipping_options || []).map((option) => ({
      ...option,
      shipping_amount: (option?.shipping_amount || 0) / 100,
    })),
    totalAmount: (session.amount_total || 0) / 100,
    sessionId: session.id,
    orderRequestId,
  };

  let order;
  try {
    /* $setOnInsert rather than $set: if the webhook and the success page race,
       whichever loses must not overwrite the row the winner just wrote. */
    order = await orderProductModel.findOneAndUpdate(
      { sessionId: session.id },
      { $setOnInsert: orderDetails },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
  } catch (err) {
    // 11000 = duplicate key. The other caller inserted between our findOne and
    // this upsert, which is exactly what the unique index is there to catch.
    if (err?.code === 11000) {
      order = await orderProductModel.findOne({ sessionId: session.id });
      return { fulfilled: true, order, alreadyFulfilled: true };
    }
    throw err;
  }

  /* --- Mark the delivery details as paid ---------------------------------- */
  const requestFilter = orderRequestId
    ? { _id: orderRequestId }
    : // Sessions created before orderRequestId was threaded through metadata can
      // still be matched on the session id paymentController stamps on them
      { stripeSessionId: session.id };

  await orderRequestModel.updateOne(requestFilter, {
    $set: {
      paymentStatus: "paid",
      paymentId: orderDetails.paymentDetails.paymentId,
      paidAt: new Date(),
      orderId: order._id,
      stripeSessionId: session.id,
    },
  });

  /* --- Remove the purchased items from the cart --------------------------- */
  /* Cart clearing was commented out in the original webhook, which left a paid
     customer looking at a full cart and able to pay for the same items again.
     
     Only the items actually paid for are removed, not the whole cart. The cart
     page lets a customer check out a subset of their basket, so deleting
     everything would throw away items they deliberately left behind. It also
     protects anything added in another tab between checkout and fulfilment. */
  if (userId) {
    try {
      const purchasedProductIds = productDetails
        .map((item) => item.productId)
        .filter((id) => id && mongoose.Types.ObjectId.isValid(id));

      if (purchasedProductIds.length > 0) {
        await addToCart.deleteMany({ userId, productId: { $in: purchasedProductIds } });
      }
      /* When no productId could be recovered — every Stripe product lookup failed,
         say — nothing is deleted. Leaving a stale item in the cart is recoverable;
         deleting the wrong items is not. */
    } catch (err) {
      // The payment is recorded; a stale cart is not worth failing the request
      // (and for the webhook, failing would make Stripe retry a done job).
      console.error("Could not clear the purchased items from the cart:", err?.message);
    }
  }

  return { fulfilled: true, order };
}

export default fulfillOrder;
