# Open Interview v2

## Overview

pnpm workspace monorepo — keyboard-first interview practice app (Linear.app meets Anki aesthetic). Dark-by-default, purple brand (#7C3AED), SM-2 spaced repetition.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (wouter routing, Zustand stores, TanStack Query, shadcn/ui, Tailwind v4)
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec in `lib/api-spec`)
- **Build**: esbuild (CJS bundle)

## Artifacts

| Artifact | Path | Port |
|---|---|---|
| `artifacts/open-interview` | `/` | 22564 |
| `artifacts/api-server` | `/api` | 8080 |
| `artifacts/mockup-sandbox` | `/__mockup` | 8081 |

## Pages (15 total)

| Route | Component | Description |
|---|---|---|
| `/` | `HomePage` | Dashboard with XP, streak, due review count |
| `/practice` | `PracticePage` | Quick/Focused practice setup |
| `/practice/:id` | `PracticePage` | Deep-linked question practice |
| `/channels` | `ChannelsPage` | Browse all 10 channels |
| `/channels/:id` | `ChannelDetailPage` | Channel questions with difficulty filter |
| `/learn` | `LearnPage` | Learning paths + certifications list |
| `/learn/paths/:id` | `LearningPathPage` | Milestone-based learning path |
| `/learn/certs/:id` | `CertificationPage` | Multiple-choice cert exam mode |
| `/flashcards` | `FlashcardsPage` | Flip-card flashcard deck with 3D animation |
| `/blog` | `BlogPage` | Blog post listing |
| `/blog/:slug` | `BlogPostPage` | Full blog post reader |
| `/profile` | `ProfilePage` | XP, level, bar chart, badges |
| `/history` | `HistoryPage` | SRS review history timeline |
| `/bookmarks` | `BookmarksPage` | Saved questions with remove action |
| `*` | `NotFound` | 404 page |

## Zustand Stores

- `practice.store.ts` — session mode, queue, currentIndex, revealed, ratings
- `progress.store.ts` — XP, level, streak, daily count, bookmarks, SRS cards (persisted)
- `ui.store.ts` — sidebar collapsed, search open, XP toasts

## Key Files

- `artifacts/open-interview/src/App.tsx` — all 15 routes
- `artifacts/open-interview/src/lib/sm2.ts` — SM-2 spaced repetition algorithm
- `artifacts/open-interview/src/components/domain/QuestionCard.tsx` — keyboard-driven Q&A card
- `artifacts/open-interview/src/components/layout/Layout.tsx` — sidebar + mobile nav + search
- `lib/api-spec/openapi.yaml` — OpenAPI spec (18 endpoints)
- `lib/api-spec/orval.config.ts` — codegen config (mode: single for Zod)
- `lib/api-client-react/src/generated/api.ts` — generated React Query hooks
- `artifacts/api-server/src/routes/` — 7 route files (channels, questions, flashcards, blog, certifications, learning-paths, stats)
- `lib/db/src/schema.ts` — 6 tables: channels, questions, flashcards, blog_posts, certifications, certification_questions, learning_paths

## Database

PostgreSQL via `DATABASE_URL`. Tables: channels (10), questions (10), flashcards (7), blog_posts (2), certifications (3), certification_questions (4), learning_paths (3).

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

## Design System

CSS variables defined in `artifacts/open-interview/src/index.css`:
- `--color-bg-base`: #0D0D10 (darkest background)
- `--color-brand`: #7C3AED (purple accent)
- `--color-text-primary`: #EBEBF0
- Semantic colors: success/warning/error/info for difficulty indicators

## Keyboard Shortcuts (in QuestionCard)

- `Space` — reveal answer
- `1/2/3/4` — rate again/hard/good/easy
- `B` — toggle bookmark
- `N` — next question (after rating)
- `⌘K` — open global search
