import addToCart from "../../models/productCart.js"

/* ============================================================================
 * POST /api/delete-add-to-cart-product   { _id }
 *
 * As with the update handler, `currentUserId` was read from the token and then
 * left unused: `deleteOne({ _id })` let any signed-in customer delete any other
 * customer's cart row. The owner is now part of the query.
 *
 * It also reported success unconditionally, so a request that deleted nothing
 * still told the client the item was gone — and the client then removed it from
 * the list, leaving the page disagreeing with the database until the next reload.
 * ==========================================================================*/

const deleteAddToCartProduct = async (req, res) => {
    try {
        const currentUserId = req.userId
        const addToCartProductId = req.body._id

        if (!addToCartProductId) {
            return res.status(400).json({
                success: false,
                message: "A cart item id is required.",
                error: true,
            })
        }

        const deleteProduct = await addToCart.deleteOne({
            _id: addToCartProductId,
            userId: currentUserId,
        })

        if (deleteProduct.deletedCount === 0) {
            return res.status(404).json({
                success: false,
                message: "That item is not in your cart.",
                error: true,
            })
        }

        res.json({
            success: true,
            message: "Item removed from your cart",
            data: deleteProduct,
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
export default deleteAddToCartProduct;
