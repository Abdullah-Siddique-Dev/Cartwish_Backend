/**
 * =====================================================
 * PRODUCT MODEL - E-commerce Product Management
 * =====================================================
 * This model defines:
 * 1. Product schema with title, description, price, stock
 * 2. Product images storage (array of paths)
 * 3. Category and seller relationships
 * 4. Product reviews system (ratings and comments)
 * =====================================================
 */

// ==================== DEPENDENCIES ====================
import mongoose from "mongoose";


// ==================== PRODUCT SCHEMA ====================
const productSchema = new mongoose.Schema({
    // ===== PRODUCT BASIC INFORMATION =====
    title: {
        type: String,
        required: true,
        maxlength: 100  // Maximum 100 characters for title
    },
    description: {
        type: String,
        required: true,
        minlength: 50  // Minimum 50 characters for detailed description
    },

    // ===== PRICING & INVENTORY =====
    price: {
        type: Number,
        required: true,
        min: 0  // Price cannot be negative
    },
    stock: {
        type: Number,
        required: true,
        default: 0,  // Default stock is 0 (out of stock)
        min: 0,      // Stock cannot be negative
    },

    // ===== RELATIONSHIPS =====
    seller: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",      // Reference to User model
        required: true    // Every product must have a seller
    },
    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Category",  // Reference to Category model
        required: true    // Every product must belong to a category
    },

    // ===== PRODUCT MEDIA =====
    images: {
        type: [String],   // Array of image paths/URLs
        required: true,
        default: []       // Default empty array if no images provided
    },

    // ===== REVIEWS SUBDOCUMENT ARRAY =====
    reviews: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",      // Reference to User who wrote the review
            required: true
        },
        rating: {
            type: Number,
            required: true,
            min: 1,  // Minimum rating is 1 star
            max: 5   // Maximum rating is 5 stars
        },
        comment: {
            type: String,
            required: true  // Review comment is mandatory
        }
    }]
}, { 
    // ===== SCHEMA OPTIONS =====
    timestamps: true  // Automatically adds createdAt and updatedAt fields
});


// ==================== MODEL COMPILATION ====================
const Product = mongoose.model("Product", productSchema);


// ==================== EXPORT ====================
export default Product;
