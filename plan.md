# Open Interview v2 — Enterprise Build Plan

> Brand new project. Free technical interview prep platform.
> AI: `opencode` CLI via `spawn()` only — no API keys, no cost.
> Deployment: GitHub Pages (static site, no backend, no database at runtime).

---

## Table of Contents
1. [Project Overview](#1-project-overview)
2. [Design System](#2-design-system)
3. [Frontend Architecture](#3-frontend-architecture)
4. [Content Pipeline](#4-content-pipeline)
5. [LinkedIn Publishing](#5-linkedin-publishing)
6. [Data Layer](#6-data-layer)
7. [UX & Interactions](#7-ux--interactions)
8. [CI/CD & DevOps](#8-cicd--devops)
9. [Implementation Phases](#9-implementation-phases)

---

## 1. Project Overview

### What it is
Free technical interview prep: 1000+ questions across 30+ topics, certifications, coding challenges, flashcards, voice practice, blog. No account required. Works offline.

### Core constraints
- **AI**: `opencode` CLI only — `spawn('opencode', ['run', '--model', model, '--format', 'json', prompt])` — free, no API keys
- **Deployment**: GitHub Pages — pure static site, no server, no database at runtime
- **User data**: `localStorage` + `IndexedDB` only — no accounts, no sync
- **Offline**: full functionality after first load via Service Worker

### Tech stack
```
Frontend:   React 19 + Vite + TypeScript + Tailwind CSS v4 + shadcn/ui + Wouter
State:      Zustand (3 stores) + React Query (static JSON fetches)
Testing:    Vitest + Playwright
Pipeline:   Node.js scripts + opencode CLI (runs in GitHub Actions only)
Deploy:     GitHub Pages via actions/deploy-pages
```

### Project structure
```
/
├── client/                  # React SPA → builds to dist/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/          # shadcn/ui primitives
│   │   │   ├── domain/      # feature components
│   │   │   └── layout/      # AppShell, ExamLayout
│   │   ├── pages/           # 15 route pages
│   │   ├── store/           # 3 Zustand stores
│   │   ├── hooks/           # reusable hooks
│   │   ├── lib/             # utilities, SM-2, query client
│   │   └── styles/
│   │       └── tokens.css   # single design token file
│   └── public/
│       ├── data/            # static JSON (copied from /data at build)
│       └── sw.js            # service worker
├── pipeline/                # content generation (GitHub Actions only)
│   ├── cli.ts
│   ├── orchestrator.ts
│   ├── schema/
│   ├── stages/
│   ├── prompts/
│   ├── quality/
│   └── linkedin/
├── data/                    # generated content (committed to git)
│   ├── meta/
│   ├── questions/
│   ├── blog/
│   ├── certifications/
│   └── ...
├── .github/workflows/
└── tests/e2e/
```

---

## 2. Design System

### 2.1 Token file

One file. No CSS framework conflicts. Maps to Tailwind via `@theme`.

```css
/* client/src/styles/tokens.css */
:root {
  /* Backgrounds */
  --bg-base:     #0D0D10;
  --bg-elevated: #111116;
  --bg-overlay:  #16161C;
  --bg-subtle:   #1C1C24;

  /* Text — all meet WCAG AA on bg-base */
  --text-primary:   #EBEBF0;  /* 14.2:1 AAA */
  --text-secondary: #9898AE;  /*  4.7:1 AA  */
  --text-tertiary:  #5C5C72;
  --text-disabled:  #3D3D4E;

  /* Borders */
  --border:        rgba(255,255,255,0.08);
  --border-strong: rgba(255,255,255,0.16);
  --border-focus:  #7C3AED;

  /* Brand */
  --brand:        #7C3AED;
  --brand-hover:  #8B5CF6;
  --brand-subtle: rgba(124,58,237,0.15);
  --brand-accent: #06B6D4;

  /* Status */
  --success: #34D399;  --success-bg: rgba(16,185,129,0.12);
  --warning: #FBBF24;  --warning-bg: rgba(245,158,11,0.12);
  --error:   #FB7185;  --error-bg:   rgba(244,63,94,0.12);
  --info:    #38BDF8;  --info-bg:    rgba(6,182,212,0.12);

  /* SRS recall */
  --recall-again: #F43F5E;
  --recall-hard:  #F59E0B;
  --recall-good:  #06B6D4;
  --recall-easy:  #10B981;

  /* Motion */
  --ease-enter:    cubic-bezier(0.0, 0.0, 0.2, 1);
  --ease-exit:     cubic-bezier(0.4, 0.0, 1.0, 1);
  --ease-standard: cubic-bezier(0.4, 0.0, 0.2, 1);
  --ease-bounce:   cubic-bezier(0.34, 1.56, 0.64, 1);
}

.light {
  --bg-base:        #FFFFFF;
  --bg-elevated:    #F5F5F8;
  --text-primary:   #111116;
  --text-secondary: #5C5C72;
  --border:         rgba(0,0,0,0.08);
  --border-strong:  rgba(0,0,0,0.16);
  --success: #059669; --warning: #D97706;
  --error:   #E11D48; --info:    #0284C7;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

### 2.2 Tailwind config

```typescript
// tailwind.config.ts
export default {
  darkMode: 'class',
  content: ['./client/src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: { base: 'var(--bg-base)', elevated: 'var(--bg-elevated)', overlay: 'var(--bg-overlay)', subtle: 'var(--bg-subtle)' },
        text: { primary: 'var(--text-primary)', secondary: 'var(--text-secondary)', tertiary: 'var(--text-tertiary)' },
        border: { DEFAULT: 'var(--border)', strong: 'var(--border-strong)', focus: 'var(--border-focus)' },
        brand: { DEFAULT: 'var(--brand)', hover: 'var(--brand-hover)', subtle: 'var(--brand-subtle)' },
        recall: { again: 'var(--recall-again)', hard: 'var(--recall-hard)', good: 'var(--recall-good)', easy: 'var(--recall-easy)' },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
}
```

### 2.3 Component specs

**Buttons** (height × h-padding × font-size × border-radius):
```
sm: 28×10×13×6px
md: 36×14×14×6px  ← default
lg: 44×20×15×8px

Variants:
  primary:     bg var(--brand), text white, hover bg var(--brand-hover)
  secondary:   transparent, border var(--border-strong), hover bg rgba(255,255,255,0.06)
  ghost:       transparent, no border, hover bg rgba(255,255,255,0.06)
  destructive: bg var(--error-bg), text var(--error), border rgba(244,63,94,0.30)

All: focus outline 2px solid var(--border-focus) offset 2px | disabled opacity 0.4
```

**Question card** (the most important component):
```
Desktop ≥768px: CSS Grid 1fr 1fr, gap 24px, padding 24px
  Left col:  question text 15px/1.625, difficulty badge top-right, channel tag below
  Right col: answer panel
    Hidden:   max-height 0, overflow hidden, opacity 0
    Revealed: max-height 600px, opacity 1
    Transition: 300ms var(--ease-enter)

Recall buttons (shown after reveal):
  Layout: 4 buttons in a row, gap 8px, margin-top 20px
  Size:   height 36px, min-width 72px, radius 6px, font 13px/500
  again:  bg rgba(244,63,94,0.12), text #FB7185, border rgba(244,63,94,0.30), kbd [1]
  hard:   bg rgba(245,158,11,0.12), text #FBBF24, border rgba(245,158,11,0.30), kbd [2]
  good:   bg rgba(6,182,212,0.12),  text #38BDF8, border rgba(6,182,212,0.30),  kbd [3]
  easy:   bg rgba(16,185,129,0.12), text #34D399, border rgba(16,185,129,0.30), kbd [4]

Mobile <768px: single column, answer below question, same reveal animation

XP toast: fixed bottom-24px right-24px (mobile: bottom-80px)
  bg var(--bg-overlay), border 1px solid rgba(124,58,237,0.30), radius 8px, pad 12px 16px
  Enter: translateY(8px)→0 + opacity 0→1, 300ms var(--ease-bounce)
  Auto-dismiss: 2500ms
```

**Navigation:**
```
Desktop: left sidebar 240px, collapses to 56px icon-only, transition 200ms
Mobile:  bottom tab bar 56px + env(safe-area-inset-bottom), 5 items
Active:  bg var(--brand-subtle), left border 2px solid var(--brand) (desktop)
         icon+label color #A78BFA (mobile)
```

---

## 3. Frontend Architecture

### 3.1 Pages (15 total)

| Route | Page | Purpose |
|---|---|---|
| `/` | `HomePage` | Daily goal, streak, featured topics, recent blog |
| `/practice` | `PracticePage` | All practice modes: quick / focused / exam / voice |
| `/practice/:id` | `PracticePage` | Deep-link to specific question |
| `/channels` | `ChannelsPage` | Browse all topic channels |
| `/channels/:id` | `ChannelDetailPage` | Channel overview + start practice |
| `/learn` | `LearnPage` | Learning paths + flashcards hub |
| `/learn/paths/:id` | `LearningPathPage` | Curated path with ordered topics |
| `/learn/certs/:id` | `CertificationPage` | Cert overview + practice + mock exam |
| `/flashcards` | `FlashcardsPage` | Flashcard review mode |
| `/blog` | `BlogPage` | Blog post list with search + filters |
| `/blog/:slug` | `BlogPostPage` | Single blog post |
| `/profile` | `ProfilePage` | XP, badges, streak, settings |
| `/history` | `HistoryPage` | Answer history + SRS review queue |
| `/bookmarks` | `BookmarksPage` | Saved questions |
| `*` | `NotFoundPage` | 404 |

### 3.2 Component structure

```
client/src/components/
  ui/                          # shadcn/ui primitives (Button, Card, Dialog, etc.)
  domain/
    question/
      QuestionCard.tsx          # question text + metadata display
      AnswerPanel.tsx           # CSS-only reveal animation
      RecallRating.tsx          # again/hard/good/easy buttons + keyboard shortcuts
      DiagramViewer.tsx         # lazy-loaded Mermaid renderer
    practice/
      PracticeSession.tsx       # unified orchestrator — 4 modes
      ModeSelector.tsx          # quick / focused / exam / voice picker
      SessionTimer.tsx          # countdown for exam mode
      VoiceRecorder.tsx         # MediaRecorder + transcript display
    gamification/
      XPToast.tsx               # transient +XP notification
      DailyGoalRing.tsx         # SVG progress ring
      StreakBadge.tsx           # flame icon + count
    learning/
      ChannelCard.tsx
      CertificationCard.tsx
      LearningPathCard.tsx
      FlashCard.tsx             # front/back with flip animation
    blog/
      PostCard.tsx
      PostBody.tsx              # markdown renderer
      TableOfContents.tsx       # scrollspy TOC
  layout/
    AppShell.tsx                # sidebar + topbar + main outlet
    ExamLayout.tsx              # distraction-free, timer top, no nav
```

### 3.3 State: 3 Zustand stores

```typescript
// store/practice.store.ts
interface PracticeState {
  mode: 'quick' | 'focused' | 'exam' | 'voice' | null
  queue: string[]           // question IDs in session order
  currentIndex: number
  revealed: boolean
  responses: Record<string, 'again' | 'hard' | 'good' | 'easy'>
  startSession(mode: PracticeMode, ids: string[]): void
  revealAnswer(): void
  rateQuestion(id: string, rating: Rating): void
  nextQuestion(): void
  endSession(): void
}

// store/progress.store.ts — persisted to localStorage
interface ProgressState {
  xp: number
  level: number                          // floor(xp / 200) + 1
  streak: number
  lastPracticeDate: string | null
  dailyGoal: number                      // default 10
  dailyCount: number
  dailyCountDate: string | null
  badges: Badge[]
  srsCards: Record<string, ReviewCard>   // SM-2 card states
  bookmarks: string[]                    // question IDs
  addXP(amount: number): void
  recordAnswer(questionId: string, rating: Rating): void
  setDailyGoal(n: number): void
}

// store/ui.store.ts
interface UIState {
  theme: 'dark' | 'light'
  sidebarCollapsed: boolean
  searchOpen: boolean
  toasts: XPToast[]
  setTheme(t: 'dark' | 'light'): void
  toggleSidebar(): void
  openSearch(): void
  addToast(amount: number, reason: string): void
  dismissToast(id: string): void
}
```

### 3.4 SM-2 Spaced Repetition

```typescript
// lib/sm2.ts
export interface ReviewCard {
  questionId:  string
  interval:    number    // days until next review
  repetitions: number
  easeFactor:  number    // 1.3–2.5, starts at 2.5
  dueDate:     string    // ISO date
  lastReview:  string
}

const QUALITY = { again: 0, hard: 2, good: 4, easy: 5 } as const

export function calculateNextReview(card: ReviewCard | undefined, rating: keyof typeof QUALITY): ReviewCard {
  const q = QUALITY[rating]
  let { interval = 1, repetitions = 0, easeFactor = 2.5 } = card ?? {}

  if (q < 3) {
    interval = 1; repetitions = 0
  } else {
    interval = repetitions === 0 ? 1 : repetitions === 1 ? 6 : Math.round(interval * easeFactor)
    repetitions++
  }
  easeFactor = Math.max(1.3, easeFactor + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))

  const due = new Date()
  due.setDate(due.getDate() + interval)

  return {
    questionId: card?.questionId ?? '',
    interval, repetitions, easeFactor,
    dueDate:    due.toISOString().split('T')[0],
    lastReview: new Date().toISOString().split('T')[0],
  }
}

export function buildSRSQueue(allIds: string[], cards: Record<string, ReviewCard>, maxNew = 20): string[] {
  const today = new Date().toISOString().split('T')[0]
  const due   = Object.values(cards).filter(c => c.dueDate <= today)
                  .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
                  .map(c => c.questionId)
  const seen  = new Set(Object.keys(cards))
  const fresh = allIds.filter(id => !seen.has(id)).slice(0, maxNew)
  return [...due, ...fresh]
}
```

### 3.5 Data fetching (static JSON only)

```typescript
// lib/query-client.ts
import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: Infinity,         // static files never go stale
      gcTime: 1000 * 60 * 60,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      retry: 1,
    },
  },
})

export const fetchers = {
  channels:       ()           => fetch('/data/meta/channels.json').then(r => r.json()),
  questions:      (ch: string) => fetch(`/data/questions/${ch}.json`).then(r => r.json()),
  certifications: ()           => fetch('/data/certifications.json').then(r => r.json()),
  learningPaths:  ()           => fetch('/data/learning-paths.json').then(r => r.json()),
  blogPosts:      ()           => fetch('/data/blog-posts.json').then(r => r.json()),
  blogPost:       (slug: string) => fetch(`/data/blog/slugs/${slug}.json`).then(r => r.json()),
  challenges:     ()           => fetch('/data/coding-challenges.json').then(r => r.json()),
  flashcards:     ()           => fetch('/data/flashcards/all.json').then(r => r.json()),
}
```

### 3.6 Bundle targets

```typescript
// vite.config.ts
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: ['es2020', 'chrome90', 'firefox88', 'safari14'],
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react':   ['react', 'react-dom'],
          'vendor-query':   ['@tanstack/react-query'],
          'vendor-zustand': ['zustand'],
          'vendor-ui':      ['@radix-ui/react-dialog', 'class-variance-authority', 'clsx', 'tailwind-merge'],
          'async-mermaid':  ['mermaid'],        // lazy — only when diagram field non-null
          'async-charts':   ['recharts'],       // lazy — profile stats only
          'async-markdown': ['react-markdown'], // lazy — blog posts only
        },
      },
    },
  },
})
```

Target: **< 150KB initial JS gzipped**

### 3.7 Service Worker

```javascript
// client/public/sw.js
const DATA_CACHE   = 'oi-data-v2'
const STATIC_CACHE = 'oi-static-v2'

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)

  // Data files: cache-first, background update
  if (url.pathname.startsWith('/data/')) {
    e.respondWith(caches.open(DATA_CACHE).then(async cache => {
      const cached = await cache.match(e.request)
      const fresh  = fetch(e.request).then(r => { cache.put(e.request, r.clone()); return r })
      return cached ?? fresh
    }))
    return
  }

  // Static assets: cache-first
  if (url.pathname.match(/\.(js|css|woff2|png|svg|webp)$/)) {
    e.respondWith(caches.match(e.request).then(c => c ?? fetch(e.request)))
    return
  }

  // HTML: network-first, fallback to index.html
  e.respondWith(fetch(e.request).catch(() => caches.match('/index.html')))
})
```

---

## 4. Content Pipeline

Runs in **GitHub Actions only**. Never ships to the user. Generates JSON files committed to `data/`.

### 4.1 Structure

```
pipeline/
  cli.ts              # node pipeline/cli.ts --type question --channel system-design --count 10
  orchestrator.ts     # runPipeline() with semaphore concurrency control
  schema/
    content.ts        # Zod schemas for all 5 content types
  stages/
    generate.ts       # calls opencode CLI via spawn()
    validate.ts       # Zod parse + quality score + duplicate check
    enrich.ts         # Mermaid validation, related IDs
    store.ts          # write to data/*.json + update manifest
  prompts/
    base.ts           # buildPrompt(role, instructions, outputSchema, examples)
    question.ts
    flashcard.ts
    blog-post.ts
    certification.ts
    coding-challenge.ts
  quality/
    scorer.ts         # 4-dimension quality score
    thresholds.ts     # pass thresholds per content type
    duplicate.ts      # TF-IDF cosine similarity
```

### 4.2 opencode integration

```typescript
// pipeline/stages/generate.ts
import { spawn } from 'child_process'

export async function callOpencode(prompt: string, model = 'opencode/gpt-5-nano'): Promise<string> {
  return new Promise((resolve, reject) => {
    let out = ''
    const proc = spawn('opencode', ['run', '--model', model, '--format', 'json', prompt], {
      env: { ...process.env, NODE_OPTIONS: '--max-old-space-size=512' },
      timeout: 300_000,
    })
    proc.stdout.on('data', d => out += d)
    proc.stderr.on('data', d => out += d)
    proc.on('close', code => out ? resolve(out) : reject(new Error(`opencode exited ${code}`)))
    proc.on('error', reject)
  })
}

export function parseResponse(raw: string): unknown | null {
  const lines = raw.split('\n').filter(l => l.trim())
  let text = ''
  for (const line of lines) {
    try { const e = JSON.parse(line); if (e.type === 'text') text += e.part?.text ?? '' } catch {}
  }
  text = text || raw
  if (!text.trim()) return null

  // Try direct JSON parse
  try { return JSON.parse(text.trim()) } catch {}

  // Extract from code block
  const m = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/)
  if (m) try { return JSON.parse(m[1]) } catch {}

  // Extract first JSON object
  const s = text.indexOf('{'), e = text.lastIndexOf('}')
  if (s !== -1 && e > s) try { return JSON.parse(text.slice(s, e + 1)) } catch {}

  return null
}
```

### 4.3 Unified content schema

```typescript
// pipeline/schema/content.ts
import { z } from 'zod'

const Meta = z.object({
  id:               z.string(),
  type:             z.enum(['question','flashcard','blog_post','certification','coding_challenge']),
  sourcePromptHash: z.string(),
  generatedAt:      z.string().datetime(),
  qualityScore:     z.number().min(0).max(100).optional(),
})

export const QuestionSchema = Meta.extend({
  type:          z.literal('question'),
  question:      z.string().min(10).endsWith('?'),
  answer:        z.string().min(150).max(500),
  tldr:          z.string().min(20).max(150),
  eli5:          z.string().min(50).max(500),
  channel:       z.string(),
  difficulty:    z.enum(['easy','medium','hard','expert']),
  tags:          z.array(z.string()).max(8),
  companies:     z.array(z.string()).max(5),
  diagram:       z.string().nullable(),
  voiceKeywords: z.array(z.string()).max(10),
  voiceSuitable: z.boolean(),
  relatedIds:    z.array(z.string()).max(5).default([]),
})

export const FlashcardSchema = Meta.extend({
  type:       z.literal('flashcard'),
  front:      z.string().min(10).max(120),
  back:       z.string().min(20).max(400),
  channel:    z.string(),
  difficulty: z.enum(['easy','medium','hard']),
})

export const BlogPostSchema = Meta.extend({
  type:        z.literal('blog_post'),
  title:       z.string().min(20).max(100),
  slug:        z.string().regex(/^[a-z0-9-]+$/),
  summary:     z.string().min(50).max(300),
  body:        z.string().min(800),
  channel:     z.string(),
  tags:        z.array(z.string()).max(8),
  readingTime: z.number().int().min(1),
  sources:     z.array(z.object({ url: z.string().url(), title: z.string() })).max(10),
})

export const CertQuestionSchema = Meta.extend({
  type:         z.literal('certification'),
  certId:       z.string(),
  domain:       z.string(),
  question:     z.string().min(20),
  options:      z.tuple([z.string(), z.string(), z.string(), z.string()]),
  correctIndex: z.number().int().min(0).max(3),
  explanation:  z.string().min(100),
  difficulty:   z.enum(['easy','medium','hard']),
})

export const CodingChallengeSchema = Meta.extend({
  type:        z.literal('coding_challenge'),
  title:       z.string(),
  description: z.string().min(100),
  difficulty:  z.enum(['easy','medium','hard','expert']),
  category:    z.string(),
  solutionJs:  z.string().min(50),
  solutionPy:  z.string().min(50),
  testCases:   z.array(z.object({ input: z.string(), expected: z.string() })).min(3).max(8),
  companies:   z.array(z.string()).max(5),
})
```

### 4.4 Orchestrator

```typescript
// pipeline/orchestrator.ts
import { callOpencode, parseResponse } from './stages/generate.js'
import { buildPrompt }                 from './prompts/base.js'
import { getSchema }                   from './schema/content.js'
import { scoreContent, THRESHOLDS }    from './quality/scorer.js'
import { isDuplicate }                 from './quality/duplicate.js'
import { storeContent, isAlreadyRun }  from './stages/store.js'
import { createHash }                  from 'crypto'

class Semaphore {
  private q: Array<() => void> = []
  constructor(private n: number) {}
  acquire() { return this.n > 0 ? (this.n--, Promise.resolve()) : new Promise<void>(r => this.q.push(r)) }
  release() { this.n++; this.q.shift()?.() }
}

export async function runPipeline(opts: {
  type: string; count: number; channel?: string; certId?: string; dryRun?: boolean
}) {
  const sem = new Semaphore(3)
  const stats = { generated: 0, stored: 0, failed: 0, skipped: 0 }

  await Promise.all(Array.from({ length: opts.count }, async () => {
    await sem.acquire()
    try {
      const prompt = buildPrompt(opts)
      const hash   = createHash('sha256').update(prompt).digest('hex')

      if (await isAlreadyRun(hash)) { stats.skipped++; return }

      const raw     = await callOpencode(prompt)
      const content = parseResponse(raw)
      if (!content) { stats.failed++; return }
      stats.generated++

      const schema = getSchema(opts.type)
      const parsed = schema.safeParse(content)
      if (!parsed.success) { stats.failed++; return }

      if (await isDuplicate(parsed.data, opts.type)) { stats.skipped++; return }

      const score = scoreContent(parsed.data, opts.type)
      if (score < THRESHOLDS[opts.type]) { stats.failed++; return }

      if (!opts.dryRun) { await storeContent({ ...parsed.data, qualityScore: score }, hash); stats.stored++ }
    } finally {
      sem.release()
    }
  }))

  return stats
}
```

### 4.5 Prompt pattern

```typescript
// pipeline/prompts/base.ts
export function buildPrompt(role: string, instructions: string, schema: string, examples: string[] = []): string {
  return `${role}

INSTRUCTIONS:
${instructions}

Return ONLY valid JSON matching this exact structure:
${schema}
${examples.length ? `\nEXAMPLES:\n${examples.join('\n---\n')}` : ''}
Rules: output ONLY the JSON object, no markdown, no explanation.`
}
```

```typescript
// pipeline/prompts/question.ts
export function buildQuestionPrompt(channel: string, avoid: string[]): string {
  return buildPrompt(
    `You are a senior ${channel} engineer writing FAANG interview questions.`,
    `Generate ONE scenario-based interview question about ${channel}.
Do NOT generate questions similar to: ${avoid.slice(-15).join(', ')}
Prefer: "You are designing...", "A system is experiencing...", "Your team needs to..."`,
    JSON.stringify({
      question: 'string ending with ?',
      answer: '150-500 chars plain text',
      tldr: '20-150 chars, starts with verb',
      eli5: '50-500 chars, simple analogy',
      difficulty: 'easy|medium|hard|expert',
      tags: ['up to 8 strings'],
      companies: ['up to 5 real company names'],
      diagram: 'mermaid syntax string or null',
      voiceKeywords: ['up to 10 key terms'],
      voiceSuitable: true,
    }, null, 2)
  )
}
```

### 4.6 Quality scoring

```typescript
// pipeline/quality/scorer.ts
export const THRESHOLDS: Record<string, number> = {
  question: 75, flashcard: 70, blog_post: 72, certification: 80, coding_challenge: 78,
}

export function scoreContent(item: Record<string, unknown>, type: string): number {
  // Structure 30%: required fields present and non-empty
  const structure = checkStructure(item, type)
  // Depth 25%: content length vs expected range
  const depth = checkDepth(item, type)
  // Accuracy 25%: no placeholders, valid formats
  const accuracy = /\[.*?\]|TODO|PLACEHOLDER/i.test(JSON.stringify(item)) ? 0 : 100
  // Uniqueness 20%: handled separately by duplicate detector
  const uniqueness = 80  // default; overridden after duplicate check

  return Math.round(structure * 0.30 + depth * 0.25 + accuracy * 0.25 + uniqueness * 0.20)
}
```

---

## 5. LinkedIn Publishing

Two flows. Both use opencode CLI for copy generation and the LinkedIn REST API for publishing.

### 5.1 Post with image

```
Flow: fetch blog post metadata → generate story copy (opencode) → generate SVG illustration → convert to PNG 1200×627 → upload to LinkedIn → publish post
```

```typescript
// pipeline/linkedin/post.ts
import { callOpencode, parseResponse } from '../stages/generate.js'
import sharp from 'sharp'

export async function publishPost(input: {
  title: string; url: string; excerpt: string; channel: string; tags: string; dryRun?: boolean
}) {
  // 1. Generate copy
  const prompt = buildLinkedInPostPrompt(input)
  const copy   = parseResponse(await callOpencode(prompt)) as { text: string }
  if (!copy?.text) throw new Error('Failed to generate post copy')

  // 2. Generate illustration SVG (pixel/modern scene based on channel)
  const svg = await generateIllustrationSVG(input.channel, input.title)

  // 3. Convert SVG → PNG 1200×627
  const pngPath = `pipeline/tmp/linkedin-${Date.now()}.png`
  await sharp(Buffer.from(svg)).resize(1200, 627).png().toFile(pngPath)

  if (input.dryRun) { console.log('DRY RUN:', copy.text.slice(0, 200)); return }

  // 4. Upload image
  const imageUrn = await uploadImage(pngPath)

  // 5. Publish
  await linkedInPost({
    commentary: copy.text,
    content: { article: { source: input.url, title: input.title, thumbnail: imageUrn } },
  })
}

function buildLinkedInPostPrompt(input: typeof publishPost extends (i: infer I) => any ? I : never) {
  return `You are a senior engineer writing a LinkedIn post about: "${input.title}"
Channel: ${input.channel}. Tags: ${input.tags}

Write an engaging story-style LinkedIn post (max 2800 chars).
- Hook: start with a real-world problem or surprising fact
- Body: 3-5 short paragraphs, technical but accessible
- End: call to action with URL: ${input.url}
- Include 3-5 hashtags from: ${input.tags}

Return ONLY JSON: { "text": "full post text with hashtags at end" }`
}
```

### 5.2 Poll (no image — LinkedIn API limitation)

```typescript
// pipeline/linkedin/poll.ts
import { callOpencode, parseResponse } from '../stages/generate.js'

export async function publishPoll(input: {
  question: string; answer: string; channel: string
  duration?: 'ONE_DAY' | 'THREE_DAYS' | 'ONE_WEEK' | 'TWO_WEEKS'
  dryRun?: boolean
}) {
  const prompt = `Convert this interview question into a LinkedIn poll.
Question: ${input.question}
Answer: ${input.answer}

Rules:
- Poll question: max 140 chars, ends with ?
- Exactly 4 options: one correct, three plausible distractors, max 30 chars each
- Intro text: 2-3 sentences why this matters + 3 hashtags, max 600 chars total

Return ONLY JSON:
{
  "introText": "string",
  "pollQuestion": "string max 140 chars",
  "options": ["A", "B", "C", "D"],
  "correctIndex": 0
}`

  const poll = parseResponse(await callOpencode(prompt)) as any
  if (!poll?.pollQuestion) throw new Error('Failed to generate poll')

  if (input.dryRun) { console.log('DRY RUN:', JSON.stringify(poll, null, 2)); return }

  // NOTE: LinkedIn polls do NOT support images — API limitation
  await linkedInPost({
    commentary: poll.introText,
    poll: {
      question: poll.pollQuestion,
      options: poll.options.map((text: string) => ({ text })),
      duration: input.duration ?? 'ONE_DAY',
    },
  })
}
```

### 5.3 Shared LinkedIn API client

```typescript
// pipeline/linkedin/client.ts
const VERSION = process.env.LINKEDIN_API_VERSION ?? '202506'

export async function linkedInPost(body: object): Promise<string> {
  const payload = {
    author: process.env.LINKEDIN_PERSON_URN,
    visibility: 'PUBLIC',
    distribution: { feedDistribution: 'MAIN_FEED', targetEntities: [], thirdPartyDistributionChannels: [] },
    lifecycleState: 'PUBLISHED',
    isReshareDisabledByAuthor: false,
    ...body,
  }
  const res = await fetchWithRetry('https://api.linkedin.com/rest/posts', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return res.headers.get('x-restli-id') ?? ''
}

export async function uploadImage(pngPath: string): Promise<string> {
  const init = await fetchWithRetry('https://api.linkedin.com/rest/images?action=initializeUpload', {
    method: 'POST',
    body: JSON.stringify({ initializeUploadRequest: { owner: process.env.LINKEDIN_PERSON_URN } }),
  })
  const { value: { uploadUrl, image: imageUrn } } = await init.json()
  await fetch(uploadUrl, { method: 'PUT', body: require('fs').readFileSync(pngPath) })
  return imageUrn
}

async function fetchWithRetry(url: string, opts: RequestInit, retries = 3): Promise<Response> {
  for (let i = 0; i < retries; i++) {
    const res = await fetch(url, {
      ...opts,
      headers: {
        Authorization: `Bearer ${process.env.LINKEDIN_ACCESS_TOKEN}`,
        'LinkedIn-Version': VERSION,
        'Content-Type': 'application/json',
        ...opts.headers,
      },
      signal: AbortSignal.timeout(30_000),
    })
    if (res.ok) return res
    if (res.status === 429) await new Promise(r => setTimeout(r, 2000 * (i + 1)))
    else if (res.status < 500) throw new Error(`LinkedIn ${res.status}: ${await res.text()}`)
  }
  throw new Error('LinkedIn: max retries exceeded')
}
```

### 5.4 LinkedIn rules

```
Post with image:
  ✅ Image: 1200×627px PNG, < 5MB
  ✅ Text: max 3000 chars including hashtags
  ✅ Article link preview with thumbnail
  ✅ Dry-run mode

Poll:
  ✅ Question: max 140 chars
  ✅ Options: 2–4, max 30 chars each
  ✅ Duration: ONE_DAY | THREE_DAYS | ONE_WEEK | TWO_WEEKS
  ❌ NO images (LinkedIn API limitation — polls and images are mutually exclusive)
  ✅ Dry-run mode
```

---

## 6. Data Layer

### 6.1 Static file structure (committed to git)

```
data/
  meta/
    channels.json          # Channel[] — id, name, description, icon, questionCount, category
    certifications.json    # CertMeta[] — id, name, provider, domains, questionCount
  questions/
    system-design.json     # Question[]
    algorithms.json
    frontend.json
    backend.json
    database.json
    devops.json
    security.json
    sre.json
    ml-ai.json
    kubernetes.json
    aws.json
    terraform.json
    # one file per channel
  flashcards/
    all.json               # Flashcard[]
  blog/
    posts.json             # BlogPostMeta[] (no body — for listing page)
    slugs/
      {slug}.json          # full BlogPost with body (lazy loaded per post)
  certifications/
    questions/
      cka.json             # CertQuestion[]
      aws-saa.json
      # one file per cert
  coding-challenges.json   # CodingChallenge[]
  learning-paths.json      # LearningPath[]
  pipeline-manifest.json   # { id, type, promptHash, generatedAt, score }[] — idempotency
```

### 6.2 User state (client-side only)

```typescript
// localStorage — small, frequently read
// Key: 'oi-progress-v2' (Zustand persist)
// Contains: xp, level, streak, dailyGoal, dailyCount, badges, srsCards, bookmarks

// IndexedDB — answer history (can grow to 10,000+ entries)
// DB: 'open-interview', version 1
// Store: 'answer_history' — { id, questionId, rating, channel, answeredAt }
// Indexes: by-channel, by-date
// Prune to 5000 entries when exceeded
```

### 6.3 Build script

```typescript
// scripts/build-data.ts — runs before vite build
// Copies data/ → client/public/data/
// Validates all JSON files against Zod schemas
// Fails build if any file is invalid
import { cpSync } from 'fs'
cpSync('data', 'client/public/data', { recursive: true })
// + validation loop
```

---

## 7. UX & Interactions

### 7.1 Keyboard shortcuts

| Key | Action |
|-----|--------|
| `Space` | Reveal answer |
| `1` `2` `3` `4` | Rate: Again / Hard / Good / Easy |
| `B` | Bookmark current question |
| `N` | Next question |
| `Cmd/Ctrl+K` | Open search |
| `Esc` | Close modal / end session |
| `G H` | Go to Home |
| `G P` | Go to Practice |
| `G L` | Go to Learn |
| `G C` | Go to Certify |

### 7.2 Practice session interactions

```
Question load:    card fade in, 150ms var(--ease-enter)
Answer reveal:    max-height 0→600px + opacity 0→1, 300ms var(--ease-enter)
Recall press:     scale 1→0.95→1, 80ms + 120ms var(--ease-bounce)
                  haptic (Vibration API): again=[50] hard=[30,20,30] good=[40] easy=[20,10,20,10,60]
XP toast:         translateY(8px)→0 + opacity 0→1, 300ms var(--ease-bounce), dismiss 2500ms
Session complete: full-page overlay, animated score ring SVG 600ms, CSS confetti
```

### 7.3 Mobile

```
Swipe right → easy  (80px threshold, green overlay fades in)
Swipe left  → again (80px threshold, red overlay fades in)
Answer:       bottom sheet slides up from bottom (40%→90% viewport, drag handle)
Touch targets: min 44×44pt, recall buttons 48px height full-width
Safe area:    padding-bottom: max(env(safe-area-inset-bottom), 8px)
```

### 7.4 Gamification rules

- XP toast: corner only, never blocks content
- Level up / badge unlock: session completion screen only, never mid-session
- Streak: Home page only
- No timers except opt-in Exam mode

```
XP per rating: again=2, hard=5, good=8, easy=10
Bonuses:       daily goal hit=+25, 7-day streak=+50, topic mastery badge=+100
Level formula: floor(xp / 200) + 1
```

---

## 8. CI/CD & DevOps

### 8.1 GitHub Actions workflows

```yaml
# .github/workflows/ci.yml — every PR
jobs:
  lint:        eslint --max-warnings 0
  typecheck:   tsc --noEmit (strict mode)
  unit:        vitest run --coverage
  bundle-size: vite build → fail if initial JS > 150KB gzipped
  e2e:         vite build && playwright test
  a11y:        axe audit → fail on WCAG 2.2 AA violations
```

```yaml
# .github/workflows/deploy.yml — merge to main
steps:
  - node scripts/build-data.ts        # copy + validate data/
  - vite build
  - pagefind --site dist              # build search index
  - actions/deploy-pages
  - smoke: curl -f {url} && curl -f {url}/data/meta/channels.json
```

```yaml
# .github/workflows/content-pipeline.yml
schedule:
  - cron: '0 6 * * *'    # daily 6AM — 20 items
  - cron: '0 */4 * * *'  # every 4h — 5 questions
workflow_dispatch inputs: type, count, channel, dry_run
steps:
  - pnpm install
  - npm install -g opencode-ai@latest
  - node pipeline/cli.ts --type $type --count $count
  - git add data/ && git commit -m "chore: generate content [skip ci]" && git push
```

```yaml
# .github/workflows/linkedin-post.yml
on: workflow_dispatch (inputs: post_id, dry_run)
steps: pnpm install → install opencode → node pipeline/linkedin/post.ts

# .github/workflows/linkedin-poll.yml
on: schedule (Mon/Wed/Fri 9AM) + workflow_dispatch (inputs: question_id, channel, dry_run)
steps: pnpm install → install opencode → node pipeline/linkedin/poll.ts
```

### 8.2 Quality gates

```
Bundle:     initial JS < 150KB gzipped
Lighthouse: Performance ≥ 95, Accessibility = 100, Best Practices = 100, SEO ≥ 95
            LCP < 2500ms | CLS < 0.05 | TBT < 200ms
Content:    avg quality score ≥ threshold per type; fail CI if > 50% items fail
TypeScript: strict: true, noUncheckedIndexedAccess: true, no `any`
```

### 8.3 Cache headers (`public/_headers`)

```
/assets/*   Cache-Control: public, max-age=31536000, immutable
/data/*     Cache-Control: public, max-age=3600, stale-while-revalidate=86400
/*.html     Cache-Control: public, max-age=0, must-revalidate
/sw.js      Cache-Control: public, max-age=0, must-revalidate
```

---

## 9. Implementation Phases

6 phases, ~9 weeks.

### Phase 1 — Content pipeline (Weeks 1–2)
- [ ] `pipeline/schema/content.ts` — Zod schemas for all 5 types
- [ ] `pipeline/stages/generate.ts` — opencode spawn + parseResponse
- [ ] `pipeline/stages/validate.ts` — Zod + quality score + duplicate check
- [ ] `pipeline/stages/enrich.ts` — Mermaid validation, related IDs
- [ ] `pipeline/stages/store.ts` — write JSON + manifest idempotency
- [ ] `pipeline/prompts/` — 5 prompt templates
- [ ] `pipeline/orchestrator.ts` — semaphore, concurrency
- [ ] `pipeline/cli.ts` — entry point
- [ ] `pipeline/linkedin/post.ts` + `poll.ts` + `client.ts`
- [ ] GitHub Actions: content-pipeline.yml, linkedin-post.yml, linkedin-poll.yml
- **Gate**: `node pipeline/cli.ts --type question --count 10 --dry-run` → all score ≥ 75

### Phase 2 — Design system + project scaffold (Week 3)
- [ ] `pnpm create vite client --template react-ts`
- [ ] Install: tailwindcss, shadcn/ui, zustand, @tanstack/react-query, wouter, zod
- [ ] `client/src/styles/tokens.css`
- [ ] `tailwind.config.ts`
- [ ] `store/practice.store.ts`, `store/progress.store.ts`, `store/ui.store.ts`
- [ ] `lib/sm2.ts`, `lib/query-client.ts`
- [ ] `client/public/sw.js`
- [ ] `scripts/build-data.ts`
- **Gate**: `pnpm dev` loads with correct tokens, stores initialize

### Phase 3 — Core practice experience (Weeks 4–5)
- [ ] `components/domain/question/` — QuestionCard, AnswerPanel, RecallRating, DiagramViewer
- [ ] `components/domain/practice/PracticeSession.tsx` — 4 modes
- [ ] `components/domain/practice/VoiceRecorder.tsx` — MediaRecorder API
- [ ] `components/domain/gamification/` — XPToast, DailyGoalRing, StreakBadge
- [ ] `hooks/use-keyboard-shortcuts.ts`
- [ ] `hooks/use-swipe.ts`
- [ ] `pages/PracticePage.tsx`
- **Gate**: full 10-question session in all 4 modes with correct SRS + XP

### Phase 4 — All pages (Weeks 6–7)
- [ ] `components/layout/AppShell.tsx` — sidebar + topbar
- [ ] `components/layout/ExamLayout.tsx`
- [ ] All 15 pages
- [ ] `components/domain/learning/` — ChannelCard, CertificationCard, LearningPathCard, FlashCard
- [ ] `components/domain/blog/` — PostCard, PostBody, TableOfContents
- **Gate**: all 15 routes render with real data, E2E suite passes

### Phase 5 — Blog + search (Week 8)
- [ ] `pipeline/stages/serve.ts` — generate `data/blog/slugs/*.json` + `data/blog-posts.json`
- [ ] Pagefind integration in deploy workflow
- [ ] `hooks/use-search.ts` — Pagefind + fallback fuzzy search
- **Gate**: all blog posts render, search returns results

### Phase 6 — Polish (Week 9)
- [ ] Skeleton screens matching exact content dimensions (prevent CLS)
- [ ] Error boundaries with recovery actions
- [ ] Skip links + ARIA live regions
- [ ] `public/_headers` cache control
- [ ] Lighthouse CI config
- **Gate**: Lighthouse Performance ≥ 95, Accessibility = 100

---

## Summary

| Concern | Decision |
|---------|----------|
| AI | opencode CLI via spawn() — free, no keys |
| Deployment | GitHub Pages — pure static |
| User data | localStorage + IndexedDB — no accounts |
| State | 3 Zustand stores — no contexts |
| Animations | CSS transitions only — no animation library |
| Bundle | < 150KB initial, heavy deps lazy-loaded |
| Content gen | GitHub Actions only — never ships to user |
| LinkedIn posts | opencode copy + SVG→PNG image |
| LinkedIn polls | opencode copy, no image (API limitation) |
| Search | Pagefind (build-time index) |
| SRS | SM-2 algorithm, localStorage |

---

# DB Architecture Detail — Open Interview v2
# This replaces Section 10 in REWRITE_PLAN.md

## 10. Database Architecture: PostgreSQL + pgvector

### 10.1 Overview

```
┌─────────────────────────────────────────────────────────────┐
│  pipeline/ (GitHub Actions + local dev)                     │
│                                                             │
│  opencode CLI → generate → embed → store → export          │
│                                    ↓                        │
│              PostgreSQL 16 + pgvector 0.7                   │
│              ┌──────────────────────────┐                   │
│              │  content                 │  ← all 5 types    │
│              │  linkedin_publishes      │                   │
│              │  pipeline_runs           │                   │
│              │  duplicate_checks        │                   │
│              └──────────────────────────┘                   │
│                           ↓                                 │
│              pipeline/export.ts                             │
│              (quality filter + reshape)                     │
└─────────────────────────────────────────────────────────────┘
                            ↓
              data/*.json  (committed to git)
                            ↓
                     GitHub Pages
```

### 10.2 Complete Schema

```sql
-- pipeline/db/schema.sql
-- Run once on fresh DB. Idempotent (IF NOT EXISTS everywhere).

-- ─────────────────────────────────────────────
-- Extensions
-- ─────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS vector;       -- pgvector: similarity search
CREATE EXTENSION IF NOT EXISTS pg_trgm;      -- trigram: fast LIKE/ILIKE on text
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";  -- uuid_generate_v4()

-- ─────────────────────────────────────────────
-- ENUM types
-- ─────────────────────────────────────────────
DO $$ BEGIN
  CREATE TYPE content_type AS ENUM (
    'question', 'flashcard', 'blog_post', 'certification', 'coding_challenge'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE difficulty_level AS ENUM ('easy', 'medium', 'hard', 'expert');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE pipeline_status AS ENUM ('stored', 'failed', 'skipped', 'superseded');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─────────────────────────────────────────────
-- TABLE: content
-- Central store for all generated content.
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS content (
  -- Identity
  id               TEXT        PRIMARY KEY,          -- deterministic: "{type}-{slug}-{hash6}"
  type             content_type NOT NULL,
  pipeline_version TEXT        NOT NULL DEFAULT '2.0.0',

  -- Routing / filtering
  channel          TEXT,                             -- e.g. "system-design", "kubernetes"
  cert_id          TEXT,                             -- e.g. "cka", "aws-saa" (cert questions only)
  difficulty       difficulty_level,

  -- Content payload
  data             JSONB       NOT NULL,             -- full item, validated against Zod schema
  title_tsv        TSVECTOR    GENERATED ALWAYS AS   -- full-text search vector
                   (to_tsvector('english', coalesce(data->>'question', '') || ' ' ||
                                           coalesce(data->>'title', '') || ' ' ||
                                           coalesce(data->>'answer', ''))) STORED,

  -- Vector embedding (TF-IDF, 384-dim)
  embedding        vector(384),                      -- used for duplicate detection + semantic search

  -- Quality
  quality_score    SMALLINT    NOT NULL DEFAULT 0    -- 0–100; items below threshold excluded from export
                   CHECK (quality_score BETWEEN 0 AND 100),
  score_structure  SMALLINT    NOT NULL DEFAULT 0,   -- sub-score: required fields present
  score_depth      SMALLINT    NOT NULL DEFAULT 0,   -- sub-score: content length vs expected
  score_accuracy   SMALLINT    NOT NULL DEFAULT 0,   -- sub-score: no placeholders
  score_uniqueness SMALLINT    NOT NULL DEFAULT 0,   -- sub-score: 1 - cosine_similarity(nearest)

  -- Idempotency
  prompt_hash      TEXT        NOT NULL UNIQUE,      -- sha256(prompt) — skip if exists
  status           pipeline_status NOT NULL DEFAULT 'stored',

  -- Audit
  generated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  exported_at      TIMESTAMPTZ,                      -- set when included in a JSON export

  -- Soft delete / supersede
  superseded_by    TEXT        REFERENCES content(id)
);

-- ─────────────────────────────────────────────
-- TABLE: content_tags
-- Normalised tags (avoids JSONB array scans)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS content_tags (
  content_id TEXT NOT NULL REFERENCES content(id) ON DELETE CASCADE,
  tag        TEXT NOT NULL,
  PRIMARY KEY (content_id, tag)
);

-- ─────────────────────────────────────────────
-- TABLE: content_companies
-- Normalised companies (same reason)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS content_companies (
  content_id TEXT NOT NULL REFERENCES content(id) ON DELETE CASCADE,
  company    TEXT NOT NULL,
  PRIMARY KEY (content_id, company)
);

-- ─────────────────────────────────────────────
-- TABLE: pipeline_runs
-- One row per CLI invocation. Audit trail.
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS pipeline_runs (
  id           BIGSERIAL   PRIMARY KEY,
  run_id       TEXT        NOT NULL UNIQUE,  -- github.run_id or local UUID
  type         content_type NOT NULL,
  channel      TEXT,
  cert_id      TEXT,
  requested    SMALLINT    NOT NULL,         -- how many items were requested
  generated    SMALLINT    NOT NULL DEFAULT 0,
  stored       SMALLINT    NOT NULL DEFAULT 0,
  failed       SMALLINT    NOT NULL DEFAULT 0,
  skipped      SMALLINT    NOT NULL DEFAULT 0,
  avg_score    NUMERIC(5,2),
  dry_run      BOOLEAN     NOT NULL DEFAULT false,
  started_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at  TIMESTAMPTZ,
  error        TEXT                          -- top-level error if run aborted
);

-- ─────────────────────────────────────────────
-- TABLE: duplicate_checks
-- Log every duplicate check for analysis.
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS duplicate_checks (
  id              BIGSERIAL   PRIMARY KEY,
  candidate_hash  TEXT        NOT NULL,     -- prompt_hash of candidate item
  nearest_id      TEXT        REFERENCES content(id),
  cosine_distance NUMERIC(6,4),             -- lower = more similar
  threshold       NUMERIC(6,4) NOT NULL,
  is_duplicate    BOOLEAN     NOT NULL,
  checked_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─────────────────────────────────────────────
-- TABLE: linkedin_publishes
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS linkedin_publishes (
  id           BIGSERIAL   PRIMARY KEY,
  content_id   TEXT        REFERENCES content(id),
  linkedin_urn TEXT,
  type         TEXT        NOT NULL CHECK (type IN ('post', 'poll')),
  dry_run      BOOLEAN     NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─────────────────────────────────────────────
-- INDEXES
-- ─────────────────────────────────────────────

-- Filtering by type + channel (most common query pattern)
CREATE INDEX IF NOT EXISTS idx_content_type_channel
  ON content(type, channel)
  WHERE status = 'stored';

-- Filtering by type + cert (cert question export)
CREATE INDEX IF NOT EXISTS idx_content_type_cert
  ON content(type, cert_id)
  WHERE status = 'stored';

-- Quality threshold filtering (export queries always filter by score)
CREATE INDEX IF NOT EXISTS idx_content_quality
  ON content(type, quality_score DESC)
  WHERE status = 'stored';

-- Idempotency lookup (hot path — every generation checks this)
CREATE UNIQUE INDEX IF NOT EXISTS idx_content_prompt_hash
  ON content(prompt_hash);

-- Full-text search
CREATE INDEX IF NOT EXISTS idx_content_fts
  ON content USING gin(title_tsv);

-- Trigram index for fuzzy title search
CREATE INDEX IF NOT EXISTS idx_content_title_trgm
  ON content USING gin((data->>'question') gin_trgm_ops)
  WHERE type = 'question';

-- Vector index — IVFFlat, cosine distance
-- lists = sqrt(row_count); rebuild when row count doubles
CREATE INDEX IF NOT EXISTS idx_content_embedding
  ON content USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);

-- Tag lookup
CREATE INDEX IF NOT EXISTS idx_content_tags_tag
  ON content_tags(tag);

-- Company lookup
CREATE INDEX IF NOT EXISTS idx_content_companies_company
  ON content_companies(company);

-- Export tracking (find items not yet exported)
CREATE INDEX IF NOT EXISTS idx_content_exported
  ON content(type, exported_at)
  WHERE exported_at IS NULL AND status = 'stored';

-- ─────────────────────────────────────────────
-- TRIGGER: updated_at auto-update
-- ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

DROP TRIGGER IF EXISTS trg_content_updated_at ON content;
CREATE TRIGGER trg_content_updated_at
  BEFORE UPDATE ON content
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ─────────────────────────────────────────────
-- VIEWS
-- ─────────────────────────────────────────────

-- Export-ready questions per channel
CREATE OR REPLACE VIEW v_export_questions AS
  SELECT c.channel, c.data, c.quality_score, c.generated_at
  FROM content c
  WHERE c.type = 'question'
    AND c.status = 'stored'
    AND c.quality_score >= 75
  ORDER BY c.channel, c.quality_score DESC, c.generated_at DESC;

-- Export-ready blog posts (metadata only — body excluded)
CREATE OR REPLACE VIEW v_export_blog_meta AS
  SELECT
    data - 'body' AS meta,   -- strip body for index file
    quality_score,
    generated_at
  FROM content
  WHERE type = 'blog_post'
    AND status = 'stored'
    AND quality_score >= 72
  ORDER BY generated_at DESC;

-- Channel stats (used by export to build channels.json)
CREATE OR REPLACE VIEW v_channel_stats AS
  SELECT
    channel,
    count(*)                                    AS question_count,
    round(avg(quality_score), 1)                AS avg_quality,
    max(generated_at)                           AS last_generated
  FROM content
  WHERE type = 'question' AND status = 'stored' AND quality_score >= 75
  GROUP BY channel;

-- Duplicate check summary
CREATE OR REPLACE VIEW v_duplicate_rate AS
  SELECT
    date_trunc('day', checked_at) AS day,
    count(*)                       AS total_checks,
    sum(is_duplicate::int)         AS duplicates,
    round(avg(cosine_distance), 4) AS avg_distance
  FROM duplicate_checks
  GROUP BY 1
  ORDER BY 1 DESC;
```

### 10.3 JSONB data shape per content type

The `data` JSONB column stores the full validated item. Shapes:

```
content.type = 'question'
  data: {
    id, type, channel, subChannel?, difficulty,
    question,        -- string, ends with ?
    answer,          -- 150–500 chars plain text
    tldr,            -- 20–150 chars, starts with verb
    eli5,            -- 50–500 chars, simple analogy
    diagram,         -- mermaid syntax string | null
    tags,            -- string[] max 8
    companies,       -- string[] max 5
    voiceKeywords,   -- string[] max 10
    voiceSuitable,   -- boolean
    relatedIds,      -- string[] max 5 (populated in enrich stage)
    sourcePromptHash, generatedAt, qualityScore, pipelineVersion
  }

content.type = 'flashcard'
  data: { id, type, channel, difficulty, front, back, parentQuestionId? }

content.type = 'blog_post'
  data: {
    id, type, channel, slug, title, summary, body,  -- body is markdown
    tags, readingTime, sources: [{url, title}],
    relatedPostIds
  }

content.type = 'certification'
  data: {
    id, type, certId, domain, difficulty,
    question,        -- scenario-based, ends with ?
    options,         -- [A, B, C, D] exactly 4
    correctIndex,    -- 0–3
    explanation      -- 100+ chars, explains all options
  }

content.type = 'coding_challenge'
  data: {
    id, type, category, difficulty, title,
    description,     -- 100+ chars
    solutionJs,      -- working JS solution
    solutionPy,      -- working Python solution
    testCases: [{input, expected, isHidden}],
    companies
  }
```

### 10.4 Key query patterns

```sql
-- 1. Idempotency check (hot path, every generation)
SELECT 1 FROM content WHERE prompt_hash = $1;
-- Uses: idx_content_prompt_hash (unique index, O(log n))

-- 2. Duplicate detection via vector similarity
SELECT id, (embedding <=> $1::vector) AS dist
FROM content
WHERE type = $2
  AND embedding IS NOT NULL
  AND quality_score >= 70
ORDER BY embedding <=> $1::vector
LIMIT 1;
-- Uses: idx_content_embedding (IVFFlat ANN, sub-linear)

-- 3. Export questions for one channel
SELECT data FROM content
WHERE type = 'question'
  AND channel = $1
  AND status = 'stored'
  AND quality_score >= 75
ORDER BY quality_score DESC, generated_at DESC;
-- Uses: idx_content_type_channel + idx_content_quality

-- 4. Full-text search across questions
SELECT id, data->>'question' AS q, ts_rank(title_tsv, query) AS rank
FROM content, plainto_tsquery('english', $1) query
WHERE title_tsv @@ query
  AND type = 'question'
  AND status = 'stored'
ORDER BY rank DESC
LIMIT 20;
-- Uses: idx_content_fts (GIN)

-- 5. Semantic search (nearest questions by meaning)
SELECT id, data->>'question' AS q, (embedding <=> $1::vector) AS dist
FROM content
WHERE type = 'question'
  AND status = 'stored'
  AND quality_score >= 75
ORDER BY embedding <=> $1::vector
LIMIT 10;
-- Uses: idx_content_embedding

-- 6. Channel stats for export
SELECT * FROM v_channel_stats;

-- 7. Find items not yet exported (incremental export)
SELECT id, type, channel FROM content
WHERE exported_at IS NULL
  AND status = 'stored'
  AND quality_score >= 75
ORDER BY type, generated_at;
-- Uses: idx_content_exported
```

### 10.5 DB client

```typescript
// pipeline/db/client.ts
import pg from 'pg'
import { readFileSync } from 'fs'

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL ?? 'postgresql://oi:oi@localhost:5432/openinterview',
  max: 5,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
})

export async function migrate() {
  await pool.query(readFileSync('pipeline/db/schema.sql', 'utf8'))
}

export async function isAlreadyRun(promptHash: string): Promise<boolean> {
  const { rows } = await pool.query('SELECT 1 FROM content WHERE prompt_hash = $1', [promptHash])
  return rows.length > 0
}

export async function storeContent(
  item: Record<string, unknown>,
  promptHash: string,
  embedding: number[],
  scores: { structure: number; depth: number; accuracy: number; uniqueness: number; overall: number }
) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    await client.query(`
      INSERT INTO content
        (id, type, channel, cert_id, difficulty, data, embedding,
         quality_score, score_structure, score_depth, score_accuracy, score_uniqueness, prompt_hash)
      VALUES ($1,$2,$3,$4,$5,$6,$7::vector,$8,$9,$10,$11,$12,$13)
      ON CONFLICT (prompt_hash) DO NOTHING
    `, [
      item.id, item.type, item.channel ?? null, item.certId ?? null,
      item.difficulty ?? null, JSON.stringify(item),
      `[${embedding.join(',')}]`,
      scores.overall, scores.structure, scores.depth, scores.accuracy, scores.uniqueness,
      promptHash,
    ])

    // Normalise tags
    if (Array.isArray(item.tags)) {
      for (const tag of item.tags as string[]) {
        await client.query(
          'INSERT INTO content_tags (content_id, tag) VALUES ($1,$2) ON CONFLICT DO NOTHING',
          [item.id, tag]
        )
      }
    }

    // Normalise companies
    if (Array.isArray(item.companies)) {
      for (const company of item.companies as string[]) {
        await client.query(
          'INSERT INTO content_companies (content_id, company) VALUES ($1,$2) ON CONFLICT DO NOTHING',
          [item.id, company]
        )
      }
    }

    await client.query('COMMIT')
  } catch (e) {
    await client.query('ROLLBACK')
    throw e
  } finally {
    client.release()
  }
}

export async function findNearestDuplicate(
  embedding: number[], type: string, threshold = 0.12
): Promise<{ isDuplicate: boolean; nearestId?: string; distance?: number }> {
  const { rows } = await pool.query(`
    SELECT id, (embedding <=> $1::vector) AS dist
    FROM content
    WHERE type = $2 AND embedding IS NOT NULL AND quality_score >= 70
    ORDER BY embedding <=> $1::vector
    LIMIT 1
  `, [`[${embedding.join(',')}]`, type])

  if (!rows.length) return { isDuplicate: false }
  const dist = parseFloat(rows[0].dist)
  return { isDuplicate: dist < threshold, nearestId: rows[0].id, distance: dist }
}

export async function queryForExport(
  type: string,
  opts: { channel?: string; certId?: string; minScore?: number }
): Promise<Record<string, unknown>[]> {
  const where = ['type = $1', 'status = \'stored\'', `quality_score >= ${opts.minScore ?? 70}`]
  const params: unknown[] = [type]
  if (opts.channel) { params.push(opts.channel); where.push(`channel = $${params.length}`) }
  if (opts.certId)  { params.push(opts.certId);  where.push(`cert_id = $${params.length}`) }

  const { rows } = await pool.query(
    `SELECT data FROM content WHERE ${where.join(' AND ')} ORDER BY quality_score DESC, generated_at DESC`,
    params
  )
  return rows.map(r => r.data)
}

export async function markExported(ids: string[]) {
  await pool.query(
    'UPDATE content SET exported_at = now() WHERE id = ANY($1)',
    [ids]
  )
}

export async function logRun(run: {
  runId: string; type: string; channel?: string; certId?: string
  requested: number; generated: number; stored: number; failed: number; skipped: number
  avgScore: number; dryRun: boolean
}) {
  await pool.query(`
    INSERT INTO pipeline_runs
      (run_id, type, channel, cert_id, requested, generated, stored, failed, skipped, avg_score, dry_run, finished_at)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,now())
  `, [run.runId, run.type, run.channel ?? null, run.certId ?? null,
      run.requested, run.generated, run.stored, run.failed, run.skipped,
      run.avgScore, run.dryRun])
}

export async function logDuplicateCheck(check: {
  candidateHash: string; nearestId?: string; distance?: number
  threshold: number; isDuplicate: boolean
}) {
  await pool.query(`
    INSERT INTO duplicate_checks (candidate_hash, nearest_id, cosine_distance, threshold, is_duplicate)
    VALUES ($1,$2,$3,$4,$5)
  `, [check.candidateHash, check.nearestId ?? null, check.distance ?? null,
      check.threshold, check.isDuplicate])
}

export const db = { migrate, isAlreadyRun, storeContent, findNearestDuplicate,
                    queryForExport, markExported, logRun, logDuplicateCheck, pool }
```

### 10.6 Embeddings (TF-IDF, 384-dim, no API)

```typescript
// pipeline/db/embeddings.ts
// Deterministic TF-IDF bag-of-words → 384-dim unit vector
// Sufficient for cosine duplicate detection (threshold 0.12 = ~88% similar)

export function embed(text: string): number[] {
  const tokens = tokenize(text)
  const tf = new Map<string, number>()
  for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1)

  const vec = new Float32Array(384).fill(0)
  for (const [token, freq] of tf) {
    // Hash token to bucket (djb2)
    let h = 5381
    for (let i = 0; i < token.length; i++) h = ((h << 5) + h) ^ token.charCodeAt(i)
    vec[Math.abs(h) % 384] += freq / tokens.length  // TF weight
  }

  // L2 normalize → unit vector for cosine similarity
  const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0)) || 1
  return Array.from(vec).map(v => v / norm)
}

function tokenize(text: string): string[] {
  return text.toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(t => t.length > 2)  // drop stop words by length
}

// Build embedding text per content type
export function embeddingText(item: Record<string, unknown>): string {
  switch (item.type) {
    case 'question':
      return [item.question, item.answer, item.tldr, ...(item.tags as string[] ?? [])].join(' ')
    case 'blog_post':
      return [item.title, item.summary, ...(item.tags as string[] ?? [])].join(' ')
    case 'certification':
      return [item.question, ...(item.options as string[] ?? [])].join(' ')
    case 'flashcard':
      return [item.front, item.back].join(' ')
    case 'coding_challenge':
      return [item.title, item.description].join(' ')
    default:
      return JSON.stringify(item)
  }
}
```

### 10.7 Chunked SQL dumps (no LFS)

```
pipeline/db/dumps/
  question.sql.gz          ~2–5MB  (1000+ questions)
  flashcard.sql.gz         ~0.5MB
  blog_post.sql.gz         ~3MB    (500+ posts with body)
  certification.sql.gz     ~4MB    (53 certs × ~30 questions)
  coding_challenge.sql.gz  ~1MB
  content_tags.sql.gz      ~0.2MB
  content_companies.sql.gz ~0.1MB
  linkedin_publishes.sql.gz ~0.1MB
```

Each dump: `pg_dump --table=X --data-only | gzip` — plain SQL INSERT statements, gzipped.
Git handles gzipped text natively. No binary blobs. No LFS.

### 10.8 GitHub Actions: Postgres service + chunked restore

```yaml
# .github/workflows/content-pipeline.yml
jobs:
  generate:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: pgvector/pgvector:pg16
        env:
          POSTGRES_DB:       openinterview
          POSTGRES_USER:     oi
          POSTGRES_PASSWORD: oi
        ports: ["5432:5432"]
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    env:
      DATABASE_URL: postgresql://oi:oi@localhost:5432/openinterview

    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v3
        with: { version: '9' }
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'pnpm' }
      - run: pnpm install --frozen-lockfile
      - run: npm install -g opencode-ai@latest

      # Run schema migrations first
      - name: Migrate DB
        run: node -e "import('./pipeline/db/client.js').then(m => m.db.migrate())"

      # Restore only the dumps needed for this run (chunked loading)
      - name: Restore DB chunks
        run: |
          TYPE="${{ inputs.type || 'question' }}"
          for FILE in pipeline/db/dumps/${TYPE}.sql.gz \
                      pipeline/db/dumps/content_tags.sql.gz \
                      pipeline/db/dumps/content_companies.sql.gz; do
            [ -f "$FILE" ] && gunzip -c "$FILE" | psql $DATABASE_URL && echo "Restored $FILE"
          done

      - name: Generate content
        run: |
          node pipeline/cli.ts \
            --type ${{ inputs.type || 'question' }} \
            --count ${{ inputs.count || '10' }} \
            ${{ inputs.channel && format('--channel {0}', inputs.channel) || '' }} \
            ${{ inputs.dry_run == 'true' && '--dry-run' || '' }}

      - name: Export to JSON
        run: node pipeline/export.ts

      # Re-dump only the affected tables
      - name: Dump updated chunks
        if: ${{ inputs.dry_run != 'true' }}
        run: |
          TYPE="${{ inputs.type || 'question' }}"
          mkdir -p pipeline/db/dumps
          pg_dump $DATABASE_URL --table=content --data-only \
            --where="type='${TYPE}'" | gzip > pipeline/db/dumps/${TYPE}.sql.gz
          pg_dump $DATABASE_URL --table=content_tags --data-only | gzip > pipeline/db/dumps/content_tags.sql.gz
          pg_dump $DATABASE_URL --table=content_companies --data-only | gzip > pipeline/db/dumps/content_companies.sql.gz

      - name: Commit
        if: ${{ inputs.dry_run != 'true' }}
        run: |
          git config user.name "content-bot[bot]"
          git config user.email "content-bot@users.noreply.github.com"
          git add data/ pipeline/db/dumps/
          git diff --staged --quiet || (git commit -m "chore: generate ${{ inputs.type }} content [skip ci]" && git push)
```

### 10.9 Local development

```yaml
# docker-compose.yml
services:
  postgres:
    image: pgvector/pgvector:pg16
    environment:
      POSTGRES_DB:       openinterview
      POSTGRES_USER:     oi
      POSTGRES_PASSWORD: oi
    ports: ["5432:5432"]
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./pipeline/db/schema.sql:/docker-entrypoint-initdb.d/01-schema.sql

volumes:
  postgres_data:
```

```bash
# First time
docker compose up -d
pnpm install

# Restore from committed dumps (get full DB state)
for f in pipeline/db/dumps/*.sql.gz; do
  gunzip -c "$f" | psql postgresql://oi:oi@localhost:5432/openinterview
done

# Generate
node pipeline/cli.ts --type question --channel system-design --count 20
node pipeline/cli.ts --type blog_post --count 5

# Export + preview
node pipeline/export.ts
pnpm build:static && pnpm preview
```

### 10.10 .gitignore

```gitignore
# Never commit live DB data
*.sql.bak
pipeline/tmp/

# Dumps ARE committed (chunked, gzipped, plain SQL)
# pipeline/db/dumps/ — intentionally tracked
```

## 11. Mobile-First Design

### 11.1 Viewport & meta

```html
<!-- client/index.html -->
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="theme-color" content="#0D0D10">
```

### 11.2 Breakpoints

```css
/* Mobile-first — base styles are mobile, scale up */
/* sm:  480px  — large phones landscape          */
/* md:  768px  — tablets, switch to 2-col layout */
/* lg:  1024px — desktop sidebar appears         */
/* xl:  1280px — wider content max-width         */
```

### 11.3 Layout changes by breakpoint

```
Mobile (<768px):
  - No sidebar — bottom tab bar instead (5 items, 56px + safe-area)
  - Question card: single column, answer below question
  - Recall buttons: full-width row, 48px height
  - Blog post: full-width, no TOC sidebar
  - Search: full-screen overlay

Tablet (768px–1023px):
  - Question card: 2-column grid
  - Sidebar: hidden by default, slide-in drawer on demand
  - Bottom tab bar replaced by top nav

Desktop (≥1024px):
  - Persistent left sidebar 240px (collapsible to 56px)
  - Question card: 2-column grid
  - Blog: narrow prose + TOC sidebar
```

### 11.4 Touch targets

```css
/* All interactive elements: min 44×44px (iOS HIG) */
button, a, [role="button"] {
  min-height: 44px;
  min-width: 44px;
}

/* Recall rating buttons on mobile: full-width, 48px */
@media (max-width: 767px) {
  .recall-buttons { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
  .recall-btn     { height: 48px; }
}
```

### 11.5 Safe area (notch / home indicator)

```css
/* Applied to bottom nav, toasts, floating buttons */
.bottom-nav    { padding-bottom: max(env(safe-area-inset-bottom), 8px); }
.xp-toast      { bottom: calc(80px + env(safe-area-inset-bottom)); }
.main-content  { padding-bottom: calc(64px + env(safe-area-inset-bottom)); }
```

### 11.6 Swipe gestures on question card

```typescript
// hooks/use-swipe.ts
// Thresholds: 80px horizontal triggers action
const ACTIONS = { right: 'easy', left: 'again', up: 'bookmark' }

// Visual feedback during swipe:
// - Card rotates: rotate(delta * 0.05deg)
// - Color overlay: green (right) or red (left), opacity = min(1, |delta| / 120)
// - Action icon appears at 60px, pulses at 80px (threshold)
```

### 11.7 Answer bottom sheet (mobile only)

```
On mobile (<768px), answer does NOT expand inline.
Bottom sheet slides up from bottom edge instead.

Specs:
  Initial height:  45% viewport
  Max height:      90% viewport (drag to expand)
  Drag handle:     32×4px, centered, rgba(255,255,255,0.2)
  Dismiss:         drag down past 20% of sheet height, or tap backdrop
  Backdrop:        rgba(0,0,0,0.5)
  Animation:       translateY(100%)→0, 300ms var(--ease-enter)
  Safe area:       padding-bottom: env(safe-area-inset-bottom)
```

### 11.8 Haptic feedback

```typescript
// lib/haptics.ts — Vibration API (Android + some iOS PWA)
export const haptics = {
  light:   () => navigator.vibrate?.(10),
  medium:  () => navigator.vibrate?.(20),
  heavy:   () => navigator.vibrate?.(40),
  success: () => navigator.vibrate?.([10, 50, 10]),
  // Per recall rating:
  again:   () => navigator.vibrate?.([50]),
  hard:    () => navigator.vibrate?.([30, 20, 30]),
  good:    () => navigator.vibrate?.([40]),
  easy:    () => navigator.vibrate?.([20, 10, 20, 10, 60]),
}
```

### 11.9 PWA manifest

```json
// client/public/manifest.json
{
  "name": "Open Interview",
  "short_name": "OpenInterview",
  "description": "Free technical interview prep",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#0D0D10",
  "theme_color": "#0D0D10",
  "orientation": "portrait-primary",
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

### 11.10 Performance on mobile

```
Images:     WebP format, lazy loading, explicit width/height to prevent CLS
Fonts:      font-display: swap, subset to Latin only (saves ~60KB)
JS:         < 150KB initial — critical on 3G (mermaid/recharts never in initial bundle)
CSS:        tokens.css + Tailwind purged — target < 20KB
Scroll:     -webkit-overflow-scrolling: touch on scroll containers
Tap delay:  touch-action: manipulation on all buttons (removes 300ms delay)
```

```css
/* Eliminate tap delay on all interactive elements */
button, a, [role="button"], input, select {
  touch-action: manipulation;
}

/* Smooth momentum scrolling on iOS */
.scroll-container {
  -webkit-overflow-scrolling: touch;
  overflow-y: auto;
}
```

### 11.11 Mobile navigation

```
Bottom tab bar (mobile <1024px):
  Height:     56px + env(safe-area-inset-bottom)
  Items:      Home | Practice | Learn | Certify | Profile
  Active:     icon + label color #A78BFA, dot indicator above icon
  Inactive:   icon + label color var(--text-tertiary)
  Font:       10px/500
  Background: var(--bg-elevated), border-top 1px solid var(--border)
  Position:   fixed bottom-0, z-index 50
```

### 11.12 Playwright mobile tests

```typescript
// tests/e2e/mobile.spec.ts
import { test, devices } from '@playwright/test'

const iPhone = devices['iPhone 14']
const pixel  = devices['Pixel 7']

test.describe('mobile — iPhone', () => {
  test.use({ ...iPhone })

  test('practice session swipe gestures', async ({ page }) => {
    await page.goto('/practice?mode=quick')
    // swipe right → easy rating
    await page.locator('.question-card').evaluate(el => {
      el.dispatchEvent(new TouchEvent('touchstart', { touches: [new Touch({ identifier: 1, target: el, clientX: 100, clientY: 300 })] }))
      el.dispatchEvent(new TouchEvent('touchend',   { changedTouches: [new Touch({ identifier: 1, target: el, clientX: 200, clientY: 300 })] }))
    })
    await page.waitForSelector('.xp-toast')
  })

  test('bottom sheet answer reveal', async ({ page }) => {
    await page.goto('/practice')
    await page.keyboard.press('Space')
    await page.waitForSelector('.bottom-sheet[data-state="open"]')
  })

  test('bottom nav visible and functional', async ({ page }) => {
    await page.goto('/')
    await page.locator('[data-nav="practice"]').tap()
    await page.waitForURL('**/practice**')
  })
})
```

---

## 12. Content Generation: Full Logic & Jobs

### 12.1 Generation jobs overview

| Job | Trigger | What it generates | Count |
|-----|---------|-------------------|-------|
| `daily-questions` | cron `0 6 * * *` | Questions across all channels, weighted by gap | 20 |
| `daily-blog` | cron `0 7 * * *` | Blog posts (citation-first) | 3 |
| `daily-certs` | cron `0 8 * * *` | Certification questions, rotating domains | 15 |
| `daily-flashcards` | cron `0 9 * * *` | Flashcards derived from recent questions | 10 |
| `daily-challenges` | cron `0 10 * * *` | Coding challenges | 3 |
| `on-demand` | `workflow_dispatch` | Any type, any channel, any count | custom |
| `linkedin-poll` | cron `0 9 * * 1,3,5` | Poll from a question | 1 |
| `linkedin-post` | `workflow_dispatch` | Post from a blog post | 1 |

All jobs: install opencode CLI → restore DB chunks → generate → validate → store → export → commit.

---

### 12.2 Channel prioritisation (questions)

Don't generate randomly. Fill gaps first.

```typescript
// pipeline/jobs/daily-questions.ts
import { db } from '../db/client.js'

interface ChannelGap {
  channel: string
  target:  number   // desired question count
  current: number
  gap:     number
}

// All channels with their target question counts
const CHANNEL_TARGETS: Record<string, number> = {
  'system-design':    150,
  'algorithms':       120,
  'frontend':         100,
  'backend':          100,
  'database':          80,
  'devops':            80,
  'kubernetes':        80,
  'aws':               80,
  'terraform':         60,
  'security':          60,
  'sre':               60,
  'ml-ai':             80,
  'networking':        50,
  'linux':             50,
  'docker':            50,
  'python':            60,
  'data-engineering':  60,
  'behavioral':        40,
}

export async function getChannelGaps(): Promise<ChannelGap[]> {
  const { rows } = await db.pool.query(`
    SELECT channel, count(*) AS current
    FROM content
    WHERE type = 'question' AND status = 'stored' AND quality_score >= 75
    GROUP BY channel
  `)
  const counts = Object.fromEntries(rows.map((r: any) => [r.channel, parseInt(r.current)]))

  return Object.entries(CHANNEL_TARGETS)
    .map(([channel, target]) => ({
      channel,
      target,
      current: counts[channel] ?? 0,
      gap: target - (counts[channel] ?? 0),
    }))
    .filter(c => c.gap > 0)
    .sort((a, b) => b.gap - a.gap)  // largest gap first
}

export async function runDailyQuestions(totalCount = 20) {
  const gaps = await getChannelGaps()
  if (!gaps.length) { console.log('All channels at target'); return }

  // Distribute count proportionally to gap size
  const totalGap = gaps.reduce((s, c) => s + c.gap, 0)
  const plan: Array<{ channel: string; count: number }> = []

  let remaining = totalCount
  for (const gap of gaps) {
    if (remaining <= 0) break
    const share = Math.max(1, Math.round((gap.gap / totalGap) * totalCount))
    const count = Math.min(share, remaining, gap.gap)
    plan.push({ channel: gap.channel, count })
    remaining -= count
  }

  for (const { channel, count } of plan) {
    await runPipeline({ type: 'question', count, channel })
  }
}
```

---

### 12.3 Question generation: full prompt + enrichment

```typescript
// pipeline/prompts/question.ts

export async function buildQuestionPrompt(channel: string): Promise<string> {
  // Fetch recent titles to avoid near-duplicates at prompt level
  const { rows } = await db.pool.query(`
    SELECT data->>'question' AS q
    FROM content
    WHERE type = 'question' AND channel = $1 AND quality_score >= 75
    ORDER BY generated_at DESC LIMIT 20
  `, [channel])
  const recentTitles = rows.map((r: any) => r.q).join(' | ')

  return `You are a senior ${channel} engineer with 15+ years experience at FAANG companies.
Write ONE original technical interview question about ${channel}.

AVOID questions similar to: ${recentTitles || 'none yet'}

REQUIREMENTS:
- Scenario-based: start with "You are designing...", "A system is experiencing...", or "Your team needs to..."
- Tests deep understanding, not surface recall
- Answer must be 150-500 chars of plain text (no markdown, no bullet points)
- TLDR must start with a verb
- Include a Mermaid diagram only if it genuinely clarifies the concept (null otherwise)
- voiceSuitable: true only if the answer can be spoken naturally without code

Return ONLY this JSON:
{
  "question":      "string ending with ?",
  "answer":        "150-500 chars plain text",
  "tldr":          "20-150 chars, starts with verb",
  "eli5":          "50-500 chars, simple analogy, no jargon",
  "difficulty":    "easy|medium|hard|expert",
  "tags":          ["2-8 specific technical tags"],
  "companies":     ["0-5 real company names where this is relevant"],
  "diagram":       "mermaid syntax string | null",
  "voiceKeywords": ["5-10 key terms an interviewer would listen for"],
  "voiceSuitable": true
}`
}
```

**Enrichment stage** (runs after validate, non-blocking):

```typescript
// pipeline/stages/enrich.ts
import { validateMermaidDiagram } from '../utils/mermaid-validator.js'
import { db } from '../db/client.js'

export async function enrich(item: Record<string, unknown>): Promise<Record<string, unknown>> {
  const enriched = { ...item }

  // 1. Validate + fix Mermaid diagram
  if (enriched.diagram) {
    const result = validateMermaidDiagram(enriched.diagram as string)
    if (!result.valid) enriched.diagram = null  // drop invalid diagram
  }

  // 2. Find related question IDs via vector similarity
  if (enriched.embedding) {
    const { rows } = await db.pool.query(`
      SELECT id FROM content
      WHERE type = 'question'
        AND id != $1
        AND embedding IS NOT NULL
        AND quality_score >= 75
      ORDER BY embedding <=> $2::vector
      LIMIT 5
    `, [enriched.id, `[${(enriched.embedding as number[]).join(',')}]`])
    enriched.relatedIds = rows.map((r: any) => r.id)
  }

  return enriched
}
```

---

### 12.4 Blog post generation: citation-first

```typescript
// pipeline/prompts/blog-post.ts

export async function buildBlogPrompt(channel: string): Promise<string> {
  // Pick a topic not recently covered
  const { rows } = await db.pool.query(`
    SELECT data->>'title' AS title
    FROM content
    WHERE type = 'blog_post' AND channel = $1
    ORDER BY generated_at DESC LIMIT 10
  `, [channel])
  const recentTitles = rows.map((r: any) => r.title).join(', ')

  return `You are a senior ${channel} engineer writing a technical blog post.

AVOID topics similar to: ${recentTitles || 'none yet'}

Write a deep-dive technical article about a specific ${channel} concept, pattern, or real-world problem.

Requirements:
- Title: specific and searchable (not generic like "Introduction to X")
- Body: 800-2000 words of markdown
- Include at least one real-world example (company name + scenario)
- Include one Mermaid diagram if it helps explain architecture/flow
- 3-5 sources: real URLs (docs, papers, engineering blogs)
- Reading time: estimate in minutes

Return ONLY this JSON:
{
  "title":       "specific title",
  "slug":        "kebab-case-slug",
  "summary":     "50-300 chars, what the reader will learn",
  "body":        "full markdown body 800-2000 words",
  "channel":     "${channel}",
  "tags":        ["3-8 tags"],
  "readingTime": 5,
  "sources":     [{"url": "https://...", "title": "Source title"}]
}`
}
```

---

### 12.5 Certification question generation

```typescript
// pipeline/jobs/daily-certs.ts

// All 53 certifications with their domains
const CERT_DOMAINS: Record<string, string[]> = {
  'cka':     ['Cluster Architecture', 'Workloads', 'Services & Networking', 'Storage', 'Troubleshooting'],
  'ckad':    ['Application Design', 'Deployment', 'Observability', 'Services', 'Environment Config'],
  'cks':     ['Cluster Setup', 'Hardening', 'Supply Chain Security', 'Monitoring', 'Incident Response'],
  'aws-saa': ['Design Resilient', 'High-Performing', 'Secure', 'Cost-Optimized'],
  'aws-dva': ['Development', 'Security', 'Deployment', 'Troubleshooting', 'Refactoring'],
  'aws-soa': ['Monitoring', 'Reliability', 'Deployment', 'Security', 'Networking', 'Cost'],
  'aws-dop': ['SDLC Automation', 'Config Management', 'Monitoring', 'Policies', 'Incident'],
  'aws-mls': ['Data Engineering', 'EDA', 'Modeling', 'ML Implementation', 'Operations'],
  'aws-dea': ['Data Ingestion', 'Storage', 'Operations', 'Analysis', 'Security'],
  'aws-scs': ['Threat Detection', 'Security Logging', 'Infrastructure Security', 'IAM', 'Data Protection'],
  'terraform-associate': ['IaC Concepts', 'Terraform Basics', 'State', 'Modules', 'Workflows'],
  // ... all 53 certs
}

export async function runDailyCerts(totalCount = 15) {
  // Find which cert+domain has fewest questions
  const { rows } = await db.pool.query(`
    SELECT cert_id, data->>'domain' AS domain, count(*) AS cnt
    FROM content
    WHERE type = 'certification' AND status = 'stored' AND quality_score >= 80
    GROUP BY cert_id, data->>'domain'
  `)
  const existing = new Map(rows.map((r: any) => [`${r.cert_id}:${r.domain}`, parseInt(r.cnt)]))

  // Build priority queue: cert+domain pairs with fewest questions
  const queue: Array<{ certId: string; domain: string; count: number }> = []
  for (const [certId, domains] of Object.entries(CERT_DOMAINS)) {
    for (const domain of domains) {
      queue.push({ certId, domain, count: existing.get(`${certId}:${domain}`) ?? 0 })
    }
  }
  queue.sort((a, b) => a.count - b.count)

  let remaining = totalCount
  for (const { certId, domain } of queue) {
    if (remaining <= 0) break
    await runPipeline({ type: 'certification', count: 1, certId, domain })
    remaining--
  }
}
```

```typescript
// pipeline/prompts/certification.ts
export async function buildCertPrompt(certId: string, domain: string): Promise<string> {
  const { rows } = await db.pool.query(`
    SELECT data->>'question' AS q FROM content
    WHERE type = 'certification' AND cert_id = $1 AND data->>'domain' = $2
    ORDER BY generated_at DESC LIMIT 10
  `, [certId, domain])
  const recent = rows.map((r: any) => r.q).join(' | ')

  return `You are a certified ${certId.toUpperCase()} exam author with 10+ years writing scenario-based questions.

Domain: ${domain}
AVOID questions similar to: ${recent || 'none yet'}

Requirements:
- Scenario-based: describe a real situation, then ask what to do
- All 4 options must be plausible (no obviously wrong answers)
- Explanation must say WHY correct AND why each wrong option is wrong
- Difficulty: mix of medium and hard

Return ONLY this JSON:
{
  "certId":       "${certId}",
  "domain":       "${domain}",
  "question":     "scenario-based question ending with ?",
  "options":      ["A: ...", "B: ...", "C: ...", "D: ..."],
  "correctIndex": 0,
  "explanation":  "100+ chars explaining correct answer and why others are wrong",
  "difficulty":   "medium|hard"
}`
}
```

---

### 12.6 Flashcard generation (derived from questions)

```typescript
// pipeline/prompts/flashcard.ts
export async function buildFlashcardPrompt(questionId: string): Promise<string> {
  const { rows } = await db.pool.query(
    `SELECT data FROM content WHERE id = $1`, [questionId]
  )
  const q = rows[0]?.data
  if (!q) throw new Error(`Question ${questionId} not found`)

  return `Convert this interview Q&A into a flashcard for spaced repetition study.

Question: ${q.question}
Answer: ${q.answer}
TLDR: ${q.tldr}

Requirements:
- Front: a concise question or concept prompt (max 120 chars)
- Back: the key answer in 1-3 sentences (max 400 chars)
- Must be self-contained — no "see above" references

Return ONLY this JSON:
{
  "front":      "string max 120 chars",
  "back":       "string max 400 chars",
  "channel":    "${q.channel}",
  "difficulty": "${q.difficulty}",
  "parentQuestionId": "${questionId}"
}`
}

// Job: generate flashcards from questions that don't have one yet
export async function runDailyFlashcards(count = 10) {
  const { rows } = await db.pool.query(`
    SELECT q.id FROM content q
    LEFT JOIN content f ON f.type = 'flashcard' AND f.data->>'parentQuestionId' = q.id
    WHERE q.type = 'question'
      AND q.status = 'stored'
      AND q.quality_score >= 75
      AND f.id IS NULL
    ORDER BY q.generated_at DESC
    LIMIT $1
  `, [count])

  for (const { id } of rows) {
    const prompt = await buildFlashcardPrompt(id)
    await runPipeline({ type: 'flashcard', count: 1, _prompt: prompt })
  }
}
```

---

### 12.7 Coding challenge generation

```typescript
// pipeline/prompts/coding-challenge.ts
const CATEGORIES = [
  'Arrays & Hashing', 'Two Pointers', 'Sliding Window', 'Stack', 'Binary Search',
  'Linked List', 'Trees', 'Tries', 'Heap / Priority Queue', 'Backtracking',
  'Graphs', 'Dynamic Programming', 'Greedy', 'Intervals', 'Math & Geometry',
  'System Design Coding', 'Concurrency', 'Database Queries',
]

export async function buildChallengePrompt(category: string): Promise<string> {
  const { rows } = await db.pool.query(`
    SELECT data->>'title' AS title FROM content
    WHERE type = 'coding_challenge' AND data->>'category' = $1
    ORDER BY generated_at DESC LIMIT 10
  `, [category])
  const recent = rows.map((r: any) => r.title).join(', ')

  return `You are a senior engineer writing a coding challenge for technical interviews.

Category: ${category}
AVOID challenges similar to: ${recent || 'none yet'}

Requirements:
- Real-world framing (not "given an array, find X")
- Working solution in BOTH JavaScript and Python
- 4-6 test cases covering: happy path, edge cases, large input
- Difficulty: mix of medium and hard

Return ONLY this JSON:
{
  "title":       "PascalCase descriptive title",
  "description": "100+ chars with examples",
  "difficulty":  "medium|hard|expert",
  "category":    "${category}",
  "solutionJs":  "complete working JS function",
  "solutionPy":  "complete working Python function",
  "testCases":   [{"input": "...", "expected": "...", "isHidden": false}],
  "companies":   ["0-3 companies known to ask this type"]
}`
}
```

---

### 12.8 Complete GitHub Actions job definitions

```yaml
# .github/workflows/content-pipeline.yml
name: Content Pipeline

on:
  schedule:
    - cron: '0 6 * * *'   # daily questions
    - cron: '0 7 * * *'   # daily blog
    - cron: '0 8 * * *'   # daily certs
    - cron: '0 9 * * *'   # daily flashcards
    - cron: '0 10 * * *'  # daily challenges
  workflow_dispatch:
    inputs:
      type:
        type: choice
        options: [question, blog_post, certification, flashcard, coding_challenge]
        default: question
      channel:    { required: false }
      cert_id:    { required: false }
      count:      { default: '10' }
      dry_run:    { type: boolean, default: false }

jobs:
  generate:
    runs-on: ubuntu-latest
    permissions:
      contents: write

    services:
      postgres:
        image: pgvector/pgvector:pg16
        env:
          POSTGRES_DB: openinterview
          POSTGRES_USER: oi
          POSTGRES_PASSWORD: oi
        ports: ["5432:5432"]
        options: >-
          --health-cmd pg_isready --health-interval 10s --health-timeout 5s --health-retries 5

    env:
      DATABASE_URL: postgresql://oi:oi@localhost:5432/openinterview
      OPENCODE_MODEL: opencode/gpt-5-nano

    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v3
        with: { version: '9' }
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'pnpm' }
      - run: pnpm install --frozen-lockfile
      - run: npm install -g opencode-ai@latest

      - name: Migrate DB schema
        run: node pipeline/db/migrate.ts

      - name: Restore DB chunks
        run: |
          # Determine which type to restore based on schedule or input
          TYPE="${{ inputs.type || github.event.schedule == '0 6 * * *' && 'question' || github.event.schedule == '0 7 * * *' && 'blog_post' || github.event.schedule == '0 8 * * *' && 'certification' || github.event.schedule == '0 9 * * *' && 'flashcard' || 'coding_challenge' }}"
          for FILE in pipeline/db/dumps/${TYPE}.sql.gz \
                      pipeline/db/dumps/content_tags.sql.gz \
                      pipeline/db/dumps/content_companies.sql.gz; do
            [ -f "$FILE" ] && gunzip -c "$FILE" | psql $DATABASE_URL
          done

      - name: Run generation job
        run: |
          SCHEDULE="${{ github.event.schedule }}"
          if   [ "$SCHEDULE" = "0 6 * * *" ]; then node pipeline/jobs/daily-questions.ts
          elif [ "$SCHEDULE" = "0 7 * * *" ]; then node pipeline/jobs/daily-blog.ts
          elif [ "$SCHEDULE" = "0 8 * * *" ]; then node pipeline/jobs/daily-certs.ts
          elif [ "$SCHEDULE" = "0 9 * * *" ]; then node pipeline/jobs/daily-flashcards.ts
          elif [ "$SCHEDULE" = "0 10 * * *" ]; then node pipeline/jobs/daily-challenges.ts
          else
            # Manual dispatch
            node pipeline/cli.ts \
              --type ${{ inputs.type }} \
              --count ${{ inputs.count }} \
              ${{ inputs.channel && format('--channel {0}', inputs.channel) || '' }} \
              ${{ inputs.cert_id && format('--cert-id {0}', inputs.cert_id) || '' }} \
              ${{ inputs.dry_run == 'true' && '--dry-run' || '' }}
          fi

      - name: Export to JSON
        if: ${{ inputs.dry_run != 'true' }}
        run: node pipeline/export.ts

      - name: Dump updated DB chunks
        if: ${{ inputs.dry_run != 'true' }}
        run: |
          TYPE="${{ inputs.type || 'question' }}"
          mkdir -p pipeline/db/dumps
          pg_dump $DATABASE_URL --table=content --data-only \
            --where="type='${TYPE}'" | gzip > pipeline/db/dumps/${TYPE}.sql.gz
          pg_dump $DATABASE_URL --table=content_tags --data-only \
            | gzip > pipeline/db/dumps/content_tags.sql.gz
          pg_dump $DATABASE_URL --table=content_companies --data-only \
            | gzip > pipeline/db/dumps/content_companies.sql.gz

      - name: Upload quality report
        uses: actions/upload-artifact@v4
        with:
          name: quality-report-${{ github.run_id }}
          path: pipeline/reports/

      - name: Commit
        if: ${{ inputs.dry_run != 'true' }}
        run: |
          git config user.name "content-bot[bot]"
          git config user.email "content-bot@users.noreply.github.com"
          git add data/ pipeline/db/dumps/
          git diff --staged --quiet || (git commit -m "chore: generate content [skip ci]" && git push)
```

---

### 12.9 Generation pipeline: stage-by-stage flow

```
For each item to generate:

1. BUILD PROMPT
   ├── Fetch recent titles from DB (avoid duplicates at prompt level)
   ├── Apply channel/cert/domain context
   └── Embed output schema in prompt

2. IDEMPOTENCY CHECK
   └── sha256(prompt) → SELECT 1 FROM content WHERE prompt_hash = $1
       → skip if exists

3. GENERATE (opencode CLI)
   ├── spawn('opencode', ['run', '--model', model, '--format', 'json', prompt])
   ├── Parse JSON event stream → extract text → parse JSON
   ├── Retry up to 3× on failure (circuit breaker opens after 5 consecutive failures)
   └── Detect AI refusals → skip, don't retry

4. VALIDATE
   ├── Zod schema parse → fail if invalid
   ├── Quality score (structure 30% + depth 25% + accuracy 25% + uniqueness 20%)
   └── Fail if score < threshold

5. EMBED
   └── TF-IDF 384-dim embedding of question+answer+tags text

6. DUPLICATE CHECK
   ├── pgvector: SELECT ... ORDER BY embedding <=> $1 LIMIT 1
   ├── cosine distance < 0.12 → skip (too similar to existing)
   └── Log result to duplicate_checks table

7. ENRICH (non-blocking — failures don't fail the item)
   ├── Validate Mermaid diagram syntax → null if invalid
   ├── Find 5 related question IDs via vector similarity
   └── (blog only) validate source URLs

8. STORE
   ├── INSERT INTO content (with embedding, scores)
   ├── INSERT INTO content_tags
   ├── INSERT INTO content_companies
   └── All in one transaction

9. LOG
   └── Update pipeline_runs row with final counts + avg_score
```

---

### 12.10 Quality report (uploaded as Actions artifact)

```typescript
// pipeline/reports/generate.ts
export async function generateReport(runId: string): Promise<void> {
  const { rows: run } = await db.pool.query(
    'SELECT * FROM pipeline_runs WHERE run_id = $1', [runId]
  )
  const { rows: scores } = await db.pool.query(`
    SELECT
      type, channel,
      count(*)                    AS total,
      round(avg(quality_score),1) AS avg_score,
      min(quality_score)          AS min_score,
      max(quality_score)          AS max_score,
      sum(CASE WHEN quality_score >= 75 THEN 1 ELSE 0 END) AS passed
    FROM content
    WHERE generated_at > now() - interval '1 hour'
    GROUP BY type, channel
  `)

  const report = { run: run[0], scores, generatedAt: new Date().toISOString() }
  writeFileSync(`pipeline/reports/${runId}.json`, JSON.stringify(report, null, 2))
  console.table(scores)
}
```

---

## 13. User Preferences: Channel, Cert & Tech Selection

### 13.1 What users can opt in/out of

```
Channels (topics):     system-design, algorithms, frontend, backend, database,
                       devops, kubernetes, aws, terraform, security, sre, ml-ai,
                       networking, linux, docker, python, data-engineering, behavioral

Certifications:        CKA, CKAD, CKS, AWS-SAA, AWS-DVA, AWS-SOA, AWS-DOP,
                       AWS-MLS, AWS-DEA, AWS-SCS, Terraform Associate, Vault,
                       GCP-ACE, GCP-PCA, Azure-AZ104, Azure-AZ305 ... (all 53)

Tech tags:             react, typescript, nodejs, python, go, rust, java,
                       postgresql, redis, kafka, kubernetes, docker, terraform,
                       aws, gcp, azure, spark, airflow, pytorch, llm ...
```

Default: **all enabled**. User deselects what they don't want. Preferences stored in `localStorage` via the progress store.

---

### 13.2 Preferences store (extends progress.store.ts)

```typescript
// store/preferences.store.ts
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface PreferencesState {
  // null = not yet set (show onboarding picker)
  // empty array = user explicitly cleared all (show warning)
  enabledChannels:  string[] | null
  enabledCertIds:   string[] | null
  enabledTechTags:  string[] | null

  // Actions
  setChannels(ids: string[]): void
  toggleChannel(id: string): void
  setCerts(ids: string[]): void
  toggleCert(id: string): void
  setTechTags(tags: string[]): void
  toggleTechTag(tag: string): void
  enableAll(): void
  reset(): void
}

export const usePreferences = create<PreferencesState>()(
  persist(
    (set, get) => ({
      enabledChannels: null,
      enabledCertIds:  null,
      enabledTechTags: null,

      setChannels:  (ids)  => set({ enabledChannels: ids }),
      setCerts:     (ids)  => set({ enabledCertIds: ids }),
      setTechTags:  (tags) => set({ enabledTechTags: tags }),

      toggleChannel: (id) => set((s) => ({
        enabledChannels: toggle(s.enabledChannels ?? ALL_CHANNELS, id),
      })),
      toggleCert: (id) => set((s) => ({
        enabledCertIds: toggle(s.enabledCertIds ?? ALL_CERT_IDS, id),
      })),
      toggleTechTag: (tag) => set((s) => ({
        enabledTechTags: toggle(s.enabledTechTags ?? ALL_TECH_TAGS, tag),
      })),

      enableAll: () => set({
        enabledChannels: ALL_CHANNELS,
        enabledCertIds:  ALL_CERT_IDS,
        enabledTechTags: ALL_TECH_TAGS,
      }),

      reset: () => set({ enabledChannels: null, enabledCertIds: null, enabledTechTags: null }),
    }),
    { name: 'oi-preferences-v1' }
  )
)

function toggle(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter(x => x !== id) : [...list, id]
}
```

---

### 13.3 Preference-aware data fetching

Every hook that loads questions, certs, or channels filters by preferences:

```typescript
// hooks/use-questions.ts
export function useChannelQuestions(channel: string) {
  const enabled = usePreferences(s => s.enabledChannels)
  const isEnabled = !enabled || enabled.includes(channel)

  return useQuery({
    queryKey: ['questions', channel],
    queryFn:  () => fetchers.questions(channel),
    enabled:  isEnabled,   // don't fetch if channel is disabled
    staleTime: Infinity,
  })
}

// hooks/use-channels.ts
export function useEnabledChannels() {
  const { data: all = [] } = useQuery({ queryKey: ['channels'], queryFn: fetchers.channels })
  const enabled = usePreferences(s => s.enabledChannels)
  return enabled ? all.filter((ch: Channel) => enabled.includes(ch.id)) : all
}

// hooks/use-certifications.ts
export function useEnabledCerts() {
  const { data: all = [] } = useQuery({ queryKey: ['certifications'], queryFn: fetchers.certifications })
  const enabled = usePreferences(s => s.enabledCertIds)
  return enabled ? all.filter((c: Cert) => enabled.includes(c.id)) : all
}

// SRS queue respects preferences too
export function useSRSQueue(allQuestionIds: string[], channel: string) {
  const enabled = usePreferences(s => s.enabledChannels)
  const filtered = enabled ? allQuestionIds.filter(() => enabled.includes(channel)) : allQuestionIds
  const srsCards = useProgressStore(s => s.srsCards)
  return buildSRSQueue(filtered, srsCards)
}
```

---

### 13.4 Onboarding preference picker (first launch)

Shown once when `enabledChannels === null`. User picks their stack before seeing any content.

```
Screen: "What are you preparing for?"

Step 1 — Role / focus (single select):
  ○ Backend Engineer
  ○ Frontend Engineer
  ○ Full-Stack Engineer
  ○ DevOps / Platform Engineer
  ○ Data Engineer
  ○ ML Engineer
  ○ SRE
  ○ Custom (pick manually)

  → Selecting a role pre-selects relevant channels + certs
    e.g. "DevOps Engineer" → enables: devops, kubernetes, aws, terraform, linux, docker, sre
                           → enables: CKA, CKAD, AWS-SAA, Terraform Associate

Step 2 — Refine channels (multi-select grid, pre-filled from Step 1):
  [✓] System Design   [✓] Kubernetes   [ ] ML/AI
  [✓] DevOps          [✓] AWS          [ ] Frontend
  [✓] Linux           [ ] Python       [ ] Behavioral
  ...

Step 3 — Certifications (multi-select, filtered to relevant ones):
  [✓] CKA   [✓] CKAD   [ ] CKS   [✓] AWS-SAA   [ ] AWS-MLS ...

  "Skip — I'll set this later" link at bottom

→ Saves to preferences store → shows home page filtered to selection
```

---

### 13.5 Role presets

```typescript
// lib/role-presets.ts
export const ROLE_PRESETS: Record<string, { channels: string[]; certs: string[] }> = {
  backend: {
    channels: ['system-design', 'backend', 'database', 'algorithms', 'networking', 'security'],
    certs:    ['aws-saa', 'aws-dva'],
  },
  frontend: {
    channels: ['frontend', 'algorithms', 'system-design', 'behavioral'],
    certs:    [],
  },
  fullstack: {
    channels: ['frontend', 'backend', 'database', 'system-design', 'algorithms'],
    certs:    ['aws-saa'],
  },
  devops: {
    channels: ['devops', 'kubernetes', 'aws', 'terraform', 'linux', 'docker', 'sre', 'security'],
    certs:    ['cka', 'ckad', 'aws-saa', 'aws-soa', 'aws-dop', 'terraform-associate'],
  },
  'data-engineer': {
    channels: ['data-engineering', 'database', 'python', 'ml-ai', 'aws'],
    certs:    ['aws-dea', 'aws-mls'],
  },
  'ml-engineer': {
    channels: ['ml-ai', 'python', 'data-engineering', 'algorithms'],
    certs:    ['aws-mls'],
  },
  sre: {
    channels: ['sre', 'devops', 'kubernetes', 'linux', 'networking', 'system-design'],
    certs:    ['cka', 'aws-soa'],
  },
}
```

---

### 13.6 Settings page (Profile → Preferences tab)

```
/profile → "Preferences" tab

Sections:
  Topics
    [Search topics...]
    [Select All] [Clear All]
    Grid of channel cards with toggle:
      [✓] System Design  (142 questions)
      [✓] Kubernetes     (78 questions)
      [ ] ML / AI        (91 questions)  ← greyed out, not in queue
      ...

  Certifications
    [Search certs...]
    [Select All] [Clear All]
    Grouped by provider:
      Kubernetes:  [✓] CKA  [✓] CKAD  [ ] CKS  [ ] KCNA
      AWS:         [✓] SAA  [ ] DVA   [ ] SOA   [ ] DOP  ...
      HashiCorp:   [✓] Terraform  [ ] Vault  [ ] Consul
      ...

  Tech Tags (affects blog + question filtering)
    [✓] React  [✓] TypeScript  [ ] Vue  [✓] Node.js  [ ] Java  ...

  Warning banner when < 3 channels enabled:
    "⚠ You have very few topics selected. Your practice queue may run out quickly."

  "Reset to defaults" button at bottom
```

---

### 13.7 Effect on navigation

Disabled channels/certs are **hidden** from navigation, not just filtered:

```typescript
// components/layout/AppShell.tsx
const channels = useEnabledChannels()   // already filtered by preferences
const certs    = useEnabledCerts()

// Sidebar only shows enabled channels
// /channels page only shows enabled channels
// /learn/certs only shows enabled certs
// Practice quick mode only draws from enabled channels
// SRS queue only includes questions from enabled channels
```

Navigating directly to a disabled channel (e.g. `/channels/ml-ai` when ML/AI is off):
```
Show: "You've hidden this topic."
CTA:  "Enable ML / AI" button → toggles preference → reloads
```

---

## 14. Architectural Gaps & Fixes

> Identified by 10-agent audit. Every gap has an exact fix.

---

### 14.1 Data Integrity Gaps

**GAP-D1 — No localStorage schema versioning (CRITICAL)**
Any field rename/add/remove silently corrupts existing user data.
```typescript
// lib/storage-migrations.ts
const CURRENT_VERSION = 1

const MIGRATIONS: Record<number, (old: unknown) => unknown> = {
  1: (old: any) => ({ ...old, dailyCountDate: old.dailyCountDate ?? null }),
  // add new migration here on every breaking change — never edit existing ones
}

export function migrateStore<T>(key: string, defaultValue: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return defaultValue
    const parsed = JSON.parse(raw)
    const stored = parsed.version ? parsed : { version: 0, data: parsed }
    let { version, data } = stored
    while (version < CURRENT_VERSION) {
      version++
      data = MIGRATIONS[version](data)
    }
    localStorage.setItem(key, JSON.stringify({ version: CURRENT_VERSION, data }))
    return data as T
  } catch { return defaultValue }
}
```
Call `migrateStore('oi-progress-v2', defaultProgress)` at app startup before any store reads.

---

**GAP-D2 — SRS non-atomic multi-tab write (HIGH)**
Two tabs open → second tab's write silently discards first tab's SRS update.

Fix: Re-read from localStorage immediately before write, merge at card level (not full replace):
```typescript
// In progress.store.ts recordAnswer action:
recordAnswer: (questionId, rating) => {
  // Re-read fresh from storage before writing (not from in-memory state)
  const fresh = JSON.parse(localStorage.getItem('oi-progress-v2') ?? '{}')
  const freshCards = fresh?.data?.srsCards ?? {}
  const updated = calculateNextReview(freshCards[questionId], rating)
  // Merge single card, don't overwrite entire map
  set(s => { s.srsCards = { ...freshCards, [questionId]: updated } })
}
```
Also add `window.addEventListener('storage', () => useProgressStore.persist.rehydrate())` to sync across tabs.

---

**GAP-D3 — SRS card orphaning (HIGH)**
Questions deleted or failing quality gate leave dangling SRS cards that show as "due" but load as `undefined`.

Fix: On app mount (max once/day), cross-reference SRS card IDs against loaded question index:
```typescript
// lib/srs-cleanup.ts
export async function pruneOrphanedCards(allQuestionIds: Set<string>) {
  const lastPrune = localStorage.getItem('oi-last-srs-prune')
  const today = new Date().toISOString().split('T')[0]
  if (lastPrune === today) return

  const { srsCards } = useProgressStore.getState()
  const orphans = Object.keys(srsCards).filter(id => !allQuestionIds.has(id))
  if (orphans.length) {
    useProgressStore.setState(s => {
      orphans.forEach(id => delete s.srsCards[id])
    })
  }
  localStorage.setItem('oi-last-srs-prune', today)
}
```

---

**GAP-D4 — Concurrent Actions jobs race on git push (HIGH)**
Two scheduled jobs finishing simultaneously → second job's `git push` fails → retry resets and loses first job's data.

Fix: Add concurrency group to ALL jobs that commit to main:
```yaml
# In every job that does git commit + push
concurrency:
  group: git-commit-main
  cancel-in-progress: false   # queue, don't cancel
```

---

**GAP-D5 — Non-atomic export (HIGH)**
Export script writes files sequentially. Crash mid-export commits partial dataset.

Fix: Write to temp dir first, then rename atomically:
```typescript
// pipeline/export.ts
const TEMP = 'data/.export-tmp'
// ... write all files to TEMP/ ...
// Then atomic swap (rename is atomic on same filesystem)
fs.renameSync(`${TEMP}/questions`, `data/questions`)
fs.renameSync(`${TEMP}/blog`,      `data/blog`)
// etc.
fs.rmSync(TEMP, { recursive: true })
```
In Actions: only `git add data/` after export exits with code 0.

---

**GAP-D6 — Quality gate too late (MEDIUM)**
Export writes all content; quality filter only runs at build time. Low-quality content bloats git.

Fix: Apply quality threshold at export time (already in §10.6 export queries — confirm thresholds are enforced).
Also mark exported items in DB:
```typescript
await db.markExported(exportedIds)  // sets exported_at = now()
```

---

**GAP-D7 — No user data backup/export (HIGH)**
Browser data clear, device switch, or storage eviction = total progress loss.

Fix: Add Export/Import to Profile → Settings:
```typescript
// lib/backup.ts
export function exportProgress(): void {
  const state = useProgressStore.getState()
  const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), ...state }, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `open-interview-backup-${new Date().toISOString().split('T')[0]}.json`
  a.click()
}

export function importProgress(json: string): void {
  const { version, exportedAt, ...data } = JSON.parse(json)
  if (version !== 1) throw new Error('Unknown backup version')
  useProgressStore.setState(data)
}
```

---

**GAP-D8 — Streak timezone bug (MEDIUM)**
`new Date().toISOString().split('T')[0]` returns UTC date. User in UTC-8 reviewing at 11pm local = wrong day.

Fix: Use local date everywhere in streak/daily-count logic:
```typescript
// lib/dates.ts
export const localDate = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}
```
Replace all `new Date().toISOString().split('T')[0]` in store actions with `localDate()`.

---

**GAP-D9 — answerHistory unbounded growth → localStorage quota error (MEDIUM)**
Power user answers 1000+ questions → `answerHistory` array hits 5-10MB localStorage limit → writes silently fail.

Fix: Cap at 500 entries in IndexedDB (already planned), enforce in store:
```typescript
// In progress.store.ts recordAnswer:
// Don't store full history in localStorage — use IndexedDB for history
// localStorage only stores SRS card states (compact: ~200 bytes/card)
// Answer history → IndexedDB only (see §6.2)
```
Remove `answerHistory` from the Zustand persist store entirely. Write to IndexedDB directly.

---

**GAP-D10 — Learning paths referential integrity (MEDIUM)**
`learning-paths.json` references question IDs that may be deleted or fail quality gate.

Fix: In export script, validate and prune:
```typescript
const questionIds = new Set(allQuestions.map(q => q.id))
const validPaths = learningPaths
  .map(p => ({ ...p, questionIds: p.questionIds.filter(id => questionIds.has(id)) }))
  .filter(p => p.questionIds.length >= 3)  // drop paths with too few valid questions
write('data/learning-paths.json', validPaths)
```

---

### 14.2 Reliability Gaps

**GAP-R1 — opencode SIGTERM ignored, no SIGKILL escalation (HIGH)**
`proc.kill('SIGTERM')` on timeout. Node child processes can ignore SIGTERM. Process hangs for full job timeout.

Fix:
```typescript
// pipeline/stages/generate.ts
const timeout = setTimeout(() => {
  proc.kill('SIGTERM')
  setTimeout(() => proc.kill('SIGKILL'), 5_000)  // escalate after 5s
}, TIMEOUT_MS)
```
Also add `timeout-minutes: 35` on the Actions run step (below the 45-min job limit).

---

**GAP-R2 — Circuit breaker opens silently (HIGH)**
After 5 failures, circuit breaker opens. Job continues, generates 0 items, commits nothing, exits 0. No alert.

Fix:
```typescript
// pipeline/orchestrator.ts
if (cb.isOpen()) {
  console.error('❌ Circuit breaker OPEN — too many opencode failures')
  process.exit(1)  // fail the Actions job → triggers failure notification
}
```
In Actions, add `if: failure()` step that creates a GitHub issue:
```yaml
- name: Alert on failure
  if: failure()
  uses: actions/github-script@v7
  with:
    script: |
      github.rest.issues.create({
        owner: context.repo.owner, repo: context.repo.repo,
        title: `Content pipeline failed: ${context.workflow} run ${context.runId}`,
        body: `Run: ${context.serverUrl}/${context.repo.owner}/${context.repo.repo}/actions/runs/${context.runId}`,
        labels: ['pipeline-failure']
      })
```

---

**GAP-R3 — No rollback for bad committed content (HIGH)**
Hallucinated question committed and deployed. No pre-commit validation. No rollback path.

Fix: Tag before every commit + validate before commit:
```yaml
- name: Validate export before commit
  run: |
    # Fail if exported file count dropped by >20% vs previous
    PREV=$(git show HEAD:data/meta/channels.json | python3 -c "import sys,json; print(len(json.load(sys.stdin)))" 2>/dev/null || echo 0)
    CURR=$(python3 -c "import json; print(len(json.load(open('data/meta/channels.json'))))")
    if [ "$CURR" -lt $(( PREV * 80 / 100 )) ]; then echo "❌ Export count dropped >20%"; exit 1; fi

- name: Tag before commit
  run: git tag "data-backup-$(date +%Y%m%d-%H%M)" HEAD
```

---

**GAP-R4 — Service Worker serves stale data indefinitely (HIGH)**
SW caches `/data/*.json` with no TTL. Users can see content that's weeks old.

Fix: Embed build timestamp in SW, bust cache on deploy:
```javascript
// client/public/sw.js — __BUILD_TIME__ replaced by vite.config.ts define plugin
const BUILD_TIME = '__BUILD_TIME__'
const DATA_CACHE = `oi-data-${BUILD_TIME}`

// On activate: delete all old data caches
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k.startsWith('oi-data-') && k !== DATA_CACHE).map(k => caches.delete(k)))
    )
  )
})
```
In `vite.config.ts`:
```typescript
define: { '__BUILD_TIME__': JSON.stringify(Date.now().toString()) }
```

---

**GAP-R5 — No post-deploy health check (MEDIUM)**
Bad deploy pushes broken index.html. Users see blank page.

Fix: Add to deploy.yml after `actions/deploy-pages`:
```yaml
- name: Health check
  run: |
    for i in $(seq 1 12); do
      STATUS=$(curl -s -o /dev/null -w "%{http_code}" "${{ steps.deployment.outputs.page_url }}")
      [ "$STATUS" = "200" ] && echo "✅ Site up" && exit 0
      echo "Attempt $i: HTTP $STATUS — waiting 10s..."
      sleep 10
    done
    echo "❌ Site failed health check after 120s"; exit 1
```

---

### 14.3 UX Gaps

**GAP-U1 — Preferences lost on localStorage clear (HIGH)**
User clears browser data → all preferences reset to null → onboarding shown again → frustrating.

Fix: Detect reset and show recovery toast (not full onboarding):
```typescript
// On app mount, if preferences were previously set but are now null:
if (wasOnboarded && preferences.enabledChannels === null) {
  toast('Your preferences were reset. Tap to restore defaults.')
  // Offer: restore from last-known role preset OR go through onboarding again
}
```
Store `oi-was-onboarded` as a separate key that survives longer (use `sessionStorage` as fallback signal).

---

**GAP-U2 — Disabled channels hidden (not locked) (HIGH)**
User disables a channel → it vanishes from nav → user thinks content doesn't exist → confusion.

Fix: Show locked state, not hidden:
```tsx
// ChannelCard: disabled channels show with muted style + lock icon
<ChannelCard
  channel={ch}
  disabled={!enabled}
  // Shows: greyed out, lock icon, "Hidden — tap to enable"
  // NOT: removed from DOM
/>
```
Search results from disabled channels show with a lock badge, not suppressed.

---

**GAP-U3 — Empty SRS queue no guidance (MEDIUM)**
All cards reviewed → blank screen → user thinks app is broken.

Fix:
```tsx
// In PracticePage when queue is empty:
<EmptyState
  icon={<CheckCircle />}
  title="All caught up!"
  body={nextDue ? `Next review due ${formatRelative(nextDue)}` : "Add more topics in Preferences"}
  cta={<Button onClick={() => navigate('/channels')}>Browse Topics</Button>}
/>
```

---

**GAP-U4 — No offline indicator (HIGH)**
SW serves stale data silently. User doesn't know they're offline.

Fix:
```typescript
// hooks/use-online-status.ts
export function useOnlineStatus() {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    window.addEventListener('online',  () => setOnline(true))
    window.addEventListener('offline', () => setOnline(false))
  }, [])
  return online
}
// Show persistent banner when offline: "You're offline — showing cached content"
```

---

**GAP-U5 — Exam timer no pause (HIGH)**
Interruption during exam = failed session. No recovery.

Fix:
- Pause button + `P` keyboard shortcut
- Auto-pause on `document.visibilitychange` (tab switch)
- Persist timer state to `sessionStorage` for crash recovery
- `aria-live="assertive"` warnings at 5min, 1min, 30sec remaining

---

**GAP-U6 — Streak/daily goal timezone (HIGH)**
UTC date used for streak → breaks for users in UTC-8 to UTC+12.

Fix: Already covered in GAP-D8 (`localDate()` helper). Also:
- Store user's timezone in preferences
- Display "Resets at midnight (your local time)" in UI
- Add 15-minute grace period past midnight

---

**GAP-U7 — Voice mode no graceful degradation (HIGH)**
`getUserMedia` denied → silent failure or broken UI.

Fix:
```typescript
// Before showing voice mode option:
const supported = !!(navigator.mediaDevices?.getUserMedia)
// If not supported: hide voice mode tab entirely
// If denied: show "Microphone access needed" with link to browser settings
// Always: text fallback available (type answer instead of speak)
```

---

### 14.4 Contract Gaps

**GAP-C1 — No JSON schema versioning between pipeline and frontend (HIGH)**
Pipeline adds/removes field → frontend silently breaks.

Fix: Add `schemaVersion` to every exported JSON file:
```json
// data/questions/system-design.json
{ "schemaVersion": 1, "generatedAt": "...", "items": [...] }
```
Frontend validates on load:
```typescript
const EXPECTED_VERSION = 1
if (data.schemaVersion !== EXPECTED_VERSION) {
  console.error(`Schema mismatch: expected ${EXPECTED_VERSION}, got ${data.schemaVersion}`)
  // Show "Content update required — please refresh"
}
```

---

**GAP-C2 — No manifest file for available channels/certs (HIGH)**
Frontend hardcodes channel list. New channel added to pipeline → frontend never shows it until code change.

Fix: Export `data/meta/channels.json` and `data/meta/certifications.json` from DB at export time (already in §10.6). Frontend reads these dynamically — never hardcodes channel IDs.

---

**GAP-C3 — Slug/channel ID used as filename without sanitization (MEDIUM)**
Slug with special chars → broken file path → 404.

Fix:
```typescript
// pipeline/export.ts
function safeFilename(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').slice(0, 80)
}
write(`data/blog/slugs/${safeFilename(post.slug)}.json`, post)
```

---

### 14.5 Security Gaps

**GAP-S1 — No CSP headers (HIGH)**
No Content-Security-Policy → XSS via markdown rendering or injected scripts.

Fix: Add to `public/_headers`:
```
/*
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self'; frame-src 'none'; object-src 'none'
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: microphone=(self), camera=(), geolocation=()
```

---

**GAP-S2 — Markdown rendered from AI content (XSS risk) (HIGH)**
Blog post bodies and question answers rendered as markdown. AI could generate `<script>` tags.

Fix: Use `react-markdown` with `rehype-sanitize` (allowlist-based HTML sanitization):
```tsx
import rehypeSanitize from 'rehype-sanitize'
<ReactMarkdown rehypePlugins={[rehypeSanitize]}>{body}</ReactMarkdown>
```

---

**GAP-S3 — DB SQL dumps in git contain raw content (MEDIUM)**
`pipeline/db/dumps/*.sql.gz` committed to git. If a question contains SQL injection patterns, they're in git history.

Fix: Dumps are data-only INSERT statements — no SQL execution risk on read. But add a scan:
```yaml
- name: Scan dumps for secrets
  run: |
    for f in pipeline/db/dumps/*.sql.gz; do
      gunzip -c "$f" | grep -iE "(password|secret|token|api_key)" && echo "⚠ Possible secret in dump" && exit 1
    done || true
```

---

### 14.6 Scalability Gaps

**GAP-SC1 — Large channel JSON files (MEDIUM)**
`system-design.json` with 150 questions at ~2KB each = 300KB. Slow on 3G.

Fix: Paginate channel files at 50 questions each:
```
data/questions/system-design-1.json   (questions 1-50)
data/questions/system-design-2.json   (questions 51-100)
data/questions/system-design-3.json   (questions 101-150)
data/questions/system-design-index.json  { pages: 3, total: 150 }
```
Frontend loads page 1 immediately, prefetches page 2 on hover.

---

**GAP-SC2 — IVFFlat index needs rebuild as content grows (MEDIUM)**
IVFFlat with `lists=100` optimal for ~10,000 rows. At 50,000 rows, accuracy degrades.

Fix: Add to pipeline after every 5,000 new rows:
```sql
-- Rebuild index when row count crosses threshold
REINDEX INDEX CONCURRENTLY idx_content_embedding;
-- Or: drop and recreate with higher lists value
-- lists = sqrt(row_count) is the rule of thumb
```

---

**GAP-SC3 — GitHub Pages 1GB repo limit (MEDIUM)**
DB dumps + JSON data + blog content grows over time.

Fix:
- DB dumps: keep only latest per type (overwrite, don't accumulate)
- Blog bodies: store in `data/blog/slugs/` (already planned) — lazy loaded
- Run `git gc --aggressive` monthly via scheduled Action
- Monitor repo size in CI: fail if > 800MB

---

### 14.7 Developer Experience Gaps

**GAP-DX1 — No .env.example (HIGH)**
New contributor doesn't know required env vars.

Fix: Create `.env.example`:
```bash
# Pipeline (GitHub Actions)
DATABASE_URL=postgresql://oi:oi@localhost:5432/openinterview
OPENCODE_MODEL=opencode/gpt-5-nano

# LinkedIn (optional — only needed for publishing)
LINKEDIN_ACCESS_TOKEN=
LINKEDIN_PERSON_URN=
LINKEDIN_API_VERSION=202506

# Build
VITE_GA_MEASUREMENT_ID=
```

---

**GAP-DX2 — No .nvmrc (MEDIUM)**
Node version mismatch between local and CI.

Fix: Add `.nvmrc` with `20` and `engines` in `package.json`:
```json
{ "engines": { "node": ">=20.0.0", "pnpm": ">=9.0.0" } }
```

---

**GAP-DX3 — No seed data for empty local DB (MEDIUM)**
New contributor restores empty dumps → generates 0 questions → can't preview app.

Fix: Add `pipeline/seed.ts` that generates 5 questions per major channel (dry-run friendly):
```bash
# In README quickstart:
node pipeline/seed.ts   # generates ~50 questions across 10 channels
node pipeline/export.ts
pnpm build:static && pnpm preview
```

---

**GAP-DX4 — TypeScript path aliases not configured (MEDIUM)**
`@/` imports will fail without tsconfig paths + vite alias.

Fix:
```json
// tsconfig.json
{ "compilerOptions": { "paths": { "@/*": ["./client/src/*"] } } }
```
```typescript
// vite.config.ts
resolve: { alias: { '@': path.resolve(__dirname, 'client/src') } }
```

---

### 14.8 Gap Priority Matrix

| Priority | Gap | Severity | Effort |
|----------|-----|----------|--------|
| 1 | GAP-D4: Concurrent Actions race | CRITICAL | 1 line |
| 2 | GAP-R4: SW stale cache | HIGH | 30 min |
| 3 | GAP-S1: No CSP headers | HIGH | 15 min |
| 4 | GAP-S2: Markdown XSS | HIGH | 30 min |
| 5 | GAP-D1: localStorage migration | HIGH | 2 hours |
| 6 | GAP-D7: User data backup | HIGH | 2 hours |
| 7 | GAP-R1: SIGKILL escalation | HIGH | 15 min |
| 8 | GAP-R2: Circuit breaker alert | HIGH | 30 min |
| 9 | GAP-C1: JSON schema versioning | HIGH | 1 hour |
| 10 | GAP-D8: Streak timezone | MEDIUM | 30 min |
| 11 | GAP-U4: Offline indicator | HIGH | 1 hour |
| 12 | GAP-U5: Exam timer pause | HIGH | 2 hours |
| 13 | GAP-D2: SRS multi-tab | HIGH | 1 hour |
| 14 | GAP-D3: SRS orphan cleanup | HIGH | 1 hour |
| 15 | GAP-SC1: Channel file pagination | MEDIUM | 3 hours |
| 16 | GAP-DX1: .env.example | LOW | 15 min |
| 17 | GAP-DX2: .nvmrc | LOW | 5 min |
| 18 | GAP-DX3: Seed data | MEDIUM | 2 hours |
