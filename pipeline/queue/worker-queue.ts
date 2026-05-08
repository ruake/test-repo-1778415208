// pipeline/queue/worker-queue.ts
// Resumable worker queue for distributed content generation
// Persists state to disk and can be resumed after interruption

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { join } from 'path'

export interface WorkItem {
  id: string
  type: 'question' | 'flashcard' | 'blog_post' | 'certification' | 'coding_challenge'
  channel?: string
  certId?: string
  domain?: string
  status: 'pending' | 'processing' | 'done' | 'failed'
  attemptCount: number
  createdAt: string
  completedAt?: string
  error?: string
}

interface QueueState {
  createdAt: string
  completedAt?: string
  totalRequested: number
  totalCompleted: number
  totalFailed: number
  items: WorkItem[]
}

const QUEUE_DIR = 'data/.queue'

function ensureQueueDir() {
  if (!existsSync(QUEUE_DIR)) mkdirSync(QUEUE_DIR, { recursive: true })
}

function getQueuePath(runId: string): string {
  return join(QUEUE_DIR, `${runId}.json`)
}

export class WorkerQueue {
  private runId: string
  private state: QueueState
  private queuePath: string

  constructor(runId: string = `run-${Date.now()}`) {
    this.runId = runId
    this.queuePath = getQueuePath(runId)
    ensureQueueDir()
    
    // Load existing queue or create new
    if (existsSync(this.queuePath)) {
      this.state = JSON.parse(readFileSync(this.queuePath, 'utf8')) as QueueState
    } else {
      this.state = {
        createdAt: new Date().toISOString(),
        totalRequested: 0,
        totalCompleted: 0,
        totalFailed: 0,
        items: [],
      }
    }
  }

  /** Add work items to the queue */
  enqueue(items: Omit<WorkItem, 'status' | 'attemptCount' | 'createdAt'>[]): void {
    for (const item of items) {
      this.state.items.push({
        ...item,
        id: item.id || `${item.type}-${item.channel || item.certId}-${Date.now()}-${Math.random()}`,
        status: 'pending',
        attemptCount: 0,
        createdAt: new Date().toISOString(),
      })
    }
    this.state.totalRequested += items.length
    this.save()
  }

  /** Get next pending item and mark as processing */
  dequeue(): WorkItem | null {
    const item = this.state.items.find(i => i.status === 'pending')
    if (item) {
      item.status = 'processing'
      item.attemptCount++
      this.save()
    }
    return item || null
  }

  /** Mark item as complete */
  complete(itemId: string): void {
    const item = this.state.items.find(i => i.id === itemId)
    if (item) {
      item.status = 'done'
      item.completedAt = new Date().toISOString()
      this.state.totalCompleted++
      this.save()
    }
  }

  /** Mark item as failed (can be retried) */
  fail(itemId: string, error: string, maxRetries = 3): void {
    const item = this.state.items.find(i => i.id === itemId)
    if (item) {
      item.error = error
      if (item.attemptCount >= maxRetries) {
        item.status = 'failed'
        this.state.totalFailed++
      } else {
        item.status = 'pending' // retry
      }
      this.save()
    }
  }

  /** Get all items */
  all(): WorkItem[] {
    return this.state.items
  }

  /** Get stats */
  stats(): {
    total: number
    pending: number
    processing: number
    completed: number
    failed: number
    throughput: number
  } {
    const pending = this.state.items.filter(i => i.status === 'pending').length
    const processing = this.state.items.filter(i => i.status === 'processing').length
    const completed = this.state.totalCompleted
    const failed = this.state.totalFailed
    const total = this.state.totalRequested

    const elapsed = this.state.completedAt 
      ? (new Date(this.state.completedAt).getTime() - new Date(this.state.createdAt).getTime()) / 1000
      : (Date.now() - new Date(this.state.createdAt).getTime()) / 1000

    return {
      total,
      pending,
      processing,
      completed,
      failed,
      throughput: elapsed > 0 ? completed / elapsed : 0,
    }
  }

  /** Check if queue is complete */
  isComplete(): boolean {
    return !this.state.items.some(i => i.status === 'pending' || i.status === 'processing')
  }

  /** Mark queue as complete */
  markComplete(): void {
    this.state.completedAt = new Date().toISOString()
    this.save()
  }

  /** Save state to disk */
  private save(): void {
    writeFileSync(this.queuePath, JSON.stringify(this.state, null, 2))
  }

  /** Resume from previous run */
  static resume(runId: string): WorkerQueue | null {
    const queuePath = getQueuePath(runId)
    if (!existsSync(queuePath)) return null
    return new WorkerQueue(runId)
  }

  /** List all active queues */
  static listQueues(): string[] {
    ensureQueueDir()
    if (!existsSync(QUEUE_DIR)) return []
    return require('fs').readdirSync(QUEUE_DIR)
      .filter((f: string) => f.endsWith('.json'))
      .map((f: string) => f.replace('.json', ''))
  }
}
