/**
 * =====================================================
 * USER ROUTES - User Management & Authentication
 * =====================================================
 * This module handles:
 * 1. User registration (signup)
 * 2. User login with password verification
 * 3. User profile management
 * 4. Admin user management operations
 * =====================================================
 */

// ==================== DEPENDENCIES ====================
import express from "express";
import User from "../models/User.js";
import bcrypt from "bcrypt";
import Joi from "joi";
import jwt from "jsonwebtoken";
import {hashPassword, comparePassword} from "../hashpass.js";

// ==================== VALIDATION SCHEMAS ====================
// Joi schema for user registration
const createUserSchema = Joi.object({
    name: Joi.string().min(3).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    deliveryAddress: Joi.string().min(5).optional(),
    googleId: Joi.string().optional(),
    facebookId: Joi.string().optional(),
    role: Joi.string().valid("user", "admin").default("user")
});

// ==================== ROUTER SETUP ====================
const router = express.Router();


// ========================================================
//              USER REGISTRATION ROUTE
// ========================================================

/**
 * @route   POST /api/users
 * @desc    Register a new user account
 * @access  Public
 * @body    {name, email, password, deliveryAddress}
 * @returns {Object} JWT token and user data
 */
router.post("/", async (req, res) => {
    try {
        // Step 1: Extract user data from request body
        const { name, email, password, deliveryAddress } = req.body;

        // Step 2: Validate request data with Joi
        const joiValidation = createUserSchema.validate(req.body);
        if(joiValidation.error){
            return res.status(400).json({
                message: joiValidation.error.details[0].message
            });
        }

        // Step 3: Check if user already exists
        const user = await User.findOne({
            email: email
        });

        if (user) {
            return res.status(400).json({
                message: "User already exist."
            });
        }

        // Step 4: Hash password before saving (security best practice)
        const hashedPassword = await hashPassword(password);

        // Step 5: Create new user document
        const newUser = new User({
            name: name,
            email: email,
            password: hashedPassword,
            deliveryAddress: deliveryAddress,
        });

        // Step 6: Save user to database
        await newUser.save();

        // Step 7: Generate JWT token for new user
        const token = jwt.sign(
            {
                _id: newUser._id, 
                name: newUser.name,
                email: newUser.email,
                role: newUser.role
            }, 
            process.env.JWT_KEY,
            { expiresIn: "7d" }  // Token valid for 7 days
        );

        // Step 8: Send success response with token
        res.status(201).json({
            message: "User registered successfully",
            token: token,
            user: {
                _id: newUser._id,
                name: newUser.name,
                email: newUser.email,
                role: newUser.role,
                deliveryAddress: newUser.deliveryAddress,
            }
        });
 
    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Server error"
        });
    }
});


// ========================================================
//              USER LOGIN ROUTE
// ========================================================

/**
 * @route   POST /api/users/login
 * @desc    Authenticate user and return JWT token
 * @access  Public
 * @body    {email, password}
 * @returns {Object} JWT token and user data
 */
router.post("/login", async (req, res)=>{
    try{
        // Step 1: Extract credentials from request body
        const {email, password} = req.body;

        // Step 2: Validate that both fields are provided
        if(!email || !password){
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        // Step 3: Find user by email
        const user = await User.findOne({ email });

        if(!user){
            return res.status(401).json({
                message: "Invalid credentials"
            });
        }

        // Step 4: Verify password using bcrypt comparison
        const isPasswordValid = await comparePassword(password, user.password);

        if(!isPasswordValid){
            return res.status(401).json({
                message: "Invalid credentials"
            });
        }

        // Step 5: Generate JWT token with user data
        const token = jwt.sign({
            _id: user._id,
            email: user.email,
            role: user.role
        },
        process.env.JWT_KEY,
        { expiresIn: "7d" }  // Token valid for 7 days
        );

        // Step 6: Send success response with token
        res.status(200).json({
            message: "Login successful",
            token: token,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    }
    catch(err){
        console.error(err);
        res.status(500).json({
            message: "Server error"
        });
    }
});


// ==================== HELPER FUNCTIONS ====================

/**
 * Generate JWT token for user authentication
 * @param {Object} data - User data to encode in token
 * @returns {String} JWT token
 */
const generateToken = (data)=>{
    return jwt.sign({
        _id: data._id, 
        name: data.name
    },
    process.env.JWT_KEY,
    { expiresIn: "2h" }
    );
}


// ==================== EXPORT ====================
export default router;
