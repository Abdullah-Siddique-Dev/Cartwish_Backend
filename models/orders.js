/**
 * =====================================================
 * ORDER MODEL - Order & Payment Management
 * =====================================================
 * This model defines:
 * 1. Order schema with user and product details
 * 2. Payment integration (PayPal payment ID & status)
 * 3. Shipping address and delivery tracking
 * 4. Order status lifecycle (pending → processing → delivered)
 * 5. Order timestamps (creation and delivery dates)
 * =====================================================
 */

// ==================== DEPENDENCIES ====================
import mongoose from "mongoose";


// ==================== ORDER SCHEMA ====================
const orderSchema = new mongoose.Schema({
    // ===== USER REFERENCE =====
    user: {
        type: mongoose.Schema.Types.ObjectId, 
        ref: "User",      // Reference to User who placed the order
        required: true
    },

    // ===== ORDER ITEMS SUBDOCUMENT ARRAY =====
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
                min: 1,          // Minimum order quantity is 1
                default: 1
            },
            title: {
                type: String,
                required: true   // Product title snapshot at time of order
            },
            price: {
                type: Number,
                required: true,
                min: 0           // Price cannot be negative
            },
            image: {
                type: String,
                required: true   // Product image snapshot at time of order
            }
        }
    ],

    // ===== ORDER SUMMARY =====
    totalProducts: {
        type: Number,
        default: 0,  // Total number of unique products in order
        min: 0
    },
    totalPrice: {
        type: Number,
        default: 0,  // Total order amount (sum of all items)
        min: 0
    },

    // ===== SHIPPING INFORMATION =====
    shippingAddress: {
        type: String,
        required: true  // Delivery address is mandatory
    },

    // ===== PAYMENT INFORMATION =====
    paymentId: {
        type: String,
        required: true  // PayPal transaction/order ID
    },
    paymentStatus: {
        type: String,
        required: true  // Payment status from PayPal (COMPLETED, etc.)
    },

    // ===== ORDER STATUS TRACKING =====
    orderStatus: {
        type: String,
        enum: ["pending", "processing", "delivered", "cancelled"],  // Allowed status values
        default: "pending"  // Default status when order is created
    },

    // ===== TIMESTAMPS =====
    createdAt: {
        type: Date,
        default: Date.now  // Order creation timestamp
    },
    delieveredAt: {
        type: Date  // Delivery completion timestamp (optional until delivered)
    }
});


// ==================== MODEL COMPILATION ====================
const Order = mongoose.model("Order", orderSchema);


// ==================== EXPORT ====================
export default Order;