import mongoose from "mongoose";

import orderRequestModel from "../../models/orderRequestModel.js"

/* ============================================================================
 * POST /api/order-request   { data, orderDetails, orderRequestId? }
 *
 * Saves the delivery details a customer fills in before paying. Each saved
 * request is an order, and it is what "My orders" lists.
 *
 * Originally this ran `new orderRequestModel(...).save()` unconditionally, so
 * every submission inserted a new document. Because the cart kept its "details
 * confirmed" flag only in React state, a refresh wiped it, the customer refilled
 * the form, and another row appeared — one order showing up several times in the
 * admin list.
 *
 * The first fix for that reused the pending request for ANY re-submission, which
 * traded one bug for another: placing a genuinely different order overwrote the
 * previous unpaid one instead of adding to it, so only ever one unpaid order could
 * exist and My orders appeared to lose an order.
 *
 * What actually separates the two cases is whether the basket changed:
 *
 *   same items + quantities -> the customer is correcting delivery details on the
 *                              order they already placed, so update it in place
 *   different items         -> this is a new order, so insert a new row
 *
 * Address typos therefore never duplicate an order, and a second distinct order
 * always shows up as its own entry.
 * ==========================================================================*/

/* A stable fingerprint of what is being bought.
 *
 * orderDetails holds raw cart rows, where productId may be a populated object or
 * a bare id depending on the caller, hence the fallback. Sorting makes the
 * comparison independent of the order the cart happened to send. */
const cartSignature = (orderDetails) =>
  (Array.isArray(orderDetails) ? orderDetails : [])
    .map((item) => {
      const product = item?.productId
      const productId = product && typeof product === "object" ? product?._id : product
      return `${String(productId || "")}:${Number(item?.quantity) || 0}`
    })
    .sort()
    .join("|")

const orderRequestController = async (req, res) => {
  try {
    const currentUser = req.userId;

    const { data, orderDetails, orderRequestId } = req?.body || {}

    if (!data) {
      return res.status(400).json({
        message: "Delivery details are required.",
        success: false,
        error: true,
      })
    }

    const orderRequest = {
      BuyerName: data.name,
      BuyerEmail: data.email,
      userId: currentUser,
      address: data.address,
      orderQty: data.totalQty,
      TotalPrice: data.totalPrice,
      phone_no: data.phone_no,
      BuyerCity: data.city,
      orderDetails: orderDetails
    }

    /* Only the caller's own request is eligible, and only while it is unpaid — a
       paid order is a historical record and must never be rewritten. */
    if (orderRequestId && mongoose.Types.ObjectId.isValid(orderRequestId)) {
      const existing = await orderRequestModel.findOne({
        _id: orderRequestId,
        userId: currentUser,
        paymentStatus: { $ne: "paid" },
      })

      const sameBasket =
        existing && cartSignature(existing.orderDetails) === cartSignature(orderDetails)

      if (sameBasket) {
        /* The paid check is repeated in the write filter, not just the read above,
           so a payment that settles in between cannot be overwritten. */
        const updated = await orderRequestModel.findOneAndUpdate(
          {
            _id: existing._id,
            userId: currentUser,
            paymentStatus: { $ne: "paid" },
          },
          { $set: orderRequest },
          { new: true }
        )

        if (updated) {
          return res.status(200).json({
            message: "Delivery details updated",
            success: true,
            error: false,
            created: false,
            data: updated,
          })
        }
      }
      /* Otherwise fall through to an insert: the basket changed, the id was stale,
         it belonged to someone else, or that request has since been paid for. */
    }

    const order = new orderRequestModel(orderRequest)
    const saveOrderDetails = await order.save()

    res.status(200).json({
      message: "Order placed",
      success: true,
      error: false,
      // Lets the cart tell "order placed" apart from "details corrected"
      created: true,
      data: saveOrderDetails

    })

  } catch (err) {
    res.status(500).json({
      message: err.message || err,
      success: false,
      error: true,
    })

  }

}

export default orderRequestController;
