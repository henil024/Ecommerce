import mongoose from "mongoose";
import { Category } from "../models/category.model.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const createCategory = asyncHandler(async (req, res) => {
  const { name, description } = req.body || {};

  if (!name || typeof name !== "string" || name.trim() === "") {
    return res
      .status(400)
      .json({ success: false, message: "Category name is required" });
  }

  const normalizedName = name.toLowerCase().trim();

  const existingCategory = await Category.findOne({ name: normalizedName });
  if (existingCategory) {
    return res
      .status(409)
      .json({ success: false, message: "Category already exists" });
  }

  const category = await Category.create({
    name: normalizedName,
    description: description?.trim() || "",
    createdBy: req.user._id,
  });

  return res
    .status(201)
    .json(new ApiResponse(201, category, "Category created successfully"));
});

const getAllCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find().sort({ createdAt: -1 });
  return res
    .status(200)
    .json(new ApiResponse(200, categories, "Categories fetched successfully"));
});

const updateCategory = asyncHandler(async (req, res) => {
  const { categoryId } = req.params;
  const { name, description } = req.body || {};

  if (!mongoose.isValidObjectId(categoryId)) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid category ID" });
  }

  const updateFields = {};
  if (name && name.trim() !== "") updateFields.name = name.toLowerCase().trim();
  if (description !== undefined) updateFields.description = description.trim();

  const updatedCategory = await Category.findByIdAndUpdate(
    categoryId,
    { $set: updateFields },
    { new: true, runValidators: true }
  );

  if (!updatedCategory) {
    return res
      .status(404)
      .json({ success: false, message: "Category not found" });
  }

  return res
    .status(200)
    .json(
      new ApiResponse(200, updatedCategory, "Category updated successfully")
    );
});

const deleteCategory = asyncHandler(async (req, res) => {
  const { categoryId } = req.params;

  if (!mongoose.isValidObjectId(categoryId)) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid category ID" });
  }

  const deletedCategory = await Category.findByIdAndDelete(categoryId);

  if (!deletedCategory) {
    return res
      .status(404)
      .json({ success: false, message: "Category not found" });
  }

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Category deleted successfully"));
});

export {
  createCategory,
  getAllCategories,
  updateCategory,
  deleteCategory,
};