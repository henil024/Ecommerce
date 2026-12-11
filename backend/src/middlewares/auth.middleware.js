import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const verifyJWT= asyncHandler(async (req, res, next) => {
  const token =
    req.cookies?.accessToken ||
    req.header("Authorization")?.replace("Bearer ", "").trim();

  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "Unauthorized: token missing" });
  }

  let decodedToken;
  try {
    decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
  } catch (error) {
    return res
      .status(401)
      .json({ success: false, message: "Invalid or expired access token" });
  }

  const user = await User.findById(decodedToken._id).select(
    "-password -refreshToken"
  );

  if (!user) {
    return res
      .status(401)
      .json({ success: false, message: "Invalid access token" });
  }

  req.user = user;
  next();
});

const verifyAdmin = (req, res, next) => {
  if (req.user?.role !== "admin") {
    return res
      .status(403)
      .json({ success: false, message: "Forbidden: admin access required" });
  }
  next();
};


export { verifyJWT, verifyAdmin };