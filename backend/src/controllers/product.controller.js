import mongoose from "mongoose";
import { Product } from "../models/product.model.js";
import { Category } from "../models/category.model.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  uploadCloudinary,
  deleteFromCloudinary,
} from "../utils/cloudinary.js";

// 1. Create Product (Admin only)
const createProduct = asyncHandler(async (req, res) => {
  const { name, description, price, stock, category } = req.body || {};

  if (
    [name, description, category].some(
      (field) => typeof field !== "string" || field.trim() === ""
    ) ||
    price === undefined ||
    stock === undefined
  ) {
    return res
      .status(400)
      .json({ success: false, message: "All required fields must be provided" });
  }

  if (!mongoose.isValidObjectId(category)) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid category ID" });
  }

  const categoryExists = await Category.findById(category);
  if (!categoryExists) {
    return res
      .status(404)
      .json({ success: false, message: "Category not found" });
  }

  const mainImageLocalPath = req.files?.mainImage?.[0]?.path;
  if (!mainImageLocalPath) {
    return res
      .status(400)
      .json({ success: false, message: "Main product image is required" });
  }

  const uploadedMainImage = await uploadCloudinary(mainImageLocalPath);
  if (!uploadedMainImage?.url) {
    return res
      .status(500)
      .json({ success: false, message: "Main image upload failed" });
  }

  const subImagesFiles = req.files?.subImages || [];
  const subImagesUrls = [];

  for (const file of subImagesFiles) {
    const uploadedSub = await uploadCloudinary(file.path);
    if (uploadedSub?.url) {
      subImagesUrls.push(uploadedSub.secure_url || uploadedSub.url);
    }
  }

  const product = await Product.create({
    name: name.trim(),
    description: description.trim(),
    price: Number(price),
    stock: Number(stock),
    category,
    mainImage: uploadedMainImage.secure_url || uploadedMainImage.url,
    subImages: subImagesUrls,
    owner: req.user._id,
  });

  return res
    .status(201)
    .json(new ApiResponse(201, product, "Product created successfully"));
});

// 2. Get All Products (Search + Category/Price Filter + Pagination)
const getAllProducts = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    search = "",
    category,
    minPrice,
    maxPrice,
    sortBy = "createdAt",
    sortType = "desc",
  } = req.query;

  const filter = {};

  if (search.trim()) {
    filter.$or = [
      { name: { $regex: search.trim(), $options: "i" } },
      { description: { $regex: search.trim(), $options: "i" } },
    ];
  }

  if (category && mongoose.isValidObjectId(category)) {
    filter.category = category;
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = Number(minPrice);
    if (maxPrice !== undefined) filter.price.$lte = Number(maxPrice);
  }

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.max(1, Number(limit));
  const skip = (pageNum - 1) * limitNum;

  const sortOrder = sortType === "asc" ? 1 : -1;

  const [products, totalProducts] = await Promise.all([
    Product.find(filter)
      .populate("category", "name")
      .sort({ [sortBy]: sortOrder })
      .skip(skip)
      .limit(limitNum),
    Product.countDocuments(filter),
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        products,
        pagination: {
          totalProducts,
          currentPage: pageNum,
          totalPages: Math.ceil(totalProducts / limitNum),
          limit: limitNum,
        },
      },
      "Products fetched successfully"
    )
  );
});

// 3. Get Single Product By ID
const getProductById = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  if (!mongoose.isValidObjectId(productId)) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid product ID" });
  }

  const product = await Product.findById(productId)
    .populate("category", "name description")
    .populate("owner", "fullName email");

  if (!product) {
    return res
      .status(404)
      .json({ success: false, message: "Product not found" });
  }

  return res
    .status(200)
    .json(new ApiResponse(200, product, "Product fetched successfully"));
});

// 4. Update Product (Admin only)
const updateProduct = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { name, description, price, stock, category } = req.body || {};

  if (!mongoose.isValidObjectId(productId)) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid product ID" });
  }

  const product = await Product.findById(productId);
  if (!product) {
    return res
      .status(404)
      .json({ success: false, message: "Product not found" });
  }

  if (name && name.trim()) product.name = name.trim();
  if (description && description.trim()) product.description = description.trim();
  if (price !== undefined) product.price = Number(price);
  if (stock !== undefined) product.stock = Number(stock);

  if (category) {
    if (!mongoose.isValidObjectId(category)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid category ID" });
    }
    product.category = category;
  }

  const mainImageLocalPath = req.files?.mainImage?.[0]?.path;
  if (mainImageLocalPath) {
    const uploadedMain = await uploadCloudinary(mainImageLocalPath);
    if (uploadedMain?.url) {
      await deleteFromCloudinary(product.mainImage);
      product.mainImage = uploadedMain.secure_url || uploadedMain.url;
    }
  }

  await product.save();

  return res
    .status(200)
    .json(new ApiResponse(200, product, "Product updated successfully"));
});

// 5. Delete Product (Admin only)
const deleteProduct = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  if (!mongoose.isValidObjectId(productId)) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid product ID" });
  }

  const product = await Product.findByIdAndDelete(productId);
  if (!product) {
    return res
      .status(404)
      .json({ success: false, message: "Product not found" });
  }

  await deleteFromCloudinary(product.mainImage);
  for (const imgUrl of product.subImages) {
    await deleteFromCloudinary(imgUrl);
  }

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Product deleted successfully"));
});

export {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
};