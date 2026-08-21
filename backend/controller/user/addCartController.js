import mongoose from "mongoose"

import addToCart from "../../models/productCart.js"
import productModel from "../../models/productModel.js"
import { clampQuantity } from "../../helper/cartLimits.js"

/* ============================================================================
 * POST /api/add-to-cart   { productId, quantity? }
 *
 * The duplicate check here used to be `addToCart.findOne({ productId })` with no
 * userId, which asked "is this product in ANYONE's cart?". As soon as one customer
 * added an item, every other customer got "Already Exits in cart" and was blocked
 * from adding it — a bug that only shows up once the site has more than one user,
 * which is why it can sit unnoticed in development.
 *
 * A `quantity` is accepted now so the cart page can restore an item at its previous
 * quantity when undoing a removal.
 * ==========================================================================*/

const addCartController = async (req, res) => {
    try {
        const { productId, quantity } = req?.body || {}
        const currentUser = req?.userId

        if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({
                message: "A valid product id is required.",
                success: false,
                error: true,
            })
        }

        // Guards against rows that populate to null later and render as blank
        // "undefined" entries in the cart
        const productExists = await productModel.exists({ _id: productId })

        if (!productExists) {
            return res.status(404).json({
                message: "That product is no longer available.",
                success: false,
                error: true,
            })
        }

        const requestedQuantity = quantity === undefined ? 1 : clampQuantity(quantity)

        if (requestedQuantity === null) {
            return res.status(400).json({
                message: "Quantity must be a number.",
                success: false,
                error: true,
            })
        }

        // Scoped to this customer's own cart — see the note above
        const existingItem = await addToCart.findOne({ productId, userId: currentUser })

        if (existingItem) {
            return res.json({
                message: "Already in your cart",
                success: false,
                error: true,
            })
        }

        const payload = {
            productId: productId,
            quantity: requestedQuantity,
            userId: currentUser,
        }

        const addProduct = new addToCart(payload)
        const savedProduct = await addProduct.save()

        res.json({
            data: savedProduct,
            message: "Product added to cart",
            success: true,
            error: false,

        })

    } catch (err) {
        res.status(500).json({
            message: err.message || err,
            error: true,
            success: false,
        })

    }
}
export default addCartController
