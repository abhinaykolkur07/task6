import express from "express";
import cors from "cors";
import "dotenv/config";
import { quizRouter } from "./routes/quiz.js";
import { gradeRouter } from "./routes/grade.js";
import { analyticsRouter } from "./routes/analytics.js";
import "./db.js"; // ensure tables are created on boot

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.use("/api/quiz", quizRouter);
app.use("/api/grade", gradeRouter);
app.use("/api/analytics", analyticsRouter);

const PORT = Number(process.env.PORT) || 4000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`AI Quiz backend running on port ${PORT}`);
});
