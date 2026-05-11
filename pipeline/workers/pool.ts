/**
 * Worker Pool — typed roles:
 *   Prompter → Generator → Validator → Enricher → [Critiquer] → Storer
 */

export type WorkerRole = 'Prompter' | 'Generator' | 'Validator' | 'Enricher' | 'Critiquer' | 'Storer'

export interface WorkerStats {
  role: WorkerRole
  processed: number
  failed: number
  active: number
  avgMs: number
}

interface Slot { resolve: () => void }

class RoleSemaphore {
  private queue: Slot[] = []
  private active = 0
  readonly stats: WorkerStats

  constructor(readonly role: WorkerRole, private limit: number) {
    this.stats = { role, processed: 0, failed: 0, active: 0, avgMs: 0 }
  }

  async run<T>(fn: () => Promise<T>): Promise<T> {
    await this.acquire()
    const start = Date.now()
    try {
      const result = await fn()
      this.stats.processed++
      this.updateAvg(Date.now() - start)
      return result
    } catch (e) {
      this.stats.failed++
      throw e
    } finally {
      this.release()
    }
  }

  private acquire(): Promise<void> {
    if (this.active < this.limit) {
      this.active++
      this.stats.active = this.active
      return Promise.resolve()
    }
    return new Promise(resolve => this.queue.push({ resolve }))
  }

  private release() {
    this.active--
    this.stats.active = this.active
    const next = this.queue.shift()
    if (next) {
      this.active++
      this.stats.active = this.active
      next.resolve()
    }
  }

  private updateAvg(ms: number) {
    const n = this.stats.processed
    this.stats.avgMs = Math.round((this.stats.avgMs * (n - 1) + ms) / n)
  }
}

export interface PoolConfig {
  prompters?:   number  // default 4
  generators?:  number  // default 6 (AI — main bottleneck)
  validators?:  number  // default 8
  enrichers?:   number  // default 4
  critiquers?:  number  // default 3 (AI — second bottleneck when --self-critique)
  storers?:     number  // default 4
}

export class WorkerPool {
  readonly prompter:  RoleSemaphore
  readonly generator: RoleSemaphore
  readonly validator: RoleSemaphore
  readonly enricher:  RoleSemaphore
  readonly critiquer: RoleSemaphore
  readonly storer:    RoleSemaphore

  constructor(cfg: PoolConfig = {}) {
    this.prompter  = new RoleSemaphore('Prompter',  cfg.prompters  ?? 4)
    this.generator = new RoleSemaphore('Generator', cfg.generators ?? 6)
    this.validator = new RoleSemaphore('Validator', cfg.validators ?? 8)
    this.enricher  = new RoleSemaphore('Enricher',  cfg.enrichers  ?? 4)
    this.critiquer = new RoleSemaphore('Critiquer', cfg.critiquers ?? 3)
    this.storer    = new RoleSemaphore('Storer',    cfg.storers    ?? 4)
  }

  allStats(): WorkerStats[] {
    return [
      this.prompter.stats,
      this.generator.stats,
      this.validator.stats,
      this.enricher.stats,
      this.critiquer.stats,
      this.storer.stats,
    ]
  }
}
