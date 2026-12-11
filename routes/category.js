/**
 * =====================================================
 * CATEGORY ROUTES - Product Category Management
 * =====================================================
 * This module handles:
 * 1. Create new product categories with images
 * 2. Read all categories
 * 3. Read single category by ID
 * 4. Image upload and validation for categories
 * =====================================================
 */

// ==================== DEPENDENCIES ====================
import express from "express";
import Category from "../models/category.js";
import Joi from "joi";
import { isAuthenticated, isAdmin } from "../middleware/auth.js";
import multer from "multer";

// ==================== MULTER CONFIGURATION ====================
// Configure storage for category images
const storage = multer.diskStorage({
    // Set destination folder for uploads
    destination: (req, file, cb) => {
        cb(null, 'upload/category');
    },

    // Generate unique filename with timestamp
    filename: (req, file, cb) => {
        const timeStamp = Date.now();
        const originalName = file.originalname
            .replace(/\s+/g, '-')                     // Replace spaces with hyphens
            .replace(/[^a-zA-Z0-9.-]/g, "");         // Remove special characters
        cb(null, `${timeStamp}-${originalName}`);
    }
});

// File type validation filter
const fileFilter = (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);  // Accept file
    } else {
        cb(new Error("Invalid file type. Only JPEG, PNG and GIF are allowed"), false);
    }
};

// Initialize multer with configuration
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 2 * 1024 * 1024  // 2MB max file size
    }
});

// ==================== VALIDATION SCHEMAS ====================
// Joi schema for category validation
const categorySchema = Joi.object({
    name: Joi.string().min(3).required()
});

// ==================== ROUTER SETUP ====================
const router = express.Router();


// ========================================================
//              CREATE CATEGORY ROUTE
// ========================================================

/**
 * @route   POST /api/categories
 * @desc    Create a new product category with image
 * @access  Private (Admin only)
 * @body    {name: string}
 * @file    image - Category image (JPEG, PNG, or GIF, max 2MB)
 * @returns {Object} Success message and created category
 */
router.post("/", isAuthenticated, isAdmin, upload.single('image'), async (req, res) => {
    try {
        // Step 1: Validate request body against schema
        const { error } = categorySchema.validate(req.body);
        if (error) {
            return res.status(400).json({
                message: error.details[0].message
            });
        }

        // Step 2: Extract category name
        const { name } = req.body;

        // Step 3: Validate that image was uploaded
        if (!req.file) {
            return res.status(400).json({
                message: "Image file is required"
            });
        }

        // Step 4: Check if category already exists
        const existingCategory = await Category.findOne({ name });
        if (existingCategory) {
            return res.status(400).json({
                message: "Category already exists"
            });
        }

        // Step 5: Create new category with file path
        const newCategory = new Category({
            name,
            image: `/upload/category/${req.file.filename}`
        });

        // Step 6: Save category to database
        await newCategory.save();

        // Step 7: Send success response
        res.status(201).json({
            message: "Category created successfully",
            category: newCategory
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Server error"
        });
    }
});


// ========================================================
//              READ CATEGORIES ROUTES
// ========================================================

/**
 * @route   GET /api/categories
 * @desc    Get all categories sorted alphabetically
 * @access  Public
 * @returns {Array} List of all categories with count
 */
router.get("/", async (req, res) => {
    try {
        // Step 1: Fetch all categories sorted by name
        const categories = await Category.find().sort("name");

        // Step 2: Send response with categories and count
        res.status(200).json({
            message: "Categories fetched successfully",
            count: categories.length,
            categories
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Server error"
        });
    }
});

/**
 * @route   GET /api/categories/:id
 * @desc    Get single category by ID
 * @access  Public
 * @params  id - Category MongoDB ID
 * @returns {Object} Category details
 */
router.get("/:id", async (req, res) => {
    try {
        // Step 1: Find category by ID
        const category = await Category.findById(req.params.id);

        // Step 2: Check if category exists
        if (!category) {
            return res.status(404).json({
                message: "Category not found"
            });
        }

        // Step 3: Send category data
        res.status(200).json({
            message: "Category fetched successfully",
            category
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Server error"
        });
    }
});


// ==================== EXPORT ====================
export default router;
