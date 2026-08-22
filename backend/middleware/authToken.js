// import jwt from "jsonwebtoken";


// async function authToken(req, res, next){
//     try {
//         const token = req.cookies?.token


//         if(!token){
//             return res.status(200).json({
//                 message: "You have to Login first...",
//                 error: true,
//                 success: false,
//             })
//         }

//         jwt.verify(token, process.env.TOKEN_SECRET_KEY, function(err, decoded){

//             if(err){
//                 console.log("error auth", err)
//             }

//             req.userId = decoded?.id

//             next()
//         })

//     } catch (err) {
//         res.status(400).json({
//             message: err.message || err,
//             error: true,
//             success: false,
//             data: [],
//         })
//     }
// }
// export default authToken;

import jwt from "jsonwebtoken";
import { promisify } from "util";

const verifyAsync = promisify(jwt.verify);

async function authToken(req, res, next) {
  try {
    // Prefer Authorization header (works cross-site), fall back to cookie (local dev)
    let token = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.slice(7);
    }
    if (!token) {
      token = req.cookies?.token;
    }

    if (!token) {
      return res.status(401).json({
        message: "You have to login first.",
        error: true,
        success: false,
      });
    }

    const decoded = await verifyAsync(token, process.env.TOKEN_SECRET_KEY);

    if (!decoded?.id) {
      return res.status(403).json({
        message: "Token is invalid.",
        error: true,
        success: false,
      });
    }

    // The decoded payload used to be logged on every authenticated request. It
    // carries the user's id, name, email and role, and on a hosted platform those
    // lines persist in the function logs.
    req.userId = decoded.id;
    next();
  } catch (err) {
    // Message only: the full error object includes the token that failed.
    console.error("Auth error:", err?.message);
    return res.status(403).json({
      message: "Authentication failed.",
      error: true,
      success: false,
    });
  }
}

export default authToken;
