import express from "express";
import Product from "../models/product.js";
import Category from "../models/category.js";
import Joi from "joi";
import { isAuthenticated, isAdmin, isSeller } from "../middleware/auth.js";
import multer from "multer";


import fs from "fs/promises";
import path from "path";


const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'upload/products');
    },
    filename: (req, file, cb) => {
        const timeStamp = Date.now();
        const originalName = file.originalname
            .replace(/\s+/g, '-')
            .replace(/[^a-zA-Z0-9.-]/g, "");
        cb(null, `${timeStamp}-${originalName}`);
    }
});


const fileFilter = (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error("Invalid file type. Only JPEG, PNG and GIF are allowed"), false);
    }
};


const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024
    }
});


const productSchema = Joi.object({
    title: Joi.string().min(3).required(),
    description: Joi.string().min(10).required(),
    price: Joi.number().min(0).required(),
    stock: Joi.number().min(0).required(),
    category: Joi.string().required()
});


const router = express.Router();


// CREATE - Add a new product (Seller or Admin only)
router.post("/", isAuthenticated, isSeller, upload.array('images', 4), async (req, res) => {
    try {
        const { error } = productSchema.validate(req.body);
        if (error) {
            return res.status(400).json({
                message: error.details[0].message
            });
        }

        const { title, description, price, stock, category } = req.body;

        if (!req.files || req.files.length === 0) {
            return res.status(400).json({
                message: "At least one image is required"
            });
        }

        const imagePaths = req.files.map(file => `/upload/products/${file.filename}`);

        const newProduct = new Product({
            title,
            description,
            price,
            stock,
            category,
            images: imagePaths,
            seller: req.user._id
        });

        await newProduct.save();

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


// READ - Get all products with PAGINATION, SEARCH, and CATEGORY FILTER (Public)
router.get("/", async (req, res) => {
    try {
        // Get pagination parameters
        const page = parseInt(req.query.page) || 1;
        const perPage = parseInt(req.query.perPage) || 8;

        // Get filter parameters
        const queryCategory = req.query.category || null;
        const querySearch = req.query.search || null;

        // Build query object
        let query = {};

        // Filter by category if provided
        if (queryCategory) {
            const category = await Category.findOne({ name: queryCategory });

            if (!category) {
                return res.status(404).json({ message: "Category not found!" });
            }

            query.category = category._id;
        }

        // Filter by search if provided
        if (querySearch) {
            query.title = { $regex: querySearch, $options: "i" };
        }

        // Count total products matching the query
        const totalProducts = await Product.countDocuments(query);

        // Get products with query, pagination
        const products = await Product.find(query)
            .select("-description -seller -category -__v")
            .skip((page - 1) * perPage)
            .limit(perPage)
            .lean();

        // Transform products
        const updatedProducts = products.map((product) => {
            const numberOfReviews = product.reviews.length;
            
            const sumOfRatings = product.reviews.reduce((sum, review) => {
                return sum + review.rating;
            }, 0);
            
            const averageRating = numberOfReviews > 0 
                ? (sumOfRatings / numberOfReviews).toFixed(1) 
                : 0;

            return {
                ...product,
                images: product.images[0] || null,
                review: {
                    numberOfReviews,
                    averageRating: parseFloat(averageRating)
                }
            };
        });

        // Send response with pagination info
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


router.get('/suggestions', async (req, res, next) => {
    try {
        const search = req.query.search;
        const products = await Product.find({
            title: { $regex: search, $options: "i" }
        })
            .select("_id title")
            .limit(10);
        
        res.json(products);
    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Server error"
        });
    }
});

// READ - Get single product by ID (Public)
router.get("/:id", async (req, res) => {
    const id =req.params.id
    try {
        const product = await Product.findById(id)
            .populate('category')
            .populate('seller', '_id name email')
            .populate('reviews.user', '_id name email');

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


// POST - Add review to product (Authenticated users only)
router.post("/:id/reviews", isAuthenticated, async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        const { rating, comment } = req.body;

        if (!rating || !comment) {
            return res.status(400).json({
                message: "Rating and comment are required"
            });
        }

        if (rating < 1 || rating > 5) {
            return res.status(400).json({
                message: "Rating must be between 1 and 5"
            });
        }

        const alreadyReviewed = product.reviews.find(
            review => review.user.toString() === req.user._id.toString()
        );

        if (alreadyReviewed) {
            return res.status(400).json({
                message: "You have already reviewed this product"
            });
        }

        product.reviews.push({
            user: req.user._id,
            rating,
            comment
        });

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

router.delete("/:id", isAuthenticated, async (req, res) => {
    try {
        const productId = req.params.id;

        const product = await Product.findById(productId).select("seller images");

        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }

        console.log(req.user._id, product.seller);

        if (req.user.role === "admin" || req.user._id.toString() === product.seller.toString()) {
            await product.deleteOne();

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



export default router;
