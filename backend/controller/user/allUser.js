import userModel from "../../models/userModel.js"

/**
 * GET /api/all-user  (admin panel)
 *
 * This had no role check at all. `authToken` only proves somebody is signed in,
 * so any customer could call it and receive every user document — names, email
 * addresses, roles and bcrypt password hashes. The sibling admin endpoints
 * (allOrderController, allOrderRequestController) already checked the role;
 * this one was missed.
 */
async function allUser(req, res){
    try {
        const requester = await userModel.findById(req.userId).select("role")

        if (requester?.role !== 'ADMIN') {
            return res.status(403).json({
                message: "Only an admin can view the user list.",
                error: true,
                success: false,
            })
        }

        // Never ship password hashes to a client, even an admin one.
        const allUser = await userModel
            .find()
            .select("-password")
            .sort({ createdAt: -1 })

        res.status(200).json({
            message: "All user",
            data: allUser,
            success : true,
            error : false,
        })

    } catch (err) {
        res.status(500).json({
            message : err.message || err,
            error: true,
            success : false,
        })
    }
}

export default allUser;
