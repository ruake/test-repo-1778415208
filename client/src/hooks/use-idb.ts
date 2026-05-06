import { useCallback } from 'react'

const DB_NAME = 'open-interview'
const STORE = 'answer_history'
const MAX_ENTRIES = 5000

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true })
        store.createIndex('by-channel', 'channel')
        store.createIndex('by-date', 'answeredAt')
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export interface AnswerRecord {
  id?: number
  questionId: string
  rating: 'again' | 'hard' | 'good' | 'easy'
  channel: string
  answeredAt: string
}

export function useIDB() {
  const addAnswer = useCallback(async (record: Omit<AnswerRecord, 'id'>) => {
    const db = await openDB()
    const tx = db.transaction(STORE, 'readwrite')
    const store = tx.objectStore(STORE)
    store.add(record)

    // Prune if over limit
    const count = await new Promise<number>(r => { const req = store.count(); req.onsuccess = () => r(req.result) })
    if (count > MAX_ENTRIES) {
      const cursor = store.openCursor()
      let deleted = 0
      cursor.onsuccess = () => {
        const c = cursor.result
        if (c && deleted < count - MAX_ENTRIES) { c.delete(); deleted++; c.continue() }
      }
    }
  }, [])

  const getHistory = useCallback(async (): Promise<AnswerRecord[]> => {
    const db = await openDB()
    return new Promise(resolve => {
      const tx = db.transaction(STORE, 'readonly')
      const req = tx.objectStore(STORE).getAll()
      req.onsuccess = () => resolve(req.result as AnswerRecord[])
      req.onerror = () => resolve([])
    })
  }, [])

  return { addAnswer, getHistory }
}
