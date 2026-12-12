/**
 * =====================================================
 * CART MODEL - Shopping Cart Management
 * =====================================================
 * This model defines:
 * 1. User shopping cart schema
 * 2. Cart items with product references and quantities
 * 3. Total products count and cart price calculation
 * 4. Product snapshot data (title, price, image)
 * =====================================================
 */

// ==================== DEPENDENCIES ====================
import mongoose from "mongoose";


// ==================== CART SCHEMA ====================
const cartSchema = new mongoose.Schema({
    // ===== USER REFERENCE =====
    user: {
        type: mongoose.Schema.Types.ObjectId, 
        ref: "User",      // Reference to User model
        required: true    // Every cart must belong to a user
    },

    // ===== CART ITEMS SUBDOCUMENT ARRAY =====
    products: [
        {
            productId: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Product",  // Reference to Product model
                required: true
            },
            quantity: {
                type: Number,
                required: true,
                min: 1,          // Minimum quantity is 1
                default: 1       // Default quantity when added to cart
            },
            title: {
                type: String,
                required: true   // Product title snapshot (for quick display)
            },
            price: {
                type: Number,
                required: true,
                min: 0           // Price cannot be negative
            },
            image: {
                type: String,
                required: true   // Product image snapshot (for quick display)
            }
        }
    ],

    // ===== CART SUMMARY FIELDS =====
    totalProducts: {
        type: Number,
        default: 0,  // Total number of unique products in cart
        min: 0       // Cannot be negative
    },
    totalCartPrice: {
        type: Number,
        default: 0,  // Total price of all items in cart
        min: 0       // Cannot be negative
    }
}, {
    // ===== SCHEMA OPTIONS =====
    timestamps: true  // Automatically adds createdAt and updatedAt fields
});


// ==================== MODEL COMPILATION ====================
const Cart = mongoose.model("Cart", cartSchema);


// ==================== EXPORT ====================
export default Cart;
