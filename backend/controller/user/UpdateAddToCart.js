import addToCart from "../../models/productCart.js"
import { clampQuantity, MAX_PER_ITEM, MIN_PER_ITEM } from "../../helper/cartLimits.js"

/* ============================================================================
 * POST /api/update-add-to-cart   { _id, quantity }
 *
 * Two problems with the previous version:
 *
 * 1. It updated on `{ _id: addToCartProductId }` alone. `currentUser` was read
 *    from the token and then never used, so any signed-in customer could change
 *    the quantity on any other customer's cart row just by knowing its id — a
 *    straightforward IDOR. The owner is now part of the query, so a row belonging
 *    to someone else simply does not match.
 *
 * 2. `...(qty && { quantity: qty })` silently did nothing for 0, and passed
 *    anything else straight through: negatives produced a negative line total that
 *    reduced the order total, and there was no ceiling. Quantity is now clamped to
 *    the same bounds the cart page shows.
 * ==========================================================================*/

const UpdateAddToCart = async (req, res) => {
    try {
        const currentUser = req.userId
        const addToCartProductId = req?.body?._id

        if (!addToCartProductId) {
            return res.status(400).json({
                success: false,
                message: "A cart item id is required.",
                error: true,
            })
        }

        const quantity = clampQuantity(req.body.quantity)

        if (quantity === null) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be a number.",
                error: true,
            })
        }

        const updateCartProduct = await addToCart.updateOne(
            { _id: addToCartProductId, userId: currentUser },
            { $set: { quantity } }
        )

        /* matchedCount rather than modifiedCount: setting the quantity to the value
           it already holds modifies nothing but is still a successful request. The
           old handler reported success even when it had matched no row at all. */
        if (updateCartProduct.matchedCount === 0) {
            return res.status(404).json({
                success: false,
                message: "That item is not in your cart.",
                error: true,
            })
        }

        res.json({
            success: true,
            message: "Quantity updated",
            // Echoed back so the client can correct itself if it optimistically
            // showed a value outside the allowed range
            data: { _id: addToCartProductId, quantity, min: MIN_PER_ITEM, max: MAX_PER_ITEM },
            error: false
        })

    } catch (err) {
        res.status(500).json({
            success: false,
            message: err.message || err,
            error: err.message
        })

    }
}
export default UpdateAddToCart;
