// const jwt = require("jsonwebtoken");
// const BlacklistTokenModel=require("../models/blacklistToken.model")

// const authMiddleware = (role) => { //ye role mai value aari hai todo routes ke line 7 se 
//    // is role ka mtlb hai allowed role in particular routes
//     return async(req, res, next) => {
//         console.log("Passed through auth middleware");

//         let token; // ✅ Declare it here first

//         if (req.headers && req.headers.authorization) {
//             // Authorization header exists
//             const authHeader = req.headers.authorization; // e.g. "Bearer abc123"
//             const parts = authHeader.split(" ");
//             //check whether same token is not blacklisted
          
//             if (parts.length === 2 && parts[0] === "Bearer") {
//                 token = parts[1]; // ✅ Token extracted
//                 console.log("Token:", token);

//                   let blacklistTokenCheck=await BlacklistTokenModel.exists({token});
//             //exits will give you document or null
//             console.log(blacklistTokenCheck)
//             if(blacklistTokenCheck){
//                 res.status(405).json({message:"Wrong token,pls login"})
//                 return
//             }
//             } else {
//                 // ❌ Malformed format
//                 console.log(authHeader)
//                 return res.status(401).json({ message: "Invalid token format", });
//             }

//         } else {
//             // ❌ Header missing

//             return res.status(401).json({
//                 message: "Authorization header missing"
//             });
//         }

//         if (token) {
//             const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY)
//             console.log(decoded) //yaha se userId role and iat milega 
//                 //if decoded working find, then we verified the token
//             if (decoded) { //RBAC
//                 //attach the decypted data to the req
//                 if (role.includes(decoded.role)) {
//                     console.log(decoded.role)
//                     req.userId = decoded.userId;
//                     next() //✅ Token exists, move ahead

//                 } else {
//                     //role not matching student admin wgr wgr
//                     res.status(401).json({ msg: "unauthorised" })

//                 }
//             } else {
//                 res.status(403).json({ msg: "login failed pls login again" });
//             }

//         } else {
//             res.status(400).json({ msg: "Unauthorized....." });
//         }
//     }
// };

// module.exports = authMiddleware;
const jwt = require("jsonwebtoken");
const BlacklistTokenModel = require("../models/blacklistToken.model");
require("dotenv").config();

const authMiddleware = (allowedRoles = []) => {
    return async (req, res, next) => {
        try {
            let token;

            // ✅ Check if authorization header is present
            if (req.headers && req.headers.authorization) {
                const parts = req.headers.authorization.split(" ");

                if (parts.length === 2 && parts[0] === "Bearer") {
                    token = parts[1];

                    // ✅ Check if token is blacklisted
                    const isBlacklisted = await BlacklistTokenModel.exists({ token });
                    if (isBlacklisted) {
                        return res.status(403).json({ message: "Token is blacklisted. Please login again." });
                    }

                    // ✅ Verify token
                    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);

                    // ✅ Attach user info to request
                    req.userId = decoded.userId;
                    req.role = decoded.role;

                    // ✅ Check role-based access
                    if (allowedRoles.length > 0 && !allowedRoles.includes(req.role)) {
                        return res.status(403).json({ message: "You are not authorized for this route." });
                    }

                    next();
                } else {
                    return res.status(401).json({ message: "Invalid token format. Use 'Bearer <token>'." });
                }
            } else {
                return res.status(401).json({ message: "Authorization header missing." });
            }
        } catch (err) {
            console.log("Auth error:", err.message);
            return res.status(401).json({ message: "Authentication failed." });
        }
    };
};

module.exports = authMiddleware;
