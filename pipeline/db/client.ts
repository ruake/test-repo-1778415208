import pg from 'pg'

const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:password@helium/heliumdb?sslmode=disable'

const pool = new pg.Pool({
  connectionString: DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
})

pool.on('error', err => {
  console.error('[db] Unexpected pool error:', err.message)
})

export interface ExportOpts {
  channel?: string
  certId?: string
  minScore?: number
}

async function queryForExport(type: string, opts: ExportOpts = {}): Promise<Record<string, unknown>[]> {
  const conditions = [`type = $1`, `status = 'stored'`]
  const params: unknown[] = [type]
  let idx = 2

  if (opts.channel) {
    conditions.push(`channel = $${idx++}`)
    params.push(opts.channel)
  }
  if (opts.certId) {
    conditions.push(`cert_id = $${idx++}`)
    params.push(opts.certId)
  }
  if (opts.minScore != null) {
    conditions.push(`quality_score >= $${idx++}`)
    params.push(opts.minScore)
  }

  const { rows } = await pool.query(
    `SELECT * FROM content WHERE ${conditions.join(' AND ')} ORDER BY quality_score DESC`,
    params
  )

  return rows.map(r => {
    const item: Record<string, unknown> = { ...r.data }
    for (const key of ['id', 'type', 'channel', 'cert_id', 'quality_score', 'status', 'created_at', 'updated_at']) {
      if (r[key] != null) item[key] = r[key]
    }
    return item
  })
}

export const db = { pool, queryForExport }
