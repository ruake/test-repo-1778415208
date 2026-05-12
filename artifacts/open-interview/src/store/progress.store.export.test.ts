import { describe, it, expect, beforeEach } from 'vitest';
import { useProgressStore } from './progress.store';
import { ProgressExportSchema } from './progress.store';

// Reset store state before each test
beforeEach(() => {
  useProgressStore.getState().resetProgress();
});

describe('exportProgress / importProgress', () => {
  it('export → mutate → import → restores original state', () => {
    // Capture initial state via export
    const exported = useProgressStore.getState().exportProgress();

    // Mutate state
    useProgressStore.getState().addXP(500);
    expect(useProgressStore.getState().xp).toBe(500);

    // Import restores original
    const ok = useProgressStore.getState().importProgress(exported);
    expect(ok).toBe(true);
    expect(useProgressStore.getState().xp).toBe(0);
  });

  it('exported JSON is valid against ProgressExportSchema', () => {
    const exported = useProgressStore.getState().exportProgress();
    const parsed = JSON.parse(exported);
    const result = ProgressExportSchema.safeParse(parsed);
    expect(result.success).toBe(true);
  });

  it('importProgress returns false for malformed JSON string', () => {
    const ok = useProgressStore.getState().importProgress('not json at all');
    expect(ok).toBe(false);
  });

  it('importProgress returns false when Zod validation fails', () => {
    const bad = JSON.stringify({ version: 1, exportedAt: 'now', data: { xp: 'not-a-number' } });
    const ok = useProgressStore.getState().importProgress(bad);
    expect(ok).toBe(false);
  });

  it('importProgress returns false for wrong version', () => {
    const exported = JSON.parse(useProgressStore.getState().exportProgress());
    exported.version = 99;
    const ok = useProgressStore.getState().importProgress(JSON.stringify(exported));
    expect(ok).toBe(false);
  });
});
