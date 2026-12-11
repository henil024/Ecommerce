import { Router } from "express";
import {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  cancelMyOrder
} from "../controllers/order.controller.js";
import { verifyJWT, verifyAdmin } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(verifyJWT);

// User routes
router.route("/checkout").post(createOrder);
router.route("/my-orders").get(getMyOrders);
router.route("/:orderId").get(getOrderById);
router.route("/:orderId/cancel").patch(cancelMyOrder);

// Admin routes
router.route("/admin/all").get(verifyAdmin, getAllOrders);
router.route("/admin/:orderId/status").patch(verifyAdmin, updateOrderStatus);


export default router;