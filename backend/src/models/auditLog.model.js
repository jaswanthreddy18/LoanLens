import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    action: { type: String, required: true },
    entityType: { type: String, required: true },
    entityId: { type: String, default: null },
    details: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: { createdAt: true, updatedAt: false } });

auditLogSchema.pre("findOneAndDelete", function () {
    throw new Error("Audit log entries cannot be deleted");
});
auditLogSchema.pre("deleteMany", function () {
    throw new Error("Audit log entries cannot be deleted");
});

export default mongoose.model("AuditLog", auditLogSchema);
