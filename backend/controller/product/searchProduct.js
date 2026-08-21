import productModel from "../../models/productModel.js";

/**
 * Escape regex metacharacters so the search term is matched literally.
 *
 * Without this, `new RegExp(query)` throws a SyntaxError on any term containing
 * regex punctuation — searching for "(" or "vase [large]" returned a 500. It
 * also meant a term like "a+" was interpreted as a pattern and matched every
 * product, and left the endpoint open to catastrophic-backtracking input.
 */
const escapeRegex = (value = "") => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const SearchProduct = async (req, res) => {
    try {
        const query = (req.query.q || "").trim()

        // An empty term yields an empty pattern, which matches everything —
        // that's intentional, so /search with no query lists the catalogue.
        const regex = new RegExp(escapeRegex(query), "i")

        const product = await productModel.find({
            "$or": [
                { productName: regex },
                // These two were previously `productDescription` and
                // `productCategory`, which are not fields on productModel, so
                // searching by category or description silently never matched.
                { description: regex },
                { category: regex },
                { sellerName: regex },
                { shopName: regex },
            ]
        })

        res.status(200).json({
            success: true,
            message: "Product fetched successfully",
            data: product,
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

export default SearchProduct;
