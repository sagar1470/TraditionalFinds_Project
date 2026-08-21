import userModel from "../../models/userModel.js";
import bcrypt  from "bcryptjs"

async function forgetPasswordController(req, res){
    try {
        const {password, email } = req.body;

        // Validate before querying. The old order looked the user up first, so a
        // missing email meant findOne({email: undefined}) — which matches an
        // arbitrary document rather than nothing.
        if(!email){
            throw new Error("Please provide email");
        }
        if(!password){
            throw new Error("Please provide password");
        }

        const salt = bcrypt.genSaltSync(10);
        const hashPassword = bcrypt.hashSync(password, salt);

        if(!hashPassword){
            throw new Error("Something wrong in generating hashPassword");
        }

        // `new: true` returns the updated document. The old code took the
        // pre-update document and then called .save() on it, which relied on
        // Mongoose treating an unmodified document as a no-op to avoid writing
        // the previous hash straight back over the new one.
        const userData = await userModel.findOneAndUpdate(
            {email},
            {$set: {password: hashPassword}},
            {new: true}
        );

        if (!userData){
            throw new Error("No account found for that email address");
        }

        res.status(201).json({
            // Only safe fields — this used to return the full user document,
            // including the freshly written password hash.
            data : {
                _id : userData._id,
                name : userData.name,
                email : userData.email,
            },
            success : true,
            error : false,
            message: "Password changed Successfully"
        });
        
    } catch (err) {
        
        res.json({
            message : err.message || err,
            error : true,
            success : false,
        })  
    }
}
export default forgetPasswordController;

// import userModel from "../../models/userModel.js";
// import bcrypt from "bcryptjs";

// async function userSignUpController(req, res) {
//     try {
//         const { name, password, email } = req.body;

//         // Basic validations
//         const nameRegex = /^[A-Za-z\s]+$/;
//         const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

//         if (!email) {
//             throw new Error("Please provide email");
//         }
//         if (!emailRegex.test(email)) {
//             throw new Error("Invalid email format");
//         }
//         if (!password) {
//             throw new Error("Please provide password");
//         }
//         if (!name) {
//             throw new Error("Please provide name");
//         }
//         if (!nameRegex.test(name)) {
//             throw new Error("Name must only contain alphabets and spaces");
//         }

//         const user = await userModel.findOne({ email });
//         if (user) {
//             throw new Error("User with the same email already exists");
//         }

//         console.log("req.body", req.body);

//         const salt = bcrypt.genSaltSync(10);
//         const hashPassword = bcrypt.hashSync(password, salt);

//         if (!hashPassword) {
//             throw new Error("Something went wrong in generating hashPassword");
//         }

//         const payload = {
//             ...req.body,
//             role: "GENERAL",
//             password: hashPassword
//         };

//         const userData = new userModel(payload);
//         const saveUser = await userData.save();

//         res.status(201).json({
//             data: saveUser,
//             success: true,
//             error: false,
//             message: "User created Successfully"
//         });

//     } catch (err) {
//         res.json({
//             message: err.message || err,
//             error: true,
//             success: false,
//         });
//     }
// }

// export default userSignUpController;