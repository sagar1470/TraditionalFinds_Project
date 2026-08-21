import tokenCookieOptions from "../../config/cookie.js";

async function userLogout(req, res){
    try {
        /* The attributes have to match the ones the cookie was set with, or the
           browser treats it as a different cookie and leaves the original in
           place — so this shares one options object with the sign-in controller.
           Passing none at all, as before, happened to work same-site but would
           not have cleared a `SameSite=None; Secure` cookie in production. */
        res.clearCookie("token", tokenCookieOptions);

        res.status(200).json({
            data : [],
            error: false,
            success : true,
            message: "user is logged out Successfully"
        })
    } catch (err) {
        res.status(500).json({
            message: err.message || err,
            error: true,
            success: false,
        }) 
    }
}

export default userLogout;
