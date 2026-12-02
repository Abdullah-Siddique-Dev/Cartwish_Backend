import express from "express";
import Category from "../models/category.js";
import Joi from "joi";
import { isAuthenticated, isAdmin } from "../middleware/auth.js";
import multer from "multer";


const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'upload/category');
    },

    filename: (req, file, cb) => {
        const timeStamp = Date.now();
        const originalName = file.originalname.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9.-]/g, "");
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
        fileSize: 2 * 1024 * 1024
    }
});


// Joi validation schema for category
const categorySchema = Joi.object({
    name: Joi.string().min(3).required()
});

const router = express.Router();


// CREATE - Add a new category (Admin only)
router.post("/", isAuthenticated, isAdmin, upload.single('image'), async (req, res) => {
    try {
        // Validate request body
        const { error } = categorySchema.validate(req.body);
        if (error) {
            return res.status(400).json({
                message: error.details[0].message
            });
        }

        const { name } = req.body;

        // Check if file was uploaded
        if (!req.file) {
            return res.status(400).json({
                message: "Image file is required"
            });
        }

        // Check if category already exists
        const existingCategory = await Category.findOne({ name });
        if (existingCategory) {
            return res.status(400).json({
                message: "Category already exists"
            });
        }

        // Create new category with file path
        const newCategory = new Category({
            name,
            image: `/upload/category/${req.file.filename}`
        });

        await newCategory.save();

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


// READ - Get all categories (Public)
router.get("/", async (req, res) => {
    try {
        const categories = await Category.find();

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


// READ - Get single category by ID (Public)
router.get("/:id", async (req, res) => {
    try {
        const category = await Category.findById(req.params.id);

        if (!category) {
            return res.status(404).json({
                message: "Category not found"
            });
        }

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

router.get('/', async (req, res)=>{

    const categories= await Category.find().sort("name")
    res.json(categories)
})
export default router;
