import express from "express";
import { calculateLoan, simulateLoanPrepayment } from "../controllers/loans.controller.js";

const router = express.Router();

router.post("/calculate", calculateLoan);
router.post("/simulate-prepayment", simulateLoanPrepayment);

export default router;
