# Adaptive Quality Pipeline Design

## Overview

Replace the static quality scoring system with an adaptive pipeline that tracks historical quality data, adjusts thresholds dynamically, and generates actionable feedback reports. This enables self-tuning quality control that raises the bar as content improves and provides visibility into generation quality trends.

## Components

### 1. Quality History Store

Persistent record of every generated item's quality score and dimension breakdown, stored as JSON alongside pipeline data.

```typescript
// pipeline/quality/history.ts
interface QualityRecord {
  contentId: string
  contentType: string
  channel: string
  promptHash: string
  totalScore: number
  dimensionScores: {
    structure: number
    depth: number
    accuracy: number
    uniqueness: number
    richness: number
  }
  generatedAt: string
  thresholdAtTime: number  // threshold that this item was tested against
}
```

### 2. Adaptive Threshold Engine

Dynamic thresholds computed from quality history instead of static values:

- **Rolling window**: Last 50 scores per content type
- **Base threshold**: `max(floor, rolling_avg - 1.5 × stddev)`
- **Channel boost**: Popular channels get +5, sparse channels get -5
- **Floor values**: questions ≥ 65, flashcards ≥ 60, blog_posts ≥ 70, certifications ≥ 70, coding_challenges ≥ 68
- **Recomputes**: After each pipeline batch

File: `pipeline/quality/thresholds.ts` (enhanced)

### 3. Quality Feedback Report

Structured report generated after each pipeline run:

- Score distribution per content type
- Dimension breakdown (which dimensions are weakest)
- Bottom-N items with dimension-level detail
- Prompt performance grouped by promptHsh
- Trend direction vs last run

```typescript
// pipeline/reports/generate.ts
interface QualityReport {
  runId: string
  generatedAt: string
  byType: {
    [type: string]: {
      count: number
      mean: number
      median: number
      stddev: number
      trend: 'up' | 'down' | 'flat'
      dimensions: { name: string; avg: number }[]
      bottomItems: { id: string; score: number; failingDimensions: string[] }[]
    }
  }
}
```

## Files Modified

| File | Change |
|------|--------|
| `pipeline/quality/history.ts` | NEW - quality history store (read/write JSON) |
| `pipeline/quality/thresholds.ts` | ENHANCED - adaptive computation from history |
| `pipeline/stages/store.ts` | ENHANCED - record quality score to history on store |
| `pipeline/reports/generate.ts` | ENHANCED - full quality report after each run |
| `pipeline/orchestrator.ts` | ENHANCED - pass history to threshold engine, trigger report |

## Data Flow

```
Generate → Validate (score + threshold) → Store content + record quality score to history
                                                                              ↓
After batch complete → Compute adaptive thresholds → Generate quality report → Save report
```

## Testing

- Unit tests for adaptive threshold math
- Unit tests for quality history read/write
- Integration test: run pipeline with known-quality items, verify thresholds adjust
- Existing tests must continue passing
