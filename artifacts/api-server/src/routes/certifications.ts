import { Router } from "express";
import { db } from "@workspace/db";
import { certificationsTable, certificationQuestionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/certifications", async (req, res) => {
  try {
    const items = await db.select().from(certificationsTable).orderBy(certificationsTable.name);
    res.json(items.map(c => ({
      id: c.id,
      name: c.name,
      provider: c.provider,
      description: c.description,
      questionCount: c.questionCount,
      difficulty: c.difficulty as "associate" | "professional" | "specialty" | "expert",
      tags: c.tags ?? [],
    })));
  } catch (err) {
    req.log.error({ err }, "Failed to list certifications");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/certifications/:certId/questions", async (req, res) => {
  try {
    const { certId } = req.params;
    const { limit = "50" } = req.query as Record<string, string>;
    const limitNum = Math.min(parseInt(limit) || 50, 200);

    const items = await db.select().from(certificationQuestionsTable)
      .where(eq(certificationQuestionsTable.certId, certId))
      .limit(limitNum);

    res.json(items.map(q => ({
      id: q.id,
      certId: q.certId,
      question: q.question,
      options: q.options ?? [],
      correctIndex: q.correctIndex,
      explanation: q.explanation,
      domain: q.domain ?? undefined,
    })));
  } catch (err) {
    req.log.error({ err }, "Failed to get certification questions");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
