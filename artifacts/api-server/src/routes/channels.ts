import { Router } from "express";
import { db } from "@workspace/db";
import { channelsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/channels", async (req, res) => {
  try {
    const channels = await db.select().from(channelsTable).orderBy(channelsTable.name);
    res.json(channels.map(c => ({
      id: c.id,
      name: c.name,
      description: c.description,
      icon: c.icon ?? undefined,
      questionCount: c.questionCount,
    })));
  } catch (err) {
    req.log.error({ err }, "Failed to list channels");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/channels/:channelId", async (req, res) => {
  try {
    const { channelId } = req.params;
    const [channel] = await db.select().from(channelsTable).where(eq(channelsTable.id, channelId));
    if (!channel) return res.status(404).json({ error: "Channel not found" });
    res.json({
      id: channel.id,
      name: channel.name,
      description: channel.description,
      icon: channel.icon ?? undefined,
      questionCount: channel.questionCount,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get channel");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
