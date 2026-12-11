import { Router } from "express";
import {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
} from "../controllers/product.controller.js";
import { upload } from "../middlewares/multer.middleware.js";
import { verifyJWT, verifyAdmin } from "../middlewares/auth.middleware.js";

const router = Router();

// Public routes
router.route("/").get(getAllProducts);
router.route("/:productId").get(getProductById);

// Admin-only routes
router.route("/").post(
  verifyJWT,
  verifyAdmin,
  upload.fields([
    { name: "mainImage", maxCount: 1 },
    { name: "subImages", maxCount: 4 },
  ]),
  createProduct
);

router
  .route("/:productId")
  .patch(
    verifyJWT,
    verifyAdmin,
    upload.fields([{ name: "mainImage", maxCount: 1 }]),
    updateProduct
  )
  .delete(verifyJWT, verifyAdmin, deleteProduct);

export default router;