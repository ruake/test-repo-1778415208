import { Router } from "express";
import { db } from "@workspace/db";
import { blogPostsTable } from "@workspace/db";
import { eq, and, SQL } from "drizzle-orm";

const router = Router();

router.get("/blog/posts", async (req, res) => {
  try {
    const { channel, limit = "20", offset = "0" } = req.query as Record<string, string>;
    const limitNum = Math.min(parseInt(limit) || 20, 100);
    const offsetNum = parseInt(offset) || 0;

    const conditions: SQL[] = [];
    if (channel) conditions.push(eq(blogPostsTable.channel, channel));
    const where = conditions.length ? and(...conditions) : undefined;

    const items = await db.select({
      slug: blogPostsTable.slug,
      title: blogPostsTable.title,
      excerpt: blogPostsTable.excerpt,
      channel: blogPostsTable.channel,
      publishedAt: blogPostsTable.publishedAt,
      readingTimeMinutes: blogPostsTable.readingTimeMinutes,
      tags: blogPostsTable.tags,
    }).from(blogPostsTable).where(where).limit(limitNum).offset(offsetNum).orderBy(blogPostsTable.publishedAt);

    res.json(items.map(p => ({
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt,
      channel: p.channel,
      publishedAt: p.publishedAt,
      readingTimeMinutes: p.readingTimeMinutes,
      tags: p.tags ?? [],
    })));
  } catch (err) {
    req.log.error({ err }, "Failed to list blog posts");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/blog/posts/:slug", async (req, res) => {
  try {
    const { slug } = req.params;
    const [post] = await db.select().from(blogPostsTable).where(eq(blogPostsTable.slug, slug));
    if (!post) return res.status(404).json({ error: "Post not found" });
    res.json({
      slug: post.slug,
      title: post.title,
      excerpt: post.excerpt,
      channel: post.channel,
      publishedAt: post.publishedAt,
      readingTimeMinutes: post.readingTimeMinutes,
      tags: post.tags ?? [],
      body: post.body,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get blog post");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
