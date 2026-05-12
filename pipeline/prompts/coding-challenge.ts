import { buildPrompt } from './base.js'
import { getRecentChallengeTitles } from '../utils/local-data.js'

const FEW_SHOT_EXAMPLE = JSON.stringify({
  title: "RateLimiterWindow",
  description: "Implement a SlidingWindowRateLimiter class that limits a user to at most N requests in the last T seconds. The limiter must handle concurrent calls correctly and support per-user limits. Example: limiter = SlidingWindowRateLimiter(limit=3, window=10); limiter.allow('user1') → True (3 times within 10s), then → False.",
  difficulty: "medium",
  category: "Design & Implementation",
  solutionJs: `class SlidingWindowRateLimiter {
  constructor(limit, windowSecs) {
    this.limit = limit;
    this.window = windowSecs * 1000;
    this.store = new Map(); // userId -> [timestamp, ...]
  }
  allow(userId) {
    const now = Date.now();
    const cutoff = now - this.window;
    if (!this.store.has(userId)) this.store.set(userId, []);
    const times = this.store.get(userId).filter(t => t > cutoff);
    if (times.length >= this.limit) return false;
    times.push(now);
    this.store.set(userId, times);
    return true;
  }
}`,
  solutionPy: `from collections import deque
import time

class SlidingWindowRateLimiter:
    def __init__(self, limit: int, window_secs: int):
        self.limit = limit
        self.window = window_secs
        self.store: dict[str, deque] = {}

    def allow(self, user_id: str) -> bool:
        now = time.time()
        cutoff = now - self.window
        if user_id not in self.store:
            self.store[user_id] = deque()
        q = self.store[user_id]
        while q and q[0] <= cutoff:
            q.popleft()
        if len(q) >= self.limit:
            return False
        q.append(now)
        return True`,
  testCases: [
    { input: "allow('u1') x3 within window", expected: "True, True, True", isHidden: false },
    { input: "allow('u1') 4th call within window", expected: "False", isHidden: false },
    { input: "allow('u1') after window expires", expected: "True", isHidden: false },
    { input: "different users are independent", expected: "True for both", isHidden: false },
    { input: "allow('u1') with limit=1, 100 rapid calls", expected: "first True, rest False", isHidden: true },
  ],
  companies: ["Stripe", "Cloudflare"],
}, null, 2)

export function buildChallengePrompt(category: string): string {
  const recentTitles = getRecentChallengeTitles(category, 10)
  const avoidList = recentTitles.length
    ? `AVOID challenges similar to these already-generated ones:\n${recentTitles.map((t, i) => `  ${i + 1}. ${t}`).join('\n')}`
    : ''

  return buildPrompt(
    `You are a senior engineer writing challenging, real-world coding problems for technical interviews. Your problems require genuine design thinking, not just algorithmic tricks.`,
    `Create ONE coding challenge in the category: "${category}".

${avoidList}

REQUIREMENTS:
- Real-world framing — describe a genuine engineering scenario, not "given an array, find X".
- description: 100+ chars with at least one concrete input/output example.
- solutionJs: complete, runnable JavaScript function with inline comments on key decisions.
- solutionPy: complete, runnable Python function with type hints.
- testCases: 4–6 cases covering happy path, edge cases (empty input, single element, duplicates), and at least one large-input stress test (isHidden: true).
- difficulty: choose honestly based on typical interview performance.`,
    JSON.stringify({
      title: "PascalCase descriptive class or function name",
      description: "100+ chars with problem statement and concrete examples",
      difficulty: "easy|medium|hard|expert",
      category,
      solutionJs: "complete working JS with comments",
      solutionPy: "complete working Python with type hints",
      testCases: [{ input: "...", expected: "...", isHidden: false }],
      companies: ["0–3 companies known to ask this type"],
    }, null, 2),
    [FEW_SHOT_EXAMPLE],
  )
}
