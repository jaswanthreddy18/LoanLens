import express from "express";
import {
    listScenarios,
    createScenario,
    compareScenarios,
    exportScenario,
    getScenario,
    renameScenario,
    deleteScenario,
} from "../controllers/scenarios.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(requireAuth);
router.get("/", listScenarios);
router.post("/", createScenario);
router.post("/compare", compareScenarios);
router.get("/:id/export", exportScenario);
router.get("/:id", getScenario);
router.patch("/:id", renameScenario);
router.delete("/:id", deleteScenario);

export default router;
