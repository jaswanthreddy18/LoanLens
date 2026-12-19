import mongoose from "mongoose";

const loanScenarioSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    principal: { type: Number, required: true, min: 1000 },
    annualRate: { type: Number, required: true, min: 0, max: 36 },
    tenureMonths: { type: Number, required: true, min: 1, max: 360 },
    startDate: { type: String, required: true },
    loanType: { type: String, enum: ["Home", "Car", "Personal", "Education", "Other"], default: "Other" },
}, { timestamps: true });

const LoanScenario = mongoose.model("LoanScenario", loanScenarioSchema);
export default LoanScenario;
