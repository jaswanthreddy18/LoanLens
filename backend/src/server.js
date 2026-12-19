import "dotenv/config";
import cors from "cors";
import express from "express";
import connectDb from "./config/db.js";
import authRouter from "./routes/auth.route.js";
import loansRouter from "./routes/loans.route.js";
import scenariosRouter from "./routes/scenarios.route.js";
import adminRouter from "./routes/admin.route.js";

const app = express();
const port = Number(process.env.PORT ?? 3001);

app.use(cors({ origin: process.env.FRONTEND_ORIGIN ?? "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));

app.get("/api", (_req, res) => {
    return res.status(200).json({ name: "LoanLens API", version: "1.0.0" });
});
app.get("/api/health", (_req, res) => {
    return res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api/auth", authRouter);
app.use("/api/loans", loansRouter);
app.use("/api/scenarios", scenariosRouter);
app.use("/api/admin", adminRouter);

app.use((_req, res) => {
    return res.status(404).json({ message: "Route not found" });
});

app.use((error, _req, res, _next) => {
    console.error(error);
    return res.status(error.status || 500).json({
        message: error.status && error.status < 500 ? error.message : "Internal server error",
    });
});

try {
    await connectDb();
    app.listen(port, () => {
        console.log(`LoanLens API listening on http://localhost:${port}`);
    });
} catch (error) {
    console.error(`Could not start LoanLens API: ${error.message}`);
    process.exit(1);
}
