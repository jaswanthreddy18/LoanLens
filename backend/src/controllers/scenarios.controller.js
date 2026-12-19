import mongoose from "mongoose";
import LoanScenario from "../models/loanScenario.model.js";
import AuditLog from "../models/auditLog.model.js";
import { calculateLoanSummary } from "../services/loan.service.js";

const currentUserId = (req) => req.user?.id || req.user?.sub;
const isValidId = (id) => mongoose.isValidObjectId(id);
const getLoanInputs = (scenario) => ({
    principal: scenario.principal,
    annualRate: scenario.annualRate,
    tenureMonths: scenario.tenureMonths,
    startDate: scenario.startDate,
    loanType: scenario.loanType,
});
const withSummary = (scenario) => ({
    ...scenario.toObject(),
    summary: calculateLoanSummary(getLoanInputs(scenario)),
});

export const listScenarios = async (req, res) => {
    try {
        const scenarios = await LoanScenario.find({ userId: currentUserId(req) }).sort({ updatedAt: -1 });
        return res.status(200).json({ scenarios: scenarios.map(withSummary) });
    } catch (error) {
        console.log(error.message);
        return res.status(error.status || 500).json({ message: `get scenarios error ${error.message}` });
    }
};

export const createScenario = async (req, res) => {
    try {
        const loan = req.body.loan || req.body;
        const name = String(req.body.name || "").trim();
        if (!name) return res.status(400).json({ message: "Scenario name is required" });
        const summary = calculateLoanSummary(loan);
        const scenario = await LoanScenario.create({
            userId: currentUserId(req),
            name,
            principal: summary.principal,
            annualRate: summary.annualRate,
            tenureMonths: summary.tenureMonths,
            startDate: summary.startDate,
            loanType: loan.loanType || "Other",
        });
        await AuditLog.create({ userId: currentUserId(req), action: "create", entityType: "scenario", entityId: scenario._id.toString() });
        return res.status(201).json({ scenario: withSummary(scenario) });
    } catch (error) {
        console.log(error.message);
        return res.status(error.status || 500).json({ message: `create scenario error ${error.message}` });
    }
};

export const getScenario = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid scenario ID" });
        const scenario = await LoanScenario.findOne({ _id: req.params.id, userId: currentUserId(req) });
        if (!scenario) return res.status(404).json({ message: "Scenario not found" });
        return res.status(200).json({ scenario: withSummary(scenario) });
    } catch (error) {
        console.log(error.message);
        return res.status(error.status || 500).json({ message: `get scenario error ${error.message}` });
    }
};

export const renameScenario = async (req, res) => {
    try {
        const name = String(req.body.name || "").trim();
        if (!name) return res.status(400).json({ message: "Scenario name is required" });
        if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid scenario ID" });
        const scenario = await LoanScenario.findOneAndUpdate(
            { _id: req.params.id, userId: currentUserId(req) },
            { name },
            { new: true, runValidators: true },
        );
        if (!scenario) return res.status(404).json({ message: "Scenario not found" });
        await AuditLog.create({ userId: currentUserId(req), action: "rename", entityType: "scenario", entityId: scenario._id.toString(), details: { name } });
        return res.status(200).json({ scenario: withSummary(scenario) });
    } catch (error) {
        console.log(error.message);
        return res.status(error.status || 500).json({ message: `rename scenario error ${error.message}` });
    }
};

export const deleteScenario = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid scenario ID" });
        const scenario = await LoanScenario.findOneAndDelete({ _id: req.params.id, userId: currentUserId(req) });
        if (!scenario) return res.status(404).json({ message: "Scenario not found" });
        await AuditLog.create({ userId: currentUserId(req), action: "delete", entityType: "scenario", entityId: scenario._id.toString() });
        return res.status(200).json({ message: "scenario deleted successfully" });
    } catch (error) {
        console.log(error.message);
        return res.status(error.status || 500).json({ message: `delete scenario error ${error.message}` });
    }
};

export const compareScenarios = async (req, res) => {
    try {
        const { scenarioIds } = req.body;
        if (!Array.isArray(scenarioIds) || scenarioIds.length < 2 || scenarioIds.length > 3) return res.status(400).json({ message: "Choose 2 or 3 scenarios to compare" });
        if (!scenarioIds.every(isValidId)) return res.status(400).json({ message: "One or more scenario IDs are invalid" });
        const scenarios = await LoanScenario.find({ _id: { $in: scenarioIds }, userId: currentUserId(req) });
        if (scenarios.length !== scenarioIds.length) return res.status(404).json({ message: "One or more scenarios were not found" });
        return res.status(200).json({ scenarios: scenarios.map(withSummary) });
    } catch (error) {
        console.log(error.message);
        return res.status(error.status || 500).json({ message: `compare scenarios error ${error.message}` });
    }
};

export const exportScenario = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid scenario ID" });
        const scenario = await LoanScenario.findOne({ _id: req.params.id, userId: currentUserId(req) });
        if (!scenario) return res.status(404).json({ message: "Scenario not found" });
        const format = String(req.query.format || "csv").toLowerCase();
        if (format !== "csv") return res.status(400).json({ message: "CSV export is currently supported" });
        const summary = calculateLoanSummary(getLoanInputs(scenario));
        const lines = [
            "Installment,Due Date,Opening Balance,EMI,Interest,Principal,Closing Balance",
            ...summary.schedule.map((row) => [row.installmentNumber, row.dueDate, row.openingBalance, row.emi, row.interest, row.principalPaid, row.closingBalance].join(",")),
        ];
        await AuditLog.create({ userId: currentUserId(req), action: "export", entityType: "scenario", entityId: scenario._id.toString(), details: { format } });
        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader("Content-Disposition", `attachment; filename="scenario-${scenario._id}-schedule.csv"`);
        return res.send(lines.join("\n"));
    } catch (error) {
        console.log(error.message);
        return res.status(error.status || 500).json({ message: `export scenario error ${error.message}` });
    }
};
