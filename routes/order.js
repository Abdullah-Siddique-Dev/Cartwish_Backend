import express from "express";
import axios from "axios";
import { isAuthenticated } from "../middleware/auth.js";
import paypal, { getAccessToken } from "../config/paypal.js";
import checkRole from "../middleware/checkRole.js";

const router = express.Router();

router.post("/paypal/create-order", isAuthenticated, async(req, res)=>{
    try {
        const token = await getAccessToken();

        const response = await axios.post(`${paypal.baseUrl}/v2/checkout/orders`, {
            intent: "CAPTURE",
            purchase_units: [
                {
                    amount: {
                        currency_code: "USD",
                        value: "100.00"
                    }
                }
            ]
        }, {
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            }
        });

        res.json({
            orderId: response.data.id,
            approvalUrl: response.data.links.find((link) => link.rel === "approve").href
        });
    } catch (error) {
        console.error("Error creating PayPal order:", error.message);
        res.status(500).json({ message: "Failed to create order" });
    }
});

router.post("/paypal/capture-order", isAuthenticated, async(req, res)=>{
    try {
        const { orderId } = req.body;
        
        if(!orderId){
            return res.status(400).json({message: "Please provide order id!"});
        }

        const token = await getAccessToken();
        const response = await axios.post(
            `${paypal.baseUrl}/v2/checkout/orders/${orderId}/capture`, 
            {}, 
            {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                }
            }
        );

        res.json({
            status: response.data.status,
            orderDetails: response.data
        });
    } catch (error) {
        console.error("Error capturing PayPal order:", error.message);
        res.status(500).json({ message: "Failed to capture order" });
    }
});

router.get("/", authMiddleware, async(req, res)=>{
    const order = await Order.find({user:req.user._id}).sort({createdAt:-1}).select("-user - shippingAdress -paymentId")

    res.json(orders);
});

router.patch("/orders-status/:orderId", authMiddleware, checkRole("admin"), async(req, res)=>{
    const status=req.body.status
    const updatedOrder = await Order.findByIdAndUpdate(req.params.orderId, {orderStatus: status },{new:true})

    if(!updatedOrder){
        return res.status(404).json({message:"Order not Found!"})
    }

    res.json({message:"Order status updated sucessfully !", updatedOrder})
})




export default router;
