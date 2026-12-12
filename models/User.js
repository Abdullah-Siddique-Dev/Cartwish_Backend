/**
 * =====================================================
 * USER MODEL - User Account & Authentication
 * =====================================================
 * This model defines:
 * 1. User account schema with authentication fields
 * 2. Role-based access control (customer/seller/admin)
 * 3. OAuth integration support (Google login)
 * 4. User profile and delivery information
 * =====================================================
 */

// ==================== DEPENDENCIES ====================
import mongoose from "mongoose";


// ==================== USER SCHEMA ====================
const userSchema = new mongoose.Schema({
    // ===== BASIC USER INFORMATION =====
    name: {
        type: String,
        required: true,
        minLength: 3  // Minimum 3 characters for name
    },
    email: {
        type: String,
        required: true,
        unique: true,     // Ensures no duplicate emails in database
        lowercase: true,  // Automatically converts to lowercase
    },

    // ===== AUTHENTICATION FIELDS =====
    password: {
        type: String,
        required: false  // Not required for Google OAuth users
    },
    googleId: {
        type: String,
        unique: true,     // Ensures no duplicate Google accounts
        sparse: true  // Allows null values, only enforces uniqueness when present
    },

    // ===== DELIVERY & SHIPPING =====
    deliveryAddress: {
        type: String,
        required: false,  // Optional for Google users initially
        minLength: 5      // Minimum 5 characters for address
    },

    // ===== ROLE-BASED ACCESS CONTROL =====
    role: {
        type: String,
        enum: ["customer", "seller", "admin"],  // Only these roles allowed
        default: "customer"  // Default role for new users
    },
}, {
    // ===== SCHEMA OPTIONS =====
    timestamps: true  // Automatically adds createdAt and updatedAt fields
});


// ==================== MODEL COMPILATION ====================
const User = mongoose.model("User", userSchema);


// ==================== EXPORT ====================
export default User;
