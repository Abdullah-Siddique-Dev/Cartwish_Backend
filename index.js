import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import passport from "./config/passport.js";
import winston from "winston";
import "winston-mongodb";


// Import routes
import userRoutes from "./routes/users.js";
import authRoutes from "./routes/auth.js";
import categoryRoutes from "./routes/category.js";
import productRoutes from "./routes/product.js";
import cartRoutes from "./routes/cart.js";
import orderRoutes from "./routes/order.js";
import {paypal, getAccessToken} from "../config/paypal.js" 
dotenv.config();


import axios from "axios";
// ═══════════════════════════════════════════════════════════
// WINSTON LOGGER SETUP
// ═══════════════════════════════════════════════════════════
const logger = winston.createLogger({
    level: "info",
    format: winston.format.combine(
        winston.format.timestamp(), 
        winston.format.json()
    ),
    transports: [
        new winston.transports.Console(), 
        new winston.transports.File({
            filename: "logs/errors.log",
            level: "error"
        }),
        new winston.transports.File({
            filename: "logs/combined.log"
        }),
        new winston.transports.MongoDB({
            db: process.env.MONGO_URI,
            options: { useUnifiedTopology: true },
            collection: 'logs',
            level: 'error'
        })
    ]
});

// ═══════════════════════════════════════════════════════════
// GLOBAL ERROR HANDLERS
// ═══════════════════════════════════════════════════════════
// Handle Uncaught Exceptions (Synchronous errors)
process.on("uncaughtRejection", (err) => {
    logger.error("💥 UNhandled Promise Rejection...", {
        error: err.message,
        stack: err.stack
    });
    console.error("💥 UNCAUGHT EXCEPTION! Shutting down...");
    console.error(err);
    process.exit(1); // Exit with failure
});


const rejectedPromise= new Promise 
// Handle Unhandled Promise Rejections (Async errors)
process.on("unhandledRejection", (reason, promise) => {
    logger.error("💥 UNHANDLED REJECTION! Shutting down...", {
        reason: reason,
        promise: promise
    });
    console.error("💥 UNHANDLED REJECTION! Shutting down...");
    console.error("Reason:", reason);
    process.exit(1); // Exit with failure
});

const app = express();
const PORT = process.env.PORT || 3000;
    process.exit(1);

throw new Error("Something Fails in the Node Application!");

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
app.use(cors());
app.use("/api/user", userRoutes);
app.use("/auth", authRoutes);  // Google OAuth routes
app.use("/api/category", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/order", orderRoutes);

// Test routes for error handling (REMOVE IN PRODUCTION)
app.get("/test/sync-error", (req, res) => {
    throw new Error("Test: Synchronous Error"); // Will be caught by error middleware
});

app.get("/test/async-error", async (req, res) => {
    throw new Error("Test: Async Error"); // Will be caught by error middleware
});

app.get("/test/uncaught-exception", (req, res) => {
    setTimeout(() => {
        throw new Error("Test: Uncaught Exception"); // Will trigger uncaughtException handler
    }, 100);
    res.send("Uncaught exception will occur in 100ms");
});

app.get("/test/unhandled-rejection", (req, res) => {
    Promise.reject(new Error("Test: Unhandled Rejection")); // Will trigger unhandledRejection handler
    res.send("Unhandled rejection triggered");
});


// Static file serving for uploads
app.use("/upload/category", express.static("upload/category"));
app.use("/upload/products", express.static("upload/products"));
app.use("/api/cart", cartRoutes);
// ═══════════════════════════════════════════════════════════
// MONGODB CONNECTION
// ═══════════════════════════════════════════════════════════
async function connectDB() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        logger.info("✅ MongoDB Connected Successfully!");
        console.log("✅ MongoDB Connected Successfully!");
    } catch (err) {
        logger.error("❌ MongoDB Connection Failed:", err);
        console.error("❌ MongoDB Connection Failed:", err);
        process.exit(1);
    }
}

app.use((error, req, res, next)=>{
    console.log("Error Middleware is Running");

    logger.error(error.message, {
        method: req.method,
        path: req.originalUrl,
        stack: error.stack
    });
    
    return res.status(500).json({
        message: "Internal Server Error!"
    });
});

// ═══════════════════════════════════════════════════════════
// START SERVER
// ═══════════════════════════════════════════════════════════
app.listen(PORT, () => {
    logger.info(`🚀 Server running on http://localhost:${PORT}`);
    connectDB();
});
