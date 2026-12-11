/**
 * =====================================================
 * CART ROUTES - Shopping Cart Management
 * =====================================================
 * This module handles:
 * 1. Add products to cart
 * 2. View user's cart
 * 3. Increase/Decrease product quantity
 * 4. Remove products from cart
 * 5. Clear entire cart
 * =====================================================
 */

// ==================== DEPENDENCIES ====================
import express from "express";
import Cart from "../models/cart.js";
import Product from "../models/product.js";
import { isAuthenticated } from "../middleware/auth.js";

// ==================== ROUTER SETUP ====================
const router = express.Router();


// ========================================================
//              ADD PRODUCT TO CART
// ========================================================

/**
 * @route   POST /api/cart/:productId
 * @desc    Add a product to user's cart
 * @access  Private (Requires Authentication)
 * @params  productId - Product MongoDB ID
 * @body    {quantity: number} - Quantity to add
 * @returns {Object} Success message and updated cart
 */
router.post("/:productId", isAuthenticated, async(req, res)=>{
    try {
        // Step 1: Extract data from request
        const {quantity} = req.body;
        const productId = req.params.productId;
        const userId = req.user._id;

        // Step 2: Validate required fields
        if(!productId || !quantity){
            return res.status(400).json({
                message: "Missing required fields!"
            });
        }

        // Step 3: Check if the product exists
        const product = await Product.findById(productId);
        if(!product){
            return res.status(404).json({
                message: "Product not found!"
            });
        }

        // Step 4: Check if sufficient stock is available
        if(product.stock < quantity){
            return res.status(400).json({
                message: "Stock is not enough!"
            });
        }

        // Step 5: Find the user's cart or create new one
        let cart = await Cart.findOne({
            user: userId
        });
        
        if(!cart){
            cart = new Cart({
                user: userId,
                products: [],
                totalProducts: 0,
                totalCartPrice: 0
            });
        }

        // Step 6: Check if the product is already in the cart
        const existingProductIndex = cart.products.findIndex((product)=>
            product.productId.toString() === productId.toString()
        );

        if(existingProductIndex !== -1){
            // Product exists in cart - update quantity
            if(cart.products[existingProductIndex].quantity + quantity > product.stock){
                return res.status(400).json({
                    message: "Stock is not enough"
                });
            }
            cart.products[existingProductIndex].quantity += quantity;
        } else {
            // Product not in cart - add new entry
            cart.products.push({
                productId: productId,
                quantity: quantity,
                title: product.title,
                price: product.price,
                image: product.images[0]
            });
        }

        // Step 7: Recalculate total products count
        cart.totalProducts = cart.products.reduce((total, product)=>{
            return total + product.quantity;
        }, 0);

        // Step 8: Recalculate total cart price
        cart.totalCartPrice = cart.products.reduce((total, product)=>{
            return total + product.price * product.quantity;
        }, 0);

        // Step 9: Save the updated cart
        await cart.save();

        // Step 10: Send success response
        res.status(200).json({
            message: "Product added to cart successfully!", 
            cart: cart
        });

    } catch(err) {
        console.error(err);
        res.status(500).json({
            message: "Server error"
        });
    }
});


// ========================================================
//              GET USER'S CART
// ========================================================

/**
 * @route   GET /api/cart
 * @desc    Get the authenticated user's cart
 * @access  Private (Requires Authentication)
 * @returns {Object} User's cart with all products
 */
router.get('/', isAuthenticated, async (req, res)=>{
    try {
        // Step 1: Find user's cart
        const cart = await Cart.findOne({ user: req.user._id });
        
        // Step 2: Check if cart exists
        if(!cart){
            return res.status(404).json({
                message: "User cart is empty!"
            });
        }
        
        // Step 3: Return cart data
        res.json(cart);

    } catch(err) {
        console.error(err);
        res.status(500).json({
            message: "Server error"
        });
    }
});


// ========================================================
//              INCREASE PRODUCT QUANTITY
// ========================================================

/**
 * @route   PATCH /api/cart/increase/:productId
 * @desc    Increase product quantity by 1
 * @access  Private (Requires Authentication)
 * @params  productId - Product MongoDB ID
 * @returns {Object} Success message and updated cart
 */
router.patch("/increase/:productId", isAuthenticated, async(req, res)=>{
    try {
        // Step 1: Extract product ID
        const productId = req.params.productId;

        // Step 2: Find the product
        const product = await Product.findById(productId);
        if(!product){
            return res.status(404).json({
                message: "Product not found!"
            });
        }

        // Step 3: Find the current user's cart
        const cart = await Cart.findOne({user: req.user._id});
        if(!cart){
            return res.status(404).json({
                message: "Cart not found!"
            });
        }

        // Step 4: Find the product in the cart
        const index = cart.products.findIndex((product)=>
            product.productId.toString() === productId
        );

        if(index === -1){
            return res.status(404).json({
                message: "Product not found in cart"
            });
        }

        // Step 5: Check if stock is available
        if(cart.products[index].quantity >= product.stock){
            return res.status(400).json({
                message: "Product run out of stock, can't increase product by one!"
            });
        }

        // Step 6: Increase the product quantity
        cart.products[index].quantity += 1;

        // Step 7: Update totals
        cart.totalProducts += 1;
        cart.totalCartPrice += product.price;

        // Step 8: Save the updated cart
        await cart.save();

        // Step 9: Send success response
        res.json({
            message: "Product quantity increased successfully!", 
            cart: cart
        });

    } catch(err) {
        console.error(err);
        res.status(500).json({
            message: "Server error"
        });
    }
});


// ========================================================
//              DECREASE PRODUCT QUANTITY
// ========================================================

/**
 * @route   PATCH /api/cart/decrease/:productId
 * @desc    Decrease product quantity by 1 or remove if quantity is 1
 * @access  Private (Requires Authentication)
 * @params  productId - Product MongoDB ID
 * @returns {Object} Success message and updated cart
 */
router.patch("/decrease/:productId", isAuthenticated, async(req, res)=>{
    try {
        // Step 1: Extract product ID
        const productId = req.params.productId;

        // Step 2: Find the product
        const product = await Product.findById(productId);
        if(!product){
            return res.status(404).json({
                message: "Product not found!"
            });
        }

        // Step 3: Find the current user's cart
        const cart = await Cart.findOne({user: req.user._id});
        if(!cart){
            return res.status(404).json({
                message: "Cart not found!"
            });
        }

        // Step 4: Find the product in the cart
        const index = cart.products.findIndex((product)=>
            product.productId.toString() === productId
        );

        if(index === -1){
            return res.status(404).json({
                message: "Product not found in cart"
            });
        }

        // Step 5: Check quantity and decrease or remove
        if(cart.products[index].quantity > 1){
            // Decrease the product quantity
            cart.products[index].quantity -= 1;
        } else {
            // Remove complete product object if quantity is 1
            cart.products.splice(index, 1);
        }

        // Step 6: Update totals
        cart.totalProducts -= 1;
        cart.totalCartPrice -= product.price;

        // Step 7: Save the updated cart
        await cart.save();

        // Step 8: Send success response
        res.json({
            message: "Product quantity decreased successfully!", 
            cart: cart
        });

    } catch(err) {
        console.error(err);
        res.status(500).json({
            message: "Server error"
        });
    }
});


// ========================================================
//              REMOVE PRODUCT FROM CART
// ========================================================

/**
 * @route   PATCH /api/cart/remove/:productId
 * @desc    Remove a product completely from cart
 * @access  Private (Requires Authentication)
 * @params  productId - Product MongoDB ID
 * @returns {Object} Success message and updated cart (or removed message)
 */
router.patch("/remove/:productId", isAuthenticated, async(req, res)=>{
    try {
        // Step 1: Extract product ID
        const productId = req.params.productId;

        // Step 2: Find the product
        const product = await Product.findById(productId);
        if(!product){
            return res.status(404).json({
                message: "Product not found!"
            });
        }

        // Step 3: Find the current user's cart
        const cart = await Cart.findOne({user: req.user._id});
        if(!cart){
            return res.status(404).json({
                message: "Cart not found!"
            });
        }

        // Step 4: Find the product in the cart
        const index = cart.products.findIndex((product)=>
            product.productId.toString() === productId
        );

        if(index === -1){
            return res.status(404).json({
                message: "Product not found in cart"
            });
        }

        // Step 5: Check if this is the last product - delete entire cart
        if(cart.products.length === 1 && cart.products[index].productId.toString() === productId){
            await Cart.findByIdAndDelete(cart._id);
            return res.json({
                message: "Cart removed successfully!"
            });
        }

        // Step 6: Update totals before removing
        cart.totalProducts -= cart.products[index].quantity;
        cart.totalCartPrice -= cart.products[index].quantity * cart.products[index].price;

        // Step 7: Remove product from cart
        cart.products.splice(index, 1);

        // Step 8: Save the updated cart
        await cart.save();

        // Step 9: Send success response
        res.json({
            message: "Product removed successfully", 
            cart: cart
        });

    } catch(err) {
        console.error(err);
        res.status(500).json({
            message: "Server error"
        });
    }
});


// ==================== EXPORT ====================
export default router;