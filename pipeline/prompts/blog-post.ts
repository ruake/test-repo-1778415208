import { buildPrompt } from './base.js'
import { getRecentBlogTitles } from '../utils/local-data.js'

const CHANNEL_FOCUS: Record<string, string> = {
  'system-design':    'architecture patterns, scalability trade-offs, and real-world system case studies',
  'frontend':         'browser internals, rendering pipelines, performance optimization, and modern patterns',
  'backend':          'API design, service architecture, database integration, and reliability patterns',
  'devops':           'CI/CD, GitOps, infrastructure automation, and SRE practices',
  'kubernetes':       'orchestration patterns, scheduling, networking, and production operations',
  'aws':              'cloud services, cost optimization, multi-region architecture, and AWS-specific patterns',
  'database':         'query optimization, indexing strategies, consistency models, and schema design',
  'security':         'attack vectors, defense patterns, secure coding, and threat modeling',
  'ml-ai':            'ML system design, model serving, training pipelines, and production AI',
  'data-engineering': 'data pipeline architecture, streaming, lakehouse patterns, and orchestration',
  'sre':              'reliability engineering, SLOs, incident management, and observability',
}

const FEW_SHOT_EXAMPLE = JSON.stringify({
  title: "Disaggregated Prefill and Decode in LLM Serving: Implementation Trade-offs",
  slug: "disaggregated-prefill-decode-llm-serving-implementation-tradeoffs",
  summary: "How separating the prefill (prompt processing) and decode (token generation) phases onto different hardware can cut P99 latency by 40% at scale — and when it is not worth the operational complexity.",
  body: "*(1500–4000 words of markdown with at least one ```mermaid diagram, 2+ ```code blocks, a real-world analogy, step-by-step architecture narrative, and a reference to a real company case study)*",
  channel: "ml-ai",
  tags: ["llm", "inference", "system-design", "performance", "transformers"],
  readingTime: 10,
  sources: [
    { url: "https://arxiv.org/abs/2401.09671", title: "DistServe: Disaggregating Prefill and Decoding for Goodput-Optimized LLM Serving" },
    { url: "https://blog.vllm.ai/", title: "vLLM Blog" },
  ],
}, null, 2)

export function buildBlogPrompt(channel: string): string {
  const recentTitles = getRecentBlogTitles(channel, 10)
  const avoidList = recentTitles.length
    ? `AVOID topics already covered:\n${recentTitles.map((t, i) => `  ${i + 1}. ${t}`).join('\n')}`
    : ''

  const focus = CHANNEL_FOCUS[channel] ?? channel

  return buildPrompt(
    `You are a staff-level ${channel} engineer writing deeply technical content for an audience of senior engineers. You have a gift for clarity: you explain hard concepts with precise language, real code, and memorable analogies.`,
    `Write ONE complete deep-dive blog post about a specific, non-obvious ${focus} concept, pattern, or production problem.

${avoidList}

MANDATORY CONTENT ELEMENTS (all required):
1. Mermaid diagram — at least one \`\`\`mermaid diagram (flowchart, sequence, or architecture) illustrating the core concept.
2. Code blocks — at least two \`\`\`language fenced blocks showing real, runnable implementation patterns.
3. Real-world analogy — at least one "imagine..." / "think of it as..." analogy to make the concept intuitive.
4. Step-by-step narrative — explain the architecture or flow in plain paragraph prose, not just bullets.
5. Production case study — reference a specific company (e.g., Discord, Netflix, Cloudflare, Stripe) and what they actually did.

CONTENT STANDARDS:
- title: specific and searchable (not "Introduction to X" or "Overview of Y"), 30–120 chars.
- body: 1500–4000 words of rich markdown. Dense. No fluff.
- summary: 100–400 chars describing what the reader will concretely learn.
- sources: 2–5 real, reachable URLs (engineering blogs, docs, papers, RFCs).
- readingTime: realistic estimate in minutes (body_word_count / 200, rounded up).`,
    JSON.stringify({
      title: "specific, searchable title (30–120 chars)",
      slug: "kebab-case-url-slug",
      summary: "100–400 chars — what the reader will concretely learn",
      body: "full markdown (1500–4000 words) with mermaid diagrams, code blocks, analogy, narrative, and case study",
      channel,
      tags: ["3–8 specific technical tags"],
      readingTime: 10,
      sources: [{ url: "https://real-url.example.com", title: "Source title" }],
    }, null, 2),
    [FEW_SHOT_EXAMPLE],
  )
}
