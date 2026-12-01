import express from "express";
import passport from "../config/passport.js";
import jwt from "jsonwebtoken";
import User from "../models/User.js"
const router = express.Router();


// ═══════════════════════════════════════════════════════════
// ROUTE 1: Initiate Google OAuth
// When user clicks "Sign in with Google"
// URL: GET /auth/google
// ═══════════════════════════════════════════════════════════
router.get('/google',
    passport.authenticate('google', {
        scope: ['email', 'profile']
    })
);

// ═══════════════════════════════════════════════════════════
// ROUTE 2: Google OAuth Callback
// Google redirects here after user logs in
// URL: GET /auth/google/callback
// ═══════════════════════════════════════════════════════════
router.get(
    '/google/callback',
    passport.authenticate('google', {
        failureRedirect: '/login',
        session: false  // We're using JWT, not sessions
    }),
    async (req, res) => {
        try {
            const profile = req.user;
            
            // Check if user exists by Google ID or email
            let user = await User.findOne({
                $or: [
                    { googleId: profile.id },
                    { email: profile.emails[0].value }
                ]
            });

            if (user) {
                // User exists, update Google ID if not set
                if (!user.googleId) {
                    user.googleId = profile.id;
                    await user.save();
                }
            } else {
                // Create new user
                user = new User({
                    name: profile.displayName,
                    email: profile.emails[0].value,
                    googleId: profile.id,
                    role: "user"
                });

                await user.save();
            }

            // Generate JWT token
            const token = jwt.sign(
                {
                    _id: user._id,
                    email: user.email,
                    role: user.role
                },
                process.env.JWT_KEY,
                { expiresIn: "7d" }
            );
            
            // Send JSON response with token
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

// ═══════════════════════════════════════════════════════════
// ROUTE 3: Initiate Facebook OAuth
// When user clicks "Sign in with Facebook"
// URL: GET /auth/facebook
// ═══════════════════════════════════════════════════════════
router.get('/facebook',
    passport.authenticate('facebook', {
        scope: ["public_profile", "email"]
    })
);

export default router;