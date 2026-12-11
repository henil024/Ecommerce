import { Router } from "express";
import {
  getUserCart,
  addItemOrUpdateQuantity,
  removeItemFromCart,
  clearCart,
} from "../controllers/cart.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

// All cart routes require login
router.use(verifyJWT);

router.route("/").get(getUserCart);
router.route("/clear").delete(clearCart);
router
  .route("/item/:productId")
  .post(addItemOrUpdateQuantity)
  .delete(removeItemFromCart);

export default router;