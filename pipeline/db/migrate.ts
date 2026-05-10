// pipeline/db/migrate.ts
// Standalone migration runner. Run with: node pipeline/db/migrate.ts
import { db } from './client.js'

db.migrate()
  .then(() => { console.log('Migration complete'); process.exit(0) })
  .catch((err: unknown) => { console.error('Migration failed:', err); process.exit(1) })
