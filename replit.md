# Open Interview

## Overview

Keyboard-first, free technical interview prep platform. Dark-by-default, purple brand (#7C3AED), SM-2 spaced repetition. No account required — all state lives in localStorage and IndexedDB. Full offline support via Service Worker.

**Deployment target: GitHub Pages (pure static site — no server, no database at runtime).**

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 20
- **Package manager**: pnpm 9
- **Frontend**: React + Vite (Wouter routing, Zustand stores, TanStack Query, shadcn/ui, Tailwind v4)
- **State persistence**: localStorage (Zustand persist) + IndexedDB (answer history)
- **Data**: static JSON files in `artifacts/open-interview/public/data/` — fetched at runtime via `fetch()`

## Architecture (Static-only)

This is a **fully static single-page application**. There is no Express server, no database, and no API server involved in the deployed product.

```
artifacts/open-interview/
  public/
    data/             ← all content served as static JSON
      meta/           ← channels.json, certifications.json
      questions/      ← all.json, due.json, <channel>.json
      blog/           ← posts.json, slugs/<slug>.json
      flashcards/     ← all.json
      learning-paths.json
      coding-challenges.json
    sw.js             ← service worker (cache-first offline support)
  src/
    pages/            ← 15 route pages
    store/            ← 3 Zustand stores (practice, progress, ui)
    hooks/            ← useFetchJson, useKeyboardShortcuts, etc.
    lib/              ← sm2.ts, analytics.ts, indexeddb.ts, utils.ts
    components/
      ui/             ← shadcn/ui primitives
      domain/         ← QuestionCard, SessionTimer, VoiceRecorder, etc.
      layout/         ← Sidebar, MobileNav, SearchCommand, Layout
```

## Artifacts

| Artifact | Path | Port | Purpose |
|---|---|---|---|
| `artifacts/open-interview` | `/` | 22564 | Main React SPA |
| `artifacts/api-server` | `/api` | 8080 | Dev helper only (not deployed) |
| `artifacts/mockup-sandbox` | `/__mockup` | 8081 | Canvas component previews |

## Pages (15 total)

| Route | Component | Description |
|---|---|---|
| `/` | `HomePage` | Dashboard: XP, streak, due review count, library stats |
| `/practice` | `PracticePage` | Quick / Focused / Exam / Voice practice mode selector |
| `/practice/:id` | `PracticePage` | Deep-linked single-question practice session |
| `/channels` | `ChannelsPage` | Browse all 18 topic channels |
| `/channels/:id` | `ChannelDetailPage` | Questions list with difficulty filter and progress bar |
| `/learn` | `LearnPage` | Learning paths + certifications hub |
| `/learn/paths/:id` | `LearningPathPage` | Milestone-based learning path |
| `/learn/certs/:id` | `CertificationPage` | Multiple-choice cert exam mode |
| `/flashcards` | `FlashcardsPage` | Leitner-box flip-card flashcard deck |
| `/blog` | `BlogPage` | Blog post listing with search and channel filter |
| `/blog/:slug` | `BlogPostPage` | Full blog post rendered from JSON |
| `/profile` | `ProfilePage` | XP, level, streak, badges |
| `/history` | `HistoryPage` | SRS review history and answer timeline |
| `/bookmarks` | `BookmarksPage` | Saved questions with remove action |
| `*` | `NotFoundPage` | 404 page |

## Zustand Stores

- `practice.store.ts` — session mode, queue, currentIndex, revealed, ratings
- `progress.store.ts` — XP, level, streak, daily count, bookmarks, SRS cards (persisted to localStorage)
- `ui.store.ts` — sidebar collapsed, search open, theme, XP toasts

## Data Fetching Pattern

All data is fetched from static JSON files. Every page that loads data uses `useFetchJson` or `query-client.ts` with `import.meta.env.BASE_URL` prepended so paths resolve correctly under any GitHub Pages subdirectory:

```typescript
const fetchBase = (import.meta.env.BASE_URL || '/').replace(/\/$/, '')
const { data } = useFetchJson({ url: `${fetchBase}/data/questions/all.json` })
```

## SM-2 Spaced Repetition

`src/lib/sm2.ts` implements the SM-2 algorithm. All card state is stored in `progress.store.ts` (localStorage). `IndexedDB` (via `src/lib/indexeddb.ts`) stores full answer history for the history page.

## Service Worker

`public/sw.js` provides full offline support:
- Data files: stale-while-revalidate with 24h expiry
- Static assets: cache-first with background revalidation
- Navigation: network-first, falls back to `index.html` for SPA routing
- All paths are derived from `self.registration.scope` at runtime so the SW works under any GitHub Pages base path

## GitHub Pages Deployment

Configured in `.github/workflows/deploy.yml`:
1. `node --experimental-strip-types scripts/build-data.ts` — syncs pipeline data if `data/` exists (no-op otherwise)
2. `pnpm --filter @workspace/open-interview run build` with `BASE_URL` set from `actions/configure-pages`
3. Uploads `artifacts/open-interview/dist/public` → GitHub Pages

**Setting `BASE_URL`**: if deploying to a GitHub Pages subdirectory (e.g. `username.github.io/open-interview`), the deploy workflow reads the base path automatically from `actions/configure-pages`. No manual config needed.

## Content Pipeline (GitHub Actions only)

The `pipeline/` directory and `.github/workflows/content-pipeline.yml` run in CI to generate JSON content via AI and commit it to `data/`. This is a build-time process — it never runs at runtime and is not part of the deployed static site.

## Key Commands

```bash
pnpm dev                                        # start dev server (port 22564)
pnpm --filter @workspace/open-interview build   # production build
pnpm --filter @workspace/open-interview typecheck
pnpm --filter @workspace/open-interview test
node --experimental-strip-types scripts/build-data.ts  # sync pipeline data → public/
```

## Design System

CSS variables in `artifacts/open-interview/src/index.css`:
- `--color-bg-base`: #0D0D10 (darkest background)
- `--color-brand`: #7C3AED (purple accent)
- `--color-text-primary`: #EBEBF0
- Semantic: success/warning/error/info for difficulty indicators

## Keyboard Shortcuts (QuestionCard)

| Key | Action |
|---|---|
| `Space` | Reveal answer |
| `1` | Rate: Again |
| `2` | Rate: Hard |
| `3` | Rate: Good |
| `4` | Rate: Easy |
| `B` | Toggle bookmark |
| `N` | Next question |
| `⌘K` | Open global search |

## User Preferences

- Static site only — no backend, no database at runtime
- All data fetching must use `import.meta.env.BASE_URL` prefix for GitHub Pages compatibility
- Service worker paths must use `self.registration.scope` (not hardcoded absolute paths)
- Dev-only Vite plugins (runtimeErrorOverlay, cartographer, devBanner) must not ship in production builds
