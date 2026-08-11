import { Router } from "express";
import { getAttemptsForTopic } from "../db.js";

export const analyticsRouter = Router();

// Simple history endpoint: returns past attempts for a topic, useful for tracking
// progress over time (e.g. plotting accuracy trend on the dashboard).
analyticsRouter.get("/history", (req, res) => {
  const topic = String(req.query.topic || "");
  if (!topic) return res.status(400).json({ error: "topic query param required" });
  const attempts = getAttemptsForTopic(topic);
  res.json(
    attempts.map((a) => ({
      attemptId: a.id,
      createdAt: a.created_at,
      accuracyPercent: a.result.accuracyPercent,
      marksObtained: a.result.marksObtained,
      totalMarks: a.result.totalMarks,
    }))
  );
});
