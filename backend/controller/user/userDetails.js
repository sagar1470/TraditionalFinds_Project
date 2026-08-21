import userModel from "../../models/userModel.js";

async function userDetailsController(req, res){
    try {
        
        // Without the projection this shipped the bcrypt hash to the browser on
        // every page load, and stored it in the redux user object.
        const user = await userModel.findById(req.userId).select("-password")

        res.status(200).json({
            data : user,
            error: false,
            success : true,
            message: "user details"
        })

       


    } catch (err) {
        res.status(500).json({
            message : err.message || err,
            error: true,
            success : false,
        })
        
    }
}

export default userDetailsController;