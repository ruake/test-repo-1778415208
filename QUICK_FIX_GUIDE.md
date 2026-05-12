# QUICK FIX GUIDE - Issues Summary

## 🔴 CRITICAL ISSUES (Must Fix)

### Issue 1: Channel Mismatch in `due.json`
**Severity:** CRITICAL | **Time:** 5 minutes | **Impact:** High

**Problem:**
5 questions in `due.json` have incorrect channel field values. They retain their original channel names instead of being marked as "due".

**Current State:**
```bash
$ jq '.[].channel' /home/runner/workspace/data/questions/due.json
"algorithms"
"aws"
"backend"
"behavioral"
"data-engineering"
```

**Required State:**
```bash
All 5 values should be: "due"
```

**How to Fix:**

**Option A: Using sed (Quick)**
```bash
cd /home/runner/workspace/data/questions
# Backup first
cp due.json due.json.backup

# Replace all channel values
jq '.[] |= .channel = "due"' due.json.backup > due.json
```

**Option B: Using jq with read+modify**
```bash
cd /home/runner/workspace/data/questions
jq 'map(.channel = "due")' due.json > due.json.tmp && mv due.json.tmp due.json
```

**Option C: Manual Edit**
1. Open `data/questions/due.json`
2. Find each `"channel": "..."` and change to `"channel": "due"`
3. Save

**Verification:**
```bash
# After fix, run:
jq '.[].channel' /home/runner/workspace/data/questions/due.json

# Should output (all "due"):
"due"
"due"
"due"
"due"
"due"
```

**Test After Fix:**
```
1. Start the app
2. Navigate to /channels/due
3. Verify: All 5 questions show #due tag
4. Navigate to /practice?channel=due&mode=focused
5. Verify: Questions display with #due channel tag
```

---

### Issue 2: Missing Explicit IDs in Question Files
**Severity:** HIGH | **Time:** 30 minutes | **Impact:** Medium

**Problem:**
Questions without explicit `id` fields rely on auto-generation, which can break bookmarking if files are reordered.

**Current Implementation (line 22 of query-client.ts):**
```typescript
return (arr || []).map((q: Record<string, unknown>, i: number) => ({ 
  id: q.id ?? `${q.sourcePromptHash ?? ch}-${i}`, 
  ...q 
}))
```

**Risk Scenario:**
- Question reordered → Index changes → ID changes → Bookmarks break

**How to Fix:**

**Step 1: Generate IDs Script**
Create a Node.js script to add explicit IDs:

```bash
cat > /tmp/add-ids.js << 'EOF'
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const dir = '/home/runner/workspace/data/questions';

fs.readdirSync(dir).forEach(file => {
  if (!file.endsWith('.json') || file === 'all.json') return;
  
  const filePath = path.join(dir, file);
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  
  data.forEach((q, idx) => {
    if (!q.id) {
      // Generate ID: hash of (question + channel + index)
      const hash = crypto
        .createHash('md5')
        .update(`${q.question}${q.channel}${idx}`)
        .digest('hex')
        .substring(0, 8);
      q.id = `q-${file.replace('.json', '')}-${hash}`;
    }
  });
  
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  console.log(`✓ ${file} - Added IDs`);
});
EOF

node /tmp/add-ids.js
```

**Step 2: Verify IDs Added**
```bash
# Check that all questions now have IDs
jq '.[] | has("id")' /home/runner/workspace/data/questions/algorithms.json
# Should output: true (for each question)
```

**Test After Fix:**
```
1. Navigate to /practice?channel=algorithms&mode=focused
2. Open DevTools → Application → IndexedDB
3. Bookmark a question
4. Verify bookmark persists
5. Reload page
6. Verify bookmark still there
```

---

## 🟡 HIGH PRIORITY ISSUES (Fix This Week)

### Issue 3: No Error Handling UI on PracticePage
**Severity:** HIGH | **Time:** 30 minutes | **Impact:** UX Polish

**Problem:**
If questions fail to fetch, page shows loading spinner indefinitely. No error message or retry option.

**Current Code (PracticePage.tsx:25-29):**
```typescript
const { data: questions, isLoading, isFetching } = useQuery({
  queryKey: ['questions', channel ?? 'all'],
  queryFn: () => fetchers.questions(channel ?? 'all'),
  enabled: !!mode && (mode !== 'focused' || !!channel),
})

if (isLoading || isFetching) return <LoadingSkeleton />
if (!qs.length) return <Empty />
```

**Missing:**
- Error state handling
- User-friendly error message
- Retry mechanism

**How to Fix:**

**Step 1: Add error state to component**
```diff
const { data: questions, isLoading, isFetching, error } = useQuery({
  queryKey: ['questions', channel ?? 'all'],
  queryFn: () => fetchers.questions(channel ?? 'all'),
  enabled: !!mode && (mode !== 'focused' || !!channel),
})

const qs = useMemo(() => (questions as Question[] | undefined) ?? [], [questions])

+ if (error) return (
+   <div data-testid="practice-error" style={{ textAlign: 'center', padding: 48 }}>
+     <h2 style={{ color: 'var(--text-primary)', marginBottom: 16 }}>
+       Failed to load questions
+     </h2>
+     <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>
+       {error.message}
+     </p>
+     <button
+       onClick={() => window.location.reload()}
+       style={{ background: 'var(--brand)', color: '#fff', border: 'none', borderRadius: 6, padding: '10px 20px', cursor: 'pointer' }}
+     >
+       Try Again
+     </button>
+   </div>
+ )
```

---

### Issue 4: Missing Loading State on ChannelDetailPage
**Severity:** MEDIUM | **Time:** 20 minutes | **Impact:** UX Consistency

**Problem:**
ChannelDetailPage shows "Loading…" text while fetching. Should use LoadingSkeleton component for consistency.

**Current Code (ChannelDetailPage.tsx:34):**
```typescript
{isLoading && <div style={{ color: 'var(--text-secondary)' }}>Loading…</div>}
```

**How to Fix:**
```diff
+ function LoadingSkeleton() {
+   return (
+     <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
+       {[1, 2, 3].map(i => (
+         <div key={i} style={{ background: 'var(--bg-elevated)', borderRadius: 8, padding: 16, height: 60, animation: 'pulse 1.5s ease-in-out infinite' }} />
+       ))}
+     </div>
+   )
+ }

export function ChannelDetailPage() {
  // ... existing code ...
- {isLoading && <div style={{ color: 'var(--text-secondary)' }}>Loading…</div>}
+ {isLoading && <LoadingSkeleton />}
```

---

## 🟢 MEDIUM PRIORITY (Nice to Have)

### Issue 5: No Search/Filter on ChannelDetailPage
**Suggested:** Add search box to filter questions by text

### Issue 6: Related Questions Feature Not Used
**Suggested:** Display related questions using existing `relatedIds` field

### Issue 7: Company Tags Not Displayed
**Suggested:** Show company tags on question cards (already in data)

---

## VALIDATION RESULTS

### ✅ PASSED Tests

```
✓ All 19 channels have JSON files
✓ All files are valid JSON
✓ All required fields present (question, answer, channel, difficulty)
✓ All difficulty values valid (easy|medium|hard|expert)
✓ All file counts match metadata
✓ Navigation routes work
✓ Components render correctly
✓ Keyboard shortcuts functional
✓ Responsive design works
✓ Accessibility features present
✓ Error boundary catches errors
```

### ❌ FAILED Tests

```
✗ Channel field values in due.json (5 questions have wrong channel)
  - algorithms, aws, backend, behavioral, data-engineering instead of "due"

✗ No error UI on fetch failure (shows spinner indefinitely)
✗ No loading skeleton on ChannelDetailPage
✗ No explicit IDs (relying on auto-generation)
```

---

## TOTAL TIME TO FIX ALL ISSUES

| Issue | Time | Priority |
|-------|------|----------|
| Fix due.json | 5 min | CRITICAL |
| Add error handling | 30 min | HIGH |
| Add loading skeleton | 20 min | MEDIUM |
| Add explicit IDs | 30 min | HIGH |
| Testing | 15 min | ALL |
| **TOTAL** | **~100 min** | - |

**Recommended:** Fix CRITICAL + HIGH issues first (1 hour), then MEDIUM issues next sprint.

---

## FILES TO MODIFY

### Must Modify
1. ✏️ `data/questions/due.json` - Fix channel values
2. ✏️ `client/src/pages/PracticePage.tsx` - Add error handling
3. ✏️ `client/src/pages/ChannelDetailPage.tsx` - Add loading skeleton

### Should Modify
1. ✏️ All `data/questions/*.json` - Add explicit IDs

### Optional
1. ✏️ `client/src/components/domain/question/QuestionCard.tsx` - Show companies
2. ✏️ `client/src/components/domain/practice/PracticeSession.tsx` - Show related questions

---

## TESTING CHECKLIST

After fixes:

- [ ] Navigate to /channels/due - verify all tags show #due
- [ ] Practice session with due questions - verify tags correct
- [ ] Bookmark a question - refresh page - verify bookmark persists
- [ ] Simulate network error - verify error UI shows
- [ ] Click retry on error - verify questions load
- [ ] Navigate to /channels/algorithms - verify loading skeleton shows
- [ ] All other channels still work as before
- [ ] Mobile layout still responsive
- [ ] Keyboard shortcuts still work
- [ ] No console errors

---

