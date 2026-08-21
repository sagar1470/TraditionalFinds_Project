import uploadProductPermission from "../../helper/permission.js"
import productModel from "../../models/productModel.js"

async function updateProductController(req, res){
    try {
        // See uploadProduct.js: the helper is async, so without `await` this guard
        // was always satisfied and any signed-in user could edit any product.
        const allowed = await uploadProductPermission(req.userId)

        if (!allowed) {
            return res.status(403).json({
                message: "Only an admin can edit products.",
                error: true,
                success: false,
            })
        }

        const { _id, ...resBody } = req.body

        // `new: true` so the response carries the saved values rather than the
        // pre-update document.
        const updateProduct  = await productModel.findByIdAndUpdate(_id, resBody, { new: true })

        res.status(201).json({
            message : "Product Update Successfully",
            success : true,
            error: false,
            data : updateProduct
        })

        
    } catch (err) {
        res.status(400).json({
            message : err.message || err,
            error : true,
            success : false
        })
        
    }
}

export default updateProductController
