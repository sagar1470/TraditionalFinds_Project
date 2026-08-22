import mongoose from "mongoose";

import stripe from '../../config/stripe.js';
import userModel from "../../models/userModel.js";
import orderRequestModel from "../../models/orderRequestModel.js";
import productModel from "../../models/productModel.js";

const paymentController = async (req, res) => {
    try {
        const { cartItems, orderRequestId } = req.body

        if (!Array.isArray(cartItems) || cartItems.length === 0) {
            return res.status(400).json({
                message: "Your cart is empty.",
                success: false,
                error: true,
            })
        }

        const user = await userModel.findOne({ _id: req.userId })

        if (!user) {
            return res.status(404).json({
                message: "Account not found.",
                success: false,
                error: true,
            })
        }

        /* The delivery details the customer submitted before paying. Carrying its
           id through Stripe metadata is what lets fulfilment mark that exact
           request as paid, instead of leaving paid and unpaid orders piled up
           together in the admin "Order requests" list.

           Ownership is verified here rather than trusted, so a caller cannot
           attach somebody else's order request to their own payment. */
        let linkedRequest = null
        if (orderRequestId && mongoose.Types.ObjectId.isValid(orderRequestId)) {
            linkedRequest = await orderRequestModel.findOne({
                _id: orderRequestId,
                userId: req.userId,
            })
        }

        /* "My orders" can now start a checkout for an order that was never paid
           for, which makes it possible to aim this endpoint at an order that has
           since been settled. Charging twice for the same order request must not
           be possible. */
        if (linkedRequest?.paymentStatus === "paid") {
            return res.status(400).json({
                message: "This order has already been paid for.",
                success: false,
                error: true,
            })
        }

        /* Every amount is taken from the product record, never from the request
           body.

           `cartItems` arrives from the browser. The cart page sends back what the
           server gave it, but nothing stops a caller POSTing the same shape with a
           sellingPrice of 1 — and this is the endpoint that decides what Stripe
           charges. Reading the price from the database by id is what makes the
           charge authoritative.

           It also keeps the two callers uniform: the cart sends live populated
           products, while "pay now" on an unpaid order sends the snapshot stored
           on that order. Both reduce to a product id and a quantity. The previous
           mapping read item.productId.productName straight through, so one item
           whose product had been deleted threw a TypeError and surfaced as an
           opaque 500. */
        const requestedItems = cartItems.map((item) => ({
            id: String(item?.productId?._id || item?.productId || ""),
            quantity: Number(item?.quantity) || 1,
        }))

        const validIds = requestedItems
            .map((item) => item.id)
            .filter((id) => mongoose.Types.ObjectId.isValid(id))

        const products = await productModel.find({ _id: { $in: validIds } })
        const productsById = new Map(products.map((product) => [String(product._id), product]))

        const lineItems = []

        for (const { id, quantity } of requestedItems) {
            const product = productsById.get(id)
            const unitPrice = Number(product?.sellingPrice)

            if (!product?.productName || !Number.isFinite(unitPrice) || unitPrice <= 0) {
                return res.status(400).json({
                    message:
                        "One of these items is no longer available, so this order can't be paid for as it stands. Please remove it and try again.",
                    success: false,
                    error: true,
                })
            }

            lineItems.push({
                price_data: {
                    currency: 'usd',
                    product_data: {
                        name: product.productName,
                        // Stripe accepts at most 8 images and rejects non-URLs
                        images: Array.isArray(product.productImage)
                            ? product.productImage.filter(Boolean).slice(0, 8)
                            : [],
                        metadata: {
                            productId: String(product._id || ""),
                        }
                    },
                    // Must be an integer number of paisa; a fractional price would
                    // otherwise be rejected by Stripe.
                    unit_amount: Math.round(unitPrice * 100),
                },
                adjustable_quantity: {
                    enabled: true,
                    minimum: 1,
                },
                quantity,
            })
        }

        const params = {
            submit_type: 'pay',
            mode: 'payment',
            payment_method_types: ['card'],
            billing_address_collection: 'auto',
            shipping_options: [
                {
                    shipping_rate_data: {
                        type: 'fixed_amount',
                        fixed_amount: {
                            amount: 88,
                            currency: 'usd',
                        },
                        display_name: 'Shipping Charge',
                    }
                }
            ],
            metadata: {
                userId: req.userId,
                userName: user.name,
                // Read back by fulfillOrder to settle the matching request.
                // Stripe metadata values must be strings.
                orderRequestId: linkedRequest ? String(linkedRequest._id) : "",
              },
            customer_email: user.email,
            line_items: lineItems,

            /* {CHECKOUT_SESSION_ID} is substituted by Stripe on redirect. The
               success page needs it to confirm the payment against our backend —
               without it that page could only ever display a static message, which
               is why an order never reached payment history. */
            success_url: `${process.env.FRONTEND_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.FRONTEND_URL}/cancel`,

        }

        const session = await stripe.checkout.sessions.create(params)

        /* Stamped now rather than after payment, so an abandoned checkout can
           still be reconciled later, and so fulfilment has a fallback way to find
           the request if metadata is ever missing. */
        if (linkedRequest) {
            await orderRequestModel.updateOne(
                { _id: linkedRequest._id },
                { $set: { stripeSessionId: session.id } }
            )
        }

        res.status(200).json(session)


    } catch (err) {
        res.status(500).json({
            message: err.message || err,
            success: false,
            error: true,
        })

    }

}
export default paymentController;
