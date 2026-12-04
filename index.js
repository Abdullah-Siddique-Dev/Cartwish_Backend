import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import passport from "./config/passport.js";

// Import routes
import userRoutes from "./routes/users.js";
import authRoutes from "./routes/auth.js";
import categoryRoutes from "./routes/category.js";
import productRoutes from "./routes/product.js";
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// ═══════════════════════════════════════════════════════════
// MIDDLEWARE
// ═══════════════════════════════════════════════════════════
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Initialize Passport
app.use(passport.initialize());

// ═══════════════════════════════════════════════════════════
// ROUTES
// ═══════════════════════════════════════════════════════════
app.use("/api/user", userRoutes);
app.use("/auth", authRoutes);  // Google OAuth routes
app.use("/api/category", categoryRoutes);
app.use("/api/products", productRoutes);

// Static file serving for uploads
app.use("/upload/category", express.static("upload/category"));
app.use("/upload/products", express.static("upload/products"));
app.use("/api/products", productRoutes);
app.use("/upload/products", express.static("upload/products"))
// ═══════════════════════════════════════════════════════════
// MONGODB CONNECTION
// ═══════════════════════════════════════════════════════════
async function connectDB() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("✅ MongoDB Connected Successfully!");
    } catch (err) {
        console.error("❌ MongoDB Connection Failed:", err);
        process.exit(1);
    }
}

// ═══════════════════════════════════════════════════════════
// START SERVER
// ═══════════════════════════════════════════════════════════
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    connectDB();
});
