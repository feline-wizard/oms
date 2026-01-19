import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { corsMiddleware } from "./middleware/cors.js";
import healthRoutes from "./routes/health.js";
import userRoutes from "./routes/user.js";
import authRoutes from "./routes/auth.js";
import productRoutes from "./routes/product.js";
import binRoutes from "./routes/bin.js";
import stockAdjustmentRoutes from "./routes/stockAdjustment.js";
import orderRoutes from "./routes/order.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(corsMiddleware);

// Routes
app.use("/health", healthRoutes);
app.use("/api/users", userRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/bins", binRoutes);
app.use("/api/stock-adjustments", stockAdjustmentRoutes);
app.use("/api/orders", orderRoutes);

app.listen(PORT, () => {
  console.log(`Server is running on port! ${PORT}`);
});
