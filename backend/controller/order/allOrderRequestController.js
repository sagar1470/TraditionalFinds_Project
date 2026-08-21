import orderRequestModel from '../../models/orderRequestModel.js'
import userModel from '../../models/userModel.js'

const allOrderRequestController = async (req, res) =>{
    try {

        const currentUser =  req?.userId

        // Null-safe, and a refused request is a 403 rather than a 500 — a deleted
        // account still holding a valid token used to throw on `user.role`.
        const user = await userModel.findById(currentUser).select("role")

        if (user?.role !== 'ADMIN' && user?.role !== 'SELLER') {
            return res.status(403).json({
                message: 'Only an admin or seller can view order requests.',
                error: true,
                success: false,
            })
        }


        /* Only orders that have NOT been paid for. Once payment settles, the order
           belongs on the Transactions page and in the customer's payment history —
           keeping it here too made this list a mix of work still to be chased and
           work already completed.

           $ne: "paid" rather than "pending" so requests created before the
           paymentStatus field existed still show up rather than vanishing from
           the admin view. */
        const AllUserOrder = await orderRequestModel
            .find({ paymentStatus: { $ne: 'paid' } })
            .sort({ createdAt: -1 }) 

        res.status(200).json({
            message: "All User's Order successfully fetched",
            success: true,
            error: false,
            data: AllUserOrder,
        })

        

    } catch (err) {
        res.status(500).json({
            message: err.message || err,
            success: false,
            error: true
        })
        
    }

}
export default allOrderRequestController;