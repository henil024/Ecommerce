import { Router } from "express";
import {
  createCategory,
  getAllCategories,
  updateCategory,
  deleteCategory,
} from "../controllers/category.controller.js";
import { verifyJWT, verifyAdmin } from "../middlewares/auth.middleware.js";

const router = Router();

// Public route
router.route("/").get(getAllCategories);

// Admin-only routes
router.route("/").post(verifyJWT, verifyAdmin, createCategory);
router
  .route("/:categoryId")
  .patch(verifyJWT, verifyAdmin, updateCategory)
  .delete(verifyJWT, verifyAdmin, deleteCategory);

export default router;