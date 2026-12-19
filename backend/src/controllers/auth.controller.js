import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import AuditLog from "../models/auditLog.model.js";

const scrypt = promisify(scryptCallback);
const hashPassword = async (password) => {
    const salt = randomBytes(16).toString("hex");
    const key = await scrypt(password, salt, 64);
    return `${salt}:${key.toString("hex")}`;
};

const checkPassword = async (password, savedHash) => {
    const [salt, savedKey] = (savedHash || "").split(":");
    if (!salt || !savedKey) return false;
    const savedBuffer = Buffer.from(savedKey, "hex");
    const currentBuffer = await scrypt(password, salt, savedBuffer.length);
    return savedBuffer.length === currentBuffer.length && timingSafeEqual(savedBuffer, currentBuffer);
};

const createAccessToken = (user) => {
    return jwt.sign(
        { sub: user._id.toString(), role: user.role },
        process.env.JWT_ACCESS_SECRET,
    );
};

export const register = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) return res.status(400).json({ message: "Name, email, and password are required" });
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: "Enter a valid email" });
        if (password.length < 8) return res.status(400).json({ message: "Password must be at least 8 characters" });
        const passwordHash = await hashPassword(password);
        const user = await User.create({ name, email, passwordHash });
        const accessToken = createAccessToken(user);
        await AuditLog.create({ userId: user._id, action: "register", entityType: "user", entityId: user._id.toString() });
        return res.status(201).json({
            user: { id: user._id, name: user.name, email: user.email, role: user.role },
            accessToken,
        });
    } catch (error) {
        console.log(error.message);
        const status = error.code === 11000 ? 409 : error.status || 500;
        return res.status(status).json({ message: `register error ${error.message}` });
    }
};

export const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email: String(email || "").trim().toLowerCase() });
        if (!user || !(await checkPassword(password || "", user.passwordHash))) return res.status(401).json({ message: "Invalid email or password" });
        const accessToken = createAccessToken(user);
        await AuditLog.create({ userId: user._id, action: "login", entityType: "user", entityId: user._id.toString() });
        return res.status(200).json({
            user: { id: user._id, name: user.name, email: user.email, role: user.role },
            accessToken,
        });
    } catch (error) {
        console.log(error.message);
        return res.status(error.status || 500).json({ message: `login error ${error.message}` });
    }
};
