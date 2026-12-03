// Middleware to check if user is admin (alternative to isAdmin in auth.js)
export const checkAdmin = (req, res, next) => {
    if (!req.user || !req.user.role) {
        return res.status(401).json({
            message: "Authentication required"
        });
    }

    if (req.user.role !== "admin") {
        return res.status(403).json({
            message: "Access denied. Admin privileges required."
        });
    }

    next();
};
