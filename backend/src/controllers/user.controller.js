import jwt from 'jsonwebtoken';
import {User} from '../models/user.model.js'
import {ApiError} from "../utils/ApiErrors.js"
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { uploadCloudinary } from "../utils/cloudinary.js";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
};

const generateAccessAndRefreshToken = async (user)=>{
   try {
    console.log("MODEL FILE PATH =>", import.meta.resolve("../models/user.model.js"));
    console.log("AVAILABLE METHODS =>", Object.keys(user.schema.methods));
     const accessToken = user.generateAccessToken();
     const refreshToken = user.generateRefreshToken();
 
     user.refreshToken = refreshToken;
     await user.save({validateBeforeSave: false}); 
 
     return{ accessToken, refreshToken }
    } catch (error) {
        console.error("Token generation error:", error);
        throw new ApiError(500, "Somthing went wrong while generating Access and Referesh Token")
   }
} 

const registerUser = asyncHandler(async(req,res)=>{
    // get user detail from frontend
    // validatino -  no empty
    // check if user allready exists: username / emial
    // check for images, check for avatar
    // upload them to cloudinary, avatar
    // create user object - create entry in db
    // remove password and refresh token field from resonse
    // check for user creation
    // return res

    const { fullName, email, username, password } = req.body;

    if(
        [fullName,email,username,password].some((field)=>field?.trim()==="")
        
    ){
            throw new ApiError(400,"All fields are required")
    }
    const existstedUser = await User.findOne({
        $or: [{ username } , { email }]
    })
    if(existstedUser){
        throw new ApiError(409,"user with email or username allready exists")
    }
     const avatarLocalPath = req.files?.avatar[0]?.path;
   // const coverImageLoaclPath = req.files?.coverImage[0]?.path;

    let coverImageLoaclPath;
    if(req.files && Array.isArray(req.files.coverImage) && req.files.coverImage.length > 0){
        coverImageLoaclPath = req.files.coverImage[0].path;
    }
    if(!avatarLocalPath){
        throw new ApiError(400,"Avatar file is required")
    }

    const avatar = await uploadCloudinary(avatarLocalPath)
    const coverImage = await uploadCloudinary(coverImageLoaclPath)

    if(!avatar){
        throw new ApiError(400,"Avatar file is required")
    }

    const user = await User.create({
        fullName,
        avatar: avatar.url,
        coverImage: coverImage?.url || "",
        email,
        password,
        username: username.toLowerCase()
    })

    const createdUser = await User.findById(user._id).select(
    "-password -refreshToken"
    )

    if(!createdUser){
        throw new ApiError(500,"Somthing went wrong while registering the user")
    }

    return res.status(201).json(
        new ApiResponse(200, createdUser,"User registered Successfully")

    )
})

const loginUser = asyncHandler(async(req,res)=>{
     /* req body => data
       check username or email
       find the user
       cehck the password
       access and refresh token 
       send cookies
       send response login successfully 
    */
   const {email, username, password} = req.body;
   if(!(username || email)){
    throw new ApiError(400,"username and Email is required")
   }
   const conditions = [];
   if (email) conditions.push({ email: email.toLowerCase() });
   if (username) conditions.push({ username: username.toLowerCase() });

   const user = await User.findOne({ $or: conditions });

   if(!user){
    throw new ApiError(404,"user does not exist")
   }

   const isPasswordValid = await user.isPasswordCorrect(password);
   if(!isPasswordValid){
    throw new ApiError(401,"invalid use Cradentials")
   }
   const {accessToken,refreshToken} = await generateAccessAndRefreshToken(user)

   const logiednUser = await User.findOne(user._id).select("-password -refreshToken")

   const option = {
    httpOnly: true,
    secure: true,
   }

   return res
   .status(200)
   .cookie("accessToken",accessToken,option)
   .cookie("refreshToken",refreshToken,option)
   .json(
        new ApiResponse(
            200,
            {user: logiednUser,accessToken,refreshToken},
            "User Login SuccessFully"
        )
   )
   
});

const logoutUser = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(
    req.user._id,
    {
      $unset: { refreshToken: 1 },
    },
    { new: true }
  );

  return res
    .status(200)
    .clearCookie("accessToken", cookieOptions)
    .clearCookie("refreshToken", cookieOptions)
    .json(new ApiResponse(200, {}, "User logged out successfully"));
});

const refreshAccessToken = asyncHandler(async (req, res) => {
  const incomingRefreshToken =
    req.cookies?.refreshToken || req.body?.refreshToken;

  if (!incomingRefreshToken) {
    return res
      .status(401)
      .json({ success: false, message: "Unauthorized request" });
  }

  try {
    const decodedToken = jwt.verify(
      incomingRefreshToken,
      process.env.REFRESH_TOKEN_SECRET
    );

    const user = await User.findById(decodedToken?._id);

    if (!user || incomingRefreshToken !== user?.refreshToken) {
      return res
        .status(401)
        .json({ success: false, message: "Refresh token is expired or used" });
    }

    const { accessToken, refreshToken: newRefreshToken } =
      await generateAccessAndRefreshToken(user);

    return res
      .status(200)
      .cookie("accessToken", accessToken, cookieOptions)
      .cookie("refreshToken", newRefreshToken, cookieOptions)
      .json(
        new ApiResponse(
          200,
          { accessToken, refreshToken: newRefreshToken },
          "Access token refreshed"
        )
      );
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: error?.message || "Invalid refresh token",
    });
  }
});

const getCurrentUser = asyncHandler(async (req, res) => {
  return res
    .status(200)
    .json(new ApiResponse(200, req.user, "Current user fetched successfully"));
});

const changeCurrentPassword = asyncHandler(async(req,res)=>{
    const {oldPassword, newPassword} = req.body

    const user = await User.findById(req.user?._id)
    const isPasswordCorrect = await user.isPasswordCorrect(oldPassword)
    if(!isPasswordCorrect){
        throw new ApiError(400,"Invalid old Password")
    }
    user.password = newPassword
    await user.save({validateBeforeSave:false})

    return res
    .status(200)
    .json.ApiResponse(200,{},"Paassword changed successfully")
});

const updateUserAvatar = asyncHandler(async(req,res)=>{
    const avatarLocalPath = req.file?.path

    if(!avatarLocalPath){
        throw new ApiError(400,"Avatar file is missing")
    }
    const currentUser = await User.findById(req.user?._id)
    const oldAvatarUrl = currentUser?.avatar
 
    const avatar = await uploadCloudinary(avatarLocalPath)
    if(!avatar?.url){
        throw new ApiError(400,"Error while uploading on Avatar")
    }

    const user =  await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set:{
                avatar: avatar.url,
            }
        },
       { new: true},
    ).select("-password")

    if(oldAvatarUrl){
        await deleteFromCloudinary(oldAvatarUrl)
    }

    return res
    .status(200)
    .json(new ApiResponse(200,"Avatar Updated Successfully"))
});

const updateAccoutDetails = asyncHandler(async(req,res)=>{
    const {fullName , email} = req.body

    if (!fullName || !email) {
        throw new ApiError(400,"All fields are required")
    }

    const user = await  User.findByIdAndUpdate(
        req.user?._id,
        {
            $set:{
                fullName,
                email,
            }
        },
        {new: true},
    ).select("-password")
    return res
    .status(200)
    .json(new ApiResponse(200,"Account Details update successfully"))
})

export {
    registerUser,
    loginUser,
    logoutUser,
    refreshAccessToken,
    getCurrentUser,
    changeCurrentPassword,
    updateUserAvatar,
    updateAccoutDetails,
}