import express from "express";
import { getConfig, listAuditLogs, updateConfig } from "../controllers/admin.controller.js";
import { requireAuth, requireAdmin } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(requireAuth, requireAdmin);
router.get("/audit-logs", listAuditLogs);
router.get("/config", getConfig);
router.patch("/config", updateConfig);

export default router;
