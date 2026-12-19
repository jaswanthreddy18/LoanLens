import AuditLog from "../models/auditLog.model.js";
import SystemConfig from "../models/systemConfig.model.js";

export const listAuditLogs = async (req, res) => {
    try {
        const filter = {};
        if (req.query.userId) filter.userId = req.query.userId;
        if (req.query.action) filter.action = req.query.action;
        if (req.query.from || req.query.to) {
            filter.createdAt = {};
            if (req.query.from) filter.createdAt.$gte = new Date(req.query.from);
            if (req.query.to) {
                const endDate = new Date(req.query.to);
                endDate.setDate(endDate.getDate() + 1);
                filter.createdAt.$lt = endDate;
            }
        }
        const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
        const logs = await AuditLog.find(filter).sort({ createdAt: -1 }).limit(limit).lean();
        return res.status(200).json({ logs });
    } catch (error) {
        console.log(error.message);
        return res.status(error.status || 500).json({ message: `get audit logs error ${error.message}` });
    }
};

export const getConfig = async (_req, res) => {
    try {
        let config = await SystemConfig.findOne();
        if (!config) config = await SystemConfig.create({});
        return res.status(200).json({ config });
    } catch (error) {
        console.log(error.message);
        return res.status(error.status || 500).json({ message: `get config error ${error.message}` });
    }
};

export const updateConfig = async (req, res) => {
    try {
        const allowedFields = ["maxLoanAmount", "maxRate", "maxTenureMonths", "maxScenarios"];
        const updates = {};
        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                const value = Number(req.body[field]);
                if (!Number.isFinite(value) || value <= 0) return res.status(400).json({ message: `${field} must be a positive number` });
                updates[field] = value;
            }
        }
        if (Object.keys(updates).length === 0) return res.status(400).json({ message: "Provide at least one valid config field" });
        const config = await SystemConfig.findOneAndUpdate({}, { $set: updates }, { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true });
        await AuditLog.create({ userId: req.user?.id || req.user?.sub, action: "update", entityType: "system_config", details: updates });
        return res.status(200).json({ config });
    } catch (error) {
        console.log(error.message);
        return res.status(error.status || 500).json({ message: `update config error ${error.message}` });
    }
};
