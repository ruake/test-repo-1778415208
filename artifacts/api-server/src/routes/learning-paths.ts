import { Router } from "express";
import { db } from "@workspace/db";
import { learningPathsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

function mapPath(p: typeof learningPathsTable.$inferSelect) {
  return {
    id: p.id,
    title: p.title,
    description: p.description,
    estimatedHours: p.estimatedHours,
    difficulty: p.difficulty as "beginner" | "intermediate" | "advanced",
    channels: p.channels ?? [],
    questionIds: p.questionIds ?? [],
    milestones: (p.milestones ?? []).map((m: { title: string; questionIds: string[] }) => ({
      title: m.title,
      questionIds: m.questionIds,
    })),
  };
}

router.get("/learning-paths", async (req, res) => {
  try {
    const items = await db.select().from(learningPathsTable).orderBy(learningPathsTable.title);
    res.json(items.map(mapPath));
  } catch (err) {
    req.log.error({ err }, "Failed to list learning paths");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/learning-paths/:pathId", async (req, res) => {
  try {
    const { pathId } = req.params;
    const [path] = await db.select().from(learningPathsTable).where(eq(learningPathsTable.id, pathId));
    if (!path) return res.status(404).json({ error: "Learning path not found" });
    res.json(mapPath(path));
  } catch (err) {
    req.log.error({ err }, "Failed to get learning path");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
