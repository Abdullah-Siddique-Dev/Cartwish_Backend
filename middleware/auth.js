import jwt from "jsonwebtoken";

// Middleware to check if user is authenticated
export const isAuthenticated = (req, res, next) => {
    try {
        // Get token from Authorization header
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Access denied. No token provided."
            });
        }

        // Extract token (format: "Bearer TOKEN")
        const token = authHeader.split(" ")[1];

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_KEY);
        
        // Attach user info to request object
        req.user = decoded;
        
        // Continue to next middleware/route handler
        next();

    } catch (err) {
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
};

// Middleware to check if user is admin
export const isAdmin = (req, res, next) => {
    if (!req.user || req.user.role !== "admin") {
        return res.status(403).json({
            message: "Access denied. Admin privileges required."
        });
    }
    next();
};

// Middleware to check if user is seller or admin
export const isSeller = (req, res, next) => {
    if (!req.user || (req.user.role !== "seller" && req.user.role !== "admin")) {
        return res.status(403).json({
            message: "Access denied. Seller or Admin privileges required."
        });
    }
    next();
};

// Middleware to check if user is customer
export const isCustomer = (req, res, next) => {
    if (!req.user || req.user.role !== "customer") {
        return res.status(403).json({
            message: "Access denied. Customer account required."
        });
    }
    next();
};