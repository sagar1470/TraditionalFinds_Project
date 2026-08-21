import orderProductModel from "../../models/orderProductModel.js"
import userModel from "../../models/userModel.js";

/* GET /api/all-order  (admin panel)
 *
 * This had no try/catch, so a null user — a deleted account still holding a valid
 * token — threw on `user.role` and became an unhandled rejection rather than a
 * response. It also answered 500 for a permission failure, which reads as a
 * server fault; a refused request is a 403.
 */
const allOrderController = async (request, response) => {
    try {
        const user = await userModel.findById(request.userId).select("role")

        if (user?.role !== 'ADMIN') {
            return response.status(403).json({
                message: "Only an admin can view all orders.",
                error: true,
                success: false,
            })
        }

        const AllOrder = await orderProductModel.find().sort({ createdAt: -1 })

        return response.status(200).json({
            data: AllOrder,
            message: "All orders fetched successfully",
            success: true,
            error: false,
        })
    } catch (err) {
        return response.status(500).json({
            message: err.message || err,
            success: false,
            error: true,
        })
    }
}

export default allOrderController
