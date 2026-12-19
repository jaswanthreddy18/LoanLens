import mongoose from "mongoose";

const systemConfigSchema = new mongoose.Schema({
    maxLoanAmount: { type: Number, default: 10000000 },
    maxRate: { type: Number, default: 36 },
    maxTenureMonths: { type: Number, default: 360 },
    maxScenarios: { type: Number, default: 100 },
}, { timestamps: true });

export default mongoose.model("SystemConfig", systemConfigSchema);
