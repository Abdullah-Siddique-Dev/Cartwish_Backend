/**
 * =====================================================
 * ORDER ROUTES - PayPal Payment & Order Management
 * =====================================================
 * This module handles:
 * 1. PayPal payment integration (create & capture orders)
 * 2. Order retrieval and status management
 * =====================================================
 */

// ==================== DEPENDENCIES ====================
import express from "express";
import axios from "axios";
import { isAuthenticated } from "../middleware/auth.js";
import paypal, { getAccessToken } from "../config/paypal.js";
import checkRole from "../middleware/checkRole.js";
import Order from "../models/orders.js";

// ==================== ROUTER SETUP ====================
const router = express.Router();


// ========================================================
//                  PAYPAL PAYMENT ROUTES
// ========================================================

/**
 * @route   POST /paypal/create-order
 * @desc    Create a new PayPal payment order
 * @access  Private (Requires Authentication)
 * @returns {Object} orderId and approvalUrl for payment
 */
router.post("/paypal/create-order", isAuthenticated, async(req, res) => {
    try {
        // Step 1: Get PayPal access token for authentication
        const token = await getAccessToken();

        // Step 2: Create order with PayPal API
        const response = await axios.post(
            `${paypal.baseUrl}/v2/checkout/orders`, 
            {
                intent: "CAPTURE", // Intent to capture payment immediately
                purchase_units: [
                    {
                        amount: {
                            currency_code: "USD", // Currency type
                            value: "100.00" // Order amount (TODO: Make dynamic from cart)
                        }
                    }
                ]
            }, 
            {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}` // Bearer token authentication
                }
            }
        );

        // Step 3: Send order details to client
        res.json({
            orderId: response.data.id, // PayPal order ID
            approvalUrl: response.data.links.find((link) => link.rel === "approve").href // URL for user approval
        });

    } catch (error) {
        // Error handling
        console.error("Error creating PayPal order:", error.message);
        res.status(500).json({ message: "Failed to create order" });
    }
});

/**
 * @route   POST /paypal/capture-order
 * @desc    Capture/Complete a PayPal payment order after user approval
 * @access  Private (Requires Authentication)
 * @body    {orderId: string} - PayPal order ID to capture
 * @returns {Object} Payment status and order details
 */
router.post("/paypal/capture-order", isAuthenticated, async(req, res) => {
    try {
        // Step 1: Extract order ID from request body
        const { orderId } = req.body;
        
        // Step 2: Validate order ID
        if (!orderId) {
            return res.status(400).json({ message: "Please provide order id!" });
        }

        // Step 3: Get PayPal access token
        const token = await getAccessToken();

        // Step 4: Capture the payment using PayPal API
        const response = await axios.post(
            `${paypal.baseUrl}/v2/checkout/orders/${orderId}/capture`, 
            {}, // Empty body as per PayPal API
            {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}` // Bearer token authentication
                }
            }
        );

        // Step 5: Send capture status to client
        res.json({
            status: response.data.status, // Payment status (COMPLETED, etc.)
            orderDetails: response.data // Full order details
        });

    } catch (error) {
        // Error handling
        console.error("Error capturing PayPal order:", error.message);
        res.status(500).json({ message: "Failed to capture order" });
    }
});


// ========================================================
//                  ORDER MANAGEMENT ROUTES
// ========================================================

/**
 * @route   GET /
 * @desc    Get all orders for the authenticated user
 * @access  Private (Requires Authentication)
 * @returns {Array} List of user's orders sorted by newest first
 */
router.get("/", isAuthenticated, async(req, res) => {
    try {
        // Fetch orders for the logged-in user
        // Sort by creation date (newest first)
        // Exclude sensitive fields: user details, shipping address, payment ID
        const orders = await Order.find({ user: req.user._id })
            .sort({ createdAt: -1 })
            .select("-user -shippingAddress -paymentId");

        // Send orders to client
        res.json(orders);

    } catch (error) {
        // Error handling
        console.error("Error fetching orders:", error.message);
        res.status(500).json({ message: "Failed to fetch orders" });
    }
});

/**
 * @route   PATCH /orders-status/:orderId
 * @desc    Update order status (Admin only)
 * @access  Private + Admin role required
 * @params  orderId - MongoDB order ID
 * @body    {status: string} - New order status
 * @returns {Object} Success message and updated order
 */
router.patch("/orders-status/:orderId", isAuthenticated, checkRole("admin"), async(req, res) => {
    try {
        // Step 1: Extract status from request body
        const { status } = req.body;

        // Step 2: Validate status field
        if (!status) {
            return res.status(400).json({ message: "Status is required!" });
        }

        // Step 3: Find and update the order
        const updatedOrder = await Order.findByIdAndUpdate(
            req.params.orderId, 
            { orderStatus: status }, 
            { new: true } // Return updated document
        );

        // Step 4: Check if order exists
        if (!updatedOrder) {
            return res.status(404).json({ message: "Order not found!" });
        }

        // Step 5: Send success response
        res.json({ 
            message: "Order status updated successfully!", 
            updatedOrder 
        });

    } catch (error) {
        // Error handling
        console.error("Error updating order status:", error.message);
        res.status(500).json({ message: "Failed to update order status" });
    }
});


// ==================== EXPORT ====================
export default router;
