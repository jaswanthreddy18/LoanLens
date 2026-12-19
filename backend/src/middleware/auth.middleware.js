import jwt from "jsonwebtoken";

export const requireAuth = (req, res, next) => {
    try {
        const [scheme, token] = (req.headers.authorization || "").split(" ");
        if (scheme !== "Bearer" || !token) return res.status(401).json({ message: "Authentication required" });

        const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
        req.user = { id: payload.sub, role: payload.role };
        return next();
    } catch (_error) {
        return res.status(401).json({ message: "Invalid or expired access token" });
    }
};

export const requireAdmin = (req, res, next) => {
    if (req.user?.role !== "admin") return res.status(403).json({ message: "Administrator access required" });
    return next();
};
