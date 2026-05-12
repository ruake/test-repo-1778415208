import { buildPrompt } from './base.js'
import { getRecentQuestions } from '../utils/local-data.js'

const CHANNEL_EXPERTISE: Record<string, string> = {
  'algorithms':        'algorithms, data structures, and competitive programming',
  'aws':               'Amazon Web Services and cloud infrastructure',
  'backend':           'backend engineering, APIs, and distributed systems',
  'behavioral':        'engineering leadership, team dynamics, and career growth',
  'data-engineering':  'data pipelines, ETL, streaming, and warehousing',
  'database':          'relational and NoSQL databases, query optimization',
  'devops':            'CI/CD, infrastructure as code, and operational excellence',
  'docker':            'containerization, Docker, and container orchestration',
  'frontend':          'frontend engineering, React, performance, and browser APIs',
  'kubernetes':        'Kubernetes, container orchestration, and cluster management',
  'linux':             'Linux systems, kernel internals, and shell scripting',
  'ml-ai':             'machine learning, model training, and ML systems design',
  'networking':        'network protocols, distributed systems, and TCP/IP',
  'python':            'Python, its ecosystem, and Pythonic patterns',
  'security':          'application security, cryptography, and threat modeling',
  'sre':               'site reliability engineering, SLOs, and incident response',
  'system-design':     'large-scale distributed systems and architecture trade-offs',
  'terraform':         'infrastructure as code, Terraform, and cloud provisioning',
}

const SCENARIO_STARTERS = [
  'You are designing',
  'A system is experiencing',
  'Your team needs to',
  'Your company is migrating',
  'A production incident has revealed',
  'You have been asked to review',
  'A client is reporting',
]

const FEW_SHOT_EXAMPLES = [
  JSON.stringify({
    question: "You are designing a notification system that needs to deliver 10M push notifications per day to mobile users across 3 continents. How would you architect the delivery pipeline?",
    answer: "Use a fan-out queue architecture: an event bus (Kafka) receives notification requests, then a partitioned worker fleet reads by user region and calls regional push gateways (APNs for iOS, FCM for Android). Each worker batch-sizes requests to 500 to match gateway throughput limits. Dead-letter queues capture failed deliveries for retry with exponential backoff capped at 3 attempts. A Redis sorted set enforces per-user rate limits (max 5/hour) to prevent spam. Deploy workers in US-East, EU-West, and AP-Southeast using latency-based DNS routing.",
    tldr: "Fan out via Kafka into regional workers, batch push-gateway calls, DLQ retries, Redis rate limiting.",
    eli5: "Imagine a postal service delivering 10 million letters a day. Instead of one giant post office, you build three regional sorting centers. Letters arrive at a central depot, get sorted by destination region, and local centers handle final delivery. If a delivery fails, you set it aside and try again later.",
    difficulty: "hard",
    tags: ["system-design", "notifications", "kafka", "push-notifications", "rate-limiting"],
    companies: ["Meta", "Uber", "Airbnb"],
    diagram: null,
    voiceKeywords: ["fan-out", "Kafka", "APNs", "FCM", "dead-letter queue", "rate limiting", "regional workers"],
    voiceSuitable: true,
  }, null, 2),
  JSON.stringify({
    question: "A system is experiencing thundering-herd cache misses that spike your database CPU to 100% every time the cache is flushed. How do you solve this?",
    answer: "Apply three complementary techniques. First, probabilistic early expiration (PER): before a key expires, a small fraction of requests proactively refresh it, spreading the load. Second, mutex/promise coalescing: when a cache miss occurs, only the first request fetches from the DB; all others await the same promise. Third, stale-while-revalidate: serve the old cached value immediately while a background job refreshes it asynchronously. Additionally, use jittered TTLs so keys do not expire simultaneously, and add a circuit breaker that returns a degraded response if DB load exceeds a threshold.",
    tldr: "Combine PER early refresh, mutex coalescing, stale-while-revalidate, and jittered TTLs to eliminate thundering herds.",
    eli5: "Think of a bakery where everyone shows up the moment bread runs out. Instead of making everyone wait and the oven exploding, you start baking a little before it runs out, limit the queue to one order at a time, and hand out day-old bread while the fresh batch bakes.",
    difficulty: "hard",
    tags: ["caching", "database", "redis", "thundering-herd", "performance"],
    companies: ["Cloudflare", "Netflix", "Twitter"],
    diagram: null,
    voiceKeywords: ["thundering herd", "cache stampede", "probabilistic expiration", "mutex coalescing", "stale-while-revalidate", "jitter"],
    voiceSuitable: true,
  }, null, 2),
]

export function buildQuestionPrompt(channel: string): string {
  const recentQs = getRecentQuestions(channel, 20)
  const avoidList = recentQs.length
    ? `AVOID questions similar to any of these already-generated questions:\n${recentQs.map((q, i) => `  ${i + 1}. ${q}`).join('\n')}`
    : ''

  const expertise = CHANNEL_EXPERTISE[channel] ?? channel
  const starterHint = SCENARIO_STARTERS[Math.floor(Math.random() * SCENARIO_STARTERS.length)]!

  return buildPrompt(
    `You are a senior engineer with 15+ years of experience in ${expertise}, who has conducted 500+ technical interviews at FAANG and high-growth startups.`,
    `Write ONE original, deep technical interview question about ${channel}.

${avoidList}

REQUIREMENTS:
- Start the question with a concrete scenario, e.g. "${starterHint} ..."
- Test deep understanding and practical judgment — not surface recall or definitions.
- answer: 150–500 chars of dense plain text (no markdown, no bullets). Describe what a strong candidate would say.
- tldr: 20–150 chars, must start with an action verb (e.g. "Use", "Apply", "Combine", "Partition").
- eli5: 50–500 chars using a real-world analogy a non-engineer would understand.
- diagram: valid Mermaid syntax only if it genuinely aids understanding of architecture/flow; otherwise null.
- voiceSuitable: true only when the answer can be spoken naturally aloud without code or diagrams.`,
    JSON.stringify({
      question: "scenario-based question ending with ?",
      answer: "150–500 chars plain text — what a strong candidate says",
      tldr: "20–150 chars, starts with a verb",
      eli5: "50–500 chars, real-world analogy, zero jargon",
      difficulty: "easy|medium|hard|expert",
      tags: ["2–8 specific technical tags"],
      companies: ["0–5 real companies where this topic is relevant"],
      diagram: "mermaid syntax string or null",
      voiceKeywords: ["5–10 key terms an interviewer would listen for"],
      voiceSuitable: true,
    }, null, 2),
    FEW_SHOT_EXAMPLES,
  )
}
