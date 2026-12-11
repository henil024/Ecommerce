import mongoose from "mongoose";
import { Order } from "../models/order.model.js";
import { Cart } from "../models/cart.model.js";
import { Product } from "../models/product.model.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// 1. Place Order (Cart Checkout + Stock Deduction + Clear Cart)
const createOrder = asyncHandler(async (req, res) => {
  const { shippingAddress, paymentMethod = "COD" } = req.body || {};

  if (
    !shippingAddress ||
    ["address", "city", "state", "pincode", "phone"].some(
      (field) =>
        typeof shippingAddress[field] !== "string" ||
        shippingAddress[field].trim() === ""
    )
  ) {
    return res.status(400).json({
      success: false,
      message: "Complete shippingAddress (address, city, state, pincode, phone) is required",
    });
  }

  const cart = await Cart.findOne({ owner: req.user._id }).populate("items.product");

  if (!cart || cart.items.length === 0) {
    return res
      .status(400)
      .json({ success: false, message: "Your cart is empty" });
  }

  let orderPrice = 0;
  const orderItems = [];

  // Step A: Validate stock for every item before deducting
  for (const item of cart.items) {
    const product = item.product;

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "One or more products in your cart no longer exist",
      });
    }

    if (item.quantity > product.stock) {
      return res.status(400).json({
        success: false,
        message: `Insufficient stock for ${product.name}. Available: ${product.stock}`,
      });
    }

    orderPrice += product.price * item.quantity;
    orderItems.push({
      product: product._id,
      name: product.name,
      price: product.price,
      quantity: item.quantity,
    });
  }

  // Step B: Deduct stock from each product
  for (const item of orderItems) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { stock: -item.quantity },
    });
  }

  // Step C: Create the order
  const order = await Order.create({
    customer: req.user._id,
    items: orderItems,
    orderPrice,
    shippingAddress: {
      address: shippingAddress.address.trim(),
      city: shippingAddress.city.trim(),
      state: shippingAddress.state.trim(),
      pincode: shippingAddress.pincode.trim(),
      phone: shippingAddress.phone.trim(),
    },
    paymentMethod,
  });

  // Step D: Clear user's cart
  cart.items = [];
  await cart.save();

  return res
    .status(201)
    .json(new ApiResponse(201, order, "Order placed successfully"));
});

// 2. Get Logged-in User's Orders
const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ customer: req.user._id }).sort({
    createdAt: -1,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, orders, "User orders fetched successfully"));
});

// 3. Get Single Order Details (Customer or Admin)
const getOrderById = asyncHandler(async (req, res) => {
  const { orderId } = req.params;

  if (!mongoose.isValidObjectId(orderId)) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid order ID" });
  }

  const order = await Order.findById(orderId).populate(
    "customer",
    "fullName email"
  );

  if (!order) {
    return res
      .status(404)
      .json({ success: false, message: "Order not found" });
  }

  // Only owner of order or admin can view it
  if (
    order.customer._id.toString() !== req.user._id.toString() &&
    req.user.role !== "admin"
  ) {
    return res
      .status(403)
      .json({ success: false, message: "Not authorized to view this order" });
  }

  return res
    .status(200)
    .json(new ApiResponse(200, order, "Order fetched successfully"));
});

// 4. Get All Orders (Admin only)
const getAllOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find()
    .populate("customer", "fullName email")
    .sort({ createdAt: -1 });

  return res
    .status(200)
    .json(new ApiResponse(200, orders, "All orders fetched successfully"));
});

// 5. Update Order Status (Admin only)
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  const { status } = req.body || {};

  const allowedStatuses = [
    "PENDING",
    "PROCESSING",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED",
  ];

  if (!mongoose.isValidObjectId(orderId)) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid order ID" });
  }

  if (!allowedStatuses.includes(status)) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid order status" });
  }

  const order = await Order.findById(orderId);
  if (!order) {
    return res
      .status(404)
      .json({ success: false, message: "Order not found" });
  }

  // Restore product stock if order is being cancelled for the first time
  if (status === "CANCELLED" && order.status !== "CANCELLED") {
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity },
      });
    }
  }

  order.status = status;
  if (status === "DELIVERED") {
    order.isPaid = true;
  }

  await order.save();

  return res
    .status(200)
    .json(new ApiResponse(200, order, "Order status updated successfully"));
});

const cancelMyOrder = asyncHandler(async (req, res) => {
  const { orderId } = req.params;

  if (!mongoose.isValidObjectId(orderId)) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid order ID" });
  }

  const order = await Order.findById(orderId);
  if (!order) {
    return res
      .status(404)
      .json({ success: false, message: "Order not found" });
  }

  // Check ki order isi user ka hai
  if (order.customer.toString() !== req.user._id.toString()) {
    return res
      .status(403)
      .json({ success: false, message: "Not authorized to cancel this order" });
  }

  // Sirf PENDING ya PROCESSING order hi cancel ho sakta hai
  if (!["PENDING", "PROCESSING"].includes(order.status)) {
    return res.status(400).json({
      success: false,
      message: `Cannot cancel order once it is ${order.status.toLowerCase()}`,
    });
  }

  // Stock wapas restore karo
  for (const item of order.items) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { stock: item.quantity },
    });
  }

  order.status = "CANCELLED";
  await order.save();

  return res
    .status(200)
    .json(new ApiResponse(200, order, "Order cancelled successfully"));
});

export {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  cancelMyOrder
};