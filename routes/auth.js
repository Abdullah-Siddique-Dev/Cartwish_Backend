/**
 * =====================================================
 * AUTHENTICATION ROUTES - OAuth Integration
 * =====================================================
 * This module handles:
 * 1. Google OAuth authentication (login/signup)
 * 2. Facebook OAuth authentication (login/signup)
 * 3. JWT token generation for OAuth users
 * 4. User account creation/linking for OAuth providers
 * =====================================================
 */

// ==================== DEPENDENCIES ====================
import express from "express";
import passport from "../config/passport.js";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

// ==================== ROUTER SETUP ====================
const router = express.Router();


// ========================================================
//              GOOGLE OAUTH AUTHENTICATION
// ========================================================

/**
 * @route   GET /auth/google
 * @desc    Initiate Google OAuth authentication flow
 * @access  Public
 * @scope   ['email', 'profile'] - Requested user data from Google
 * @redirects User to Google login page
 */
router.get('/google',
    passport.authenticate('google', {
        scope: ['email', 'profile']  // Request email and profile data from Google
    })
);

/**
 * @route   GET /auth/google/callback
 * @desc    Google OAuth callback handler after user authentication
 * @access  Public (Called by Google OAuth)
 * @returns {Object} JWT token and user data
 */
router.get(
    '/google/callback',
    passport.authenticate('google', {
        failureRedirect: '/login',  // Redirect on failure
        session: false              // We're using JWT, not sessions
    }),
    async (req, res) => {
        try {
            // Step 1: Extract user profile from passport
            const profile = req.user;
            
            // Step 2: Check if user exists by Google ID or email
            let user = await User.findOne({
                $or: [
                    { googleId: profile.id },
                    { email: profile.emails[0].value }
                ]
            });

            if (user) {
                // Step 3a: User exists - update Google ID if not set
                if (!user.googleId) {
                    user.googleId = profile.id;
                    await user.save();
                }
            } else {
                // Step 3b: Create new user from Google profile
                user = new User({
                    name: profile.displayName,
                    email: profile.emails[0].value,
                    googleId: profile.id,
                    role: "user"  // Default role for new users
                });

                await user.save();
            }

            // Step 4: Generate JWT token for the user
            const token = jwt.sign(
                {
                    _id: user._id,
                    email: user.email,
                    role: user.role
                },
                process.env.JWT_KEY,
                { expiresIn: "7d" }  // Token valid for 7 days
            );
            
            // Step 5: Send JSON response with token and user data
            res.json({
                message: "Login successful",
                token: token,
                user: {
                    _id: user._id,
                    name: user.name,
                    email: user.email,
                    role: user.role
                }
            });

        } catch (err) {
            console.error(err);
            res.status(500).json({
                message: "Server error during authentication"
            });
        }
    }
);


// ========================================================
//              FACEBOOK OAUTH AUTHENTICATION
// ========================================================

/**
 * @route   GET /auth/facebook
 * @desc    Initiate Facebook OAuth authentication flow
 * @access  Public
 * @scope   ['public_profile', 'email'] - Requested user data from Facebook
 * @redirects User to Facebook login page
 */
router.get('/facebook',
    passport.authenticate('facebook', {
        scope: ["public_profile", "email"]  // Request public profile and email from Facebook
    })
);

/**
 * @route   GET /auth/facebook/callback
 * @desc    Facebook OAuth callback handler after user authentication
 * @access  Public (Called by Facebook OAuth)
 * @returns {Object} JWT token and user data
 * @note    Implementation should follow similar pattern to Google callback
 */
// TODO: Add Facebook callback route similar to Google implementation


// ==================== EXPORT ====================
export default router;