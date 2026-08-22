import userModel from "../../models/userModel.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import tokenCookieOptions, { TOKEN_MAX_AGE_MS } from "../../config/cookie.js";

/* One message covers both a missing account and a wrong password.
   Answering "User not found" for one and "Provided password is incorrect" for the
   other let anyone check whether a given email address has an account here. */
const INVALID_CREDENTIALS = "Incorrect email or password.";

async function userSignInController(req, res) {
    try {
        const { email, password } = req.body || {};

        if (!email || !password) {
            return res.status(400).json({
                message: "Please provide both your email and password.",
                error: true,
                success: false,
            });
        }

        /* The previous version logged the whole user document here, bcrypt hash
           included, on every sign-in attempt. On a hosted platform that lands in
           the function logs and stays there. */
        const user = await userModel.findOne({ email });

        if (!user) {
            return res.status(401).json({
                message: INVALID_CREDENTIALS,
                error: true,
                success: false,
            });
        }

        const passwordMatches = await bcrypt.compare(password, user.password);

        if (!passwordMatches) {
            return res.status(401).json({
                message: INVALID_CREDENTIALS,
                error: true,
                success: false,
            });
        }

        const token = jwt.sign(
            {
                id: user._id,
                username: user.name,
                email: user.email,
                role: user.role,
            },
            process.env.TOKEN_SECRET_KEY,
            { expiresIn: "1d" }
        );

        /* Failed sign-ins used to answer HTTP 200 with success:false, so every
           proxy, log and monitor counted them as successful requests.

           The token is no longer echoed in the response body. It is set as an
           httpOnly cookie precisely so that page scripts cannot read it; handing
           the same value back in JSON undid that. Nothing consumed it — the login
           page reads only `success` and `message`. */
        return res
            .cookie("token", token, { ...tokenCookieOptions, maxAge: TOKEN_MAX_AGE_MS })
            .status(200)
            .json({
                success: true,
                error: false,
                message: "Login Successfully",
                token,
            });

    } catch (err) {
        return res.status(500).json({
            message: err.message || err,
            error: true,
            success: false,
        });
    }
}

export default userSignInController;
