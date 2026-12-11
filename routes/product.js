/**
 * =====================================================
 * PRODUCT ROUTES - E-commerce Product Management
 * =====================================================
 * This module handles all product-related operations:
 * 1. Product CRUD operations
 * 2. Image upload and management
 * 3. Product search and filtering
 * 4. Product reviews system
 * 5. Pagination support
 * =====================================================
 */

// ==================== DEPENDENCIES ====================
import express from "express";
import Product from "../models/product.js";
import Category from "../models/category.js";
import Joi from "joi";
import { isAuthenticated, isAdmin, isSeller } from "../middleware/auth.js";
import multer from "multer";
import fs from "fs/promises";
import path from "path";

// ==================== MULTER CONFIGURATION ====================
// Configure storage for product images
const storage = multer.diskStorage({
    // Set destination folder for uploads
    destination: (req, file, cb) => {
        cb(null, 'upload/products');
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
        fileSize: 5 * 1024 * 1024  // 5MB max file size
    }
});

// ==================== VALIDATION SCHEMAS ====================
// Joi schema for product validation
const productSchema = Joi.object({
    title: Joi.string().min(3).required(),
    description: Joi.string().min(10).required(),
    price: Joi.number().min(0).required(),
    stock: Joi.number().min(0).required(),
    category: Joi.string().required()
});

// ==================== ROUTER SETUP ====================
const router = express.Router();


// ========================================================
//              CREATE PRODUCT ROUTE
// ========================================================

/**
 * @route   POST /api/products
 * @desc    Create a new product with images
 * @access  Private (Seller or Admin only)
 * @body    {title, description, price, stock, category}
 * @files   images[] - Up to 4 product images
 */
router.post("/", isAuthenticated, isSeller, upload.array('images', 4), async (req, res) => {
    try {
        // Step 1: Validate request body against schema
        const { error } = productSchema.validate(req.body);
        if (error) {
            return res.status(400).json({
                message: error.details[0].message
            });
        }

        // Step 2: Extract product details from request
        const { title, description, price, stock, category } = req.body;

        // Step 3: Validate that images were uploaded
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({
                message: "At least one image is required"
            });
        }

        // Step 4: Generate file paths for uploaded images
        const imagePaths = req.files.map(file => `/upload/products/${file.filename}`);

        // Step 5: Create new product document
        const newProduct = new Product({
            title,
            description,
            price,
            stock,
            category,
            images: imagePaths,
            seller: req.user._id  // Link product to authenticated seller
        });

        // Step 6: Save product to database
        await newProduct.save();

        // Step 7: Send success response
        res.status(201).json({
            message: "Product created successfully",
            product: newProduct
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Server error"
        });
    }
});


// ========================================================
//              READ PRODUCTS ROUTES
// ========================================================

/**
 * @route   GET /api/products
 * @desc    Get all products with pagination, search, and category filter
 * @access  Public
 * @query   page - Page number (default: 1)
 * @query   perPage - Items per page (default: 8)
 * @query   category - Filter by category name
 * @query   search - Search products by title
 */
router.get("/", async (req, res) => {
    try {
        // ===== PAGINATION PARAMETERS =====
        const page = parseInt(req.query.page) || 1;        // Current page
        const perPage = parseInt(req.query.perPage) || 8;  // Items per page

        // ===== FILTER PARAMETERS =====
        const queryCategory = req.query.category || null;   // Category filter
        const querySearch = req.query.search || null;       // Search term

        // ===== BUILD QUERY OBJECT =====
        let query = {};

        // Filter by category if provided
        if (queryCategory) {
            const category = await Category.findOne({ name: queryCategory });

            if (!category) {
                return res.status(404).json({ message: "Category not found!" });
            }

            query.category = category._id;
        }

        // Filter by search term if provided (case-insensitive regex)
        if (querySearch) {
            query.title = { $regex: querySearch, $options: "i" };
        }

        // ===== COUNT TOTAL PRODUCTS =====
        const totalProducts = await Product.countDocuments(query);

        // ===== FETCH PRODUCTS WITH PAGINATION =====
        const products = await Product.find(query)
            .select("-description -seller -category -__v")  // Exclude unnecessary fields
            .skip((page - 1) * perPage)                     // Skip previous pages
            .limit(perPage)                                 // Limit results
            .lean();                                        // Convert to plain JS objects

        // ===== TRANSFORM PRODUCTS (Add review stats) =====
        const updatedProducts = products.map((product) => {
            const numberOfReviews = product.reviews.length;
            
            // Calculate sum of all ratings
            const sumOfRatings = product.reviews.reduce((sum, review) => {
                return sum + review.rating;
            }, 0);
            
            // Calculate average rating
            const averageRating = numberOfReviews > 0 
                ? (sumOfRatings / numberOfReviews).toFixed(1) 
                : 0;

            return {
                ...product,
                images: product.images[0] || null,  // Send only first image
                review: {
                    numberOfReviews,
                    averageRating: parseFloat(averageRating)
                }
            };
        });

        // ===== SEND RESPONSE WITH PAGINATION INFO =====
        res.json({
            products: updatedProducts,
            pagination: {
                currentPage: page,
                perPage: perPage,
                totalProducts: totalProducts,
                totalPages: Math.ceil(totalProducts / perPage),
                hasNextPage: page < Math.ceil(totalProducts / perPage),
                hasPreviousPage: page > 1
            }
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Server error"
        });
    }
});  

/**
 * @route   GET /api/products/suggestions
 * @desc    Get product title suggestions for autocomplete
 * @access  Public
 * @query   search - Search term for suggestions
 */
router.get('/suggestions', async (req, res) => {
    try {
        const search = req.query.search;
        
        // Find products matching search term (limit to 10)
        const products = await Product.find({
            title: { $regex: search, $options: "i" }
        })
            .select("_id title")  // Only return ID and title
            .limit(10);
        
        res.json(products);
        
    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Server error"
        });
    }
});

/**
 * @route   GET /api/products/:id
 * @desc    Get single product by ID with full details
 * @access  Public
 * @params  id - Product MongoDB ID
 */
router.get("/:id", async (req, res) => {
    const id = req.params.id;
    
    try {
        // Fetch product with populated references
        const product = await Product.findById(id)
            .populate('category')                           // Populate category details
            .populate('seller', '_id name email')           // Populate seller info
            .populate('reviews.user', '_id name email');    // Populate reviewer info

        // Check if product exists
        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.status(200).json({
            message: "Product fetched successfully",
            product
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Server error"
        });
    }
});


// ========================================================
//              PRODUCT REVIEW ROUTES
// ========================================================

/**
 * @route   POST /api/products/:id/reviews
 * @desc    Add a review to a product
 * @access  Private (Authenticated users only)
 * @params  id - Product MongoDB ID
 * @body    {rating, comment}
 */
router.post("/:id/reviews", isAuthenticated, async (req, res) => {
    try {
        // Step 1: Find the product
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        // Step 2: Validate request body
        const { rating, comment } = req.body;

        if (!rating || !comment) {
            return res.status(400).json({
                message: "Rating and comment are required"
            });
        }

        // Step 3: Validate rating range
        if (rating < 1 || rating > 5) {
            return res.status(400).json({
                message: "Rating must be between 1 and 5"
            });
        }

        // Step 4: Check if user already reviewed this product
        const alreadyReviewed = product.reviews.find(
            review => review.user.toString() === req.user._id.toString()
        );

        if (alreadyReviewed) {
            return res.status(400).json({
                message: "You have already reviewed this product"
            });
        }

        // Step 5: Add review to product
        product.reviews.push({
            user: req.user._id,
            rating,
            comment
        });

        // Step 6: Save updated product
        await product.save();

        res.status(200).json({
            message: "Review added successfully"
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Server error"
        });
    }
});


// ========================================================
//              DELETE PRODUCT ROUTE
// ========================================================

/**
 * @route   DELETE /api/products/:id
 * @desc    Delete a product and its associated images
 * @access  Private (Admin or Product Owner only)
 * @params  id - Product MongoDB ID
 */
router.delete("/:id", isAuthenticated, async (req, res) => {
    try {
        const productId = req.params.id;

        // Step 1: Find product (select only necessary fields)
        const product = await Product.findById(productId).select("seller images");

        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }

        console.log(req.user._id, product.seller);

        // Step 2: Check authorization (Admin OR Product Owner)
        if (req.user.role === "admin" || req.user._id.toString() === product.seller.toString()) {
            
            // Step 3: Delete the product from database
            await product.deleteOne();

            // Step 4: Delete associated image files
            if (product.images && product.images.length > 0) {
                // Delete all images asynchronously
                const deletePromises = product.images.map(async (imagePath) => {
                    // Extract filename from path like "/upload/products/image.jpg"
                    const filename = imagePath.split('/').pop();
                    const fullPath = path.join("upload/products", filename);

                    try {
                        await fs.unlink(fullPath);
                        console.log(`Deleted: ${fullPath}`);
                    } catch (error) {
                        console.error(`Error deleting file: ${fullPath}`, error);
                    }
                });

                // Wait for all file deletions to complete
                await Promise.all(deletePromises);
            }

            return res.json({ message: "Product deleted successfully!" });
        }

        // Step 5: Unauthorized access
        return res.status(403).json({
            message: "Access denied: Only admin or seller can delete this product!"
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
