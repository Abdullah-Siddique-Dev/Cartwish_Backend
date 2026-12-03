import Product from "../models/product.js";

// Middleware to check if user is the owner of the product
// Use this for UPDATE and DELETE routes to ensure only the seller who created the product can modify it
export const checkSeller = async (req, res, next) => {
    try {
        const productId = req.params.id;
        
        // Find the product
        const product = await Product.findById(productId);
        
        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }
        
        // Check if user is the seller of this product OR is an admin
        if (product.seller.toString() !== req.user._id.toString() && req.user.role !== "admin") {
            return res.status(403).json({
                message: "You are not authorized to perform this action on this product"
            });
        }
        
        // User is the seller or admin, allow them to proceed
        next();
        
    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Server error"
        });
    }
};
