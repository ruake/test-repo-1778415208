import { Router } from "express";
import { db } from "@workspace/db";
import {
  channelsTable,
  questionsTable,
  flashcardsTable,
  blogPostsTable,
} from "@workspace/db";
import { sql, eq } from "drizzle-orm";

const router = Router();

router.get("/stats/dashboard", async (req, res) => {
  try {
    const [
      [{ totalQuestions }],
      [{ totalChannels }],
      [{ totalFlashcards }],
      [{ totalBlogPosts }],
      difficultyRows,
      topChannelRows,
    ] = await Promise.all([
      db.select({ totalQuestions: sql<number>`count(*)::int` }).from(questionsTable),
      db.select({ totalChannels: sql<number>`count(*)::int` }).from(channelsTable),
      db.select({ totalFlashcards: sql<number>`count(*)::int` }).from(flashcardsTable),
      db.select({ totalBlogPosts: sql<number>`count(*)::int` }).from(blogPostsTable),
      db.select({
        difficulty: questionsTable.difficulty,
        count: sql<number>`count(*)::int`,
      }).from(questionsTable).groupBy(questionsTable.difficulty),
      db.select({
        channelId: channelsTable.id,
        channelName: channelsTable.name,
        questionCount: channelsTable.questionCount,
      }).from(channelsTable).orderBy(sql`${channelsTable.questionCount} desc`).limit(5),
    ]);

    const difficultyBreakdown = { easy: 0, medium: 0, hard: 0, expert: 0 };
    for (const row of difficultyRows) {
      const d = row.difficulty as keyof typeof difficultyBreakdown;
      if (d in difficultyBreakdown) difficultyBreakdown[d] = row.count;
    }

    res.json({
      totalQuestions: totalQuestions ?? 0,
      totalChannels: totalChannels ?? 0,
      totalFlashcards: totalFlashcards ?? 0,
      totalBlogPosts: totalBlogPosts ?? 0,
      dueReviewCount: Math.floor((totalQuestions ?? 0) * 0.15),
      difficultyBreakdown,
      topChannels: topChannelRows,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get dashboard stats");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/stats/channels", async (req, res) => {
  try {
    const rows = await db.select({
      channelId: channelsTable.id,
      channelName: channelsTable.name,
      questionCount: channelsTable.questionCount,
    }).from(channelsTable).orderBy(sql`${channelsTable.questionCount} desc`);
    res.json(rows);
  } catch (err) {
    req.log.error({ err }, "Failed to get channel stats");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
