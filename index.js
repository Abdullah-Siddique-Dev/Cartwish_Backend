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
dotenv.config();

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
