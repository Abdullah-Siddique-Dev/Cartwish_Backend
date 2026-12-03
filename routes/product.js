import express from "express";
import Product from "../models/product.js";
import Joi from "joi";
import { isAuthenticated, isAdmin, isSeller } from "../middleware/auth.js";
import multer from "multer";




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


// READ - Get all products (Public)
router.get("/", async (req, res) => {
    try {
        const products = await Product.find()
            .populate('category')
            .populate('seller', 'name email');

        res.status(200).json({
            message: "Products fetched successfully",
            count: products.length,
            products
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Server error"
        });
    }
});


// READ - Get single product by ID (Public)
router.get("/:id", async (req, res) => {
    try {
        const product = await Product.findById(req.params.id)
            .populate('category')
            .populate('seller', 'name email')
            .populate('reviews.user', 'name');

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

export default router;
