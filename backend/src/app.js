import express from 'express'
import cors from 'cors';
import cookieParser from 'cookie-parser';
import {ApiResponse} from './utils/ApiResponse.js'

const app = express()

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json({limit: "16kb"}))
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(express.static("public"));
app.use(cookieParser());

import userRouter from "./routes/user.route.js"

app.use("/api/v1/users",userRouter)

import categoryRouter from "./routes/category.route.js";

app.use("/api/v1/categories", categoryRouter);

import productRouter from "./routes/product.route.js";

app.use("/api/v1/products", productRouter);

import cartRouter from "./routes/cart.route.js";

app.use("/api/v1/cart", cartRouter);

import orderRouter from "./routes/order.route.js";

app.use("/api/v1/orders", orderRouter);

app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: err.message || "Internal Server Error",
    errors: err.errors || [],
  });
});

export {app};