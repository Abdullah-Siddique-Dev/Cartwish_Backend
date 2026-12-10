import mongoose from "mongoose";

const cartSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId, 
        ref: "User",
        required: true
    },
    products: [
        {
            productId: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Product",
                required: true
            },
            quantity: {
                type: Number,
                required: true,
                min: 1,
                default: 1
            },
            title: {
                type: String,
                required: true
            },
            price: {
                type: Number,
                required: true,
                min: 0
            },
            image: {
                type: String,
                required: true
            }
        }
    ],
    totalProducts: {
        type: Number,
        default: 0,
        min: 0
    },
    totalCartPrice: {
        type: Number,
        default: 0,
        min: 0
    }
}, {
    timestamps: true  // Adds createdAt and updatedAt
});

const Cart = mongoose.model("Cart", cartSchema);

export default Cart;
