import addToCart from "../../models/productCart.js"

/* ============================================================================
 * POST /api/clear-cart   (requires auth)
 *
 * Empties the calling customer's cart. Backs the "Clear cart" control, which
 * otherwise needed one delete request per row — slow on a large cart, and it can
 * fail halfway and leave the cart in a partial state.
 *
 * The filter is the authenticated user's own id and nothing from the request body,
 * so there is no way to phrase a call that empties somebody else's cart.
 * ==========================================================================*/

const clearCartController = async (req, res) => {
    try {
        const currentUser = req.userId

        const result = await addToCart.deleteMany({ userId: currentUser })

        res.json({
            success: true,
            message:
                result.deletedCount > 0
                    ? `Removed ${result.deletedCount} ${result.deletedCount === 1 ? "item" : "items"} from your cart`
                    : "Your cart is already empty",
            data: { deletedCount: result.deletedCount },
            error: false,
        })
    } catch (err) {
        res.status(500).json({
            success: false,
            message: err.message || err,
            error: true,
        })
    }
}

export default clearCartController;
