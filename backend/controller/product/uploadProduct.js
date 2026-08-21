import uploadProductPermission from "../../helper/permission.js";
import productModel from "../../models/productModel.js";

async function UploadProductController(req, res) {
    try {
        const sessionUserId = req?.userId;

        // `await` is what makes this a guard rather than decoration: the helper is
        // async, so the un-awaited Promise was always truthy and the check never
        // rejected anyone. Request bodies and ids are no longer logged either —
        // on a hosted platform those persist in the function logs.
        const allowed = await uploadProductPermission(sessionUserId)

        if (!allowed) {
            return res.status(403).json({
                message: "Only an admin can add products.",
                error: true,
                success: false,
            })
        }

        const uploadProduct = new productModel(req.body)
        const saveProduct = await uploadProduct.save();

        res.status(201).json({
            message: "Product upload successfully",
            error : false,
            success : true,
            data : saveProduct
        })

    } catch (err) {
        res.status(400).json({
            message : err.message || err,
            error : true,
            success : false,
        })
    }
}

export default UploadProductController;