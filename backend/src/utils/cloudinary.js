import {v2 as cloudinary} from "cloudinary"
import fs from "fs"



const uploadCloudinary = async(localFilePath)=>{
    try {
        if(!localFilePath) return null

        //configration
        cloudinary.config({
        cloud_name : process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,

})
        //upload file on cloudinary
        const respose = await cloudinary.uploader.upload(localFilePath,{
            resource_type:"auto"
        })
        if (fs.existsSync(localFilePath)) {
            fs.unlinkSync(localFilePath);
        }
        return respose;
    } catch (error) {
        console.log("CLOUDINARY ERROR =>", error.message);
        if (localFilePath && fs.existsSync(localFilePath)) {
            fs.unlinkSync(localFilePath);
        }
        return null
    }
}

const deleteFromCloudinary = async(oldFileUrl)=>{
    try {
        if(!oldFileUrl) return null
    
        const publicId = oldFileUrl.split("/").pop().split(".")[0]
    
        const response = await cloudinary.uploader.destroy(publicId)
        return response
    } catch (error) {
        console.log("Error while deleting file from Cloudinary:", error);
        return null;
    }
}

export { uploadCloudinary, deleteFromCloudinary}