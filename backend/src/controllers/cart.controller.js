import mongoose from "mongoose";
import { Cart } from "../models/cart.model.js";
import { Product } from "../models/product.model.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// Helper: Cart fetch karke subtotal calculate karna
const getCalculatedCart = async (userId) => {
  let cart = await Cart.findOne({ owner: userId }).populate({
    path: "items.product",
    select: "name price mainImage stock",
  });

  if (!cart) {
    cart = await Cart.create({ owner: userId, items: [] });
  }

  let cartTotal = 0;
  for (const item of cart.items) {
    if (item.product) {
      cartTotal += item.product.price * item.quantity;
    }
  }

  return {
    _id: cart._id,
    owner: cart.owner,
    items: cart.items,
    cartTotal,
  };
};

// 1. Get User Cart
const getUserCart = asyncHandler(async (req, res) => {
  const cartData = await getCalculatedCart(req.user._id);
  return res
    .status(200)
    .json(new ApiResponse(200, cartData, "Cart fetched successfully"));
});

// 2. Add or Update Item Quantity in Cart
const addItemOrUpdateQuantity = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { quantity = 1 } = req.body || {};

  if (!mongoose.isValidObjectId(productId)) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid product ID" });
  }

  const qty = Number(quantity);
  if (isNaN(qty) || qty < 1) {
    return res
      .status(400)
      .json({ success: false, message: "Quantity must be at least 1" });
  }

  const product = await Product.findById(productId);
  if (!product) {
    return res
      .status(404)
      .json({ success: false, message: "Product not found" });
  }

  if (qty > product.stock) {
    return res.status(400).json({
      success: false,
      message: `Only ${product.stock} items left in stock`,
    });
  }

  let cart = await Cart.findOne({ owner: req.user._id });
  if (!cart) {
    cart = await Cart.create({ owner: req.user._id, items: [] });
  }

  const existingItemIndex = cart.items.findIndex(
    (item) => item.product.toString() === productId
  );

  if (existingItemIndex > -1) {
    cart.items[existingItemIndex].quantity = qty;
  } else {
    cart.items.push({ product: productId, quantity: qty });
  }

  await cart.save();

  const updatedCart = await getCalculatedCart(req.user._id);
  return res
    .status(200)
    .json(new ApiResponse(200, updatedCart, "Cart updated successfully"));
});

// 3. Remove Single Item from Cart
const removeItemFromCart = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  if (!mongoose.isValidObjectId(productId)) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid product ID" });
  }

  const cart = await Cart.findOneAndUpdate(
    { owner: req.user._id },
    { $pull: { items: { product: productId } } },
    { new: true }
  );

  if (!cart) {
    return res
      .status(404)
      .json({ success: false, message: "Cart not found" });
  }

  const updatedCart = await getCalculatedCart(req.user._id);
  return res
    .status(200)
    .json(
      new ApiResponse(200, updatedCart, "Item removed from cart successfully")
    );
});

// 4. Clear Full Cart
const clearCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate(
    { owner: req.user._id },
    { $set: { items: [] } },
    { new: true }
  );

  return res
    .status(200)
    .json(
      new ApiResponse(200, { items: [], cartTotal: 0 }, "Cart cleared successfully")
    );
});

export {
  getUserCart,
  addItemOrUpdateQuantity,
  removeItemFromCart,
  clearCart,
};