import { calculateLoanSummary, simulatePrepayment } from "../services/loan.service.js";

export const calculateLoan = async (req, res) => {
    try {
        const summary = calculateLoanSummary(req.body);
        return res.status(200).json({ summary });
    } catch (error) {
        console.log(error.message);
        return res.status(error.status || 500).json({ message: `calculate loan error ${error.message}` });
    }
};

export const simulateLoanPrepayment = async (req, res) => {
    try {
        const result = simulatePrepayment({
            loan: req.body.loan,
            prepayments: req.body.prepayments,
        });
        return res.status(200).json({ result });
    } catch (error) {
        console.log(error.message);
        return res.status(error.status || 500).json({ message: `prepayment simulation error ${error.message}` });
    }
};
