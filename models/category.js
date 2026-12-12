/**
 * =====================================================
 * CATEGORY MODEL - Product Category Management
 * =====================================================
 * This model defines:
 * 1. Product category schema with name and image
 * 2. Unique category names to prevent duplicates
 * 3. Category images for UI display
 * =====================================================
 */

// ==================== DEPENDENCIES ====================
import mongoose from "mongoose";


// ==================== CATEGORY SCHEMA ====================
const categorySchema = new mongoose.Schema({
    // ===== CATEGORY INFORMATION =====
    name: {
        type: String, 
        required: true,  // Category name is mandatory
        unique: true     // Ensures no duplicate category names
    },
    image: {
        type: String, 
        required: true   // Category image path/URL is required
    },
});


// ==================== MODEL COMPILATION ====================
const Category = mongoose.model("Category", categorySchema);


// ==================== EXPORT ====================
export default Category;