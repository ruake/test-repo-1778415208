import { Router } from "express";
import { db } from "@workspace/db";
import { flashcardsTable } from "@workspace/db";
import { eq, and, SQL } from "drizzle-orm";

const router = Router();

router.get("/flashcards", async (req, res) => {
  try {
    const { channel, limit = "50" } = req.query as Record<string, string>;
    const limitNum = Math.min(parseInt(limit) || 50, 200);

    const conditions: SQL[] = [];
    if (channel) conditions.push(eq(flashcardsTable.channel, channel));
    const where = conditions.length ? and(...conditions) : undefined;

    const items = await db.select().from(flashcardsTable).where(where).limit(limitNum);
    res.json(items.map(f => ({
      id: f.id,
      front: f.front,
      back: f.back,
      channel: f.channel,
      tags: f.tags ?? [],
      difficulty: f.difficulty as "easy" | "medium" | "hard" | "expert",
    })));
  } catch (err) {
    req.log.error({ err }, "Failed to list flashcards");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
