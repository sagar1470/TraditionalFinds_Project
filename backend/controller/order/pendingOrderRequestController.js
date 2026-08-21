import orderRequestModel from "../../models/orderRequestModel.js";

/* ============================================================================
 * GET /api/pending-order-request   (requires auth)
 *
 * Lets the cart page pick up where the customer left off.
 *
 * The delivery-details step used to live entirely in React state, so refreshing
 * the cart threw it away and the form had to be filled in again even when nothing
 * about the order had changed. Reading the unpaid request back from the server
 * makes that state survive a refresh, a new tab, and a different device.
 *
 * Returns:
 *   pending  — the most recent request that has not been paid for. The cart
 *              compares its orderQty/TotalPrice against the current basket and
 *              restores the confirmed state only when they still match, so
 *              changing the cart correctly forces a re-confirmation.
 *   lastUsed — delivery details from the most recent request of any kind, paid or
 *              not, for prefilling the form. Prefill only; it never counts as
 *              confirmation of the current order.
 * ==========================================================================*/

// Never return raw documents here: orderDetails holds a full product snapshot per
// item, which the cart page has no use for and which makes the payload large.
const deliveryDetails = (request) =>
  request
    ? {
        name: request.BuyerName || "",
        email: request.BuyerEmail || "",
        phone_no: request.phone_no ? String(request.phone_no) : "",
        address: request.address || "",
        city: request.BuyerCity || "",
      }
    : null;

const pendingOrderRequestController = async (req, res) => {
  try {
    const currentUser = req.userId;

    /* $ne: "paid" rather than "pending", so requests created before the
       paymentStatus field existed (they have no value at all) still count as
       unpaid instead of silently disappearing. */
    const pending = await orderRequestModel
      .findOne({ userId: currentUser, paymentStatus: { $ne: "paid" } })
      .sort({ createdAt: -1 });

    const mostRecent =
      pending ||
      (await orderRequestModel.findOne({ userId: currentUser }).sort({ createdAt: -1 }));

    return res.status(200).json({
      message: "Pending order request fetched",
      success: true,
      error: false,
      data: {
        pending: pending
          ? {
              _id: pending._id,
              orderQty: pending.orderQty,
              TotalPrice: pending.TotalPrice,
              paymentStatus: pending.paymentStatus || "pending",
              details: deliveryDetails(pending),
              createdAt: pending.createdAt,
            }
          : null,
        lastUsed: deliveryDetails(mostRecent),
      },
    });
  } catch (err) {
    return res.status(500).json({
      message: err.message || err,
      success: false,
      error: true,
    });
  }
};

export default pendingOrderRequestController;
