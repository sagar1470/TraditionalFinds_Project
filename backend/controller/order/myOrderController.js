import orderRequestModel from '../../models/orderRequestModel.js'

const myOrderController = async (req, res) =>{
    try {

        const currentUser =  req?.userId

        /* Newest first. The documents came back in natural insertion order, so
           the page had to re-sort them on arrival to show the latest order at the
           top. The client can still re-sort and filter, but the default order is
           correct before any JavaScript runs. */
        const userOrder = await orderRequestModel
            .find({ userId : currentUser })
            .sort({ createdAt : -1 })

        res.status(200).json({
            message: "user's Order successfully fetched",
            success: true,
            error: false,
            data: userOrder,
        })

        

    } catch (err) {
        res.status(500).json({
            message: err.message || err,
            success: false,
            error: true
        })
        
    }

}
export default myOrderController;