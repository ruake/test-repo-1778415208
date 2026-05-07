export interface AnswerHistoryEntry {
  id: string
  questionId: string
  rating: 'again' | 'hard' | 'good' | 'easy'
  channel: string
  answeredAt: string
}

const DB_NAME = 'open-interview'
const DB_VERSION = 1
const STORE_NAME = 'answer_history'
const MAX_ENTRIES = 5000

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' })
        store.createIndex('by-channel', 'channel', { unique: false })
        store.createIndex('by-date', 'answeredAt', { unique: false })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function recordAnswerHistory(entry: Omit<AnswerHistoryEntry, 'id'>): Promise<void> {
  try {
    const db = await openDB()

    const countTx = db.transaction(STORE_NAME, 'readonly')
    const countReq = countTx.objectStore(STORE_NAME).count()

    const count = await new Promise<number>((resolve, reject) => {
      countReq.onsuccess = () => resolve(countReq.result)
      countReq.onerror = () => reject(countReq.error)
    })

    if (count >= MAX_ENTRIES) {
      await pruneHistory(db)
    }

    const id = `${entry.questionId}-${Date.now()}`
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).put({ ...entry, id })

    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } catch (err) {
    console.error('[IndexedDB] Failed to record answer history:', err)
  }
}

async function pruneHistory(db: IDBDatabase): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    let settled = false
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const cursor = store.index('by-date').openCursor()
    let deleted = 0
    const toDelete = 1000

    const settle = (action: 'resolve' | 'reject', value?: any) => {
      if (!settled) {
        settled = true
        if (action === 'resolve') resolve()
        else reject(value)
      }
    }

    cursor.onsuccess = (e) => {
      const c = (e.target as IDBRequest).result as IDBCursorWithValue | null
      if (c && deleted < toDelete) {
        c.delete()
        deleted++
        c.continue()
      }
    }

    cursor.onerror = () => {
      console.error('[IndexedDB] pruneHistory cursor error:', cursor.error)
      settle('reject', cursor.error)
    }

    tx.oncomplete = () => settle('resolve')
    tx.onerror = () => {
      console.error('[IndexedDB] pruneHistory transaction error:', tx.error)
      settle('reject', tx.error)
    }
  })
}

export async function clearHistory(): Promise<void> {
  try {
    const db = await openDB()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).clear()
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } catch (err) {
    console.error('[IndexedDB] Failed to clear history:', err)
  }
}

export async function getAnswerHistory(options?: {
  channel?: string
  limit?: number
}): Promise<AnswerHistoryEntry[]> {
  try {
    const db = await openDB()
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const store = tx.objectStore(STORE_NAME)
      let req: IDBRequest

      if (options?.channel) {
        req = store.index('by-channel').getAll(options.channel)
      } else {
        req = store.index('by-date').getAll()
      }

      req.onsuccess = () => {
        const results = req.result as AnswerHistoryEntry[]
        results.sort((a, b) => new Date(a.answeredAt).getTime() - new Date(b.answeredAt).getTime())
        const limit = options?.limit ?? 1000
        resolve(results.slice(-limit))
      }
      req.onerror = () => reject(req.error)
      tx.onerror = () => reject(tx.error)
    })
  } catch (err) {
    console.error('[IndexedDB] Failed to get answer history:', err)
    return []
  }
}
