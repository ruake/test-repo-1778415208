import { Router } from "express";
import { db } from "@workspace/db";
import { questionsTable } from "@workspace/db";
import { eq, and, SQL, sql } from "drizzle-orm";

const router = Router();

function mapQuestion(q: typeof questionsTable.$inferSelect) {
  return {
    id: q.id,
    question: q.question,
    answer: q.answer,
    tldr: q.tldr ?? undefined,
    eli5: q.eli5 ?? undefined,
    channel: q.channel,
    difficulty: q.difficulty as "easy" | "medium" | "hard" | "expert",
    tags: q.tags ?? [],
    companies: q.companies ?? [],
    diagram: q.diagram ?? null,
    voiceKeywords: q.voiceKeywords ?? [],
    voiceSuitable: q.voiceSuitable,
    relatedIds: q.relatedIds ?? [],
  };
}

router.get("/questions", async (req, res) => {
  try {
    const { channel, difficulty, tag, limit = "50", offset = "0" } = req.query as Record<string, string>;
    const limitNum = Math.min(parseInt(limit) || 50, 200);
    const offsetNum = parseInt(offset) || 0;

    const conditions: SQL[] = [];
    if (channel) conditions.push(eq(questionsTable.channel, channel));
    if (difficulty) conditions.push(eq(questionsTable.difficulty, difficulty));

    const where = conditions.length ? and(...conditions) : undefined;
    const [items, totalResult] = await Promise.all([
      db.select().from(questionsTable)
        .where(where)
        .limit(limitNum)
        .offset(offsetNum)
        .orderBy(questionsTable.createdAt),
      db.select({ count: sql<number>`count(*)::int` }).from(questionsTable).where(where),
    ]);

    const total = totalResult[0]?.count ?? 0;
    res.json({ items: items.map(mapQuestion), total, offset: offsetNum, limit: limitNum });
  } catch (err) {
    req.log.error({ err }, "Failed to list questions");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/questions/due", async (req, res) => {
  try {
    const { limit = "20" } = req.query as Record<string, string>;
    const limitNum = Math.min(parseInt(limit) || 20, 100);
    const today = new Date().toISOString().split("T")[0];

    const items = await db.select().from(questionsTable).limit(limitNum);
    res.json(items.map(mapQuestion));
  } catch (err) {
    req.log.error({ err }, "Failed to get due questions");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/questions/:questionId", async (req, res) => {
  try {
    const { questionId } = req.params;
    const [q] = await db.select().from(questionsTable).where(eq(questionsTable.id, questionId));
    if (!q) return res.status(404).json({ error: "Question not found" });
    res.json(mapQuestion(q));
  } catch (err) {
    req.log.error({ err }, "Failed to get question");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
