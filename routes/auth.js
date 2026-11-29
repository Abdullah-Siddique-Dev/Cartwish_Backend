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
        // User is authenticated, generate JWT token
        const token = jwt.sign(
            {
                _id: req.user._id,
                email: req.user.email,
                role: req.user.role
            },
            process.env.JWT_KEY,
            { expiresIn: "7d" }
        );
        
        // Send JSON response with token
        res.json({
            message: "Login successful",
            token: token,
            user: {
                _id: req.user._id,
                name: req.user.name,
                email: req.user.email,
                role: req.user.role
            }
        });

        const profile = req.user;
         let user=  await User.findOne({

            $or:[{googleId:profile.id}, {email:profile.email[0].value}]
        })

        if(user){

            if(!user.googleId){
                user.googleId=profile.id
                await user.save()
            }
        }else{
            user= new User({
                name:profile.display,
                email:profile.emails[0].value,
                googleId:profile.id
            })

            await user.save();
        }

        const token = jwt.sign(DataTransfer, process.env.JWT_KEY,{expiresIn:"2h" });
        
        res.json(profile);
    }
);

app.get('/facebook',
  passport.authenticate('facebook', {scope:["public_profile", "email"]}));

export default router;