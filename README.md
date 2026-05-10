# Open Interview v2

Free technical interview prep — 1000+ questions, spaced repetition, voice practice, offline-first.

## Stack
- React 19 + Vite + TypeScript + Tailwind v4 + shadcn/ui
- Zustand (3 stores) + TanStack Query
- SM-2 spaced repetition algorithm
- Web Speech API (voice practice)
- PWA / offline-first via Service Worker

## Project Structure
```
artifacts/open-interview/   # React SPA (canonical app)
pipeline/                   # AI content generation pipeline
lib/                        # Shared packages (db, api-spec, api-client-react)
data/                       # Generated content (committed)
scripts/                    # Build scripts
tests/e2e/                  # Playwright E2E tests
```

## Local Dev
```bash
pnpm install
pnpm dev          # starts at http://localhost:22564
```

## Testing
```bash
pnpm test              # unit tests (vitest)
pnpm test:pipeline     # pipeline unit tests
pnpm test:e2e          # Playwright E2E (chromium)
pnpm typecheck         # TypeScript across all packages
```

## Content Pipeline
```bash
pnpm generate          # generate 1 item (dry-run by default)
pnpm generate:bulk     # bulk generate all content types
```
The pipeline uses `opencode` CLI (free, no API keys). Runs weekly via GitHub Actions.

## CI
Every PR runs: typecheck → unit tests → E2E (chromium) → bundle size check → Lighthouse → audit.

## Pages
| Route | Description |
|---|---|
| / | Dashboard: XP, streak, due reviews |
| /practice | Quick / Focused / Exam / Voice practice |
| /channels | Browse 10 interview channels |
| /learn | Learning paths + certifications |
| /flashcards | SM-2 spaced repetition flashcards |
| /blog | Technical articles |
| /profile | XP, level, badges, history |
| /settings | Export/import progress, daily goal |

## Keyboard Shortcuts
`Space` reveal · `1-4` rate · `B` bookmark · `N` next · `⌘K` search
